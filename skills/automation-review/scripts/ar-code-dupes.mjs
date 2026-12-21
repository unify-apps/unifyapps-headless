// AR-04d: the same run of code lines is pasted more than once, in one script or across code steps.
import { runningCodeSteps } from './ar-code-steps.mjs';
import { finding, stepName } from './ar-common.mjs';
import { codeLines } from './ar-script.mjs';

export const WINDOW = 6;
const CLOSERS_ONLY = /^[\s{}()[\];,]*$/;

/** [first copy, second copy, length] for every maximal run of WINDOW or more repeated lines.
 * A copy is [step index, index in that step's lines]. Closer-only lines such as `}` are dropped first,
 * otherwise any two blocks that end the same way would match. */
function repeatedRuns(steps) {
  const lines = steps.map(([, , rows]) => codeLines(rows).filter(([, text]) => !CLOSERS_ONLY.test(text)));
  const seen = new Map();
  lines.forEach((stepLines, stepIndex) => {
    for (let start = 0; start < stepLines.length - WINDOW + 1; start += 1) {
      const key = JSON.stringify(stepLines.slice(start, start + WINDOW).map(([, text]) => text));
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push([stepIndex, start]);
    }
  });
  const pairs = [];
  for (const copies of seen.values()) {
    const first = copies[0];
    for (const other of copies.slice(1)) {
      if (other[0] !== first[0] || other[1] - first[1] >= WINDOW) pairs.push([first, other]);
    }
  }
  const sortKey = ([first, second]) => [first[0], second[0], second[1] - first[1], first[1]];
  pairs.sort((a, b) => {
    const left = sortKey(a);
    const right = sortKey(b);
    for (let index = 0; index < left.length; index += 1) if (left[index] !== right[index]) return left[index] - right[index];
    return 0;
  });
  const merged = [];
  for (const [first, second] of pairs) {
    const last = merged.at(-1);
    const continues = last && last[0][0] === first[0] && last[1][0] === second[0]
      && last[1][1] - last[0][1] === second[1] - first[1] && last[0][1] + last[2] - WINDOW + 1 === first[1];
    if (continues) last[2] += 1;
    else merged.push([first, second, WINDOW]);
  }
  return [lines, merged];
}

function place({ steps, lines, stepIndex, start, length }) {
  const node = steps[stepIndex][0];
  const firstLine = lines[stepIndex][start][0];
  const lastLine = lines[stepIndex][start + length - 1][0];
  return `"${stepName(node)}" (${node.id ?? 'None'}) lines ${firstLine}-${lastLine}`;
}

export function checkCopyPaste(workflow) {
  const steps = runningCodeSteps(workflow);
  const [lines, runsFound] = repeatedRuns(steps);
  const laterCopies = new Map();
  for (const [first, second, length] of runsFound) {
    const key = JSON.stringify([first, length]);
    if (!laterCopies.has(key)) laterCopies.set(key, { first, length, others: [] });
    laterCopies.get(key).others.push(second);
  }
  const findings = [];
  for (const { first, length, others } of laterCopies.values()) {
    const places = [first, ...others].map(([stepIndex, start]) => place({ steps, lines, stepIndex, start, length }));
    const shown = places.slice(0, 3).join(', ') + (places.length > 3 ? ` and ${places.length - 3} more` : '');
    findings.push(finding({
      rule: 'AR-04d', severity: 'medium', node: steps[first[0]][0],
      evidence: `${length} code lines repeat ${places.length} times: ${shown}`,
      why: 'A pasted block has to be fixed in every copy, and the copies drift apart over time.',
      fix: 'Move the repeated block into one function, or one shared code step, and call it from each place.',
    }));
  }
  return findings;
}
