// The automations a review run also reviews: the ones an app's pages call, or every automation the solution holds.
// Read from the solution folder's cached wiring (.nebula/wiring.json), which the front door's start step refreshes.
// Pure, apart from reading that file in the CLI part. It makes no tenant call.
//
// An app's automations are the ones its pages reach through a data source, or an event that runs one. Each is an entry
// point a person waits on, so each is reviewed as its own piece, whatever the others call. With no app, the whole
// solution: every automation it holds, except one that is only ever called by another automation in the list, since
// the caller's review already covers it.
import fs from 'node:fs';
import path from 'node:path';
import { missing, plural, usage } from '../run/output.mjs';

const WIRING_FILE = path.join('.nebula', 'wiring.json');
const same = (left, right) => String(left ?? '').trim().toLowerCase() === String(right ?? '').trim().toLowerCase();
const byName = (left, right) => String(left.name ?? left.id).localeCompare(String(right.name ?? right.id));

/** The app the token names in the wiring: by id, else by a name only one app has. Null when none or several fit. */
export function appIn(wiring, token) {
  const apps = (wiring?.entities ?? []).filter((entity) => entity.kind === 'app');
  const byId = apps.find((app) => app.id === token);
  if (byId) return byId;
  const named = apps.filter((app) => same(app.name, token));
  return named.length === 1 ? named[0] : null;
}

// Each automation of `ids` that no other automation of `ids` calls, plus one from every circle of calls no such
// automation reaches, so each circle is still reviewed once.
function entryPoints(ids, calls) {
  const entries = new Set([...ids].filter((id) => !calls.some((call) => call.to === id && call.from !== id && ids.has(call.from))));
  const reached = new Set();
  const walk = (id) => {
    if (reached.has(id)) return;
    reached.add(id);
    for (const call of calls) if (call.from === id && ids.has(call.to)) walk(call.to);
  };
  for (const id of entries) walk(id);
  for (const id of [...ids].sort()) {
    if (reached.has(id)) continue;
    entries.add(id);
    walk(id);
  }
  return entries;
}

/**
 * The automations to review. With `app` (an entity of the wiring): the ones its pages call. Without: the solution's.
 * Answers { app, automations: [{ id, name, target, calledFrom, inSolution }], covered: [{ id, name, by }],
 * notRead: [<a page or automation the cache could not read>] }. `target` is the piece's target: `automation:<id>`
 * for one the solution holds, `automation-id:<id>` for one it only calls.
 */
export function automationsToReview(wiring, { app = null } = {}) {
  const entities = wiring?.entities ?? [];
  const edges = wiring?.edges ?? [];
  const held = new Map(entities.filter((entity) => entity.kind === 'automation').map((entity) => [entity.id, entity]));
  const calls = edges.filter((edge) => edge.from?.kind === 'automation' && edge.to?.kind === 'automation').map((edge) => ({ from: edge.from.id, to: edge.to.id }));
  const row = (id, name, calledFrom) => ({ id, name: held.get(id)?.name ?? name ?? null, target: `${held.has(id) ? 'automation' : 'automation-id'}:${id}`, calledFrom, inSolution: held.has(id) });
  const stale = (entity) => entity.stale === true;

  if (app) {
    const pages = entities.filter((entity) => entity.kind === 'page' && entity.appId === app.id);
    const pageIds = new Set(pages.map((page) => page.id));
    const found = new Map();
    for (const edge of edges) {
      const fromApp = (edge.from?.kind === 'page' && pageIds.has(edge.from.id)) || (edge.from?.kind === 'app' && edge.from.id === app.id);
      if (!fromApp || edge.to?.kind !== 'automation' || !edge.to.id) continue;
      const entry = found.get(edge.to.id) ?? { name: edge.to.name ?? null, from: new Set() };
      entry.from.add(edge.from.kind === 'page' ? `page ${edge.from.name ?? edge.from.id}` : 'the app');
      found.set(edge.to.id, entry);
    }
    const automations = [...found].map(([id, entry]) => row(id, entry.name, [...entry.from].sort())).sort(byName);
    const notRead = [
      ...pages.filter(stale).map((page) => `page ${page.name ?? page.id}`),
      ...(wiring?.unknown ?? []).filter((item) => item.kind === 'page' && (item.appId === app.id || pageIds.has(item.id))).map((item) => `page ${item.name ?? item.id}`),
    ];
    return { app: { id: app.id, name: app.name ?? null }, automations, covered: [], notRead: [...new Set(notRead)] };
  }

  const ids = new Set(held.keys());
  const entries = entryPoints(ids, calls);
  const callersOf = (id) => calls.filter((call) => call.to === id && call.from !== id && ids.has(call.from)).map((call) => held.get(call.from)?.name ?? call.from);
  const pagesOf = (id) => [...new Set(edges.filter((edge) => edge.to?.kind === 'automation' && edge.to.id === id && edge.from?.kind === 'page').map((edge) => `page ${edge.from.name ?? edge.from.id}`))].sort();
  // An automation a page calls is an entry point too, even when another automation also calls it.
  const reviewed = [...ids].filter((id) => entries.has(id) || pagesOf(id).length);
  return {
    app: null,
    automations: reviewed.map((id) => row(id, null, pagesOf(id))).sort(byName),
    covered: [...ids].filter((id) => !reviewed.includes(id)).map((id) => ({ id, name: held.get(id)?.name ?? null, by: [...new Set(callersOf(id))].sort() })).sort(byName),
    notRead: [...new Set([...[...held.values()].filter(stale), ...(wiring?.unknown ?? []).filter((item) => item.kind === 'automation')].map((entity) => `automation ${entity.name ?? entity.id}`))],
  };
}

/** One line per automation for a person, then what a caller's review covers and what the cache could not read. */
export function renderAutomations(answer) {
  const whose = answer.app ? `${answer.app.name ?? answer.app.id} calls` : 'the solution holds';
  if (!answer.automations.length) return `${whose} no automation to review${answer.notRead.length ? ` (not read from the cache: ${answer.notRead.join(', ')}: run solution refresh, then ask again)` : ''}`;
  const lines = [`${whose} ${plural(answer.automations.length, 'automation')} to review`];
  for (const item of answer.automations) lines.push(`  ${item.target}  ${item.name ?? '(unnamed)'}${item.calledFrom.length ? `  from ${item.calledFrom.join(', ')}` : ''}`);
  for (const item of answer.covered) lines.push(`  covered  ${item.name ?? item.id}  by the review of ${item.by.join(', ')}`);
  if (answer.notRead.length) lines.push(`  not read from the cache: ${answer.notRead.join(', ')}: an automation may be missing from this list; run solution refresh, then ask again`);
  return lines.join('\n');
}

/** The `automations` command: `loops automations [<app id or name>] [--all]`. */
export function listAutomations({ app = null, all = false, solution }) {
  if (!app && !all) throw usage('automations needs an app (its id or name), or --all for every automation the solution holds');
  if (app && all) throw usage('automations takes an app or --all, not both');
  const file = path.join(solution, WIRING_FILE);
  let wiring;
  try { wiring = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw missing(`no wiring at ${file}: run solution refresh, then ask again`); }
  const entity = app ? appIn(wiring, app) : null;
  if (app && !entity) throw missing(`no app ${app} in this solution's wiring, or more than one has that name: name it by id`);
  const data = automationsToReview(wiring, { app: entity });
  return { data, text: renderAutomations(data) };
}
