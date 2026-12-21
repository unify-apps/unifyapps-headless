// What this review could not check, as plain sentences.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RULES } from './ar-common.mjs';
import * as wfLint from './wf-lint.mjs';
import * as wfReview from './wf-review.mjs';
import { citedChecks } from './review-scripts.mjs';

export const CATALOG = fileURLToPath(new URL('./bpc-checks.json', import.meta.url));

const checkNumber = checkId => Number(checkId.split('_')[1]);

export function readCatalog() {
  try {
    return JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read ${CATALOG}: ${error.message}`);
  }
}

/** In-product checks that run, model-judged ones included, and that no script rule cites, in numeric order. */
export function uncoveredChecks() {
  const catalog = readCatalog();
  const cited = new Set([
    ...[...Object.values(wfReview.BPC), ...Object.values(wfLint.BPC)].flatMap(text => citedChecks(text)),
    ...Object.values(RULES).flatMap(rule => rule.checks),
  ]);
  return Object.entries(catalog)
    .filter(([checkId, row]) => row.runBy !== 'never run' && !cited.has(checkId))
    .map(([checkId]) => checkId)
    .sort((a, b) => checkNumber(a) - checkNumber(b));
}

function sentence(gap) {
  const text = `${gap.read}: ${gap.reason}`;
  return text.slice(0, 1).toUpperCase() + text.slice(1);
}

/** `gaps` are the manifest's {read, reason} entries. Callees only get the script rules, never Get Score. */
export function notVerified({ gaps, hasProduct, hasScore, hasCallees }) {
  const lines = gaps.map(sentence);
  if (!hasProduct) {
    const checks = uncoveredChecks();
    const cause = hasScore ? "Get Score's failing checks were not read" : 'No Get Score result';
    lines.push(`${cause}, so ${checks.length} in-product checks that no script rule covers were not checked: ${checks.join(', ')}.`);
  }
  if (hasCallees) lines.push("The product's checks were not run on callees, only the script rules were.");
  return lines;
}
