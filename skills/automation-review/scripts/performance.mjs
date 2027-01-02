// The performance axis: which rule ids count as performance findings, and the owning skill section each fix points to.

const LOOPING = 'skills/performance/SKILL.md#looping';
const FETCHING = 'skills/performance/SKILL.md#data-fetching';
const SHAPE = 'skills/automation-performance/SKILL.md#2-shape-the-work';
const CHEAP_READ = 'skills/automation-performance/SKILL.md#3-make-each-read-cheap';

export const FIX_REFS = {
  PER_RECORD_WRITE_IN_LOOP: [LOOPING, SHAPE],
  N_PLUS_ONE_READ: [LOOPING, SHAPE],
  SEQUENTIAL_SUBFLOW_IN_LOOP: [LOOPING, SHAPE],
  LLM_IN_LOOP: [LOOPING],
  HTTP_IN_LOOP: [LOOPING],
  SMALL_PAGE_IN_LOOP: [FETCHING, CHEAP_READ],
  FETCH_NO_PROJECTION: [FETCHING, CHEAP_READ],
  APPEND_IN_LOOP: [LOOPING],
  EXCEL_WRITE_IN_LOOP: [LOOPING],
  DOWNLOAD_IN_LOOP: [LOOPING],
  DEEP_OFFSET_SQL_IN_LOOP: [FETCHING],
  ACCUMULATE_ROWS_IN_LOOP: [LOOPING],
  BP_BATCH_TOO_BIG: [LOOPING, SHAPE],
  BP_BATCH_CALL_UNBOUNDED: [LOOPING, SHAPE],
  'AUT-04': [LOOPING],
  'AUT-15a': [FETCHING],
  'AUT-15c': [FETCHING, CHEAP_READ],
  'aord-5.06': [LOOPING],
  'aord-5.07': [LOOPING],
  'aord-5.08': [LOOPING, SHAPE],
  'aord-5.09': [LOOPING],
  PM_BATCH_CHILD_MEMORY: [LOOPING, SHAPE],
  NLY_INCONSISTENT_PAGING: [FETCHING],
  NLY_FETCH_UPDATE_APPEND: [LOOPING],
  NLY_FETCH_ALL_FOR_DISTINCT: [FETCHING, CHEAP_READ],
  NLY_PER_RECORD_UPDATE_SAME_VALUE: [LOOPING, SHAPE],
  NLY_BATCHED_CREATE_TIMESTAMP: [FETCHING, CHEAP_READ],
  NLY_WRAPPER_SINGLE_RECORD: [LOOPING],
  NLY_LARGE_SOURCE_FILES: [FETCHING, CHEAP_READ],
  NLY_MIXED_RUNTIME_WAITING: [LOOPING, SHAPE],
};

export function isPerformance(rule) {
  return Object.hasOwn(FIX_REFS, rule);
}

export function withRefs(rule, sentence) {
  const refs = FIX_REFS[rule];
  return !refs || !refs.length ? sentence : `${sentence} — see ${refs.join(', ')}`;
}

/** The heading's anchor the way GitHub makes it: lower-case words and hyphens, punctuation dropped. */
export function headingAnchor(heading) {
  return heading.trim().toLowerCase().replace(/[^\w\s-]/gu, '').replace(/\s+/gu, '-');
}
