// Runs the three script linters on one automation and returns their findings in one shape.
import * as arRules from './ar-rules.mjs';
import * as wfLint from './wf-lint.mjs';
import * as wfReview from './wf-review.mjs';
import { nodesById, stepName } from './ar-common.mjs';

export const SEVERITY = { ERROR: 'critical', HIGH: 'high', MEDIUM: 'medium', LOW: 'low', INFO: 'low' };
const CHECK_ID = /CHECK_\d+/gu;
const LEADING_CHECKS = /^(?:CHECK_\d+[\s,/+&]*)+/u;

/** The in-product check ids a BPC entry opens with. Ids later in the sentence are not citations. */
export function citedChecks(text) {
  const leading = LEADING_CHECKS.exec(text);
  return leading ? leading[0].match(CHECK_ID) ?? [] : [];
}

/** wf-review marks a whole-automation finding with node null and wf-lint with '-'. */
function linterFinding({ raw, bpc, source, byId }) {
  const nodeId = raw.node !== null && raw.node !== undefined && raw.node !== '-' ? raw.node : '';
  const node = byId.get(nodeId);
  return {
    rule: raw.rule, severity: SEVERITY[raw.severity], node: nodeId,
    title: node ? stepName(node) : '',
    evidence: raw.message, why: '', fix: raw.fix,
    checks: citedChecks(bpc[raw.rule] ?? ''), overlaps: [], source,
  };
}

/** wf-lint's LOOP_WHILE_NO_CAP and wf-review's BP_WHILE_NO_CAP test nearly the same thing.
 * When both fire on one node, keep the second and name the first in its overlaps. */
export function mergeWhilePair(findings) {
  const nodesOf = rule => new Set(findings.filter(item => item.rule === rule).map(item => item.node));
  const capped = nodesOf('LOOP_WHILE_NO_CAP');
  const doubled = new Set([...nodesOf('BP_WHILE_NO_CAP')].filter(node => capped.has(node)));
  const kept = findings.filter(item => !(item.rule === 'LOOP_WHILE_NO_CAP' && doubled.has(item.node)));
  return kept.map(item => (item.rule === 'BP_WHILE_NO_CAP' && doubled.has(item.node)
    ? { ...item, overlaps: [...item.overlaps, 'LOOP_WHILE_NO_CAP'] } : item));
}

/** `bundle` maps each automation id of this review to a Set of its resource names, so wf-review can say what a child does. */
export function scriptFindings({ workflow, doc, bundle }) {
  const byId = nodesById(workflow);
  const findings = [
    ...wfReview.lint(workflow, bundle).map(raw => linterFinding({ raw, bpc: wfReview.BPC, source: 'wf_review', byId })),
    ...wfLint.lint(workflow).map(raw => linterFinding({ raw, bpc: wfLint.BPC, source: 'wf_lint', byId })),
    ...arRules.review(workflow, { doc }).map(item => ({ ...item, source: 'automation-review' })),
  ];
  return mergeWhilePair(findings);
}
