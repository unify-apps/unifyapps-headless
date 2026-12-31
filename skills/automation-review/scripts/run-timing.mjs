// Node timing of a finished run, shaped like the product's run details reader.
// The node-execution store keeps one row per node per run (last iteration only).

export const TERMINAL_RUN_STATUSES = new Set(['CANCELLED', 'FAILED', 'COMPLETED', 'COMPLETED_WITH_FAILURE']);
export const LOOKUP_GRACE_MS = 10_000;
export const MAX_TIMED_RUNS = 3;
export const SLOWEST_NODES = 5;
export const RUN_STORES = [{ group: 'PLATFORM' }, { group: 'TEST_WORKFLOW_EXECUTION' }];

export function graceTimeFilter(run, { now = Date.now() } = {}) {
  const start = run.START_TIME;
  const end = run.END_TIME;
  if (!start && !end) return null;
  if (start && end && end < start) return null;
  return { since: (start || now) - LOOKUP_GRACE_MS, until: (end || now) + LOOKUP_GRACE_MS };
}

/** Finished runs to read timing for, up to MAX_TIMED_RUNS: COMPLETED ones first, then the other terminal ones. */
export function finishedRuns(runs) {
  const rows = runs?.runs || [];
  const finished = rows.filter(row => TERMINAL_RUN_STATUSES.has(row.STATUS) && row.ID);
  const completed = finished.filter(row => row.STATUS === 'COMPLETED');
  const others = finished.filter(row => row.STATUS !== 'COMPLETED');
  return [...completed, ...others].slice(0, MAX_TIMED_RUNS);
}

export function nodeExecutionsQuery(run, store, { workflowId, now = Date.now() } = {}) {
  const rootId = run.ROOT_EXECUTION_INSTANCE_ID || run.ID;
  const maxByEntry = { aggregationFunction: 'MAX_BY', additional: { AGGREGATE_BY: 'ENTRY_TIME' } };
  const inner = [
    { name: 'CURRENT_NODE_ID', aggregationFunction: 'GROUP' },
    { name: 'ENTRY_TIME', aggregationFunction: 'MAX' },
    ...['EXIT_TIME', 'STATUS', 'ROOT_EXECUTION_INSTANCE_ID', 'PARENT_EXECUTION_INSTANCE_ID',
      'EXECUTION_INSTANCE_ID', 'SKIPPED'].map(name => ({ name, ...maxByEntry })),
    { name: 'EXECUTION_TIME', aggregationFunction: 'GROUP' },
    ...['CACHE_HIT', 'RETRY_COUNT', 'DEBUGGED'].map(name => ({ name, ...maxByEntry })),
  ];
  const values = [
    { op: 'IN', field: 'DEPLOYED_WORKFLOW', values: [run.DEPLOYED_WORKFLOW_ID] },
    { op: 'OR', values: [
      { op: 'IN', field: 'EXECUTION_INSTANCE_ID', values: [run.ID] },
      { op: 'AND', values: [
        { op: 'MISSING', field: 'TRIGGER_INSTANCE_ID', values: ['true'] },
        { op: 'IN', field: 'ROOT_EXECUTION_INSTANCE_ID', values: [rootId] },
        { op: 'IN', field: 'CONCURRENT_EXECUTION', values: ['true'] },
      ] },
      { op: 'IN', field: 'TRIGGER_INSTANCE_ID', values: [run.ID] },
    ] },
  ];
  const query = { entityType: 'WORKFLOW_NODE_EXECUTION', group: store.group,
    projections: [{ name: 'CURRENT_NODE_ID', projections: inner }],
    filter: { op: 'AND', values }, page: { limit: 999, offset: 0 } };
  const timeFilter = graceTimeFilter(run, { now });
  if (timeFilter) query.timeFilter = timeFilter;
  return { aggregationQuery: query,
    executedWorkflowDefinitionRequest: { deployedWorkflowId: run.DEPLOYED_WORKFLOW_ID, test: true, workflowId },
    traceId: run.OTEL_TRACE_ID };
}

const timeOf = (entry) => {
  const value = entry.executionTimeMs;
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
};

export function slowestNodes(nodeExecutions) {
  const ranked = nodeExecutions.filter(entry => timeOf(entry) > 0).sort((a, b) => timeOf(b) - timeOf(a));
  return ranked.slice(0, SLOWEST_NODES).map(entry => ({ nodeId: entry.nodeId, totalTimeMs: timeOf(entry) }));
}
