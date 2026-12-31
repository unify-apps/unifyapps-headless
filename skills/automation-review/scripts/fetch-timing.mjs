// Node timing reads for the most recent finished runs. `platform(method, path, body)` answers the parsed JSON
// body, or an object carrying `__error__` with the reason.
import * as runTiming from './run-timing.mjs';
import { gap } from './fetch-reads.mjs';

/** Timing of every finished run of the list, COMPLETED ones first, up to MAX_TIMED_RUNS. Each run is read inside its
 * own catch, so a failed or malformed answer is a gap and the other reads still run. */
export async function readTiming({ platform, runs, workflowId }) {
  const gaps = [];
  const timing = {};
  for (const row of runTiming.finishedRuns(runs)) {
    try {
      const read = await readRunTiming({ platform, runId: row.ID, workflowId });
      gaps.push(...read.gaps);
      if (read.data) timing[row.ID] = read.data;
    } catch (error) {
      gaps.push(gap({ read: `timing of run ${row.ID}`, reason: `${error?.name ?? 'Error'}: ${String(error?.message ?? error).slice(0, 300)}` }));
    }
  }
  return { data: timing, gaps };
}

export const RUN_COLUMNS = ['ID', 'WORKFLOW_ID', 'STATUS', 'START_TIME', 'END_TIME', 'EXECUTION_TIME', 'RUN_TIME_TYPE',
  'DEPLOYED_WORKFLOW_ID', 'ROOT_EXECUTION_INSTANCE_ID', 'OTEL_TRACE_ID', 'FAILED_NODES'];

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Why an answer failed, or null. A 200 can carry an errorCode instead of an HTTP error. */
export function problemOf(answer) {
  if (!isObject(answer)) return 'answer is not a JSON object';
  const problem = answer.__error__ || answer.errorCode;
  return problem ? String(problem) : null;
}

export async function readRunDetails({ platform, runId }) {
  for (const group of ['PLATFORM', 'TEST_WORKFLOW_EXECUTION']) {
    const answer = await platform('POST', '/api/aggregation', {
      entityType: 'WORKFLOW_EXECUTION', group,
      projections: RUN_COLUMNS.map(name => ({ name })),
      filter: { op: 'IN', field: 'ID', values: [runId] },
      page: { limit: 1, offset: 0 },
    });
    const problem = problemOf(answer);
    const objects = isObject(answer) ? answer.objects : null;
    if (problem) return { details: null, group: null, gaps: [gap({ read: `run details of run ${runId}`, reason: problem })] };
    if (Array.isArray(objects) && objects.length && isObject(objects[0]) && objects[0].columns) {
      return { details: objects[0].columns, group, gaps: [] };
    }
  }
  return { details: null, group: null, gaps: [gap({ read: `run details of run ${runId}`, reason: 'answer has no run row' })] };
}

export async function readNodeExecutions({ platform, run, store, workflowId }) {
  const label = `node timing of run ${run.ID}`;
  const answer = await platform('POST', '/api/workflow-runs/node-executions',
    runTiming.nodeExecutionsQuery(run, store, { workflowId }));
  const problem = problemOf(answer);
  if (problem) return { data: null, gaps: [gap({ read: label, reason: problem })] };
  const objects = isObject(answer) ? answer.objects : null;
  if (!Array.isArray(objects)) return { data: null, gaps: [gap({ read: label, reason: 'answer has no objects list' })] };
  const executions = new Map();
  for (const row of objects) {
    if (!isObject(row) || !isObject(row.columns)) continue;
    const nodeId = row.columns.CURRENT_NODE_ID;
    if (typeof nodeId !== 'string') continue;
    if (!executions.has(nodeId)) executions.set(nodeId, []);
    for (const projection of row.projections || []) {
      if (isObject(projection) && isObject(projection.columns)) executions.get(nodeId).push(projection.columns);
    }
  }
  return { data: executions, gaps: [] };
}

export async function readRunTiming({ platform, runId, workflowId }) {
  const { details, group, gaps } = await readRunDetails({ platform, runId });
  if (gaps.length) return { data: null, gaps };
  if (String(details.RUN_TIME_TYPE || '').startsWith('UNIT_TEST')) {
    return { data: null, gaps: [gap({ read: `timing of run ${runId}`, reason: 'unit-test runs carry no node timing' })] };
  }
  if (!details.OTEL_TRACE_ID) {
    return { data: null, gaps: [gap({ read: `timing of run ${runId}`, reason: 'run has no trace id' })] };
  }
  const store = runTiming.RUN_STORES.find(item => item.group === group);
  const read = await readNodeExecutions({ platform, run: details, store, workflowId });
  if (read.gaps.length) return { data: null, gaps: read.gaps };
  const nodeExecutions = [];
  for (const [nodeId, attempts] of read.data) {
    const latest = attempts.length
      ? attempts.reduce((best, attempt) => ((attempt.RETRY_COUNT || 0) > (best.RETRY_COUNT || 0)
        || ((attempt.RETRY_COUNT || 0) === (best.RETRY_COUNT || 0) && (attempt.ENTRY_TIME || 0) > (best.ENTRY_TIME || 0))
        ? attempt : best))
      : {};
    nodeExecutions.push({ nodeId, status: latest.STATUS ?? null, entryTime: latest.ENTRY_TIME ?? null,
      exitTime: latest.EXIT_TIME ?? null, executionTimeMs: latest.EXECUTION_TIME ?? null, retryCount: latest.RETRY_COUNT || 0 });
  }
  return { data: { runId, workflowId, status: details.STATUS ?? null,
    deployedWorkflowId: details.DEPLOYED_WORKFLOW_ID ?? null,
    startTime: details.START_TIME ?? null, endTime: details.END_TIME ?? null,
    executionTimeMs: details.EXECUTION_TIME ?? null, nodeExecutions,
    slowestNodes: runTiming.slowestNodes(nodeExecutions) }, gaps: [] };
}
