#!/usr/bin/env node
// gate.mjs decides whether a promote may go on, from what the run already read, and changes nothing.
//   node gate.mjs --plan <plan.json> --run <run folder> [--app <app id>=<review run folder>]...
// plan.json is the changeset about to be saved: { type: MOVE|EXPORT, destination?, truncated?,
// stoppedAt?, assets }, each asset and the two flags as review_changeset answered them, plus
// `records` on an object the person chose records for.
// It reads each app's app-config-review run folder (--app, else <run>/apps/<app id>): its
// report.json and raw/{script,platform}.json, and writes <run>/gate.json and <run>/report.md. Prints one JSON line.
// Exit 0 is pass, 3 is block (report.md says why), 2 is a usage or read error.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AUTOMATION = 'WORKFLOW_DEFINITION';
export const OBJECT = 'ENTITY_TYPE';
export const APP = 'e_interface';
export const ENV_VARIABLE = 'e_env_variables';
export const CONNECTION = 'CONNECTION';
export const SOLUTION = 'e_solution';

export const SCRATCH = /delete me|\bscratch\b|^zz|\bzz\b|zz_|\bprobe\b|\btemp\b|\bharness\b|do not use|\bdnd\b/iu;
export const SENSITIVE_OBJECT = /password|passwd|\botp\b|one.?time|\bcard\b|\bcvv\b|\btoken\b|\bsecret\b|\bsession\b|credential|\bpin\b|\breset\b|\bkyc\b|emirates.?id|passport/iu;
export const SECRET_NAME = /secret|private|password|passwd|token|api.?key|access.?key|signing/iu;
export const TEST_CONNECTION = /\btest(ing)?\b|\bsandbox\b|\bdev\b|\bpersonal\b|\bscratch\b|\bdemo\b/iu;

const label = (asset) => asset.name ? `${asset.name} (${asset.assetId})` : asset.assetId;
const carriesRecords = (asset) => Boolean(asset.records) && asset.records !== 'NONE';
const finding = (level, kind, asset, why, fix) => ({ level, kind, ...(asset ? { assetClass: asset.assetClass, assetId: asset.assetId, name: asset.name ?? null } : {}), why, fix });

/** `gateFindings(plan, apps) → findings`; `apps` is `[{ id, review, script, platform }]`, any file null when it was not read. */
export function gateFindings(plan, apps = []) {
  const assets = plan.assets ?? [];
  const byKey = new Map(assets.map((asset) => [`${asset.assetClass}:${asset.assetId}`, asset]));
  const findings = [];

  if (plan.truncated) {
    findings.push(finding('block', 'truncated', null,
      `The dependency review stopped early (${plan.stoppedAt ?? 'limit reached'}), so assets this changeset needs may be missing.`,
      'Promote in smaller parts: one app or a few automations per changeset.'));
  }
  for (const asset of assets) {
    if (asset.assetClass === AUTOMATION && !asset.version) {
      findings.push(finding('block', 'no-version', asset,
        `${label(asset)} carries no version. The platform fails the whole send or export on it (sortedVersions is null).`,
        'Read its deployed flag with search_assets and pass version LAST_DEPLOYED when deployed, LAST_SAVED when never deployed; or drop it.'));
    }
    if (asset.assetClass !== SOLUTION && SCRATCH.test(asset.name ?? '')) {
      const realUsers = (asset.neededBy ?? []).filter((key) => {
        const user = byKey.get(typeof key === 'string' ? key : `${key.assetClass}:${key.assetId}`);
        return user && user.assetClass !== SOLUTION && !SCRATCH.test(user.name ?? '');
      });
      findings.push(finding('block', 'scratch', asset,
        `${label(asset)} is named as scratch, probe or temporary work.`,
        realUsers.length ? `It is needed by ${realUsers.length} other asset(s): remove that reference first, then drop it.` : 'Drop it from the changeset.'));
    }
    if (asset.assetClass === OBJECT && carriesRecords(asset)) {
      findings.push(SENSITIVE_OBJECT.test(asset.name ?? '')
        ? finding('block', 'sensitive-records', asset, `${label(asset)} carries ${asset.records} and its name says it holds credentials, codes, cards or identity data.`, 'Send it with records NONE.')
        : finding('warn', 'records', asset, `${label(asset)} carries ${asset.records}: its rows leave this tenant.`, 'Keep only if the destination needs this data.'));
    }
    if (asset.assetClass === ENV_VARIABLE && SECRET_NAME.test(asset.name ?? '')) {
      findings.push(finding('warn', 'secret-env', asset, `${label(asset)} looks like a secret.`, 'Check the destination holds its own value, not this tenant\'s.'));
    }
    if (asset.assetClass === CONNECTION && TEST_CONNECTION.test(asset.name ?? '')) {
      findings.push(finding('warn', 'test-connection', asset, `${label(asset)} looks like a test or personal connection.`, 'Drop it unless a promoted asset needs it.'));
    }
  }

  const appIds = new Set(assets.filter((asset) => asset.assetClass === APP).map((asset) => asset.assetId));
  for (const id of appIds) {
    const app = apps.find((entry) => entry.id === id);
    const name = byKey.get(`${APP}:${id}`)?.name ?? id;
    const appAsset = byKey.get(`${APP}:${id}`);
    if (!app?.review && !app?.script) {
      findings.push(finding('block', 'not-reviewed', appAsset, `${name} was not reviewed.`, 'Run its app-config-review into the run folder, then the gate again.'));
      continue;
    }
    if (app.review) {
      const outcome = app.review.verdict;
      if (outcome === 'block-before-ship') {
        findings.push(finding('block', 'app-review', appAsset, `The app review of ${name} says block-before-ship.`, 'Fix its P0 findings (app-config-review offers the fix), then promote again.'));
      } else if (outcome === 'not-evaluable' || outcome === 'polish-before-ship') {
        findings.push(finding('warn', 'app-review', appAsset, `The app review of ${name} says ${outcome}.`, outcome === 'not-evaluable' ? 'Read its Not verified list before shipping.' : 'Read its P1 findings before shipping.'));
      }
    }
    const reviewed = app.review?.findings ?? app.script?.findings ?? [];
    for (const item of reviewed.filter((entry) => entry.area === 'SEC')) {
      if (item.severity !== 'P0' && item.severity !== 'P1') continue;
      findings.push({ level: item.severity === 'P0' ? 'block' : 'warn', kind: 'app-security', assetClass: APP, assetId: id, name,
        rule: item.rule, page: item.page?.name ?? null, why: `${item.title}${item.evidence ? `: ${item.evidence}` : ''}`, fix: item.fix ?? 'Fix it in the app, then promote again.' });
    }
    if (app.platform?.app?.access === 'PUBLIC') {
      findings.push(finding('warn', 'public-app', byKey.get(`${APP}:${id}`), `${name} is PUBLIC: anyone with its link can open it.`, 'Confirm it is meant to be public on the destination.'));
    }
  }

  findings.push(finding('warn', 'git-backup', null, 'No git backup is taken: the tenant tools have no platform-backup call yet.', 'Back the assets up from Settings → Platform Backup until the tool exists.'));
  return findings;
}

export function verdict(findings) {
  return findings.some((item) => item.level === 'block') ? 'block' : 'pass';
}

export function renderReport(plan, findings) {
  const blocks = findings.filter((item) => item.level === 'block');
  const warns = findings.filter((item) => item.level === 'warn');
  const where = plan.type === 'MOVE' ? `move to ${plan.destination ?? 'a paired environment'}` : 'export to a file';
  const row = (item) => `| ${item.kind} | ${(item.name ?? item.assetId ?? '—').replace(/\|/gu, '\\|')} | ${item.why.replace(/\|/gu, '\\|')} | ${item.fix.replace(/\|/gu, '\\|')} |`;
  const table = (items) => items.length ? ['| Check | Asset | Why | Fix |', '|---|---|---|---|', ...items.map(row)].join('\n') : 'None.';
  return [
    `# Promote gate: ${verdict(findings) === 'block' ? 'BLOCKED' : 'PASSED'}`,
    '',
    `${(plan.assets ?? []).length} assets, ${where}. ${blocks.length} blocking, ${warns.length} to look at.`,
    '',
    '## Blocking',
    '',
    table(blocks),
    '',
    '## To look at',
    '',
    table(warns),
    '',
  ].join('\n');
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function readApp(id, folder) {
  return {
    id,
    review: readJson(path.join(folder, 'report.json')),
    script: readJson(path.join(folder, 'raw', 'script.json')),
    platform: readJson(path.join(folder, 'raw', 'platform.json')),
  };
}

/** Each `--app <id>=<folder>`, else every folder under <run>/apps named by its app id. */
function appReviews(run, pairs) {
  if (pairs.length) return pairs.map((pair) => { const at = pair.indexOf('='); return readApp(pair.slice(0, at), pair.slice(at + 1)); });
  const dir = path.join(run, 'apps');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => readApp(entry.name, path.join(dir, entry.name)));
}

function main() {
  const args = process.argv.slice(2);
  const flag = (name) => { const at = args.indexOf(name); return at >= 0 ? args[at + 1] : undefined; };
  const pairs = args.flatMap((arg, at) => (arg === '--app' && args[at + 1]?.includes('=') ? [args[at + 1]] : []));
  const planFile = flag('--plan');
  const run = flag('--run');
  if (!planFile || !run) {
    process.stderr.write('Usage: node gate.mjs --plan <plan.json> --run <run folder> [--app <app id>=<review run folder>]...\n');
    process.exit(2);
  }
  const plan = readJson(planFile);
  if (!plan || !Array.isArray(plan.assets) || !['MOVE', 'EXPORT'].includes(plan.type)) {
    process.stderr.write(`${planFile} is not a plan: it needs type MOVE or EXPORT and an assets list.\n`);
    process.exit(2);
  }
  const findings = gateFindings(plan, appReviews(run, pairs));
  const result = { verdict: verdict(findings), block: findings.filter((item) => item.level === 'block').length, warn: findings.filter((item) => item.level === 'warn').length };
  fs.mkdirSync(run, { recursive: true });
  fs.writeFileSync(path.join(run, 'gate.json'), `${JSON.stringify({ ...result, findings }, null, 2)}\n`);
  fs.writeFileSync(path.join(run, 'report.md'), renderReport(plan, findings));
  process.stdout.write(`${JSON.stringify({ ...result, report: path.join(run, 'report.md') })}\n`);
  process.exit(result.verdict === 'block' ? 3 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
