// Performance patterns the workflow JSON shows reliably: NLY_FETCH_ALL_FOR_DISTINCT and NLY_BATCHED_CREATE_TIMESTAMP.
import { finding, nodesById, runs, stringsOf } from './ar-common.mjs';
import { res } from './wf-review.mjs';

const FETCH = 'storage_by_unifyapps_fetch_records';
const CODE = new Set(['code_by_unifyapps_groovy', 'code_by_unifyapps_python', 'code_by_unifyapps_javascript']);
const SCHEDULE = 'schedule_default';
const DISTINCT = /\.unique\s*\(|new\s+Set\s*\(|\.distinct\s*\(|(?<![.\w])set\s*\(/g;
const SINGLE_QUOTES = new Set(["'", '"']);
const FILTER_KEYS = ['filters', 'filter', 'filterInput', 'searchField', 'triggerInputCondition'];

const isDict = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function nonEmpty(value) {
  if (isDict(value)) return Object.entries(value).some(([key, child]) => key !== 'operator' && nonEmpty(child));
  if (Array.isArray(value)) return value.some(nonEmpty);
  return Boolean(value);
}

function hasFilter(inputs) {
  return FILTER_KEYS.some(key => nonEmpty(inputs?.[key]));
}

const CHAIN = /\n\s*\./g;
const ASSIGN = /(?:^\s*|\b(?:def|var|let|const|final)\s+)([A-Za-z_]\w*)\s*(?:[-+*/%]|\?\?|\|\||)?=(?!=)/;
const COUNT_EXPR = [/^.+\.\s*(?:size|length|count)\s*(?:\(\s*\))?$/u, /^len\s*\(\s*.+\s*\)$/u];
const PAIRS = { ')': '(', ']': '[', '}': '{' };
const SPACE = /\s*/uy;
const KEYWORD = /\b(?:inputs?|params)/gu;
const WORD_CHAR = /[A-Za-z0-9_]/;
const BEFORE = /[\w.$]/;

const isWordChar = char => char !== undefined && WORD_CHAR.test(char);
const boundaryAt = (text, at) => isWordChar(text[at - 1]) !== isWordChar(text[at]);
const quotedAt = (text, at) => text[at] === "'" || text[at] === '"';

function skipSpace(text, at) {
  SPACE.lastIndex = at;
  return SPACE.exec(text) ? SPACE.lastIndex : at;
}

/** Every position where name occurs in text, literally. */
function positions(text, name) {
  const found = [];
  if (name === '') {
    for (let at = 0; at <= text.length; at += 1) found.push(at);
    return found;
  }
  for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) found.push(at);
  return found;
}

/** True when text holds a {{ fetchId.outputs pill, with fetchId read literally. */
function pillReference(text, fetchId) {
  const pill = `${fetchId}.outputs`;
  for (let at = text.indexOf('{{'); at !== -1; at = text.indexOf('{{', at + 1)) {
    if (text.startsWith(pill, skipSpace(text, at + 2))) return true;
  }
  return false;
}

/** True when name is read bare: not preceded by a word character, '.' or '$', and ending at a word boundary. */
function bareReference(text, name) {
  return positions(text, name).some(at => !(at > 0 && BEFORE.test(text[at - 1]))
    && boundaryAt(text, at + name.length));
}

/** True when name is read as input.<name>, params['<name>'] and the like, after start. */
function memberReference(text, start, name) {
  const at = skipSpace(text, start);
  if (text[at] === '.') {
    const named = skipSpace(text, at + 1);
    if (text.startsWith(name, named) && boundaryAt(text, named + name.length)) return true;
  }
  if (text[at] === '[') {
    const open = skipSpace(text, at + 1);
    const named = open + 1;
    if (quotedAt(text, open) && text.startsWith(name, named) && quotedAt(text, named + name.length)) {
      return text[skipSpace(text, named + name.length + 1)] === ']';
    }
  }
  return false;
}

function inputReference(text, name) {
  for (const match of text.matchAll(KEYWORD)) {
    const at = match.index + match[0].length;
    if (memberReference(text, at, name)) return true;
    if (text.startsWith('.parameters', at) && memberReference(text, at + '.parameters'.length, name)) return true;
  }
  return false;
}

/** True when text reads one of the parameter names as a root. */
function parameterReference(text, names) {
  return names.some(name => bareReference(text, name) || inputReference(text, name));
}

/** True when text reads one of the names as a whole word. */
function wordReference(text, names) {
  for (const name of names) {
    if (positions(text, name).some(at => boundaryAt(text, at) && boundaryAt(text, at + name.length))) return true;
  }
  return false;
}

/** Parameter names whose value carries fetchId's records, matched where the code reads them. */
function parameterRoots(inputs, fetchId) {
  const parameters = isDict(inputs?.parameters) ? inputs.parameters : {};
  return Object.entries(parameters)
    .filter(([, value]) => [...stringsOf(value)].some(text => pillReference(text, fetchId)))
    .map(([name]) => name)
    .sort();
}

/** Where the receiver of a trailing .call starts: after the first separator outside closed brackets, or an unclosed bracket. */
function receiverStart(before) {
  const depth = { '(': 0, '[': 0, '{': 0 };
  for (let index = before.length - 1; index >= 0; index -= 1) {
    const char = before[index];
    if (Object.hasOwn(PAIRS, char)) depth[PAIRS[char]] += 1;
    else if (Object.hasOwn(depth, char)) {
      if (depth[char]) depth[char] -= 1;
      else return index + 1;
    } else if (',:;='.includes(char) && !Object.values(depth).some(Boolean)) return index + 1;
  }
  return 0;
}

/** The expression a DISTINCT match works on: its receiver (a.unique) or its argument (Set(a)). */
function operandOf(statement, start, text) {
  if (text.startsWith('.')) {
    const before = statement.slice(0, start);
    return before.slice(receiverStart(before));
  }
  let depth = 1;
  let index = start + text.length;
  while (index < statement.length && depth) {
    if (statement[index] === '(') depth += 1;
    else if (statement[index] === ')') depth -= 1;
    index += 1;
  }
  return statement.slice(start + text.length, index - 1);
}

/** True when expr is only a count of something: x.size(), x.length, x.count or len(x). */
function isCount(expr) {
  const text = expr.trim();
  return COUNT_EXPR.some(pattern => pattern.test(text));
}

/** Drop // and /* *\/ comments for Groovy/JavaScript steps, # comments for Python steps, keeping quoted strings intact. */
export function stripComments(code, { python = false } = {}) {
  const out = [];
  let index = 0;
  const length = code.length;
  while (index < length) {
    const char = code[index];
    if (SINGLE_QUOTES.has(char)) {
      const quote = char;
      index += 1;
      out.push(char);
      while (index < length) {
        out.push(code[index]);
        if (code[index] === '\\' && index + 1 < length) {
          index += 1;
          out.push(code[index]);
        } else if (code[index] === quote) {
          index += 1;
          break;
        }
        index += 1;
      }
      continue;
    }
    if (python && char === '#') {
      while (index < length && code[index] !== '\n') index += 1;
      continue;
    }
    if (!python && code.startsWith('//', index)) {
      while (index < length && code[index] !== '\n') index += 1;
      continue;
    }
    if (!python && code.startsWith('/*', index)) {
      const end = code.indexOf('*/', index + 2);
      index = end === -1 ? length : end + 2;
      continue;
    }
    out.push(char);
    index += 1;
  }
  return out.join('');
}

/** True when the code passes the records of fetchId into a unique, distinct or Set call. */
function uniquesFrom(code, fetchId, inputs = {}, resource = null) {
  const stripped = stripComments(code, { python: resource === 'code_by_unifyapps_python' }).replace(CHAIN, ' .');
  const names = parameterRoots(inputs, fetchId);
  const assigned = new Set();
  const isRoot = text => pillReference(text, fetchId) || parameterReference(text, names) || wordReference(text, assigned);
  for (const statement of stripped.split(/[\n;]/u)) {
    for (const match of statement.matchAll(DISTINCT)) {
      const operand = operandOf(statement, match.index, match[0]);
      if (isRoot(operand) && !isCount(operand)) return true;
    }
    const assignment = ASSIGN.exec(statement);
    if (assignment) {
      const rest = statement.slice(assignment.index + assignment[0].length);
      if (isRoot(rest) && !isCount(rest)) assigned.add(assignment[1]);
    }
  }
  return false;
}

export function checkFetchAllForDistinct(workflow) {
  const byId = nodesById(workflow);
  const findings = [];
  const fetches = [...byId.values()].filter(node => res(node) === FETCH && runs(node)
    && (node.inputs || {}).numberOfRecordsToFetch !== 'SINGLE' && !hasFilter(node.inputs || {}));
  for (const node of byId.values()) {
    if (!CODE.has(res(node)) || !runs(node)) continue;
    const code = String((node.inputs || {}).code || '');
    const pills = [...stringsOf(node.inputs)].join(' ');
    const refs = fetches.map(fetch => fetch.id).filter(fetchId => pillReference(pills, fetchId)
      && uniquesFrom(code, fetchId, node.inputs || {}, res(node)));
    if (!refs.length) continue;
    findings.push(finding({
      rule: 'NLY_FETCH_ALL_FOR_DISTINCT', severity: 'medium', node,
      evidence: `uniques a field from ${refs[0]}, which fetches every record with no filter`,
      why: "Fetching every record only to take one field's unique values reads the whole collection on every run.",
      fix: 'use fetch distinct values (or one grouped query) instead of fetching every record and uniqing in code',
    }));
  }
  return findings;
}

export function checkBatchedCreateTimestamp(workflow) {
  const byId = nodesById(workflow);
  const scheduled = [...byId.values()].some(node => res(node) === SCHEDULE && node.type === 'START'
    && (node.trigger || {}).type === 'SCHEDULED');
  if (!scheduled) return [];
  const findings = [];
  for (const node of byId.values()) {
    if (res(node) !== FETCH || !runs(node)) continue;
    const inputs = node.inputs || {};
    if (inputs.numberOfRecordsToFetch === 'SINGLE' || hasFilter(inputs)) continue;
    findings.push(finding({
      rule: 'NLY_BATCHED_CREATE_TIMESTAMP', severity: 'medium', node,
      evidence: `scheduled run fetches ${inputs.object_type || 'records'} with no filter at all`,
      why: 'A recurring job that reads every record on each run does full work every time instead of only what changed.',
      fix: 'add a modified-time filter and batch about 5k records per run',
    }));
  }
  return findings;
}
