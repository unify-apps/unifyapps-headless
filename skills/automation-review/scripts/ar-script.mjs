// Reads the script of one code step: code lines, comments, nesting depth and catch blocks.
// Every function takes the rows that `scan` returns, so a script is read once.
import { CODE_RES, res } from './wf-review.mjs';

const LINE_MARKER = { groovy: '//', javascript: '//', python: '#' };
const BLOCK_MARKERS = { groovy: ['/*', '*/'], javascript: ['/*', '*/'] };
const QUOTES = { groovy: '\'"', javascript: '\'"`', python: '\'"' };
const TRIPLES = { groovy: ['"""', "'''"], javascript: [], python: ['"""', "'''"] };
const SINGLE_LINE_QUOTES = ["'", '"'];

const LEVEL_HEAD = /^(?:else\s+if|if|else|for|foreach|while|do|switch|try|catch|finally)\b/;
// Closures that run a loop body. Transforms such as collect or findAll are not counted as nesting.
const LOOP_CLOSURE = /\.(?:each|eachWithIndex|eachLine|times|upto|downto|forEach)\b[^.]*$/;
const CONTINUES = ['.', ',', '&&', '||', '?', ':', '=', '+', '-', '*', '/', '->'];
const CLOSURE_PARAMS = /^[\w\s,<>[\].:?]*->\s*/;
const PYTHON_LEVEL = /^(?:if|elif|else|for|while|try|except|finally|match)\b/;
const BRACE_CATCH = /\bcatch\b\s*(?:\([^)]*\))?\s*\{/g;
const PYTHON_EXCEPT = /^except\b.*?:(.*)$/;
const EMPTY_CATCH_BODIES = ['', 'pass', '...'];
const CODE_RESOURCES = new Set(CODE_RES);

/** Whitespace as Python's str.strip() and str.split() see it. */
const WS = new Set([9, 10, 11, 12, 13, 28, 29, 30, 31, 32, 0x85, 0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005,
  0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000]);
const isSpace = char => WS.has(char.charCodeAt(0));
export function strip(text) {
  let start = 0;
  let end = text.length;
  while (start < end && isSpace(text[start])) start += 1;
  while (end > start && isSpace(text[end - 1])) end -= 1;
  return text.slice(start, end);
}
const lstrip = text => { let start = 0; while (start < text.length && isSpace(text[start])) start += 1; return text.slice(start); };
const rstrip = text => { let end = text.length; while (end > 0 && isSpace(text[end - 1])) end -= 1; return text.slice(0, end); };
/** Words split on runs of whitespace, joined by one space. */
export const squeeze = text => {
  const words = [];
  let word = '';
  for (const char of text) {
    if (isSpace(char)) { if (word) words.push(word); word = ''; } else word += char;
  }
  if (word) words.push(word);
  return words.join(' ');
};

function expandTabs(text, size = 4) {
  let out = '';
  let column = 0;
  for (const char of text) {
    if (char === '\t') { const pad = size - (column % size); out += ' '.repeat(pad); column += pad; }
    else if (char === '\n' || char === '\r') { out += char; column = 0; }
    else { out += char; column += 1; }
  }
  return out;
}

/** groovy, javascript or python for a code step. null for any other step. */
export function languageOf(node) {
  const resource = res(node);
  return CODE_RESOURCES.has(resource) ? resource.slice(resource.lastIndexOf('_') + 1) : null;
}

const newRow = () => ({ text: '', masked: '', comment: '' });

/** One row per physical line.
 * `text` is the line without its comments. `masked` is `text` with the inside of every string blanked, so a
 * brace or a `println` inside a string is never read as code. `comment` is the comment text on the line. */
export function scan({ code, language }) {
  code = code.replaceAll('\r\n', '\n');
  const marker = LINE_MARKER[language];
  const block = BLOCK_MARKERS[language];
  const rows = [newRow()];
  // null is plain code, "line" and "block" are comments, anything else is the quote that opened a string.
  let mode = null;
  let position = 0;
  while (position < code.length) {
    const char = code[position];
    const row = rows.at(-1);
    let step = 1;
    if (char === '\n') {
      rows.push(newRow());
      if (mode === 'line' || SINGLE_LINE_QUOTES.includes(mode)) mode = null;
    } else if (mode === 'line') {
      row.comment += char;
    } else if (mode === 'block') {
      if (code.startsWith(block[1], position)) { mode = null; step = block[1].length; }
      else row.comment += char;
    } else if (mode) {
      const next = code.slice(position + 1, position + 2);
      if (char === '\\' && next !== '' && next !== '\n') {
        row.text += code.slice(position, position + 2);
        row.masked += '  ';
        step = 2;
      } else if (code.startsWith(mode, position)) {
        row.text += mode;
        row.masked += mode;
        step = mode.length;
        mode = null;
      } else {
        row.text += char;
        row.masked += ' ';
      }
    } else if (code.startsWith(marker, position)) {
      mode = 'line';
      step = marker.length;
    } else if (block && code.startsWith(block[0], position)) {
      mode = 'block';
      step = block[0].length;
    } else if (QUOTES[language].includes(char)) {
      const opener = TRIPLES[language].find(triple => code.startsWith(triple, position)) ?? char;
      row.text += opener;
      row.masked += opener;
      mode = opener;
      step = opener.length;
    } else {
      row.text += char;
      row.masked += char;
    }
    position += step;
  }
  return rows;
}

/** [line number, code with whitespace squeezed] for every line that has code on it. */
export function codeLines(rows) {
  const lines = [];
  rows.forEach((row, index) => { if (strip(row.text)) lines.push([index + 1, squeeze(row.text)]); });
  return lines;
}

function braceNesting(rows) {
  let best = [0, 0];
  const stack = []; // one [isLevel, parens, header] per open `{`: the state outside it
  let header = ''; // code of the current statement: it says what the next `{` opens
  let above = ''; // the previous line's statement, for a `{` that starts its own line
  let parens = 0;
  rows.forEach((row, index) => {
    const number = index + 1;
    for (const char of row.masked) {
      if (char === '(' || char === ')') {
        parens = char === '(' ? parens + 1 : Math.max(parens - 1, 0);
        header += ' ';
      } else if (char === '{') {
        const head = (strip(header) || above).replace(CLOSURE_PARAMS, '');
        const isLevel = LOOP_CLOSURE.test(head) || (parens === 0 && LEVEL_HEAD.test(head));
        stack.push([isLevel, parens, header]);
        parens = 0; header = ''; above = '';
        const depth = stack.filter(([level]) => level).length;
        if (depth > best[0]) best = [depth, number];
      } else if (char === '}') {
        const [, outerParens, outer] = stack.length ? stack.pop() : [false, 0, ''];
        parens = outerParens;
        header = parens ? outer : '';
        above = '';
      } else if (char === ';' && parens === 0) {
        header = '';
      } else {
        header += char;
      }
    }
    if (parens === 0 && !CONTINUES.some(end => rstrip(header).endsWith(end))) {
      above = strip(header) || above;
      header = '';
    }
  });
  return best;
}

function pythonNesting(rows) {
  let best = [0, 0];
  const openBlocks = []; // indent of every if/for/while/try block around the current line
  rows.forEach((row, index) => {
    const line = expandTabs(row.masked);
    if (!strip(line)) return;
    const indent = line.length - lstrip(line).length;
    while (openBlocks.length && openBlocks.at(-1) >= indent) openBlocks.pop();
    if (PYTHON_LEVEL.test(strip(line)) && rstrip(line).endsWith(':')) {
      openBlocks.push(indent);
      if (openBlocks.length > best[0]) best = [openBlocks.length, index + 1];
    }
  });
  return best;
}

/** [deepest level, first line that reaches it]. A function or class body is not a level. */
export function maxNesting({ rows, language }) {
  return language === 'python' ? pythonNesting(rows) : braceNesting(rows);
}

function braceCatchBodies(rows) {
  const masked = rows.map(row => row.masked).join('\n');
  const source = rows.map(row => row.text).join('\n');
  const bodies = [];
  for (const match of masked.matchAll(BRACE_CATCH)) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (end < masked.length && depth) {
      depth += { '{': 1, '}': -1 }[masked[end]] ?? 0;
      end += 1;
    }
    bodies.push(source.slice(start, end - 1));
  }
  return bodies;
}

function pythonExceptBodies(rows) {
  const bodies = [];
  rows.forEach((row, index) => {
    const line = expandTabs(row.text);
    const match = PYTHON_EXCEPT.exec(strip(line));
    if (!match) return;
    const indent = line.length - lstrip(line).length;
    const body = [match[1]];
    for (const follower of rows.slice(index + 1)) {
      const followerLine = expandTabs(follower.text);
      if (strip(followerLine) && followerLine.length - lstrip(followerLine).length <= indent) break;
      body.push(followerLine);
    }
    bodies.push(body.join('\n'));
  });
  return bodies;
}

/** The text inside every catch (Groovy, JavaScript) or except (Python) block, comments removed. */
export function catchBodies({ rows, language }) {
  return language === 'python' ? pythonExceptBodies(rows) : braceCatchBodies(rows);
}

export function isEmptyCatch(body) {
  return EMPTY_CATCH_BODIES.includes(strip(body));
}
