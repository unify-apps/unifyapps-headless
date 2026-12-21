// Tags findings with their automation, merges the product's Get Score rows in and decides the verdict.
import { stepName } from './ar-common.mjs';

export const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

export function tag({ findings, automation }) {
  return findings.map(item => ({ ...item, automationId: automation.id, automationName: automation.name, reportedByGetScore: false }));
}

const worst = severities => severities.reduce((best, severity) => (SEVERITY_RANK[severity] < SEVERITY_RANK[best] ? severity : best));

/** A product row's severity word. A row with no rating, or one we do not know, still failed, so it stays at medium. */
function impact(row) {
  const word = String(row.checkImpact || '').toLowerCase();
  return Object.hasOwn(SEVERITY_RANK, word) ? word : 'medium';
}

/** A row that is not about a node lines up with a script finding that has no node. */
const rowNode = row => (row.impactedEntityType === 'node' ? row.impactedEntityId || '' : '');

const isSameFinding = ({ item, row }) => item.node === rowNode(row) && item.checks.includes(row.checkId);

const withProduct = ({ item, rows }) => ({ ...item, severity: worst([item.severity, ...rows.map(impact)]), reportedByGetScore: true });

/** The one finding that takes a product row: the most severe that cites it, then the first listed. */
function owner({ row, findings }) {
  let best = null;
  findings.forEach((item, index) => {
    if (!isSameFinding({ item, row })) return;
    if (best === null || SEVERITY_RANK[item.severity] < SEVERITY_RANK[findings[best].severity]) best = index;
  });
  return best;
}

function productFinding({ row, byId, automation }) {
  const node = byId.get(rowNode(row));
  return {
    rule: row.checkId, severity: impact(row), node: rowNode(row),
    title: node ? stepName(node) : row.impactedEntityName ?? '',
    evidence: row.checkTitle || row.checkId, why: row.checkDescription ?? '', fix: '',
    checks: [row.checkId], overlaps: [], source: 'get-score',
    automationId: automation.id, automationName: automation.name, reportedByGetScore: false,
  };
}

/** Root automation only. A row a script finding cites joins one such finding. Any other row becomes its own. */
export function mergeGetScore({ findings, rows, byId, automation }) {
  const kept = rows.filter(row => row.ignored !== true);
  const owners = kept.map(row => owner({ row, findings }));
  const merged = findings.map((item, index) => {
    const hits = kept.filter((row, at) => owners[at] === index);
    return hits.length ? withProduct({ item, rows: hits }) : item;
  });
  const alone = kept.filter((row, at) => owners[at] === null);
  return [...merged, ...alone.map(row => productFinding({ row, byId, automation }))];
}

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function sortFindings(findings) {
  return [...findings].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
    || compare(a.rule, b.rule) || compare(a.node, b.node));
}

export function counts(findings) {
  return Object.fromEntries(Object.keys(SEVERITY_RANK).map(severity => [severity, findings.filter(item => item.severity === severity).length]));
}

export function verdict(findings) {
  const present = new Set(findings.map(item => item.severity));
  if (present.has('critical') || present.has('high')) return 'BLOCK';
  if (present.has('medium')) return 'REVIEW';
  return present.size ? 'PASS-WITH-NOTES' : 'PASS';
}
