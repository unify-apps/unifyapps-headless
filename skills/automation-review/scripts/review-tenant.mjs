// Facts that only the tenant knows, read from the files fetch.mjs saved. They feed the judgement rules.

const RATE_LIMIT = /rate[\s_-]*limit/iu;

const isNumber = value => typeof value === 'number' && Number.isFinite(value);

/** Rounds half to even, so 2.5 is 2 and 3.5 is 4. */
function roundHalfEven(value) {
  const floor = Math.floor(value);
  const rest = value - floor;
  if (rest > 0.5) return floor + 1;
  if (rest < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

function tally(values) {
  const counts = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}

/** Counts and times over the runs fetch.mjs read. `total` is how many runs the tenant holds. */
export function runStats(runs) {
  const rows = runs.runs;
  const durations = rows.map(row => row.EXECUTION_TIME).filter(isNumber);
  return {
    read: rows.length, total: runs.total ?? null,
    byStatus: tally(rows.map(row => row.STATUS ?? 'UNKNOWN')),
    failedAt: tally(rows.flatMap(row => row.FAILED_NODES || [])),
    averageMs: durations.length ? roundHalfEven(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null,
    slowestMs: durations.length ? Math.max(...durations) : null,
  };
}

/** A policy of a rate-limit type, or one with the older rateLimitPolicy or quota field filled. */
const limitsRate = policy => Boolean(RATE_LIMIT.test(policy.type || '') || policy.rateLimitPolicy || policy.quota);

function apiFact(entry) {
  const policies = [...(entry.policies || []), ...(entry.groupPolicies || [])];
  const types = [...new Set(policies.filter(policy => policy.type).map(policy => policy.type))];
  return { name: entry.api.name ?? null, path: entry.api.path ?? null, policyTypes: types, hasRateLimit: policies.some(limitsRate) };
}

/** Per API that exposes the automation: its path, its policy types and whether any limits the rate. */
export const apiFacts = apis => apis.apis.map(apiFact);

/** `record` is one get_objects row read with parts ['indexes']: indexes[].fields[].field. */
function objectFact(record) {
  const indexes = (record.indexes || []).map(index => (index.fields || []).map(field => field.field));
  return { indexes, indexedFields: [...new Set(indexes.flat())] };
}

/** Per object, its custom indexes (each a list of fields) and the fields any of them covers. */
export function objectFacts(objects) {
  return Object.fromEntries(Object.entries(objects).map(([objectType, record]) => [objectType, objectFact(record)]));
}

function depth({ tree, automationId, onPath }) {
  const callees = (tree[automationId]?.calls || []).filter(callee => !onPath.has(callee));
  return Math.max(0, ...callees.map(callee => 1 + depth({ tree, automationId: callee, onPath: new Set([...onPath, callee]) })));
}

/** Calls in the longest chain from the root: 0 for an automation that calls nothing. A call back into
 * an automation already on the chain does not extend it. */
export const callTreeDepth = ({ tree, rootId }) => depth({ tree, automationId: rootId, onPath: new Set([rootId]) });

const hasKeys = value => value && Object.keys(value).length > 0;

/** The tenant block for the root's facts. A part is left out when its file was not fetched. */
export function tenantFacts({ files, rootId }) {
  const tree = files.manifest.tree;
  const parts = {
    runs: files.runs !== null && files.runs !== undefined ? runStats(files.runs) : null,
    apis: files.apis !== null && files.apis !== undefined ? apiFacts(files.apis) : null,
    objects: hasKeys(files.objects) ? objectFacts(files.objects) : null,
    callTreeDepth: hasKeys(tree) ? callTreeDepth({ tree, rootId }) : null,
  };
  return Object.fromEntries(Object.entries(parts).filter(([, part]) => part !== null));
}
