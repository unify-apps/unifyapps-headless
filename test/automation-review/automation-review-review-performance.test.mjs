// The Performance block in the report and the performance flag on findings.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as review from '../../skills/automation-review/scripts/review.mjs';
import * as report from '../../skills/automation-review/scripts/review-report.mjs';
import { scriptFindings } from '../../skills/automation-review/scripts/review-scripts.mjs';
import { AUTOMATION, ROOT_ID, cleanFlow, tempDir, writeFile } from './review-test-builders.mjs';
import { fetchStep, inLoop, loop, node, trigger, wf } from './wf-test-builders.mjs';

function perfFlow() {
  const write = node('storage_by_unifyapps_create_record', { nodeId: 'n_write' });
  return wf([trigger(), fetchStep(), loop(), inLoop(write, { loopId: 'n_loop' })]);
}

function item(changes = {}) {
  return { rule: 'N_PLUS_ONE_READ', severity: 'high', node: 'n_read', title: 'Read one',
    evidence: 'storage read per iteration of loop n_loop', why: '', fix: '',
    checks: [], overlaps: [], reportedByGetScore: false, performance: true,
    automationId: ROOT_ID, automationName: 'Root flow', ...changes };
}

test('performance block: a line has rule, node and evidence', () => {
  assert.equal(report.performanceLine(item()),
    '[high] N_PLUS_ONE_READ | n_read "Read one" | storage read per iteration of loop n_loop');
});

test('performance block: only performance rules enter the block', () => {
  const result = { automation: { ...AUTOMATION, callees: [] }, counts: { critical: 0, high: 1, medium: 1, low: 0 },
    verdict: 'BLOCK', getScore: null, facts: {}, needsRead: [], notVerified: [],
    findings: [item(), item({ rule: 'AR-04a', severity: 'low', node: 'n_c' })] };
  const text = report.render(result);
  assert.ok(text.includes('\n\nPerformance\n[high] N_PLUS_ONE_READ | n_read "Read one" |'), text);
  assert.ok(!text.split('Performance\n')[1].includes('AR-04a |'));
});

test('performance block: a static review marks performance findings and translates wf-lint severity', t => {
  const flow = perfFlow();
  const findings = scriptFindings({ workflow: flow, doc: flow, bundle: {} });
  const result = review.review(writeFile({ directory: tempDir(t), flow }));
  const byRule = Object.fromEntries(result.findings.map(found => [found.rule, found]));
  assert.equal(byRule.PER_RECORD_WRITE_IN_LOOP.severity, 'high');
  assert.equal(byRule.PER_RECORD_WRITE_IN_LOOP.performance, true);
  assert.ok(!('measured' in byRule.PER_RECORD_WRITE_IN_LOOP));
  assert.ok(findings.some(found => found.rule === 'PER_RECORD_WRITE_IN_LOOP'));
  assert.ok(report.render(result).includes('Performance\n'));
});

test('performance block: a clean review has no performance block', t => {
  const result = review.review(writeFile({ directory: tempDir(t), flow: cleanFlow() }));
  assert.ok(!report.render(result).includes('Performance\n'));
});
