#!/usr/bin/env node
// Saves what an automation review needs from this folder's tenant as JSON files in a new folder.
//   node fetch.mjs <automation id | builder URL> --out <folder> [--no-bpc]
// Run it from the solution folder: it reads with that folder's sign-in, and only from its tenant.
// <folder> gets definition.json, callees/<id>.json, bpc.json, runs.json, apis.json,
// objects/<object id>.json, timing/<run id>.json and manifest.json. A read that fails or is skipped is listed under
// notVerified in the manifest, and the other reads still run. Every call is a read.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { builtAtRunTime, calleeRef, callsAutomation, isAutomationId } from './ar-common.mjs';
import { MAX_OBJECTS, bestPractice, gap, readApis, readDefinition, readObjects, readRuns } from './fetch-reads.mjs';
import { readTiming } from './fetch-timing.mjs';

export const MAX_AUTOMATIONS = 25;
const BUILDER_URL = /^https?:\/\/([A-Za-z0-9.-]+)\/p\/\d+\/automations\/([0-9a-f]{24})(?:[/?#]|$)/u;
const DEFINITION_PATH = '/api/workflow-definition/';


/** { host, automationId } from a builder URL, or { host: null, automationId } from a bare id. */
export function parseTarget(target) {
  const link = BUILDER_URL.exec(String(target ?? '').trim());
  if (link) return { host: link[1].toLowerCase(), automationId: link[2] };
  if (isAutomationId(String(target ?? '').trim())) return { host: null, automationId: String(target).trim() };
  throw new Error('Give a 24-character automation id, or a builder URL such as https://<tenant>/p/0/automations/<id>/builder.');
}

const resourceOf = node => node?.context?.resourceName || '';

/** The steps that run another automation, with the id or expression they name. */
const callSteps = definition => definition.nodes.filter(callsAutomation).map(node => ({ node: node.id, ref: calleeRef(node) }));

const clip = (value, size) => String(value ?? '').slice(0, size);

/** Reads what the root calls, breadth first, up to MAX_AUTOMATIONS automations including the root.
 * tree[id] lists the ids it calls, and the call steps whose id is built at run time or is not an automation id. */
export async function followCalls({ definition, rootId, root }) {
  const definitions = new Map([[rootId, root]]);
  const tree = {};
  const gaps = [];
  const tried = new Set([rootId]);
  const skipped = new Set();
  const queue = [rootId];
  while (queue.length) {
    const callerId = queue.shift();
    const steps = callSteps(definitions.get(callerId));
    const literal = [...new Set(steps.filter(step => isAutomationId(step.ref)).map(step => step.ref))];
    const unfollowed = steps.filter(step => !isAutomationId(step.ref));
    tree[callerId] = { name: definitions.get(callerId).name ?? null, calls: literal,
      dynamic: unfollowed.map(step => ({ node: step.node, ref: clip(step.ref, 120) })) };
    gaps.push(...unfollowed.map(step => gap({
      read: `callee at ${step.node} in ${callerId}`,
      reason: builtAtRunTime(step.ref) ? 'id is built at run time, so it is not followed'
        : !step.ref ? 'the step names no automation'
          : `'${clip(step.ref, 60)}' is not an automation id, so it is not followed`,
    })));
    for (const calleeId of literal) {
      if (tried.has(calleeId) || skipped.has(calleeId)) continue;
      if (tried.size >= MAX_AUTOMATIONS) {
        skipped.add(calleeId);
        gaps.push(gap({ read: `callee ${calleeId}`, reason: `not fetched: the cap of ${MAX_AUTOMATIONS} automations was reached` }));
        continue;
      }
      tried.add(calleeId);
      const read = await readDefinition({ definition, automationId: calleeId, label: `callee ${calleeId}` });
      gaps.push(...read.gaps);
      if (read.data) {
        definitions.set(calleeId, read.data);
        queue.push(calleeId);
      }
    }
  }
  return { definitions, tree, gaps };
}

/** The object ids that storage steps name, and a gap for each step whose object is built at run time. */
export function objectTypes(definitions) {
  const steps = [...definitions].flatMap(([automationId, definition]) => definition.nodes
    .filter(node => resourceOf(node).startsWith('storage_by_unifyapps_') && node.inputs?.object_type)
    .map(node => ({ automation: automationId, node: node.id, ref: node.inputs.object_type })));
  const literal = steps.filter(step => typeof step.ref === 'string' && !builtAtRunTime(step.ref));
  const dynamic = steps.filter(step => !literal.includes(step));
  return {
    types: [...new Set(literal.map(step => step.ref))],
    gaps: dynamic.map(step => gap({ read: `object at ${step.node} in ${step.automation}`, reason: 'object id is built at run time, so it is not read' })),
  };
}

function save({ out, name, data }) {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(data, null, 1)}\n`);
}

/** Does every read, saves the files and answers the manifest.
 * `definition(id)` reads one saved automation; `call(server, tool, args)` calls one tool;
 * `platform(method, path, body)` answers a tenant REST reply as parsed JSON, or `{ __error__ }`. */
export async function fetchAll({ definition, call, platform = null, host, automationId, out, withBpc }) {
  const gaps = [];
  // Every read runs inside its own catch: an answer of an unexpected shape becomes a gap, and the other reads still run.
  const run = async (read, action, fallback = null) => {
    try {
      const { data, gaps: found } = await action();
      gaps.push(...found);
      return data;
    } catch (error) {
      gaps.push(gap({ read, reason: `${error?.name ?? 'Error'}: ${String(error?.message ?? error).slice(0, 300)}` }));
      return fallback;
    }
  };

  const root = await run('definition', () => readDefinition({ definition, automationId, label: 'definition' }));
  let definitions = root ? new Map([[automationId, root]]) : new Map();
  let tree = {};
  if (root) {
    const found = await run('callees', async () => {
      const walk = await followCalls({ definition, rootId: automationId, root });
      return { data: walk, gaps: walk.gaps };
    });
    if (found) ({ definitions, tree } = found);
  }
  let bpc = null;
  if (withBpc) bpc = await run('best practice check', () => bestPractice({ call, automationId }));
  else gaps.push(gap({ read: 'best practice check', reason: 'skipped with --no-bpc' }));
  const runs = await run('runs', () => readRuns({ call, automationId }));
  const apis = await run('APIs', () => readApis({ call, host, automationId }));
  const types = await run('objects', async () => {
    const found = objectTypes(definitions);
    return { data: found.types, gaps: found.gaps };
  }, []);
  gaps.push(...types.slice(MAX_OBJECTS).map(objectType => gap({ read: `object ${objectType}`, reason: `not read: the cap of ${MAX_OBJECTS} objects was reached` })));
  const objects = await run('objects', () => readObjects({ call, host, objectTypes: types.slice(0, MAX_OBJECTS) }), {});
  const timing = platform
    ? await run('timing', () => readTiming({ platform, runs, workflowId: automationId }), {})
    : {};

  const callees = [...definitions].filter(([id]) => id !== automationId);
  const files = [['definition.json', root], ['bpc.json', bpc], ['runs.json', runs], ['apis.json', apis],
    ...callees.map(([id, data]) => [`callees/${id}.json`, data]),
    ...Object.entries(objects).map(([objectType, data]) => [`objects/${encodeURIComponent(objectType)}.json`, data]),
    ...Object.entries(timing).map(([runId, data]) => [`timing/${runId}.json`, data])];
  for (const [name, data] of files) if (data !== null && data !== undefined) save({ out, name, data });

  const deployment = root?.deploymentState || {};
  const manifest = {
    host, automationId, name: root?.name ?? null, version: root?.version ?? null,
    deployment: { status: deployment.status ?? null, workflowVersion: deployment.workflowVersion ?? null },
    fetched: {
      definition: root !== null, callees: callees.length,
      bpc: bpc ? { score: bpc.score !== null, issues: bpc.issues === null ? null : bpc.issues.length } : null,
      runs: runs ? runs.runs.length : null, runsTotal: runs ? runs.total : null,
      apis: apis ? apis.apis.length : null, objects: Object.keys(objects).sort(),
      timing: Object.fromEntries(Object.entries(timing).map(([runId, record]) => [runId, (record.slowestNodes || []).length])),
    },
    tree, notVerified: gaps,
  };
  save({ out, name: 'manifest.json', data: manifest });
  return manifest;
}

export function summary(manifest) {
  const { fetched } = manifest;
  const head = fetched.definition
    ? `${manifest.name} (${manifest.automationId}) on ${manifest.host}: draft v${manifest.version}, deployment ${manifest.deployment.status} (workflow v${manifest.deployment.workflowVersion})`
    : `Automation ${manifest.automationId} could not be read on ${manifest.host}: no review is possible without its definition.`;
  const lines = [
    head,
    `saved: definition=${fetched.definition}, callees=${fetched.callees}, bpc=${JSON.stringify(fetched.bpc)}, runs=${fetched.runs} of ${fetched.runsTotal}, apis=${fetched.apis}, objects=${fetched.objects.length}, timing=${fetched.timing ? JSON.stringify(Object.keys(fetched.timing).sort()) : '[]'}`,
    ...manifest.notVerified.map(item => `NOT VERIFIED ${item.read}: ${item.reason}`),
  ];
  return lines.join('\n');
}

/** review.mjs reads whatever is in the folder, so a file left by an earlier fetch would pass for a new one. */
export function refuseUsedFolder(out) {
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`${out} already has files: pass a new or empty folder.`);
}

function parseArgs(argv) {
  const args = { target: null, out: null, withBpc: true };
  for (let at = 0; at < argv.length; at += 1) {
    const arg = argv[at];
    if (arg === '--out') {
      args.out = argv[at += 1];
      if (!args.out) throw new Error('--out needs a folder');
    } else if (arg === '--no-bpc') args.withBpc = false;
    else if (!args.target && !arg.startsWith('--')) args.target = arg;
    else throw new Error(`unknown argument ${arg}`);
  }
  if (!args.target || !args.out) throw new Error('usage: fetch.mjs <automation id | builder URL> --out <folder> [--no-bpc]');
  return args;
}

/** Only a GET of one saved automation goes to the tenant directly; everything else is a tool. */
export function definitionReader({ platformCall, tenant }) {
  return async automationId => {
    if (!isAutomationId(automationId)) throw new Error(`${clip(automationId, 60)} is not an automation id`);
    const { status, text } = await platformCall(tenant, 'GET', `${DEFINITION_PATH}${automationId}`);
    if (status < 200 || status >= 300) {
      let cause = '';
      try { cause = String(JSON.parse(text)?.rootCauseMessage ?? ''); } catch { /* not JSON */ }
      // The tenant answers 500, not 404, for an automation that is gone or that this sign-in cannot see.
      if (status === 404 || /not found/iu.test(cause)) throw new Error('not found on the tenant, or this sign-in cannot see it');
      throw new Error(`the tenant answered HTTP ${status}${cause ? `: ${clip(cause, 200)}` : ''}`);
    }
    try { return JSON.parse(text); } catch { throw new Error('answer is not JSON'); }
  };
}

/** The one POST the timing read makes. The body travels through `platformCall` so the cookie never sits in argv. */
export function timingPlatform({ platformCall, tenant }) {
  return async (method, pathname, body) => {
    const { status, text } = await platformCall(tenant, method, pathname, {
      body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    if (status < 200 || status >= 300) {
      let cause = '';
      try { cause = String(JSON.parse(text)?.rootCauseMessage ?? JSON.parse(text)?.message ?? ''); } catch { /* not JSON */ }
      return { __error__: `the tenant answered HTTP ${status}${cause ? `: ${clip(cause, 200)}` : ''}` };
    }
    try { return JSON.parse(text); } catch { return { __error__: 'answer is not JSON' }; }
  };
}

async function main(argv) {
  const args = parseArgs(argv);
  const target = parseTarget(args.target);
  const out = path.resolve(args.out);
  refuseUsedFolder(out);
  const scripts = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../scripts');
  const load = file => import(pathToFileURL(path.join(scripts, file)).href);
  const [{ openTools }, { bridgeContext }, { platformCall }] = await Promise.all([
    load('tool-calls.mjs'), load('mcp-bridge.mjs'), load('platform-call.mjs')]);
  const tenant = bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID)?.tenant;
  if (!tenant) throw new Error('This folder is not signed in to a tenant. Run /ua:setup first.');
  if (target.host && target.host !== tenant.toLowerCase()) {
    throw new Error(`That link is on ${target.host}, and this folder works on ${tenant}. Review it from a folder set up for ${target.host}.`);
  }
  const servers = new Map();
  const call = (server, tool, toolArgs) => {
    if (!servers.has(server)) servers.set(server, openTools(server));
    return servers.get(server).call(tool, toolArgs);
  };
  try {
    fs.mkdirSync(out, { recursive: true });
    const manifest = await fetchAll({ definition: definitionReader({ platformCall, tenant }), call,
      platform: timingPlatform({ platformCall, tenant }), host: tenant,
      automationId: target.automationId, out, withBpc: args.withBpc });
    process.stdout.write(`${summary(manifest)}\n`);
    return manifest.fetched.definition ? 0 : 2;
  } finally {
    await Promise.all([...servers.values()].map(tools => tools.close()));
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; },
    error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
