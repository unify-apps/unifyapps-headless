// Every path a performance fix links to exists in this repo and its section anchor is real; the rulebook and SKILL
// docs link to real files and list every performance rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as performance from '../../skills/automation-review/scripts/performance.mjs';
import { scriptFindings } from '../../skills/automation-review/scripts/review-scripts.mjs';
import * as wfb from './wf-test-builders.mjs';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const REFERENCES = path.join(REPO, 'skills/automation-review/references');
const LINK = /(?:skills|scripts|loops|agents)\/[\w./-]+(?:#[\w-]+)?/gu;
const ANCHOR = /^#{1,6}\s+(.*)$/u;
const MARKDOWN_LINK = /\[[^\]]+\]\(([^)]+)\)/gu;

function anchors(file) {
  const found = new Set();
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const match = ANCHOR.exec(line.trim());
    if (match) found.add(performance.headingAnchor(match[1]));
  }
  return found;
}

function checkRef(ref) {
  const [file, , anchor] = ref.split('#');
  const full = path.join(REPO, file);
  assert.ok(fs.existsSync(full), `missing linked path: ${ref}`);
  if (anchor && fs.statSync(full).isFile()) assert.ok(anchors(full).has(anchor), `missing anchor #${anchor} in ${file}`);
}

const repoLinks = text => text.match(LINK) ?? [];

function markdownRefs(file) {
  const base = path.dirname(file);
  const refs = [];
  for (const match of fs.readFileSync(file, 'utf8').matchAll(MARKDOWN_LINK)) {
    const target = match[1];
    if (target.includes('://')) continue;
    const full = path.normalize(path.join(base, target));
    assert.ok(fs.existsSync(full), `broken relative link ${target} in ${file}`);
    refs.push(path.relative(REPO, full).split(path.sep).join('/'));
  }
  return refs;
}

function performanceSection() {
  const text = fs.readFileSync(path.join(REFERENCES, 'rulebook.md'), 'utf8');
  return text.slice(text.indexOf('## Performance'), text.indexOf('## Rules a reader judges'));
}

function performanceFlows() {
  const loop = wfb.loop();
  const fetch = wfb.fetchStep();
  const member = (resource, nodeId = 'n_m', inputs = {}) => wfb.node(resource, { nodeId, inputs });
  const members = [
    member('storage_by_unifyapps_create_record'), member('storage_by_unifyapps_get_record_by_id'),
    member('callables_call_automation'), member('custom_http_endpoint_execute'),
    member('excel_by_unifyapps_append_files'), member('excel_by_unifyapps_write_list_to_sheet'),
    member('storage_by_unifyapps_download_file'), member('openai_create_completion'),
    member('variable_by_unifyapps_add_item_to_list'),
    member('analytics_by_unifyapps_execute_query', 'n_q', { query: 'SELECT * FROM t LIMIT 10 OFFSET 20' }),
    wfb.fetchStep('n_page', { page: { limit: 1999 } }),
    wfb.fetchStep('n_page', { page: { limit: 5000 } }),
  ];
  return [...members.map(item => wfb.wf([fetch, loop, wfb.inLoop(item, { loopId: 'n_loop' })])),
    wfb.wf([fetch, loop]),
    wfb.wf([fetch, wfb.loop('n_loop', { batchSize: 1001 })]),
    wfb.wf([member('callables_call_automation_batch', 'n_b', { type: 'CALL_WORKFLOW',
      automationId: '6a0000000000000000000009', parametersList: { source: '{{ n_x.outputs.items }}' } }
    )].map(item => ({ ...item, type: 'CALL_WORKFLOW' })))];
}

test('performance links: every performance fix string links existing paths and anchors', () => {
  for (const flow of performanceFlows()) {
    const findings = scriptFindings({ workflow: flow, doc: flow, bundle: {} });
    for (const item of findings) {
      if (!performance.isPerformance(item.rule)) continue;
      const links = repoLinks(item.fix);
      assert.ok(links.length, `${item.rule} fix has no link: ${item.fix}`);
      for (const ref of links) checkRef(ref);
    }
  }
});

test('performance links: every performance rule has links in the registry', () => {
  for (const [rule, refs] of Object.entries(performance.FIX_REFS)) {
    assert.ok(refs.length, rule);
    for (const ref of refs) checkRef(ref);
  }
});

test('performance links: each emitted performance fix carries its registered links', () => {
  let checked = 0;
  for (const flow of performanceFlows()) {
    for (const item of scriptFindings({ workflow: flow, doc: flow, bundle: {} })) {
      if (!performance.isPerformance(item.rule)) continue;
      checked += 1;
      for (const ref of performance.FIX_REFS[item.rule]) assert.ok(item.fix.includes(ref), `${item.rule}: ${item.fix}`);
    }
  }
  assert.ok(checked > 0);
});

test('performance links: every relative markdown link in the skill docs resolves', () => {
  const docs = ['rulebook.md', 'coverage.md'].map(name => path.join(REFERENCES, name))
    .concat(path.join(REPO, 'skills/automation-review/SKILL.md'));
  for (const file of docs) {
    const refs = markdownRefs(file);
    if (path.basename(file) !== 'coverage.md') assert.ok(refs.length, file);
  }
});

test('performance links: every link in the performance section exists', () => {
  const links = repoLinks(performanceSection().replace(/outside reference:[^|;]*/gu, ''));
  assert.ok(links.length);
  for (const ref of links) checkRef(ref);
});

test('performance links: rulebook performance rows carry a fix link', () => {
  for (const line of performanceSection().split('\n')) {
    if (!line.startsWith('| ') || line.startsWith('| Id ') || [...line].every(char => '|-: '.includes(char))) continue;
    assert.ok(LINK.test(line) || line.includes('outside reference:'), line);
    LINK.lastIndex = 0;
  }
});

test('performance links: every rule id in the performance tables is in the registry', () => {
  const section = performanceSection();
  const rules = new Set();
  for (const line of section.split('\n')) {
    if (!line.startsWith('| ')) continue;
    rules.add(line.replace(/^\|/u, '').split('|')[0].trim());
  }
  rules.delete('Id');
  for (const rule of [...rules].sort()) assert.ok(performance.isPerformance(rule), rule);
});

test('performance links: every script performance rule is documented in the performance section', () => {
  const section = performanceSection();
  const documented = new Set();
  for (const line of section.split('\n')) {
    if (!line.startsWith('| ')) continue;
    documented.add(line.replace(/^\|/u, '').split('|')[0].trim());
  }
  for (const rule of ['PER_RECORD_WRITE_IN_LOOP', 'N_PLUS_ONE_READ', 'SEQUENTIAL_SUBFLOW_IN_LOOP', 'LLM_IN_LOOP',
    'HTTP_IN_LOOP', 'SMALL_PAGE_IN_LOOP', 'FETCH_NO_PROJECTION', 'BP_BATCH_TOO_BIG',
    'BP_BATCH_CALL_UNBOUNDED', 'NLY_FETCH_ALL_FOR_DISTINCT', 'NLY_BATCHED_CREATE_TIMESTAMP']) {
    assert.ok(documented.has(rule), rule);
  }
});
