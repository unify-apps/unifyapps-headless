// Known failure patterns: FP04_OBJECTS0_IN_LOOP, FP10_DUPLICATE_FETCH and FP15_VERSION_KEY_HYGIENE.
import { STORAGE_WRITE, builtAtRunTime, callsAutomation, finding, isObject, nodesById, runs, stepName, stringsOf } from './ar-common.mjs';
import { containers, enclosingLoops, res } from './wf-review.mjs';

const OBJECTS_READ = /([\w@-]+)\.outputs\.objects\[\s*\d+\s*\]/g;
const GET_BY_ID = 'storage_by_unifyapps_get_record_by_id';
const BRANCHING = new Set(['IF_ELSE', 'BRANCH']);
const OTHER_RUNS = new Set(['CALL_WORKFLOW', 'CALL_INTERFACE_WORKFLOW', 'DELAY']);
const VERSION_FIELDS = ['workflowVersion', 'deployedWorkflowVersion'];

const escape = text => text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
const isInt = value => Number.isInteger(value) || typeof value === 'boolean';
const quoted = text => (text.includes("'") && !text.includes('"') ? `"${text}"` : `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`);
const listText = items => `[${items.map(quoted).join(', ')}]`;
function plainText(value) {
  if (value === null || value === undefined) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  return String(value);
}

export function checkObjects0InLoop(workflow) {
  const byId = nodesById(workflow);
  const findings = [];
  for (const node of [...byId.values()].filter(runs)) {
    for (const loopId of enclosingLoops(node, byId)) {
      const loop = byId.get(loopId);
      const listSource = String((loop.inputs || {}).listSource || '');
      const stuck = [];
      for (const string of stringsOf(node.inputs)) {
        for (const [, fetchId] of string.matchAll(OBJECTS_READ)) {
          // The loop walks this fetch's records, and the fetch runs before the loop, not once per item.
          const walksFetch = new RegExp(`(?<![\\w@-])${escape(fetchId)}\\.outputs\\.objects`).test(listSource);
          if (walksFetch && byId.has(fetchId) && !enclosingLoops(byId.get(fetchId), byId).includes(loopId)) stuck.push(fetchId);
        }
      }
      if (stuck.length) {
        findings.push(finding({
          rule: 'FP04_OBJECTS0_IN_LOOP', severity: 'high', node,
          evidence: `reads ${stuck[0]}.outputs.objects[n] inside loop "${stepName(loop)}", `
            + `which loops over ${stuck[0]}.outputs.objects`,
          why: 'Every pass of the loop reads the same record, so the step is all-or-nothing across the batch.',
          fix: `Read the current record from the loop item ({{ ${loopId}.outputs.item }}) instead of objects[n].`,
        }));
      }
    }
  }
  return findings;
}

/** The [container id, arm] pairs around a node, outermost first. */
function chain({ node, byId }) {
  return [...containers(node, byId)].reverse();
}

/** True when the two nodes sit in different arms of one if or branch, so only one of them runs. */
function exclusive({ first, second, byId }) {
  const left = chain({ node: first, byId });
  const right = chain({ node: second, byId });
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const [firstHead, firstArm] = left[index];
    const [secondHead, secondArm] = right[index];
    if (firstHead !== secondHead || firstArm !== secondArm) {
      return firstHead === secondHead && BRANCHING.has((byId.get(firstHead) || {}).type);
    }
  }
  return false;
}

/** Ids a run can reach after `start`, along any edge. */
function reachable({ start, ahead }) {
  const seen = new Set();
  const pending = [start];
  while (pending.length) {
    for (const target of ahead.get(pending.pop()) || []) {
      if (!seen.has(target)) {
        seen.add(target);
        pending.push(target);
      }
    }
  }
  return seen;
}

/** A write to the object type, or one whose type is built at run time and so could be any, or a call or wait
 * that lets another run change it. */
function mayChange({ step, objectType }) {
  const written = (step.inputs || {}).object_type;
  const writes = STORAGE_WRITE.test(res(step)) && (written === objectType || builtAtRunTime(written));
  return writes || OTHER_RUNS.has(step.type) || callsAutomation(step);
}

/** True when something may have changed the record between the two reads, so the later read is deliberate.
 * The order of `nodes` is not the order of running, so a write is looked for in both directions. */
function rewrittenBetween({ reads, writers, ahead }) {
  const after = new Map(reads.map(read => [read.id, reachable({ start: read.id, ahead })]));
  return [reads, [...reads].reverse()].some(([first, second]) => writers.some(writer => after.get(first.id).has(writer.id)
    && reachable({ start: writer.id, ahead }).has(second.id)));
}

export function checkDuplicateFetch(workflow) {
  const byId = nodesById(workflow);
  const ahead = new Map();
  // A loop's back edge is left out, so "after" means later in the same pass of the loop.
  for (const edge of workflow.edges || []) {
    if (edge.name === 'loopback') continue;
    if (!ahead.has(edge.fromNodeId)) ahead.set(edge.fromNodeId, []);
    ahead.get(edge.fromNodeId).push(edge.toNodeId);
  }
  const running = [...byId.values()].filter(runs);
  const seen = new Map();
  const copies = new Map();
  for (const node of running) {
    const inputs = node.inputs || {};
    const key = [inputs.object_type, inputs.id];
    if (res(node) !== GET_BY_ID || !key.every(part => typeof part === 'string' && part.trim())) continue;
    // A read in an error path looks at the record after the failure, so it is not a copy of an earlier read.
    if ([...containers(node, byId)].some(([, kind]) => kind === 'error')) continue;
    const writers = running.filter(step => mayChange({ step, objectType: key[0] }));
    const seenKey = JSON.stringify(key);
    const twins = (seen.get(seenKey) || []).filter(earlier => !exclusive({ first: earlier, second: node, byId })
      && !rewrittenBetween({ reads: [earlier, node], writers, ahead }));
    for (const twin of twins) {
      // The read that runs second is the copy. `nodes` is not in run order, so the edges decide.
      const runsFirst = reachable({ start: node.id, ahead }).has(twin.id);
      const [kept, copy] = runsFirst ? [node, twin] : [twin, node];
      if (!copies.has(copy.id)) {
        copies.set(copy.id, finding({
          rule: 'FP10_DUPLICATE_FETCH', severity: 'medium', node: copy,
          evidence: `fetches ${key[0]} with id ${key[1]}, the same record as "${stepName(kept)}"`,
          why: 'Two steps read the same record, so one of the reads is wasted and the two copies can disagree.',
          fix: 'Keep one fetch and reuse its output in every step that needs the record.',
        }));
      }
    }
    if (!seen.has(seenKey)) seen.set(seenKey, []);
    seen.get(seenKey).push(node);
  }
  return [...copies.values()];
}

/** Needs the whole repo asset. A bare saved definition has no deployedAssets, so it is skipped. */
export function checkVersionKeys(doc) {
  const assets = isObject(doc) ? doc.deployedAssets : undefined;
  if (!isObject(assets) || !Object.keys(assets).length) return [];
  const problems = [];
  const keys = Object.keys(assets);
  if (keys.length !== 1 || keys[0] !== 'LAST_DEPLOYED') problems.push(`deployedAssets is keyed ${listText([...keys].sort())} and not LAST_DEPLOYED`);
  for (const [key, asset] of Object.entries(assets)) {
    const missing = VERSION_FIELDS.filter(field => !isObject(asset) || !isInt(asset[field]));
    if (missing.length) problems.push(`${key} has no ${missing.join(' or ')}`);
  }
  const deployed = (assets.LAST_DEPLOYED || {}).deployedWorkflowVersion;
  const listed = (Array.isArray(doc.versions) ? doc.versions : []).map(plainText).filter(item => /^\d+$/.test(item));
  if (listed.length && isInt(deployed) && !listed.includes(plainText(deployed))) {
    problems.push(`versions lists ${listText(listed)} but deployedWorkflowVersion is ${plainText(deployed)}`);
  }
  if (!problems.length) return [];
  return [finding({
    rule: 'FP15_VERSION_KEY_HYGIENE', severity: 'medium', title: doc.name || '',
    evidence: problems.join('; '),
    why: 'The version fields tell reviewers and tooling which deployed copy this file holds, so a gap or a mismatch hides a change.',
    fix: 'Re-export the asset so deployedAssets is keyed LAST_DEPLOYED and both version fields match the deployed copy.',
  })];
}
