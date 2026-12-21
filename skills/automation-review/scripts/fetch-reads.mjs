// The tenant reads behind fetch.mjs. Each read takes the calls it needs and answers { data, gaps }.
// A gap is a { read, reason } pair for something the review could not see.
//   definition(id)        GET /api/workflow-definition/<id>, the saved automation as JSON. No tool answers it.
//   call(server, tool, args)   one UnifyApps Headless tool, through the same bridge Claude's tools use.

export const MAX_RUNS = 50;
export const MAX_APIS = 20;
export const MAX_OBJECTS = 25;

export const gap = ({ read, reason }) => ({ read, reason });

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** A tool's answer, without the { success, response } wrapper some tools put around it. */
export function unwrap(answer) {
  if (isObject(answer) && answer.success === false) throw new Error(String(answer.error?.message ?? answer.error ?? answer.message ?? 'the tool answered success: false'));
  return isObject(answer) && isObject(answer.response) ? answer.response : answer;
}

const reasonOf = error => String(error?.message ?? error).slice(0, 300);

export async function readDefinition({ definition, automationId, label }) {
  try {
    const answer = await definition(automationId);
    const problem = !isObject(answer) ? 'answer is not a JSON object'
      : answer.errorCode ? String(answer.errorCode)
        : Array.isArray(answer.nodes) ? null : 'answer has no nodes list';
    return problem ? { data: null, gaps: [gap({ read: label, reason: problem })] } : { data: answer, gaps: [] };
  } catch (error) {
    return { data: null, gaps: [gap({ read: label, reason: reasonOf(error) })] };
  }
}

/** A number, or a numeric string; null for anything else. */
export function asScore(value) {
  if (typeof value === 'boolean' || !['number', 'string'].includes(typeof value)) return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** The product's Best Practice Check: the score and the failing checks, from get_workflow_best_practice_report. */
export async function bestPractice({ call, automationId }) {
  const gaps = [];
  let answer;
  try {
    answer = unwrap(await call('automation-code', 'get_workflow_best_practice_report', { workflowIds: [automationId] }));
  } catch (error) {
    return { data: null, gaps: [gap({ read: 'best practice check', reason: reasonOf(error) })] };
  }
  const entry = (answer?.workflows || []).find(row => row?.workflowId === automationId);
  if (!entry) return { data: null, gaps: [gap({ read: 'best practice check', reason: 'no score for this automation (not scored, or not found)' })] };
  const overall = asScore(entry.score);
  const score = overall === null ? null : {
    overallScore: overall, checksPassed: entry.passedChecks ?? null, totalChecks: entry.totalChecks ?? null,
    categories: entry.categories ?? null, version: entry.version ?? null,
  };
  if (score === null) gaps.push(gap({ read: 'best practice score', reason: 'answer has no score number' }));
  let issues = null;
  if (Array.isArray(entry.failing)) {
    issues = entry.failing.filter(row => isObject(row) && typeof row.checkId === 'string');
    if (issues.length < entry.failing.length) {
      gaps.push(gap({ read: 'best practice issues', reason: `${entry.failing.length - issues.length} of ${entry.failing.length} rows have no checkId and were left out` }));
    }
  } else gaps.push(gap({ read: 'best practice issues', reason: 'answer has no failing list' }));
  return { data: { score, issues }, gaps };
}

/** The latest runs, newest first, the way the builder's Runs tab lists them. */
export async function readRuns({ call, automationId }) {
  try {
    const answer = unwrap(await call('automation-code', 'list_workflow_runs', { workflowId: automationId, runType: 'workflow', limit: MAX_RUNS }));
    const rows = Array.isArray(answer?.runs) ? answer.runs : Array.isArray(answer?.rows) ? answer.rows : null;
    if (!rows) return { data: null, gaps: [gap({ read: 'runs', reason: 'answer has no runs list' })] };
    const runs = rows.map(row => ({
      ID: row.ID ?? row.runId ?? null, WORKFLOW_ID: row.WORKFLOW_ID ?? automationId, STATUS: row.STATUS ?? row.status ?? null,
      START_TIME: row.START_TIME ?? row.startTime ?? null, END_TIME: row.END_TIME ?? row.endTime ?? null,
      EXECUTION_TIME: row.EXECUTION_TIME ?? row.executionTimeMs ?? null, RUN_TIME_TYPE: row.RUN_TIME_TYPE ?? row.runTimeType ?? null,
      DEPLOYED_WORKFLOW_ID: row.DEPLOYED_WORKFLOW_ID ?? row.deployedWorkflowId ?? null,
      FAILED_NODES: row.FAILED_NODES ?? row.failedNodeIds ?? null,
    }));
    return { data: { total: answer.total ?? null, runs }, gaps: [] };
  } catch (error) {
    return { data: null, gaps: [gap({ read: 'runs', reason: reasonOf(error) })] };
  }
}

/** The APIs that run the automation, each with its API Group and the policies on both. */
export async function readApis({ call, host, automationId }) {
  let listed;
  try {
    listed = unwrap(await call('api-gateway', 'list_apis', { host, automationId, limit: MAX_APIS }));
  } catch (error) {
    return { data: null, gaps: [gap({ read: 'APIs', reason: reasonOf(error) })] };
  }
  const rows = Array.isArray(listed?.apis) ? listed.apis : [];
  const gaps = [];
  const apis = [];
  const groups = new Map();
  for (const row of rows) {
    let api;
    try {
      api = unwrap(await call('api-gateway', 'get_api', { host, apiId: row.apiId }));
    } catch (error) {
      gaps.push(gap({ read: `API ${row.apiId}`, reason: reasonOf(error) }));
      continue;
    }
    const groupId = api.groupId ?? row.groupId;
    if (groupId && !groups.has(groupId)) {
      try {
        const { apis: _list, accessProfiles: _profiles, ...group } = unwrap(await call('api-gateway', 'get_api_group', { host, groupId }));
        groups.set(groupId, group);
      } catch (error) {
        groups.set(groupId, null);
        gaps.push(gap({ read: `API group ${groupId}`, reason: reasonOf(error) }));
      }
    }
    const group = groupId ? groups.get(groupId) : null;
    const { policies, contract: _contract, ...record } = api;
    apis.push({ api: { id: api.apiId, ...record }, group, policies: policies || [], groupPolicies: group?.policies || [] });
  }
  if (typeof listed?.total === 'number' && listed.total > rows.length) {
    gaps.push(gap({ read: 'APIs', reason: `${rows.length} of ${listed.total} APIs read` }));
  }
  return { data: { total: listed?.total ?? rows.length, apis }, gaps };
}

/** Each object's custom indexes, from one get_objects read. */
export async function readObjects({ call, host, objectTypes }) {
  if (!objectTypes.length) return { data: {}, gaps: [] };
  try {
    const answer = unwrap(await call('object', 'get_objects', { host, objectIds: objectTypes, parts: ['indexes'] }));
    const found = Object.fromEntries((answer?.objects || []).filter(row => row?.id).map(row => [row.id, row]));
    const gaps = objectTypes.filter(objectType => !found[objectType])
      .map(objectType => gap({ read: `object ${objectType}`, reason: 'not found on the tenant, or not visible to this sign-in' }));
    return { data: found, gaps };
  } catch (error) {
    return { data: {}, gaps: objectTypes.map(objectType => gap({ read: `object ${objectType}`, reason: reasonOf(error) })) };
  }
}
