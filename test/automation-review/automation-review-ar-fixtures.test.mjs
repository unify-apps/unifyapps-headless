// Each rule has a failing and a passing fixture. The failing one fires that rule and no other.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as arRules from '../../skills/automation-review/scripts/ar-rules.mjs';
import { RULES } from '../../skills/automation-review/scripts/ar-common.mjs';
import { review } from '../../skills/automation-review/scripts/review.mjs';
import { findWorkflow } from '../../skills/automation-review/scripts/wf-review.mjs';
import { FIXTURES } from './review-test-builders.mjs';

const SEVERITY = {
  'AR-01': 'medium', 'AR-02': 'medium', 'AR-04a': 'low', 'AR-04b': 'low', 'AR-04d': 'medium', 'AR-04e': 'medium',
  'AR-04g': 'medium', 'AR-08': 'medium', 'AR-09': 'medium', 'AR-10': 'low',
  FP04_OBJECTS0_IN_LOOP: 'high', FP10_DUPLICATE_FETCH: 'medium', FP15_VERSION_KEY_HYGIENE: 'medium',
  NLY_FETCH_ALL_FOR_DISTINCT: 'medium', NLY_BATCHED_CREATE_TIMESTAMP: 'medium',
};
const FINDING_KEYS = ['checks', 'evidence', 'fix', 'node', 'overlaps', 'rule', 'severity', 'title', 'why'];

const fixture = ({ rule, kind }) => path.join(FIXTURES, rule, `${kind}.json`);

function reviewFixture({ rule, kind }) {
  const doc = JSON.parse(fs.readFileSync(fixture({ rule, kind }), 'utf8'));
  return arRules.review(findWorkflow(doc), { doc });
}

test('every rule has a fixture pair and a severity', () => {
  assert.deepEqual(Object.keys(RULES).sort(), Object.keys(SEVERITY).sort());
  assert.deepEqual(fs.readdirSync(FIXTURES).sort(), Object.keys(SEVERITY).sort());
});

test('a failing fixture fires only its own rule', () => {
  for (const [rule, severity] of Object.entries(SEVERITY)) {
    assert.deepEqual(reviewFixture({ rule, kind: 'fail' }).map(item => [item.rule, item.severity]), [[rule, severity]], rule);
  }
});

test('a passing fixture has no findings', () => {
  for (const rule of Object.keys(SEVERITY)) assert.deepEqual(reviewFixture({ rule, kind: 'pass' }), [], rule);
});

test('a rule never lists another rule of this skill as an overlap', () => {
  for (const [rule, entry] of Object.entries(RULES)) assert.deepEqual(entry.overlaps.filter(other => other in RULES), [], rule);
});

test('a finding carries the contract fields', () => {
  for (const rule of Object.keys(SEVERITY)) {
    const found = reviewFixture({ rule, kind: 'fail' });
    assert.equal(found.length, 1, rule);
    const [item] = found;
    assert.deepEqual(Object.keys(item).sort(), FINDING_KEYS, rule);
    assert.deepEqual(item.checks, RULES[rule].checks, rule);
    assert.deepEqual(item.overlaps, RULES[rule].overlaps, rule);
    assert.ok(item.evidence && item.why && item.fix, rule);
  }
});

test('whole automation findings have no node', () => {
  const [item] = reviewFixture({ rule: 'AR-01', kind: 'fail' });
  assert.equal(item.node, '');
  assert.equal(item.title, 'Order intake with 41 steps');
});

const rulesFound = ({ rule, kind }) => review(fixture({ rule, kind })).findings.map(item => item.rule);

test('through review.mjs a failing fixture yields only its own rule', () => {
  for (const rule of Object.keys(SEVERITY)) assert.deepEqual(rulesFound({ rule, kind: 'fail' }), [rule], rule);
});

test('through review.mjs a passing fixture yields nothing', () => {
  for (const rule of Object.keys(SEVERITY)) assert.deepEqual(rulesFound({ rule, kind: 'pass' }), [], rule);
});
