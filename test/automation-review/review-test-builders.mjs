// Builders for the review tests: small definitions, product rows and fetch.mjs-shaped folders in a temp directory.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as built from './ar-test-builders.mjs';

export const ROOT_ID = '6a0000000000000000000001';
export const CALLEE_ID = '6a0000000000000000000002';
export const AUTOMATION = { id: ROOT_ID, name: 'Root flow' };
export const FIXTURES = fileURLToPath(new URL('./fixtures/automation-review/', import.meta.url));

export const cleanFlow = ({ name = 'Clean' } = {}) => built.workflow({ nodes: [built.start(), built.stop()], name });

/** One finding: AR-01, medium, on the whole automation. */
export const bigFlow = ({ name = 'Big' } = {}) => built.padded({ count: 80, name });

/** One finding: FP04_OBJECTS0_IN_LOOP, high, so the verdict is BLOCK. */
export const objects0InLoopFlow = () => JSON.parse(fs.readFileSync(path.join(FIXTURES, 'FP04_OBJECTS0_IN_LOOP', 'fail.json'), 'utf8'));

/** One finding: BP_SKIPPED_NODE (CHECK_45), low, on n_off. */
export function skippedFlow({ name = 'Skipped' } = {}) {
  const off = built.action({ nodeId: 'n_off', label: 'Switched off', skip: true });
  return built.workflow({ nodes: [built.start(), off, built.stop()], name });
}

/** One row of Get Score's failing checks, with the columns review.mjs reads. */
export function issueRow({ checkId, node, impact = 'medium', entityType = 'node', name = 'Fetch records', ...extra }) {
  return { checkId, checkTitle: `Title of ${checkId}`, checkDescription: `Why ${checkId} matters`,
    checkImpact: impact, checkCategory: 'performance', impactedEntityId: node,
    impactedEntityName: name, impactedEntityType: entityType, status: 'failed', ...extra };
}

/** One object as get_objects answers it with parts ['indexes'], each index a list of field names. */
export function objectRow({ id, indexes = [] }) {
  return { id, name: id, indexes: indexes.map((fields, at) => ({ name: `idx_${at}`, fields: fields.map(field => ({ field, direction: 'asc' })) })) };
}

export function writeJson({ file, data }) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
}

export function writeFile({ directory, flow, automationId = ROOT_ID }) {
  const file = path.join(directory, `${automationId}.json`);
  writeJson({ file, data: { ...flow, id: automationId } });
  return file;
}

/** A folder in the shape fetch.mjs saves. A part left out is not written. */
export function writeFolder({ directory, root, callees = {}, bpc = null, runs = null, apis = null, objects = {}, manifest = null, timing = {} }) {
  writeJson({ file: path.join(directory, 'definition.json'), data: { ...root, id: ROOT_ID } });
  for (const [calleeId, flow] of Object.entries(callees)) writeJson({ file: path.join(directory, 'callees', `${calleeId}.json`), data: { ...flow, id: calleeId } });
  for (const [name, data] of Object.entries({ 'bpc.json': bpc, 'runs.json': runs, 'apis.json': apis, 'manifest.json': manifest })) {
    if (data !== null) writeJson({ file: path.join(directory, name), data });
  }
  for (const [objectType, record] of Object.entries(objects)) writeJson({ file: path.join(directory, 'objects', `${objectType}.json`), data: record });
  for (const [runId, record] of Object.entries(timing || {})) writeJson({ file: path.join(directory, 'timing', `${runId}.json`), data: record });
  return directory;
}

/** A temp folder for one test, removed when the test ends. */
export function tempDir(t, prefix = 'ar-') {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}
