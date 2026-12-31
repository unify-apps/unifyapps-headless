// Boundary cases for the NLY_* performance script rules: NLY_FETCH_ALL_FOR_DISTINCT and NLY_BATCHED_CREATE_TIMESTAMP.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../skills/automation-review/scripts/ar-perf-patterns.mjs';
import { fetchStep, groovy, node, trigger, wf } from './wf-test-builders.mjs';

const scheduled = (inputs = {}) => node('schedule_default', { nodeId: 'n_start', type: 'START', trigger: { type: 'SCHEDULED' },
  inputs: { cron: 'INTERVAL', frequency: 'DAYS', interval: 1, ...inputs } });
const codeStep = (code, parameters = {}) => node('code_by_unifyapps_groovy', { nodeId: 'n_g', inputs: { code, parameters } });
const rules = found => found.map(item => item.rule);

test('fetch all for distinct: an unfiltered fetch into a unique code step fires', () => {
  const flow = wf([trigger(), fetchStep(), groovy('n_g', 'return [r: {{ n_fetch.outputs.objects }}.collect { it.x }.unique()]')]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a filtered fetch or a single record fetch is quiet', () => {
  const code = groovy('n_g', 'return [r: {{ n_fetch.outputs.objects }}.unique()]');
  const filtered = wf([trigger(), fetchStep('n_fetch', { searchField: { fields: [{ field: 'mTm', operator: 'GT', value: '1' }] } }), code]);
  const single = wf([trigger(), fetchStep('n_fetch', { numberOfRecordsToFetch: 'SINGLE' }), code]);
  assert.deepEqual(P.checkFetchAllForDistinct(filtered), []);
  assert.deepEqual(P.checkFetchAllForDistinct(single), []);
});

test('fetch all for distinct: code that does not take unique values is quiet', () => {
  const flow = wf([trigger(), fetchStep(), groovy('n_g', 'return [r: {{ n_fetch.outputs.objects }}.size()]')]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: map set is not taking unique values', () => {
  const flow = wf([trigger(), fetchStep(), groovy('n_g', "def m = new Map(); m.set('a', {{ n_fetch.outputs.objects }}.size()); return m")]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: a set of other values or in a comment is not taking unique values', () => {
  const other = wf([trigger(), fetchStep(), groovy('n_g', 'def ids = new Set(input.ids)\nreturn [r: {{ n_fetch.outputs.objects }}.size()]')]);
  const comment = wf([trigger(), fetchStep(), groovy('n_g', '// new Set(rows.region)\nreturn [r: {{ n_fetch.outputs.objects }}.size()]')]);
  assert.deepEqual(P.checkFetchAllForDistinct(other), []);
  assert.deepEqual(P.checkFetchAllForDistinct(comment), []);
});

test('fetch all for distinct: fetched records passed into a set fire but a set of their size does not', () => {
  const inside = wf([trigger(), fetchStep(), groovy('n_g', 'def regs = new Set({{ n_fetch.outputs.objects }}.collect { it.properties.region })\nreturn [r: regs]')]);
  const derived = wf([trigger(), fetchStep(), groovy('n_g', 'def rows = {{ n_fetch.outputs.objects }}\nreturn [r: rows.unique()]')]);
  const sizeOnly = wf([trigger(), fetchStep(), groovy('n_g', 'def regs = new Set()\n{{ n_fetch.outputs.objects }}.each { regs.add(1) }\nreturn [r: regs]')]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(inside)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(derived)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  assert.deepEqual(P.checkFetchAllForDistinct(sizeOnly), []);
});

test('fetch all for distinct: records passed in parameters and read by name fire', () => {
  const viaInput = codeStep('return [r: input.rows.collect { it.region }.unique()]', { rows: '{{ n_fetch.outputs.objects }}' });
  const bare = codeStep('return [r: rows.unique()]', { rows: '{{ n_fetch.outputs.objects }}' });
  for (const step of [viaInput, bare]) {
    const flow = wf([trigger(), fetchStep(), step]);
    assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  }
});

test('fetch all for distinct: a chain split over lines fires', () => {
  const code = 'def regs = {{ n_fetch.outputs.objects }}\n    .collect { it.region }\n    .unique()\nreturn [r: regs]';
  const flow = wf([trigger(), fetchStep(), groovy('n_g', code)]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a local derived in one step and unified in the next fires', () => {
  const fromPill = groovy('n_g', 'def regs = {{ n_fetch.outputs.objects }}.collect { it.region }\nreturn [r: regs.unique()]');
  const fromParam = codeStep('def regs = input.rows.collect { it.region }\nreturn [r: regs.unique()]', { rows: '{{ n_fetch.outputs.objects }}' });
  for (const step of [fromPill, fromParam]) {
    const flow = wf([trigger(), fetchStep(), step]);
    assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  }
});

test('fetch all for distinct: parameters read without unifying are quiet', () => {
  const unrelated = codeStep('def ids = new Set(input.ids)\nreturn [r: input.rows.size()]', { rows: '{{ n_fetch.outputs.objects }}', ids: '1,2,3' });
  const comment = codeStep('// new Set(input.rows.region)\nreturn [r: input.rows.size()]', { rows: '{{ n_fetch.outputs.objects }}' });
  const mapSet = codeStep("def m = new Map(); m.set('a', input.rows.size()); return m", { rows: '{{ n_fetch.outputs.objects }}' });
  for (const step of [unrelated, comment, mapSet]) {
    const flow = wf([trigger(), fetchStep(), step]);
    assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
  }
});

test('fetch all for distinct: a count of the records beside a unique of another list is quiet', () => {
  const step = codeStep('return [n: input.rows.size(), ids: input.ids.unique()]', { rows: '{{ n_fetch.outputs.objects }}', ids: '1,2,3' });
  const flow = wf([trigger(), fetchStep(), step]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: a saved count of the records beside a unique of another list is quiet', () => {
  const step = codeStep('def n = input.rows.size()\nreturn [n: n, ids: input.ids.unique()]', { rows: '{{ n_fetch.outputs.objects }}', ids: '1,2,3' });
  const flow = wf([trigger(), fetchStep(), step]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: a unique after a closure with elvis fires', () => {
  const flow = wf([trigger(), fetchStep(), codeStep("return rows.collect { it.region ?: '' }.unique()", { rows: '{{ n_fetch.outputs.objects }}' })]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a unique after an elvis with a list literal fires', () => {
  const flow = wf([trigger(), fetchStep(), codeStep('return (rows ?: []).collect { it.region }.unique()', { rows: '{{ n_fetch.outputs.objects }}' })]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a unique after a map literal in a closure fires', () => {
  const flow = wf([trigger(), fetchStep(), codeStep('return rows.collect { [a: it.x, b: it.y] }.unique()', { rows: '{{ n_fetch.outputs.objects }}' })]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a unique of another list after a count in a map literal is quiet', () => {
  const flow = wf([trigger(), fetchStep(), codeStep('return [n: rows.size(), ids: ids.unique()]', { rows: '{{ n_fetch.outputs.objects }}', ids: '1,2,3' })]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: a unique of another list after a count in a call is quiet', () => {
  const flow = wf([trigger(), fetchStep(), codeStep('return build(rows.size(), ids.unique())', { rows: '{{ n_fetch.outputs.objects }}', ids: '1,2,3' })]);
  assert.deepEqual(P.checkFetchAllForDistinct(flow), []);
});

test('fetch all for distinct: a hash in a python string does not hide the unique call', () => {
  const py = node('code_by_unifyapps_python', { nodeId: 'n_py',
    inputs: { code: "tag = '#'\nreturn [r: set(rows)]", parameters: { rows: '{{ n_fetch.outputs.objects }}' } } });
  const flow = wf([trigger(), fetchStep(), py]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a hash in a groovy string is not stripped as a comment', () => {
  const flow = wf([trigger(), fetchStep(), groovy('n_g', "def tag = '#x'\nreturn [r: {{ n_fetch.outputs.objects }}.unique()]")]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: floor division in a python step is not a comment', () => {
  const py = node('code_by_unifyapps_python', { nodeId: 'n_py',
    inputs: { code: 'half = len(rows) // 2; return [r: set(rows)]', parameters: { rows: '{{ n_fetch.outputs.objects }}' } } });
  const flow = wf([trigger(), fetchStep(), py]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
});

test('fetch all for distinct: a set of fetched records in javascript and python fires', () => {
  const js = node('code_by_unifyapps_javascript', { nodeId: 'n_js',
    inputs: { code: 'return [r: new Set(rows.map(r => r.region))]', parameters: { rows: '{{ n_fetch.outputs.objects }}' } } });
  const py = node('code_by_unifyapps_python', { nodeId: 'n_py',
    inputs: { code: "return [r: set(r['region'] for r in rows)]", parameters: { rows: '{{ n_fetch.outputs.objects }}' } } });
  for (const step of [js, py]) {
    const flow = wf([trigger(), fetchStep(), step]);
    assert.deepEqual(rules(P.checkFetchAllForDistinct(flow)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  }
});

test('fetch all for distinct: a fetch id or parameter name with regex metacharacters is matched literally', () => {
  const fetchId = 'n.fetch+1';
  const metacharFetch = wf([trigger(), fetchStep(fetchId), groovy('n_g', `return [r: {{ ${fetchId}.outputs.objects }}.unique()]`)]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(metacharFetch)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  const hyphenFetch = wf([trigger(), fetchStep('fetch-orders'), groovy('n_g', 'return [r: {{ fetch-orders.outputs.objects }}.unique()]')]);
  assert.deepEqual(rules(P.checkFetchAllForDistinct(hyphenFetch)), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  const otherFetch = wf([trigger(), fetchStep('n_fetch'), groovy('n_g', "return [r: {{ nXfetch.outputs.objects }}.unique()]")]);
  assert.deepEqual(P.checkFetchAllForDistinct(otherFetch), []);
  const parameter = 'rows+1';
  const step = codeStep(`return [r: input['${parameter}'].unique()]`, { [parameter]: '{{ n_fetch.outputs.objects }}' });
  assert.deepEqual(rules(P.checkFetchAllForDistinct(wf([trigger(), fetchStep(), step]))), ['NLY_FETCH_ALL_FOR_DISTINCT']);
  const literal = codeStep("return [r: input['rowsX1'].unique()]", { [parameter]: '{{ n_fetch.outputs.objects }}' });
  assert.deepEqual(P.checkFetchAllForDistinct(wf([trigger(), fetchStep(), literal])), []);
});

test('batched create timestamp: a scheduled unfiltered fetch fires', () => {
  const flow = wf([scheduled(), fetchStep()]);
  assert.deepEqual(rules(P.checkBatchedCreateTimestamp(flow)), ['NLY_BATCHED_CREATE_TIMESTAMP']);
});

test('batched create timestamp: a sort, projection or time-named page does not hide an unfiltered fetch', () => {
  const sortedOnly = wf([scheduled(), fetchStep('n_fetch', { sorts: [{ field: 'cTm', order: 'DESC' }] })]);
  const projected = wf([scheduled(), fetchStep('n_fetch', { fields: ['createdAt'] })]);
  const paged = wf([scheduled(), fetchStep('n_fetch', { page: { limit: 500, lastOffset: '{{ n_start.outputs.lastOffset }}' } })]);
  for (const flow of [sortedOnly, projected, paged]) {
    assert.deepEqual(rules(P.checkBatchedCreateTimestamp(flow)), ['NLY_BATCHED_CREATE_TIMESTAMP']);
  }
});

test('batched create timestamp: any filter or an unscheduled trigger is quiet', () => {
  const timeFiltered = wf([scheduled(), fetchStep('n_fetch', { searchField: { fields: [{ field: 'mTm', operator: 'GT', value: '{{ n_start.outputs.value }}' }] } })]);
  const statusFilter = wf([scheduled(), fetchStep('n_fetch', { searchField: { fields: [{ field: 'status', operator: 'EQUAL', value: 'PENDING' }] } })]);
  const operatorOnly = wf([scheduled(), fetchStep('n_fetch', { searchField: { operator: 'AND' } })]);
  const unscheduled = wf([trigger(), fetchStep()]);
  for (const flow of [timeFiltered, statusFilter, unscheduled]) {
    assert.deepEqual(P.checkBatchedCreateTimestamp(flow), []);
  }
  assert.deepEqual(rules(P.checkBatchedCreateTimestamp(operatorOnly)), ['NLY_BATCHED_CREATE_TIMESTAMP']);
});
