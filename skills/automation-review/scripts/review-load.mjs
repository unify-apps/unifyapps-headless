// Reads what review.mjs is given: a fetch.mjs folder or one definition file.
import fs from 'node:fs';
import path from 'node:path';
import { findWorkflow, nameOf } from './wf-review.mjs';

const NO_STEPS = { nodes: [], edges: [] };

export function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read ${file}: ${error.message}`);
  }
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function automation({ file, doc }) {
  const stem = path.basename(file, path.extname(file));
  const identity = isObject(doc) ? doc.id : undefined;
  return { id: typeof identity === 'string' && identity ? identity : stem, name: nameOf(doc, file),
    doc, workflow: findWorkflow(doc) || NO_STEPS };
}

function jsonFiles(folder) {
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) return [];
  return fs.readdirSync(folder).filter(name => name.endsWith('.json')).map(name => path.join(folder, name)).sort();
}

const optional = file => (fs.existsSync(file) ? readJson(file) : null);

function decodeName(stem) {
  try { return decodeURIComponent(stem); } catch { return stem; }
}

/** Saved timing records by run id. A file that cannot be read is skipped, not fatal. */
function timingFiles(folder) {
  const records = {};
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) return records;
  const root = fs.realpathSync(folder);
  for (const name of fs.readdirSync(root).sort()) {
    if (!name.endsWith('.json')) continue;
    const file = path.join(root, name);
    const relative = path.relative(root, path.resolve(file));
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) continue;
    try {
      if (!fs.lstatSync(file).isFile()) continue;
      records[path.basename(file, '.json')] = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue;
    }
  }
  return records;
}

function loadFolder(folder) {
  const files = {
    manifest: optional(path.join(folder, 'manifest.json')) || {},
    bpc: optional(path.join(folder, 'bpc.json')),
    runs: optional(path.join(folder, 'runs.json')),
    apis: optional(path.join(folder, 'apis.json')),
    objects: Object.fromEntries(jsonFiles(path.join(folder, 'objects'))
      .map(file => [decodeName(path.basename(file, '.json')), readJson(file)])),
    timing: timingFiles(path.join(folder, 'timing')),
  };
  const definition = path.join(folder, 'definition.json');
  const callees = jsonFiles(path.join(folder, 'callees')).map(file => automation({ file, doc: readJson(file) }));
  return { root: automation({ file: definition, doc: readJson(definition) }), callees, files };
}

/** {root, callees, files}. `files` is null for one definition file, which has no tenant data to read. */
export function loadInput(source) {
  const loaded = fs.existsSync(source) && fs.statSync(source).isDirectory()
    ? loadFolder(source)
    : { root: automation({ file: source, doc: readJson(source) }), callees: [], files: null };
  if (!loaded.root.workflow.nodes?.length) throw new Error(`no workflow nodes found in ${source}`);
  return loaded;
}
