// Slowest nodes from the saved run timing, and the performance flag on findings.
import { isPerformance } from './performance.mjs';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function newest(timing) {
  const records = Object.values(timing || {}).filter(record => isObject(record) && record.nodeExecutions?.length);
  if (!records.length) return null;
  const completed = records.filter(record => record.status === 'COMPLETED');
  const pool = completed.length ? completed : records;
  const when = record => record.endTime || record.startTime || 0;
  return pool.reduce((best, record) => (when(record) > when(best) ? record : best));
}

/** {runId, slowestNodes, differsFromDraft} from the newest COMPLETED run with timing (else the newest finished one),
 * or null. Steps inside a loop are marked lastPassOnly; differsFromDraft is set when the run executed another
 * deployed definition than the draft's, or, for a non-standard automation, when the draft version differs from the
 * deployed workflow version. */
export function measure(timing, { loopNodes = [], currentDeployedId = null, draftVersion = null,
  deployedWorkflowVersion = null, standard = false } = {}) {
  const record = newest(timing);
  if (record === null) return null;
  const runId = record.runId;
  const loops = new Set(loopNodes || []);
  const slowest = (record.slowestNodes || []).map(node => ({ runId, ...node,
    ...(loops.has(node.nodeId) ? { lastPassOnly: true } : {}) }));
  const result = { runId, slowestNodes: slowest };
  const ran = record.deployedWorkflowId;
  const versionDiffers = !standard && draftVersion !== null && draftVersion !== undefined
    && deployedWorkflowVersion !== null && deployedWorkflowVersion !== undefined && draftVersion !== deployedWorkflowVersion;
  if ((ran && currentDeployedId && ran !== currentDeployedId) || versionDiffers) result.differsFromDraft = true;
  return result;
}

/** Tag each finding as a performance finding or not; measured timing is not claimed. */
export function mark(findings) {
  return findings.map(item => ({ ...item, performance: isPerformance(item.rule) }));
}
