// The automation review's wf-lint.mjs: every rule fires on one input and stays quiet on a
// sibling, plus severities and the command line.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../../skills/automation-review/scripts/wf-lint.mjs';
import * as R from '../../skills/automation-review/scripts/wf-review.mjs';
import {
  HAS_MORE, TAUTOLOGY, assertFires, assertQuiet, fetchStep, groovy, inLoop, loop, node, pair, runMain, runOnFlow,
  severities, whileLoop, wf,
} from './wf-test-builders.mjs';

const UNDER_500 = pair('{{ n_fetch.outputs.count }}', 'LT', '500');

/** The member sits in a loop over fetched records, so the loop is data-driven. */
const hot = member => wf([fetchStep(), loop(), inLoop(member, { loopId: 'n_loop' })]);
/** The member sits in a loop over a code step's list, so the loop is not data-driven. */
const cold = member => wf([groovy('n_code'), loop('n_loop', { listSource: '{{ n_code.outputs.items }}' }), inLoop(member, { loopId: 'n_loop' })]);
const outside = member => wf([fetchStep(), loop(), member]);
const fetchPage = (limit, inputs = {}) => fetchStep('n_page', { page: { limit }, ...inputs });
const groovyCode = (code, { inside }) => (inside ? hot : outside)(groovy('n_g', code));
const exportRecords = inputs => wf([node('storage_by_unifyapps_export_records', { nodeId: 'n_x', inputs })]);
const runtime = name => wf([node('storage_by_unifyapps_export_records', { nodeId: 'n_x' }),
  node('callables_call_automation', { nodeId: 'n_c', inputs: { runtimeType: name } })]);
const createVars = outputSchema => wf([node('variable_by_unifyapps_create_variables', { nodeId: 'n_v', inputs: { outputSchema } })]);
const manyNodes = (count, settings) => wf(Array.from({ length: count }, (unused, index) => groovy(`n_${index}`)), { settings });
const query = text => node('analytics_by_unifyapps_execute_query', { nodeId: 'n_q', inputs: { query: text } });

const WRITE = node('storage_by_unifyapps_create_record', { nodeId: 'n_m' });
const READ = node('storage_by_unifyapps_get_record_by_id', { nodeId: 'n_m' });
const SUBFLOW = node('callables_call_automation', { nodeId: 'n_m' });
const HTTP = node('custom_http_endpoint_execute', { nodeId: 'n_m' });
const APPEND = node('excel_by_unifyapps_append_files', { nodeId: 'n_m' });
const SHEET = node('excel_by_unifyapps_write_list_to_sheet', { nodeId: 'n_m' });
const DOWNLOAD = node('storage_by_unifyapps_download_file', { nodeId: 'n_m' });
const LLM = node('openai_create_completion', { nodeId: 'n_m' });
const ADD_ITEM = node('variable_by_unifyapps_add_item_to_list', { nodeId: 'n_m' });

// rule -> [flow that fires it, sibling flow that differs by one field]
const RULE_PAIRS = {
  BATCH_NODE_TYPE: [wf([node('callables_call_automation_batch', { nodeId: 'n_b', type: 'ACTION' })]),
    wf([node('callables_call_automation_batch', { nodeId: 'n_b', type: 'CALL_WORKFLOW' })])],
  PER_RECORD_WRITE_IN_LOOP: [hot(WRITE), outside(WRITE)],
  N_PLUS_ONE_READ: [hot(READ), outside(READ)],
  SEQUENTIAL_SUBFLOW_IN_LOOP: [hot(SUBFLOW), outside(SUBFLOW)],
  HTTP_IN_LOOP: [hot(HTTP), outside(HTTP)],
  APPEND_IN_LOOP: [hot(APPEND), outside(APPEND)],
  EXCEL_WRITE_IN_LOOP: [hot(SHEET), outside(SHEET)],
  DOWNLOAD_IN_LOOP: [hot(DOWNLOAD), outside(DOWNLOAD)],
  LLM_IN_LOOP: [hot(LLM), outside(LLM)],
  DEEP_OFFSET_SQL_IN_LOOP: [hot(query('SELECT * FROM t LIMIT 10 OFFSET 20')), hot(query('SELECT * FROM t WHERE id > :last LIMIT 10'))],
  LOOP_WHILE_NO_CAP: [wf([whileLoop([HAS_MORE])]), wf([whileLoop([HAS_MORE, UNDER_500])])],
  FETCH_PAGE_TOO_BIG: [wf([fetchPage(50001)]), wf([fetchPage(50000)])],
  SMALL_PAGE_IN_LOOP: [hot(fetchPage(1999)), hot(fetchPage(2000))],
  FETCH_NO_PROJECTION: [hot(fetchPage(5000)), hot(fetchPage(5000, { fields: ['properties.id'] }))],
  EXPORT_FILETYPE_CASE: [exportRecords({ fileType: 'xlsx' }), exportRecords({ fileType: 'XLSX' })],
  EXPORT_FIELD_NAMES: [exportRecords({ fieldsToExport: ['name'] }), exportRecords({ fieldsToExport: ['properties_name'] })],
  CREATE_VARS_NO_SCHEMA: [createVars({}), createVars({ schema: { type: 'object' } })],
  GROOVY_IMPORT: [groovyCode('import java.util.Date\nreturn [d: 1]', { inside: false }), groovyCode('return [d: 1]', { inside: false })],
  GROOVY_LAZYMAP: [groovyCode('new JsonSlurper().parseText(x)', { inside: false }),
    groovyCode('new JsonSlurperClassic().parseText(x)', { inside: false })],
  GROOVY_STRING_CHURN: [groovyCode('while (i < n) { s.substring(i); i++ }', { inside: true }),
    groovyCode('while (i < n) { s.substring(i); i++ }', { inside: false })],
  ACCUMULATE_ROWS_IN_LOOP: [hot(ADD_ITEM), outside(ADD_ITEM)],
  HEAVY_WORK_IN_MEMORY: [runtime('IN_MEMORY'), runtime('DEFAULT')],
  NODE_LOGGING_ON_HOT: [wf([fetchStep(), loop()], { settings: { enableNodeLevelLogging: true } }),
    wf([fetchStep(), loop()], { settings: { enableNodeLevelLogging: false } })],
  VARIABLE_LOGGING_ON: [manyNodes(31, { enableVariableLogging: true }), manyNodes(30, { enableVariableLogging: true })],
};

// member, rule, severity in a data-driven loop, severity in a loop over a code step's list
const LOOP_SEVERITIES = [
  [WRITE, 'PER_RECORD_WRITE_IN_LOOP', 'HIGH', 'LOW'],
  [READ, 'N_PLUS_ONE_READ', 'HIGH', 'LOW'],
  [SUBFLOW, 'SEQUENTIAL_SUBFLOW_IN_LOOP', 'MEDIUM', 'LOW'],
  [HTTP, 'HTTP_IN_LOOP', 'MEDIUM', 'LOW'],
  [SHEET, 'EXCEL_WRITE_IN_LOOP', 'HIGH', 'MEDIUM'],
  [DOWNLOAD, 'DOWNLOAD_IN_LOOP', 'MEDIUM', 'LOW'],
  [LLM, 'LLM_IN_LOOP', 'HIGH', 'LOW'],
];

test('rules: the table covers every rule the linter can emit', () => {
  const source = fs.readFileSync(fileURLToPath(new URL('../../skills/automation-review/scripts/wf-lint.mjs', import.meta.url)), 'utf8');
  const emitted = new Set([...source.matchAll(/add\('([A-Z_]+)'/g)].map(match => match[1]));
  assert.deepEqual(new Set(Object.keys(RULE_PAIRS)), emitted);
});

test('rules: each rule fires on its input and is quiet on its sibling', () => {
  for (const [rule, [fires, quiet]] of Object.entries(RULE_PAIRS)) {
    assertFires(L, fires, rule);
    assertQuiet(L, quiet, rule);
  }
});

test('rules: loop findings are louder in a data-driven loop', () => {
  for (const [member, rule, hotSeverity, coldSeverity] of LOOP_SEVERITIES) {
    assert.deepEqual(severities(L, hot(member), rule), [hotSeverity], rule);
    assert.deepEqual(severities(L, cold(member), rule), [coldSeverity], rule);
  }
});

test('rules: call rules follow any enclosing single item data loop', () => {
  // A fixed-list for-each inside a paging while is not a data-driven single-item loop: HTTP stays LOW.
  const fixedInsidePaging = wf([
    fetchStep(), whileLoop([HAS_MORE], { nodeId: 'n_w' }),
    node('loop_for_each', { nodeId: 'n_loop', groupId: 'n_w@g@l', inputs: { listSource: '{{ n_x.outputs.fixed }}' } }),
    node('custom_http_endpoint_execute', { nodeId: 'n_m', groupId: 'n_loop@n_w@g@l@l' }),
  ]);
  assert.deepEqual(severities(L, fixedInsidePaging, 'HTTP_IN_LOOP'), ['LOW']);
  // A retry while inside a data-driven records for-each is sized by the loop's fetch limit.
  const retryInRecords = wf([
    fetchStep(), loop(), inLoop(whileLoop([HAS_MORE], { nodeId: 'n_w' }), { loopId: 'n_loop' }),
    node('custom_http_endpoint_execute', { nodeId: 'n_m', groupId: 'n_w@n_loop@g@l@l' }),
  ]);
  assert.deepEqual(severities(L, retryInRecords, 'HTTP_IN_LOOP'), ['MEDIUM']);
});

test('rules: call rules follow an inner loop over an enclosing data-driven loop', () => {
  const batchedThenInner = (member, { outer = null } = {}) => {
    const outerLoop = outer === null ? loop('n_loop', { repeatMode: 'BATCH' }) : outer;
    const inner = node('loop_for_each', { nodeId: 'n_inner', groupId: 'n_loop@g@l',
      inputs: { listSource: '{{ n_loop.outputs.items }}', captureIterations: false } });
    return wf([fetchStep(), groovy('n_code'), outerLoop, inner, { ...member, groupId: 'n_inner@n_loop@g@l@l' }]);
  };
  for (const [member, rule] of [[HTTP, 'HTTP_IN_LOOP'], [LLM, 'LLM_IN_LOOP'], [SUBFLOW, 'SEQUENTIAL_SUBFLOW_IN_LOOP']]) {
    const expected = rule === 'LLM_IN_LOOP' ? 'HIGH' : 'MEDIUM';
    assert.deepEqual(severities(L, batchedThenInner(member), rule), [expected], rule);
    // An inner loop over a list from a non-data outer loop stays cold.
    const codeOuter = loop('n_loop', { listSource: '{{ n_code.outputs.items }}' });
    assert.deepEqual(severities(L, batchedThenInner(member, { outer: codeOuter }), rule), ['LOW'], rule);
  }
  // A call directly in the BATCH loop keeps its lower severity.
  const direct = wf([fetchStep(), loop('n_loop', { repeatMode: 'BATCH' }), inLoop(HTTP, { loopId: 'n_loop' })]);
  assert.deepEqual(severities(L, direct, 'HTTP_IN_LOOP'), ['LOW']);
});

test('rules: call rules are medium in a paging loop or a batch loop', () => {
  const paging = member => wf([fetchStep(), whileLoop([HAS_MORE]), inLoop(member, { loopId: 'n_w' })]);
  const batchLoop = member => wf([fetchStep(), loop('n_loop', { repeatMode: 'BATCH' }), inLoop(member, { loopId: 'n_loop' })]);
  for (const [flow, rule, severity] of [[paging(SUBFLOW), 'SEQUENTIAL_SUBFLOW_IN_LOOP', 'MEDIUM'],
    [paging(HTTP), 'HTTP_IN_LOOP', 'LOW'], [paging(LLM), 'LLM_IN_LOOP', 'MEDIUM'],
    [batchLoop(HTTP), 'HTTP_IN_LOOP', 'LOW'], [batchLoop(SUBFLOW), 'SEQUENTIAL_SUBFLOW_IN_LOOP', 'MEDIUM'],
    [batchLoop(LLM), 'LLM_IN_LOOP', 'MEDIUM']]) {
    assert.deepEqual(severities(L, flow, rule), [severity], `${rule} ${severity}`);
  }
  assert.deepEqual(severities(L, hot(HTTP), 'HTTP_IN_LOOP'), ['MEDIUM']);
  assert.deepEqual(severities(L, hot(SUBFLOW), 'SEQUENTIAL_SUBFLOW_IN_LOOP'), ['MEDIUM']);
  assert.deepEqual(severities(L, hot(LLM), 'LLM_IN_LOOP'), ['HIGH']);
});

test('rules: call rules follow list size in a single item data loop', () => {
  const flowFor = (member, limit) => wf([fetchPage(limit), loop('n_loop', { listSource: '{{ n_page.outputs.records }}' }),
    inLoop(member, { loopId: 'n_loop' })]);
  for (const [member, rule] of [[SUBFLOW, 'SEQUENTIAL_SUBFLOW_IN_LOOP'], [HTTP, 'HTTP_IN_LOOP']]) {
    if (rule === 'SEQUENTIAL_SUBFLOW_IN_LOOP') {
      const asyncMember = { ...member, inputs: { ...member.inputs, synchronous: false } };
      assert.deepEqual(severities(L, flowFor(asyncMember, 100), rule), ['LOW'], rule);
    }
    assert.deepEqual(severities(L, flowFor(member, 200), rule), ['MEDIUM'], rule);
    assert.deepEqual(severities(L, flowFor(member, 201), rule), ['HIGH'], rule);
    const dynamic = node('storage_by_unifyapps_fetch_records', { nodeId: 'n_page',
      inputs: { object_type: 'orders', page: { limit: '{{ n_cfg.outputs.pageSize }}' } } });
    const dynamicFlow = wf([dynamic, loop('n_loop', { listSource: '{{ n_page.outputs.records }}' }), inLoop(member, { loopId: 'n_loop' })]);
    assert.deepEqual(severities(L, dynamicFlow, rule), ['HIGH'], rule);
    const missing = node('storage_by_unifyapps_fetch_records', { nodeId: 'n_page', inputs: { object_type: 'orders', page: {} } });
    const missingFlow = wf([missing, loop('n_loop', { listSource: '{{ n_page.outputs.records }}' }), inLoop(member, { loopId: 'n_loop' })]);
    assert.deepEqual(severities(L, missingFlow, rule), ['HIGH'], rule);
    const innerWhile = wf([fetchStep(), whileLoop([HAS_MORE], { nodeId: 'n_w' }),
      node('loop_for_each', { nodeId: 'n_loop', groupId: 'n_w@g@l', inputs: { listSource: '{{ n_fetch.outputs.records }}' } }),
      { ...member, groupId: 'n_loop@n_w@g@l@l' }]);
    assert.deepEqual(severities(L, innerWhile, rule), ['HIGH'], rule);
  }
});

test('rules: a fixed list loop does not raise a small fetch to high', () => {
  const fixed = '{{ n_code.outputs.items }}';
  const fetched = '{{ n_page.outputs.records }}';
  for (const [member, rule] of [[SUBFLOW, 'SEQUENTIAL_SUBFLOW_IN_LOOP'], [HTTP, 'HTTP_IN_LOOP']]) {
    for (const [outer, inner] of [[fetched, fixed], [fixed, fetched]]) {
      for (const [limit, severity] of [[50, 'MEDIUM'], [201, 'HIGH']]) {
        const flow = wf([fetchPage(limit), loop('n_loop', { listSource: outer }),
          node('loop_for_each', { nodeId: 'n_inner', groupId: 'n_loop@g@l', inputs: { listSource: inner } }),
          { ...member, groupId: 'n_inner@n_loop@g@l@l' }]);
        assert.deepEqual(severities(L, flow, rule), [severity], `${rule} ${limit}`);
      }
    }
  }
});

test('rules: a batch node type is an error', () => {
  const flow = wf([node('callables_call_automation_batch', { nodeId: 'n_b', type: 'ACTION' })]);
  assert.deepEqual(severities(L, flow, 'BATCH_NODE_TYPE'), ['ERROR']);
});

test('rules: an oversized page and a bad export are blocking', () => {
  assert.deepEqual(severities(L, wf([fetchPage(100000)]), 'FETCH_PAGE_TOO_BIG'), ['HIGH']);
  assert.deepEqual(severities(L, exportRecords({ fileType: 'xlsx' }), 'EXPORT_FILETYPE_CASE'), ['ERROR']);
  assert.deepEqual(severities(L, exportRecords({ fieldsToExport: ['name'] }), 'EXPORT_FIELD_NAMES'), ['HIGH']);
});

test('rules: a single record fetch and templated values are quiet', () => {
  assertQuiet(L, hot(fetchPage(100, { numberOfRecordsToFetch: 'SINGLE' })), 'SMALL_PAGE_IN_LOOP', 'FETCH_NO_PROJECTION');
  assertQuiet(L, exportRecords({ fileType: '{{ n_x.outputs.type }}' }), 'EXPORT_FILETYPE_CASE');
});

test('rules: node logging is quiet without a hot flow', () => {
  assertQuiet(L, wf([groovy('n_code')], { settings: { enableNodeLevelLogging: true } }), 'NODE_LOGGING_ON_HOT');
});

test('rules: a node with no inputs does not crash', () => {
  assert.deepEqual(L.lint({ nodes: [{ id: 'n', type: 'ACTION' }], edges: [], settings: {} }), []);
});

test('citations: loop citations use live check ids', () => {
  for (const [rule, checkId] of [['PER_RECORD_WRITE_IN_LOOP', 'CHECK_26'], ['ACCUMULATE_ROWS_IN_LOOP', 'CHECK_27'],
    ['LOOP_WHILE_NO_CAP', 'CHECK_10']]) {
    assert.ok(L.BPC[rule].startsWith(`${checkId} `), L.BPC[rule]);
  }
  assert.deepEqual(Object.values(L.BPC).filter(citation => citation.includes('CHECK_LOOP')), []);
});

test('citations: citations of checks that test something else are gone', () => {
  for (const rule of ['N_PLUS_ONE_READ', 'LLM_IN_LOOP', 'HEAVY_WORK_IN_MEMORY']) assert.ok(!Object.hasOwn(L.BPC, rule), rule);
});

test('while loops: LOOP_WHILE_NO_CAP and BP_WHILE_NO_CAP disagree on these inputs, so both stay', () => {
  const lowercaseBound = pair('{{ n_x.outputs.n }}', 'lt', '500');
  const rows = [['flag only', [HAS_MORE], true, true],
    ['numeric bound', [UNDER_500], false, false],
    ['tautology', [TAUTOLOGY], true, true],
    ['tautology with a numeric bound', [TAUTOLOGY, UNDER_500], false, true],
    ['lowercase operator', [lowercaseBound], true, false]];
  for (const [name, filters, lintFires, reviewFires] of rows) {
    const flow = wf([whileLoop(filters)]);
    assert.equal(L.lint(flow).some(found => found.rule === 'LOOP_WHILE_NO_CAP'), lintFires, name);
    assert.equal(R.lint(flow).some(found => found.rule === 'BP_WHILE_NO_CAP'), reviewFires, name);
  }
});

test('while loops: a tautology with no bound is louder in wf-review', () => {
  const flow = wf([whileLoop([TAUTOLOGY])]);
  assert.deepEqual(L.lint(flow).map(found => found.severity), ['LOW']);
  assert.deepEqual(R.lint(flow).map(found => found.severity), ['MEDIUM']);
});

const FLOW = hot(WRITE); // PER_RECORD_WRITE_IN_LOOP is HIGH here

test('command line: the json report lists the findings', () => {
  const [, , report] = runOnFlow(L, FLOW);
  assert.deepEqual(report.map(found => found.rule), ['PER_RECORD_WRITE_IN_LOOP']);
});

test('command line: filters narrow the report', () => {
  const flow = wf([fetchStep(), loop(), inLoop(WRITE, { loopId: 'n_loop' }),
    inLoop({ ...HTTP, inputs: { synchronous: false } }, { loopId: 'n_loop' })]);
  for (const [flags, expected] of [[[], ['PER_RECORD_WRITE_IN_LOOP', 'HTTP_IN_LOOP']],
    [['--rule', 'HTTP_IN_LOOP'], ['HTTP_IN_LOOP']],
    [['--min-severity', 'LOW'], ['PER_RECORD_WRITE_IN_LOOP', 'HTTP_IN_LOOP']],
    [['--min-severity', 'HIGH'], ['PER_RECORD_WRITE_IN_LOOP']]]) {
    const [, , report] = runOnFlow(L, flow, ...flags);
    assert.deepEqual(report.map(found => found.rule), expected, flags.join(' '));
  }
});

test('command line: the printed report names the check that overlaps', () => {
  const [, printed] = runOnFlow(L, FLOW);
  assert.ok(printed.includes('[BPC CHECK_26 storage op inside loop]'));
});

test('command line: flags for a repository layout are refused', () => {
  for (const flag of [['--all'], ['--root', 'x']]) {
    assert.throws(() => runMain(L, ...flag), error => error.exitCode === 2, flag.join(' '));
  }
});

test('command line: no files is an error', () => {
  assert.throws(() => runMain(L), error => error.exitCode === 2);
});
