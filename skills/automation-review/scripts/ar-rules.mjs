// The rules a script decides: one list of workflow checks and the repo-asset check. review-scripts.mjs calls review().
import { checkCopyPaste } from './ar-code-dupes.mjs';
import { checkCommentedOutCode, checkDebugPrints, checkNesting, checkSize, checkUncheckedInputs } from './ar-code-steps.mjs';
import { checkCallableInputs, checkEnvNames, checkFlowNesting, checkStepCount } from './ar-flow.mjs';
import { checkDuplicateFetch, checkObjects0InLoop, checkVersionKeys } from './ar-patterns.mjs';
import { checkBatchedCreateTimestamp, checkFetchAllForDistinct } from './ar-perf-patterns.mjs';

export const WORKFLOW_CHECKS = [
  checkStepCount, checkSize, checkDebugPrints, checkCommentedOutCode, checkCopyPaste, checkNesting,
  checkUncheckedInputs, checkFlowNesting, checkCallableInputs, checkEnvNames, checkObjects0InLoop,
  checkDuplicateFetch, checkFetchAllForDistinct, checkBatchedCreateTimestamp,
];

/** Findings from the rules a script can decide. `doc` is the whole file, for the repo-asset rule FP15. */
export function review(workflow, { doc = null } = {}) {
  return [...WORKFLOW_CHECKS.flatMap(check => check(workflow)), ...checkVersionKeys(doc)];
}
