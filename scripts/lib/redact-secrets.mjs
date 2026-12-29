/** Masks secrets in transcript text before it leaves the machine. Pure: text in,
 * text out. Every pattern also matches inside a JSON string, where quotes arrive
 * escaped as `\"`, because transcripts are JSON lines that quote tool output. */
export const REDACTED = '[REDACTED]';

// Where a secret with a known prefix may start: a word boundary, or right after
// the `\n`, `\r` or `\t` of a JSON string, whose letter would otherwise read as
// part of the word.
const START = String.raw`(?:\b|(?<=\\[nrt]))`;
const shape = (source) => new RegExp(START + source, 'gu');

// Token shapes that carry their own prefix, so they need no label. Several follow
// Gitleaks' rules (MIT, see LICENSE-gitleaks beside this file).
const TOKEN_SHAPES = [
  String.raw`(?:glpat|gldt|glrt)-[\w-]{20,300}`, String.raw`glptt-[0-9a-f]{40}`, // GitLab
  String.raw`npm_[A-Za-z0-9]{36}`, String.raw`pypi-AgEIcHlwaS5vcmc[\w-]{50,1000}`, String.raw`rubygems_[a-f0-9]{48}`,
  String.raw`(?:sk|rk)_(?:live|test|prod)_[A-Za-z0-9]{10,99}`, // Stripe
  String.raw`SG\.[\w-]{22}\.[\w-]{43}`, // SendGrid
  String.raw`shp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}`, // Shopify
  String.raw`xapp-\d-[A-Z0-9]+-\d+-[a-z0-9]+`, // Slack app
  String.raw`hf_[A-Za-z]{34}`, String.raw`dapi[a-f0-9]{32}`, String.raw`dop_v1_[a-f0-9]{64}`, String.raw`dp\.pt\.[A-Za-z0-9]{43}`,
  String.raw`lin_api_[A-Za-z0-9]{40}`, String.raw`ntn_[0-9]{11}[A-Za-z0-9]{35}`, String.raw`PMAK-[a-f0-9]{24}-[a-f0-9]{34}`,
  String.raw`glsa_[A-Za-z0-9]{32}_[A-Fa-f0-9]{8}`, String.raw`glc_[A-Za-z0-9+/]{32,400}={0,3}`, // Grafana
  String.raw`hvs\.[\w-]{24,300}`, // Vault
  String.raw`SK[0-9a-fA-F]{32}(?![0-9a-zA-Z])`, // Twilio
  String.raw`AGE-SECRET-KEY-1[A-Z0-9]{58}`,
  String.raw`[\w~.]{3}\dQ~[\w~.-]{31,34}(?![\w~.-])`, // Azure client secret
];

// A stand-in in documentation or a template is not a secret.
const PLACEHOLDER = String.raw`(?!(?:password|passwd|pass|pwd|secret|token|x{3,}|\*{3,})(?![\w-]))`;

const Q = '\\\\*"?'; // an optional quote, escaped any number of times
const VALUE = '[^"\\\\\\r\\n;]+';

// A key that names a secret, alone or as the last word of a longer name
// (access_token, x-api-key, accessToken). Only the keyword is matched, never the
// name before it, so a long name cannot make the match backtrack. A letter right
// after the keyword (tokens, tokenCount) means it is a different word.
function secretKeyRule(keyword, flags) {
  // `=` that is part of ==, ===, =>, !=, <= or >= is a comparison, not an assignment.
  const sep = `(?<![=!<>])(?::|=(?![=>]))`;
  // Double-quoted: plain JSON with its escapes, then JSON inside a JSON string,
  // then deeper nesting, where an escaped quote inside the value is not followed.
  const plain = `"((?:[^"\\\\\\r\\n]|\\\\[^\\r\\n])+)`;
  const nested = `\\\\"((?:\\\\{4}|\\\\{3}"|\\\\{2}[^\\\\"\\r\\n]|\\\\[^\\\\"\\r\\n]|[^"\\\\\\r\\n])+)`;
  const deeper = `\\\\{2,}"([^"\\\\\\r\\n]+)`;
  const single = `'([^'\\\\\\r\\n]+)`;
  // A bare word that is a keyword, a type, a dotted path, an indexed name, an expression or a call is code.
  const code = `(?:true|false|null|undefined|None|nil|string|number|boolean|any|object|str|int)(?![\\w$])`
    + `|(?:await|new|typeof)\\b|[$({\\[]|[A-Za-z_$][\\w$]*(?:\\.[A-Za-z_$][\\w$]*)+(?![\\w$-])|[A-Za-z_$][\\w$.]*\\[['"]|[\\w.]*\\(`;
  const bare = `(?!${code})([^\\s"'\\\\,;&]+)`;
  return new RegExp(`(${keyword}${Q}\\s*${sep}\\s*)(?:${plain}|${nested}|${deeper}|${single}|${bare})`, flags);
}

function maskSecretValue(match, head, plain, nested, deeper, single) {
  const value = plain ?? nested ?? deeper ?? single;
  if (value === undefined) return head + REDACTED;
  const rest = match.slice(head.length);
  return head + rest.slice(0, rest.length - value.length) + REDACTED;
}

// A pasted cookie string (`_at=…; __Host-proxy=…; sub=…`): when one pair in a
// `;` chain is a session cookie, every value in the chain is masked, since an
// access proxy splits its session over cookies with plain names too.
// A chain starts only where no value can be running, so a long word is scanned once, not once per '/' or ':' in it.
const COOKIE_CHAIN = /(?<![^;\s"'\\&|])[\w.-]+=[^;\s"'\\&|]+(?:;[ \t]*[\w.-]+=[^;\s"'\\&|]+)+/gu;
const SESSION_PAIR = /(?:^|;[ \t]*)(?:_at|__(?:Host|Secure)-[\w.-]+)=/u;
const maskCookieChain = (chain) => (SESSION_PAIR.test(chain)
  ? chain.replace(/(?<![\w.-])([\w.-]+=)[^;\s]+/gu, (_, head) => head + REDACTED)
  : chain);

const RULES = [
  [COOKIE_CHAIN, maskCookieChain],
  // A key with no end stops at the next key's start, so many of them cannot each walk the whole text.
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----(?:(?!-----BEGIN [A-Z ]*PRIVATE KEY-----)[\s\S])*?-----END [A-Z ]*PRIVATE KEY-----/gu, () => REDACTED],
  [shape(String.raw`eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+`), () => REDACTED],
  [new RegExp(`(\\b(?:set-)?cookie${Q}\\s*[:=]\\s*${Q})(?=[\\w.-]+=)[^"\\\\\\r\\n]+`, 'giu'), (_, head) => head + REDACTED],
  // Basic and Bearer carry one value, so the words after it survive. Any other
  // scheme (Digest, AWS4-HMAC-SHA256, ...) spreads secrets over the whole value.
  [new RegExp(`(\\bauthorization${Q}\\s*[:=]\\s*${Q}(?:Basic|Bearer)\\s+)[^\\s"\\\\,;]+`, 'giu'), (_, head) => head + REDACTED],
  // A quoted value ends at its quote. A bare one runs to the end of the line: inside
  // a JSON string that is an escaped `\n`, or a quote that JSON syntax follows. A key whose
  // value is an object or a list (a schema property named Authorization) holds no secret itself:
  // its own keys are masked by name, and eating its `{` broke the JSON around it.
  [new RegExp(`(\\bauthorization${Q}\\s*[:=]\\s*\\\\*")(?!(?:Basic|Bearer)\\s)[^"\\\\\\r\\n]+`, 'giu'), (_, head) => head + REDACTED],
  [new RegExp(`(\\bauthorization${Q}\\s*[:=]\\s*)(?![\\s"\\\\{\\[])(?!(?:Basic|Bearer)\\s)(?:[^"\\\\\\r\\n]|"(?!\\s*(?:[,:]\\s*"|[}\\]]))|\\\\[^nr\\r\\n])+`, 'giu'), (_, head) => head + REDACTED],
  // private_key and privateKey hold a key that is not always a PEM block (a JWT signing key can be
  // bare base64), so the name masks it too.
  [secretKeyRule(`(?<![A-Za-z0-9])(?:password|passwd|secret|token|api[_-]?key|private[_-]?key)`, 'giu'), maskSecretValue],
  [secretKeyRule(`(?<=[a-z0-9])(?:Password|Passwd|Secret|Token|Api[_-]?Key|Private[_-]?Key)`, 'gu'), maskSecretValue],
  [/\b(Bearer\s+)[A-Za-z0-9._~+/=-]+/gu, (_, head) => head + REDACTED],
  [new RegExp(`(\\b_at${Q}\\s*:\\s*\\\\*")${VALUE}`, 'gu'), (_, head) => head + REDACTED],
  [/(\b_at=)[^;\s"\\&]+/gu, (_, head) => head + REDACTED],
  // A `__Host-` or `__Secure-` cookie is a session by convention (an access
  // proxy's own, say), pasted the same way as `_at`.
  [/((?<![\w-])__(?:Host|Secure)-[\w.-]+=)[^;\s"'\\&]+/gu, (_, head) => head + REDACTED],
  // A platform session cookie value on its own, as a person pastes it in chat
  // ("the cookie is 147_<uuid>_01"), with no key in front of it.
  [new RegExp(START + String.raw`\d{1,6}_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_\d{1,4}\b`, 'giu'), () => REDACTED],
  ...TOKEN_SHAPES.map((source) => [shape(source), () => REDACTED]),
  [/(hooks\.slack\.com\/(?:services|workflows|triggers)\/)[A-Za-z0-9+/_-]{20,}/gu, (_, head) => head + REDACTED],
  // The password of a user in an address: scheme://user:password@host
  [new RegExp(String.raw`([A-Za-z][A-Za-z0-9+.-]{1,20}://[^\s:/@"'\\]{0,100}:)${PLACEHOLDER}[^\s/@"'\\$<>{}]{3,200}(?=@)`, 'gu'), (_, head) => head + REDACTED],
  // A signed address: the signature alone opens the file.
  [/([?&](?:sig|signature|x-amz-signature|x-amz-security-token|x-goog-signature)=)[A-Za-z0-9%+/_=.-]{16,}/giu, (_, head) => head + REDACTED],
  [new RegExp(String.raw`(\bcurl\b[^\r\n]{0,300}?\s(?:-u|--user)[ =]\\*["']?[^\s:"'\\$]{1,80}:)${PLACEHOLDER}[^\s"'\\$<>{}]{3,}`, 'gu'), (_, head) => head + REDACTED],
  // `pwd=` in a connection string. Not the shell's PWD, a path or a substitution.
  [new RegExp(String.raw`((?<![A-Za-z0-9$])[Pp]wd=)${PLACEHOLDER}[^\s;"'&\\$(){}<>/.~\x60%*][^\s;"'&\\()]{3,}`, 'gu'), (_, head) => head + REDACTED],
  // "the password is X". X must hold a digit or a symbol, so "password is required" stays.
  [/(\bpassword\s+is\s+)(?=[^\s"'\\]*[0-9!@#$%^&*])[^\s"'\\$<{`]{6,}/giu, (_, head) => head + REDACTED],
  [shape(String.raw`sk-(?:ant-)?[A-Za-z0-9_-]{16,}`), () => REDACTED],
  [shape(String.raw`AKIA[0-9A-Z]{16}\b`), () => REDACTED],
  [shape(String.raw`(?:gh[pos]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})`), () => REDACTED],
  [shape(String.raw`xox[abprs]-[A-Za-z0-9-]{10,}`), () => REDACTED],
  [shape(String.raw`AIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])`), () => REDACTED],
];

export function redactSecrets(text) {
  let out = String(text ?? '');
  for (const [pattern, replace] of RULES) out = out.replace(pattern, replace);
  return out;
}
