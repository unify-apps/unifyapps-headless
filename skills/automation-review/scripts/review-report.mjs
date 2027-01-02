// The text report: the verdict first, then findings, steps that need a read and what was not verified.
import { isPerformance } from './performance.mjs';
import { SEVERITY_RANK } from './review-merge.mjs';

/** One line per finding, so a multi-line message cannot break the report. */
const flat = text => String(text).split(/\s+/u).filter(Boolean).join(' ');

function where(item) {
  const parts = [item.node, item.title ? `"${item.title}"` : ''];
  return parts.filter(Boolean).join(' ') || '-';
}

function otherIds(item) {
  const ids = [...item.checks, ...item.overlaps].filter(other => other !== item.rule);
  return [...new Set(ids), ...(item.reportedByGetScore ? ['also reported by Get Score'] : [])];
}

export function findingLine(item) {
  const others = otherIds(item);
  const head = `[${item.severity}] ${item.rule}${others.length ? ` (${others.join(', ')})` : ''}`;
  const parts = [head, where(item), flat(item.evidence)];
  for (const label of ['why', 'fix']) if (item[label]) parts.push(`${label}: ${flat(item[label])}`);
  return parts.join(' | ');
}

export const hintLine = entry => [entry.rule, where(entry), flat(entry.hint)].join(' | ');

/** The root's lines, then one titled block for each callee that has any. */
function blocks({ items, automation, line }) {
  const root = items.filter(item => item.automationId === automation.id).map(line);
  const calleeLines = automation.callees
    .filter(callee => items.some(item => item.automationId === callee.id))
    .flatMap(callee => ['', `In callee ${callee.name} (${callee.id})`,
      ...items.filter(item => item.automationId === callee.id).map(line)]);
  return [root, calleeLines];
}

function header(automation) {
  const draft = automation.version !== null && automation.version !== undefined ? `, draft v${automation.version}` : '';
  const host = automation.host ? `, ${automation.host}` : '';
  return `${automation.name} (${automation.id})${draft}${host}`;
}

function scoreLine(score) {
  if (!score) return [];
  const passed = score.checksPassed;
  const total = score.totalChecks;
  const known = value => value !== null && value !== undefined;
  const tally = known(passed) && known(total) ? ` (${passed} of ${total} checks passed)` : '';
  return [`Get Score: ${score.overallScore}${tally}`];
}

/** Run history is the one piece of evidence that shows what really happens, so it sits under the score. */
function runsLine(runs) {
  if (!runs || !runs.read) return [];
  const statuses = Object.entries(runs.byStatus).map(([status, count]) => `${count} ${status}`).join(', ');
  const failed = Object.entries(runs.failedAt).map(([node, count]) => `${count} at ${node}`).join(', ');
  return [`Recent runs: ${runs.read} read of ${runs.total}: ${statuses}${failed ? ` (failed ${failed})` : ''}`];
}

export function performanceLine(item) {
  return [`[${item.severity}] ${item.rule}`, where(item), flat(item.evidence)].join(' | ');
}

function slowestLine(node) {
  const passOnly = node.lastPassOnly ? ', last pass only' : '';
  return `slowest: ${node.nodeId} ${node.totalTimeMs} ms (run ${node.runId}${passOnly})`;
}

export function render(result) {
  const { automation, counts } = result;
  const summary = Object.keys(SEVERITY_RANK).map(severity => `${counts[severity]} ${severity}`).join(', ');
  const lines = [`VERDICT: ${result.verdict}  (${summary})`, header(automation),
    ...scoreLine(result.getScore),
    ...runsLine(result.facts[automation.id]?.tenant?.runs), '', 'Findings'];
  const [root, calleeLines] = blocks({ items: result.findings, automation, line: findingLine });
  lines.push(...(root.length ? root : ['none']), ...calleeLines);
  const [perfRoot, perfCallees] = blocks({ items: result.findings.filter(item => isPerformance(item.rule)),
    automation, line: performanceLine });
  const measured = result.performance || {};
  const slowest = (measured.slowestNodes || []).map(slowestLine);
  const differs = Boolean(measured.differsFromDraft);
  if (perfRoot.length || perfCallees.length || slowest.length || differs) {
    lines.push('', 'Performance', ...(perfRoot.length ? perfRoot : ['none']), ...perfCallees, ...slowest);
    if (differs) lines.push(`note: run ${measured.runId} ran a different deployed version than the draft under review`);
  }
  const [hintRoot, hintCallees] = blocks({ items: result.needsRead, automation, line: hintLine });
  if (hintRoot.length || hintCallees.length) lines.push('', 'Needs a read', ...hintRoot, ...hintCallees);
  if (result.notVerified.length) lines.push('', 'Not verified', ...result.notVerified.map(text => `- ${text}`));
  return lines.join('\n');
}
