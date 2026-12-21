// Rules about the script inside one code step: AR-02, AR-04a, AR-04b, AR-04e and AR-04g.
import { finding, isObject, runs } from './ar-common.mjs';
import { codeLines, languageOf, maxNesting, scan, squeeze, strip } from './ar-script.mjs';

export const MEDIUM_LINES = 150;
export const MAX_NESTING = 3;

const DEBUG_PRINT = {
  groovy: /(?<![\w.])println\b|(?<![\w.])print\s*\(|\bSystem\.(?:out|err)\.print/,
  javascript: /\bconsole\.(?:log|debug)\s*\(/,
  python: /(?<![\w.])print\s*\(/,
};
const GROOVY_TYPES = 'String|int|long|double|boolean|Map|List|Set|Object|BigDecimal|Date|Integer|Long';
const DECLARED = `(?:def|var|let|const|final|static|val|${GROOVY_TYPES})\\s+`;
const ASSIGNMENT = new RegExp(`^${DECLARED}[A-Za-z_][\\w.]*(?:\\[[^\\]]*\\])*\\s*(?:[-+*/%]|\\?\\?|\\|\\|)?=(?!=)\\s*\\S`);
// Without `def` or a type, `a = b` also reads as prose, so the right side must look like code.
const BARE_ASSIGNMENT = /^[A-Za-z_][\w.]*(?:\[[^\]]*\])*\s*(?:[-+*/%]|\?\?|\|\|)?=(?!=)\s*[^\n]*[(\[{"'.+\-*/%?:;<>\d]/;
const TWO_WORDS = /\b\w+ \w+\b/;
const CALL_ARGS = '\\((?:[^()]|\\([^()]*\\))*\\)';
const CALL = new RegExp(`^[A-Za-z_][\\w.]*(?:\\[[^\\]]*\\])*${CALL_ARGS}(?:\\.[A-Za-z_]\\w*(?:${CALL_ARGS})?)*;?$`);
const CONTROL = new RegExp(
  '^(?:\\}\\s*)?(?:else\\s+if|if|for|foreach|while|switch|catch)\\s*\\(.*\\)\\s*\\{?$'
  + '|^(?:\\}\\s*)?(?:else|try|finally|do)\\s*\\{$|^\\}\\s*(?:else|catch|finally)\\b.*\\{$',
);
const PYTHON_HEAD = new RegExp(
  '^(?:if|elif|while|for|def|class|except|with)\\b.*[()=<>\\[\\]].*:$|^(?:else|try|finally):$'
  + '|^for \\w+ in [\\w.()\\[\\]]+:$',
);
const KEYWORD_STATEMENT = /^(?:return|throw|raise|yield)\b.*[;)\]]$/;
const QUOTED = /"[^"]*"|'[^']*'|`[^`]*`/g;
const SENTENCE = /\b[A-Za-z]{2,}(?: [A-Za-z']+){2,}/;
const CODE_WORDS = /\b(?:return|throw|new|def|static|final|private|public|else|import|var|let|const|as|in|instanceof)\b/g;
const CODE_STATEMENT = /^(?:break|continue|return|throw|import)\b|^(?:if|for|while)\b.*\)\s*\S|^[A-Za-z_][\w.]*\s*[-+*/]?=/;

const escape = text => text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');

/** [node, language, rows] for every code step that holds a script. */
export function codeSteps(workflow) {
  const steps = [];
  for (const node of workflow.nodes || []) {
    const code = (node.inputs || {}).code;
    const language = languageOf(node);
    if (language && typeof code === 'string') steps.push([node, language, scan({ code, language })]);
  }
  return steps;
}

export function runningCodeSteps(workflow) {
  return codeSteps(workflow).filter(([node]) => runs(node));
}

export function checkSize(workflow) {
  const findings = [];
  for (const [node, , rows] of runningCodeSteps(workflow)) {
    const count = codeLines(rows).length;
    if (count <= MEDIUM_LINES) continue;
    findings.push(finding({
      rule: 'AR-02', severity: 'medium', node,
      evidence: `script has ${count} code lines (blank and comment lines not counted)`,
      why: 'A long script usually holds more than one job, which makes the step hard to read, test and change.',
      fix: 'Decide which part of the script is its own job and move it into a separate code step.',
    }));
  }
  return findings;
}

export function checkDebugPrints(workflow) {
  const findings = [];
  for (const [node, language, rows] of runningCodeSteps(workflow)) {
    const hits = [];
    rows.forEach((row, index) => { if (DEBUG_PRINT[language].test(row.masked)) hits.push(index + 1); });
    if (!hits.length) continue;
    const first = squeeze(rows[hits[0] - 1].text);
    findings.push(finding({
      rule: 'AR-04a', severity: 'low', node,
      evidence: `${hits.length} debug print line(s), first at line ${hits[0]}: ${first}`
        + ((node.inputs || {}).captureStdOutput === true ? ' (Capture Stdout is on, so the prints reach the step output)' : ''),
      why: 'A print left in from debugging writes to the run log on every run.',
      fix: 'Delete the debug prints, and keep a message only if the run log needs it.',
    }));
  }
  return findings;
}

/** True when a comment's text reads as a line of code and not as a sentence. */
export function looksLikeCode(text) {
  const words = text.replace(QUOTED, '""').replace(CODE_WORDS, ' ');
  if (SENTENCE.test(words)) return false;
  if ([CONTROL, ASSIGNMENT, CALL, PYTHON_HEAD, KEYWORD_STATEMENT].some(pattern => pattern.test(text))) return true;
  if (BARE_ASSIGNMENT.test(text) && !TWO_WORDS.test(words)) return true;
  if (text.endsWith('{')) return text.includes('(');
  return text.endsWith(';') && CODE_STATEMENT.test(text);
}

const lstripChars = (text, chars) => { let start = 0; while (start < text.length && chars.includes(text[start])) start += 1; return text.slice(start); };

export function checkCommentedOutCode(workflow) {
  const findings = [];
  for (const [node, , rows] of runningCodeSteps(workflow)) {
    const hits = [];
    rows.forEach((row, index) => {
      const text = strip(lstripChars(strip(row.comment), '*# '));
      if (!strip(row.text) && text && looksLikeCode(text)) hits.push([index + 1, text]);
    });
    if (!hits.length) continue;
    findings.push(finding({
      rule: 'AR-04b', severity: 'low', node,
      evidence: `${hits.length} comment line(s) hold code, first at line ${hits[0][0]}: ${hits[0][1]}`,
      why: 'Commented-out code hides what the step really does, and it goes stale.',
      fix: 'Delete the commented-out code. The version history keeps it.',
    }));
  }
  return findings;
}

export function checkNesting(workflow) {
  const findings = [];
  for (const [node, language, rows] of runningCodeSteps(workflow)) {
    const [depth, line] = maxNesting({ rows, language });
    if (depth <= MAX_NESTING) continue;
    findings.push(finding({
      rule: 'AR-04e', severity: 'medium', node,
      evidence: `control flow nests ${depth} levels deep, first reached at line ${line}`,
      why: 'Deeply nested if, loop and try blocks are hard to read and easy to break.',
      fix: 'Flatten the nesting with early returns, or move the inner block into its own function.',
    }));
  }
  return findings;
}

export function inputSchema(node) {
  const schema = (node.inputs || {}).input;
  return isObject(schema) ? schema : {};
}

const keysOf = value => (isObject(value) ? Object.keys(value) : []);

/** Every input name of a code step: the schema keys CHECK_42 reads, plus the keys it is called with. */
export function inputNames(node) {
  const parameters = (node.inputs || {}).parameters;
  return [...new Set([...keysOf(inputSchema(node).properties), ...keysOf(parameters)])].sort();
}

export function optionalInputs(node) {
  const required = inputSchema(node).required;
  const listed = Array.isArray(required) ? required : [];
  return inputNames(node).filter(name => !listed.includes(name));
}

/** True when the script defines its own `name` (a local, a parameter, a loop variable or a reassignment). */
export function isRedeclared({ name, text }) {
  const quoted = escape(name);
  const patterns = [
    `\\b(?:def|var|let|const|final|${GROOVY_TYPES})\\s+${quoted}\\b`,
    `\\b(?:def|function)\\s+\\w*\\s*\\([^)]*\\b${quoted}\\b[^)]*\\)`,
    `\\{\\s*[^{}()]*\\b${quoted}\\b[^{}()]*->`,
    `(?<![\\w.])${quoted}\\s*=(?!=)`,
    `\\bfor\\s*\\(\\s*(?:\\w+\\s+)?${quoted}\\s+in\\b`,
  ];
  return patterns.some(pattern => new RegExp(pattern).test(text));
}

export function hasPresenceCheck({ name, text }) {
  const quoted = escape(name);
  const patterns = [
    `binding\\.hasVariable\\(\\s*['"]${quoted}['"]\\s*\\)`,
    `(?<![\\w.])${quoted}\\s*[!=]=\\s*null`,
    `null\\s*[!=]=\\s*${quoted}\\b`,
    `(?<![\\w.])${quoted}\\s*\\?`,
    `(?<![\\w.])${quoted}\\s+instanceof\\b`,
    `\\b\\w*(?:[Hh]as|[Pp]resent|[Ee]xists?|[Dd]efined)\\w*\\(\\s*['"]${quoted}['"]`,
    `\\bif\\s*\\(\\s*!?\\s*${quoted}\\s*\\)`,
    `!\\s*${quoted}\\b`,
    `(?<![\\w.])${quoted}\\s*(?:&&|\\|\\|)`,
    `(?:&&|\\|\\|)\\s*${quoted}\\b(?!\\s*[.(\\[])`,
  ];
  return patterns.some(pattern => new RegExp(pattern).test(text));
}

export function checkUncheckedInputs(workflow) {
  const findings = [];
  for (const [node, language, rows] of runningCodeSteps(workflow)) {
    if (language !== 'groovy') continue;
    const masked = rows.map(row => row.masked).join('\n');
    const source = rows.map(row => row.text).join('\n');
    const unchecked = [];
    for (const name of optionalInputs(node)) {
      const use = new RegExp(`(?<![\\w.$@])${escape(name)}(?:\\.\\w|\\[|\\()`).exec(masked);
      if (use && !isRedeclared({ name, text: masked }) && !hasPresenceCheck({ name, text: source })) {
        const line = masked.slice(0, use.index).split('\n').length;
        unchecked.push(`${name} (line ${line})`);
      }
    }
    if (!unchecked.length) continue;
    findings.push(finding({
      rule: 'AR-04g', severity: 'medium', node,
      evidence: `read without a presence check: ${unchecked.slice(0, 4).join(', ')}`,
      why: 'An input the caller leaves out arrives missing or null, and the script fails on it with no clear error.',
      fix: "Check the input before using it, with binding.hasVariable('name') or a null check.",
    }));
  }
  return findings;
}
