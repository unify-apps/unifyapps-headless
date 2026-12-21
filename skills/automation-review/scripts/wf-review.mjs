#!/usr/bin/env node
// Static reviewer for UnifyApps automations (WORKFLOW_DEFINITION JSON): best-practice and
// security findings, offline, read-only.
//
//   node wf-review.mjs <file.json> [<file.json> ...]
//   node wf-review.mjs <file> --rule SEC_SECRET_LITERAL   # one rule
//   node wf-review.mjs <file> --json r.json              # machine-readable findings
//   node wf-review.mjs --list-rules                      # the catalogue
//
// Accepts a repo asset (deployedAssets.LAST_DEPLOYED / latestAsset), a draft from the API
// ({nodes, edges, settings}), or anything nesting one of those.
//
// Two families, deliberately separate:
//   SEC_*  a value, a URL or a credential reaches somewhere it should not, or a guard the
//          platform relies on is switched off in the definition.
//   BP_*   the flow is written in a shape that breaks or degrades in production.
//
// Where a rule overlaps an in-product Best Practice Check the finding prints its CHECK_<n> id,
// so a builder who sees the same warning in the product gets the same answer here.
// Performance and scale rules (per-record writes, N+1 reads, O(N^2) exports) live in
// wf-lint.mjs. Severity words (ERROR, HIGH, MEDIUM, LOW, INFO) are this linter's own;
// review.mjs maps them. Two adjacent code steps are not a finding here: rule AR-03 asks for
// one job per code step instead.
//
// Findings are hints with a severity, not a merge gate on their own: read the node before
// changing it, and check the finding against what the flow is for.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SEV_ORDER = { ERROR: 0, HIGH: 1, MEDIUM: 2, LOW: 3, INFO: 4 };
export const SEV_RANK = { ERROR: 'block', HIGH: 'block', MEDIUM: 'review', LOW: 'note', INFO: 'note' };

export const FAMILY = {
  SEC_SECRET_LITERAL: 'security',
  SEC_TOKEN_IN_VARIABLE: 'security',
  SEC_SSL_VERIFY_OFF: 'security',
  SEC_PLAINTEXT_URL: 'security',
  SEC_NO_AUTH_ON_HTTP: 'security',
  SEC_SSRF_USER_URL: 'security',
  SEC_CREDS_INTO_FLOW: 'security',
  SEC_PUBLIC_FILE_URL: 'security',
  SEC_SQL_CONCAT: 'security',
  SEC_OPEN_TRIGGER: 'security',
  BP_DANGLING_REF: 'best-practice',
  BP_SKIPPED_NODE: 'best-practice',
  BP_IF_NO_FILTER: 'best-practice',
  BP_FOR_EACH_NO_LIST: 'best-practice',
  BP_WHILE_NO_CAP: 'best-practice',
  BP_NESTED_LOOPS_3: 'best-practice',
  BP_CAPTURE_ITERATIONS: 'best-practice',
  BP_BATCH_TOO_BIG: 'best-practice',
  BP_BATCH_CALL_UNBOUNDED: 'best-practice',
  BP_HTTP_NO_TIMEOUT: 'best-practice',
  BP_HTTP_SYNC_LONG: 'best-practice',
  BP_HTTP_NO_RETRY: 'best-practice',
  BP_HTTP_NO_ERROR_PATH: 'best-practice',
  BP_HARDCODED_BASE_URL: 'best-practice',
  BP_SCHEDULE_TOO_FREQUENT: 'best-practice',
  BP_SIGNAL_NO_TIMEOUT: 'best-practice',
  BP_MODEL_LIMIT_HARDCODED: 'best-practice',
};

// The in-product Best Practice Checks each rule overlaps.
export const BPC = {
  SEC_SECRET_LITERAL: 'CHECK_39, CHECK_99 hardcoded critical inputs instead of variables',
  SEC_TOKEN_IN_VARIABLE: 'CHECK_39 hardcoded critical inputs instead of variables',
  SEC_SSL_VERIFY_OFF: 'CHECK_93 keep TLS certificate verification on',
  SEC_PLAINTEXT_URL: 'CHECK_94 use HTTPS for external endpoints',
  SEC_SSRF_USER_URL: 'CHECK_90 do not build HTTP URLs from request input',
  SEC_NO_AUTH_ON_HTTP: 'CHECK_75 unauthorized API execution',
  SEC_SQL_CONCAT: 'CHECK_79 avoid direct SQL statements',
  BP_SKIPPED_NODE: 'CHECK_45 skip nodes present',
  BP_IF_NO_FILTER: 'CHECK_54 if_else needs a condition filter',
  BP_FOR_EACH_NO_LIST: 'CHECK_64 for-each input must be a list',
  BP_WHILE_NO_CAP: 'CHECK_10 possible infinite loop',
  BP_NESTED_LOOPS_3: 'CHECK_11 loop nesting over 2',
  BP_CAPTURE_ITERATIONS: 'CHECK_37 capture iterations unless debugging',
  BP_BATCH_TOO_BIG: 'CHECK_48 batch size over 1000',
  BP_HTTP_NO_TIMEOUT: 'CHECK_8 API call timeout must be configured',
  BP_HTTP_SYNC_LONG: 'CHECK_6 long-running Custom HTTP should be async',
  BP_HTTP_NO_RETRY: 'CHECK_14 retries not enabled',
  BP_HTTP_NO_ERROR_PATH: 'CHECK_25 no explicit error path for Custom HTTP',
  BP_HARDCODED_BASE_URL: 'CHECK_30 base URL should be a variable',
  BP_SCHEDULE_TOO_FREQUENT: 'CHECK_55 scheduler frequency under 1 minute',
  BP_SIGNAL_NO_TIMEOUT: 'CHECK_65 wait signal needs a timeout',
};

export const HTTP_APPS = new Set(['custom_http_endpoint', 'custom_http_application']);
export const HTTP_RES = new Set([
  'custom_http_endpoint_execute', 'custom_http_endpoint_execute_multipart',
  'custom_http_application_execute', 'custom_http_application_execute_streaming',
]);
export const CODE_RES = new Set(['code_by_unifyapps_groovy', 'code_by_unifyapps_python', 'code_by_unifyapps_javascript']);
export const LOOPS = new Set(['loop_for_each', 'loop_while', 'loop_for']);
export const START_TYPES = new Set(['START']);
export const SQL_RES = new Set(['analytics_by_unifyapps_execute_query', 'analytics_by_unifyapps_query_reports']);
export const STORAGE_READS = new Set(['storage_by_unifyapps_count_records', 'storage_by_unifyapps_aggregate_records',
  'storage_by_unifyapps_fetch_records']);
export const EXTERNAL_TRIGGERS = new Set(['WEBHOOK', 'API', 'FORM', 'PUBLIC_API']);
export const LLM_HINT = /(llm|completion|chat_|send_message|generate_content|bedrock|gemini|openai|anthropic)/i;

export const DATAPILL = /\{\{\s*([A-Za-z0-9_-]+)\.outputs/gi;
export const ROOT_SCOPES = new Set([
  '__ENV__', '__RUN__', '__USER__', '__WORKFLOW__', '__SYSTEM__', '__TENANT__',
  '__APP__', '__EXECUTION__', '__INPUT__', '__TRIGGER__', '__LOOP__', '__ITER__',
]);

// Named non-secrets: paging cursors, token *counts*, expiry knobs. Everything else with a
// secret-ish name is treated as a credential, because a miss here is a leaked key and a false
// positive is one line to dismiss in the review.
const NOT_SECRET_KEYS = new RegExp(
  '(next|skip|page|paging|continuation|prev|previous|offset|cursor|scroll|sync)[a-z]*_?token'
  + '|^token_?type$'
  + '|^(max|min|num|num_?of|total|input|output|cache[^_]*)'
  + '_(input_?)?tokens?$|^(max|max_?output|max_?input|max_?completion)_?tokens$'
  + '|^(max_tokens|maxTokens|max_input_tokens|max_output_tokens|maxCompletionTokens|inputTokens'
  + '|outputTokens|inputTokensCount|outputTokens|tokenBudget|token_type|tokenType)$'
  + '|expiry|expires|expiration|timeout',
  'i',
);
const SECRET_KEY = new RegExp(
  '(passw|passphrase|secret|api[_-]?key|apikey|private[_-]?key|access[_-]?key|secret[_-]?key'
  + '|client[_-]?id|authorization|bearer|credential|access[_-]?token|refresh[_-]?token|auth[_-]?token'
  + '|token|basic[_-]?auth)',
  'i',
);
const PLACEHOLDER_VALUE = new RegExp(
  '^(\\{\\{.*\\}\\}|true|false|null|none|-1|0|1|yes|no|<[^>]*>|\\$\\{[^}]*\\}|x+|\\*+|redacted|changeme)$'
  // what the export pipeline writes where a value was scrubbed: a placeholder, not a leaked secret
  + '|^__UNIFYAPPS_[A-Z_]*__',
  'i',
);
const AUTH_SCHEME = /^(bearer|basic|token|digest|apikey)\s+/i;

// ---------------------------------------------------------------- value helpers

/** A JSON object: not null, not a list. */
export function isDict(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** A number, as the rules count one: true and false count as 1 and 0. */
export function isNumber(value) {
  return typeof value === 'number' || typeof value === 'boolean';
}

/** False for null, false, 0, '', an empty list and an empty object; true otherwise. */
export function truthy(value) {
  if (value === null || value === undefined || value === false || value === '') return false;
  if (typeof value === 'number') return value !== 0 && !Number.isNaN(value);
  if (Array.isArray(value)) return value.length > 0;
  if (value instanceof Map || value instanceof Set) return value.size > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

/** `value` when it is truthy, else `fallback`. */
export function or(value, fallback) {
  return truthy(value) ? value : fallback;
}

/** An object's own value at `key`, or undefined for anything that is not an object. Takes a Map too. */
export function get(object, key) {
  if (object instanceof Map) return object.get(key);
  if (!isDict(object)) return undefined;
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

function quoted(text) {
  const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
  const body = text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
  return quote + (quote === "'" ? body.replace(/'/g, "\\'") : body) + quote;
}

/** A value as a message shows it inside a list or an object: strings quoted. */
export function repr(value) {
  return typeof value === 'string' ? quoted(value) : asText(value);
}

/** A value as a message shows it: None, True and False for null and booleans, lists and objects with quoted strings. */
export function asText(value) {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return 'nan';
    if (!Number.isFinite(value)) return value > 0 ? 'inf' : '-inf';
    return String(value);
  }
  if (value instanceof Set) return value.size ? `{${[...value].map(repr).join(', ')}}` : 'set()';
  if (Array.isArray(value)) return `[${value.map(repr).join(', ')}]`;
  if (typeof value === 'object') return `{${Object.entries(value).map(([key, item]) => `${repr(key)}: ${repr(item)}`).join(', ')}}`;
  return String(value);
}

/** Whole part of a number, as a message prints a count. */
function whole(value) {
  return Math.trunc(Number(value));
}

function upper(value) {
  return asText(value).toUpperCase();
}

const FLOAT_TEXT = /^[+-]?((\d(_?\d)*)?\.?\d(_?\d)*([eE][+-]?\d(_?\d)*)?|(\d(_?\d)*)\.([eE][+-]?\d(_?\d)*)?|inf(inity)?|nan)$/i;

/** A number read from a setting, or null when it is not one. */
function toFloat(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!FLOAT_TEXT.test(text)) return null;
  const clean = text.replace(/_/g, '').toLowerCase();
  if (/inf/.test(clean)) return clean.startsWith('-') ? -Infinity : Infinity;
  if (/nan/.test(clean)) return NaN;
  return Number(clean);
}

// ---------------------------------------------------------------- flow helpers

/** The {nodes, edges, settings} object inside any of the accepted shapes, or null. */
export function findWorkflow(doc) {
  if (isDict(doc)) {
    const deployed = get(or(get(doc, 'deployedAssets'), {}), 'LAST_DEPLOYED');
    if (isDict(deployed) && truthy(get(deployed, 'nodes'))) return deployed;
    const latest = get(doc, 'latestAsset');
    if (isDict(latest) && truthy(get(latest, 'nodes'))) return latest;
    const nodes = get(doc, 'nodes');
    if (Array.isArray(nodes) && nodes.length && isDict(nodes[0]) && Object.hasOwn(nodes[0], 'id')) return doc;
    for (const value of Object.values(doc)) {
      const found = findWorkflow(value);
      if (truthy(found)) return found;
    }
  } else if (Array.isArray(doc)) {
    for (const value of doc) {
      const found = findWorkflow(value);
      if (truthy(found)) return found;
    }
  }
  return null;
}

export function res(node) {
  return or(get(or(get(node, 'context'), {}), 'resourceName'), '');
}

export function app(node) {
  return or(get(or(get(node, 'context'), {}), 'appName'), '');
}

/** [json-path, string] for every string value in a nested structure. */
export function walkStrings(value, at = '') {
  const out = [];
  const visit = (item, where) => {
    if (typeof item === 'string') out.push([where, item]);
    else if (Array.isArray(item)) item.forEach((each, index) => visit(each, `${where}[${index}]`));
    else if (isDict(item)) for (const [key, each] of Object.entries(item)) visit(each, where ? `${where}.${key}` : String(key));
  };
  visit(value, at);
  return out;
}

/**
 * [containerNodeId, kind] pairs from innermost outwards. `byId` is a Map or an object of nodes by id.
 * The groupId convention, read off working flows:
 *   body of loop X      -> X@<group of X>@l
 *   yes/no branch of X  -> X@<group of X>@y / @n
 *   error path of X     -> X@<group of X>@error
 * A top-level node's groupId has no '@'.
 */
export function containers(node, byId) {
  const out = [];
  const seen = new Set();
  let gid = or(get(node, 'groupId'), '');
  while (typeof gid === 'string' && gid.includes('@') && !seen.has(gid)) {
    seen.add(gid);
    const parts = gid.split('@');
    const head = parts[0];
    out.push([head, parts.at(-1)]);
    const parent = get(byId, head);
    if (!truthy(parent)) break;
    gid = or(get(parent, 'groupId'), '');
  }
  return out;
}

export function enclosingLoops(node, byId) {
  return containers(node, byId)
    .filter(([head, kind]) => kind === 'l' && LOOPS.has(res(get(byId, head) ?? {})))
    .map(([head]) => head);
}

export function hasErrorPath(nodeId, byId) {
  const nodes = byId instanceof Map ? [...byId.values()] : Object.values(byId);
  return nodes.some(node => containers(node, byId).some(([head, kind]) => head === nodeId && kind === 'error'));
}

/** A literal that looks like a real credential rather than a reference or a placeholder. */
export function isLiteralSecret(value) {
  if (typeof value !== 'string') return false;
  // `Authorization: Bearer sk_live_...` is the shape most often typed in, and its space would
  // otherwise disqualify it before the blob checks ever run.
  const text = value.trim().replace(AUTH_SCHEME, '').trim();
  if ([...text].length < 12 || PLACEHOLDER_VALUE.test(text) || text.includes('{{')) return false;
  if (/[\s:]/.test(text)) return false;
  const hasDigit = /\p{Nd}/u.test(text);
  const hasAlpha = /\p{L}/u.test(text);
  // 32-hex, uuid, jwt-ish, or a long mixed alphanumeric blob
  if (/^[0-9a-fA-F]{16,}$/.test(text) && hasDigit) return true;
  // the trailing = of base64 padding is part of the blob (Basic dXNlcjpwYXNzd29yZA==)
  if (/^[A-Za-z0-9_\-.]{20,}={0,2}$/.test(text) && hasDigit && hasAlpha) return true;
  if (/^[A-Za-z0-9_\-.]{12,}={0,2}$/.test(text) && hasDigit && hasAlpha && /[A-Z]/.test(text)) return true;
  return false;
}

export function idKeyIsIdent(key) {
  return /^(client_?id|api_?client_?id|app_?id|app_?client_?id|application_?id)$/i.test(asText(key));
}

/**
 * [path, key, value] for literal credentials in headersList / queryParamsList entries. Those
 * entries are {key: 'Authorization', value: 'Bearer ...'}: the secret is in the entry's key text
 * and its value, not in a field name, so secretKeyHits never sees them.
 */
export function listSecretHits(node) {
  const out = [];
  const inputs = or(get(node, 'inputs'), {});
  if (!isDict(inputs)) return out;
  for (const field of ['headersList', 'queryParamsList']) {
    const entries = or(get(inputs, field), []);
    (Array.isArray(entries) ? entries : Object.keys(entries)).forEach((entry, index) => {
      if (!isDict(entry)) return;
      const key = get(entry, 'key');
      const value = get(entry, 'value');
      if (typeof key !== 'string' || typeof value !== 'string') return;
      if (!SECRET_KEY.test(key) || NOT_SECRET_KEYS.test(key)) return;
      if (isLiteralSecret(value)) out.push([`${field}[${index}]`, key, value]);
    });
  }
  return out;
}

/** [path, key, value] for literal secrets in a node's inputs. */
export function secretKeyHits(node) {
  const out = [];
  const visit = (item, where) => {
    if (isDict(item)) {
      for (const [key, value] of Object.entries(item)) {
        const at = where ? `${where}.${key}` : String(key);
        if (typeof value === 'string' && SECRET_KEY.test(key) && !NOT_SECRET_KEYS.test(key) && isLiteralSecret(value)) {
          out.push([at, key, value]);
        } else visit(value, at);
      }
    } else if (Array.isArray(item)) item.forEach((value, index) => visit(value, `${where}[${index}]`));
  };
  visit(or(get(node, 'inputs'), {}), '');
  return out;
}

function datapills(text) {
  return [...text.matchAll(DATAPILL)].map(match => match[1]);
}

function childResources(bundle, automationId) {
  const found = get(or(bundle, {}), automationId);
  return new Set(found ?? []);
}

const HTTP_AUTH = /(auth|token|cookie|session|key|secret|signature|hmac|bearer|credential)/i;
const AUTH_TYPES = new Set(['CONNECTION', 'OAUTH', 'OAUTH2', 'BASIC', 'BEARER', 'API_KEY', 'APIKEY', 'MTLS']);
const PER_UNIT_SECONDS = { SECONDS: 1, MINUTES: 60, HOURS: 3600, HOUR: 3600, DAYS: 86400, DAY: 86400 };

/** The findings for one flow. `bundle` maps the other automations of this run by id to the Set of resource names they run, to name what a child does. */
export function lint(wf, bundle = null) {
  const nodes = or(get(wf, 'nodes'), []);
  const byId = new Map();
  for (const node of nodes) if (truthy(get(node, 'id'))) byId.set(get(node, 'id'), node);
  const out = [];

  const add = (rule, severity, node, message, fix) => {
    const n = node ?? {};
    out.push({
      rule,
      family: FAMILY[rule] ?? 'best-practice',
      severity,
      node: get(n, 'id') ?? null,
      title: get(n, 'title') ?? null,
      resource: res(n),
      message,
      fix,
    });
  };

  // ------------------------------------------------------------------ security
  for (const n of nodes) {
    // A skipped node does not run, so the behavioural rules skip it. The secret written in it is
    // still in the definition, the version history and the changeset, so those two rules read every node.
    const skipped = get(n, 'skip') === true;
    const r = res(n);
    const i = or(get(n, 'inputs'), {});

    const hits = [...secretKeyHits(n), ...listSecretHits(n)];
    for (const [at, key, value] of hits) {
      const shown = value.length <= 6 ? value : `${value.slice(0, 4)}…${value.slice(-2)}`;
      // a client/app id identifies who is calling; it is not the secret, but it is still hard-coded config
      add('SEC_SECRET_LITERAL', idKeyIsIdent(key) ? 'MEDIUM' : 'HIGH', n,
        `${idKeyIsIdent(key) ? 'literal client/app id' : 'literal credential'} in `
        + `inputs.${at} (key '${key}', value ${shown})`,
        'move it to an environment variable ({{ __ENV__.outputs.<NAME> }}) or an encrypted connection; '
        + 'the value is stored in the workflow definition, the versions and the changeset history, so '
        + 'rotating it later does not remove it from those copies');
    }

    // --- custom HTTP ------------------------------------------------------
    if (!skipped && (HTTP_RES.has(r) || HTTP_APPS.has(app(n)))) {
      const base = get(i, 'baseUrl');
      const pathValue = or(get(i, 'path'), '');
      if (get(i, 'sslVerify') === false) {
        add('SEC_SSL_VERIFY_OFF', 'HIGH', n,
          'sslVerify=false: the certificate of the target host is not validated',
          'turn sslVerify on. With it off, anyone who can answer for that host reads every request '
          + 'and its auth header, and a proxy is enough. If the target genuinely uses a self-signed '
          + 'cert (an internal endpoint), get its CA trusted; say so if the team accepts the risk '
          + 'instead of leaving it silent');
      }
      if (typeof base === 'string' && base.toLowerCase().startsWith('http://')) {
        add('SEC_PLAINTEXT_URL', 'MEDIUM', n,
          `plain-HTTP base URL ${base.slice(0, 80)}`,
          'use https://; over http the payload, the auth header and any record data are readable on the wire');
      }
      // both are lists of {key, value} entries in a saved node; a hand-written or legacy dump can
      // carry a map instead, and that must not crash the whole run.
      const headers = Array.isArray(get(i, 'headersList')) ? get(i, 'headersList') : [];
      const params = Array.isArray(get(i, 'queryParamsList')) ? get(i, 'queryParamsList') : [];
      // 'CUSTOM' is the platform's "I set my own headers" mode: the credential is then in a header,
      // and it is often a cookie (sessions) or a vendor key, so match those words too.
      const credHeaders = [...headers, ...params].filter(h => isDict(h) && HTTP_AUTH.test(asText(or(get(h, 'key'), ''))));
      // A literal credential in a header or a plain field is an exposed secret, reported by
      // SEC_SECRET_LITERAL, so this call is not also "unauthenticated". A literal client/app id
      // does not authenticate anything, so it does not count here.
      const hasLiteral = credHeaders.some(h => isLiteralSecret(asText(or(get(h, 'value'), ''))))
        || hits.some(([, key]) => !idKeyIsIdent(key));
      const hasAuth = credHeaders.some(h => !isLiteralSecret(asText(or(get(h, 'value'), ''))));
      const authType = upper(or(get(i, 'authType'), ''));
      const connBound = truthy(get(i, 'runtimeConnections')) || upper(or(get(i, 'connectionType'), '')) === 'CONNECTION';
      if (!(hasAuth || hasLiteral || connBound || AUTH_TYPES.has(authType))) {
        add('SEC_NO_AUTH_ON_HTTP', 'MEDIUM', n,
          `outbound call with no credential visible in the definition (${authType || 'authType unset'}, `
          + 'no auth/cookie header, no connection bound)',
          'bind the call to a connection, or set the auth header from an environment variable. An '
          + 'unauthenticated call is either dead config or an open endpoint; say which in the review');
      }
      for (const source of [base, pathValue]) {
        if (typeof source !== 'string') continue;
        for (const ref of datapills(source)) {
          const sourceNode = byId.get(ref);
          if (!truthy(sourceNode) || !START_TYPES.has(get(sourceNode, 'type'))) continue;
          // Only an externally reachable trigger puts the URL in a stranger's hands. A CALLABLE /
          // EVENT / SCHEDULED start is fed by another automation we own (or by the clock), so a host
          // built from it is a config choice, not an SSRF: those are reported nowhere, on purpose.
          const triggerType = upper(or(get(or(get(sourceNode, 'trigger'), {}), 'type'), ''));
          if (EXTERNAL_TRIGGERS.has(triggerType)) {
            add('SEC_SSRF_USER_URL', 'HIGH', n,
              `request target is built from ${triggerType} trigger input (${ref}.outputs) — whoever can `
              + 'reach the trigger chooses the URL',
              'pin the host (an environment variable or a connection) and let the request own only '
              + 'a path segment built from validated values. As written, a caller of this '
              + "trigger can aim the platform's own network position at an internal host");
          }
        }
      }
    }

    // --- credentials pulled into the flow ---------------------------------
    if (!skipped && r === 'standard_entities_get_connection_details' && get(i, 'includeCredentials') === true) {
      add('SEC_CREDS_INTO_FLOW', 'MEDIUM', n,
        "connection credentials are pulled into the run's data (includeCredentials=true)",
        'keep includeCredentials off unless the credential must be handed to a third party; once it is in '
        + 'node outputs it is in the run record, node-level logs and any object it is written to');
    }

    // --- public file URLs --------------------------------------------------
    if (!skipped && r === 'utility_by_unifyapps_generate_public_url') {
      const expiry = get(i, 'expiryTime');
      const short = isNumber(expiry) && expiry > 0 && expiry <= 24;
      add('SEC_PUBLIC_FILE_URL', short ? 'LOW' : 'MEDIUM', n,
        'a file is exposed as a public URL'
        + (short ? ` (expiryTime=${asText(expiry)}h)` : expiry != null ? ` (expiryTime=${asText(expiry)})` : ' (no expiry set)'),
        'keep the expiry short and the file non-sensitive; a public URL is readable by anyone who '
        + 'holds it, with no login, no tenant and no permission check');
    }

    // --- SQL built by string concatenation --------------------------------
    if (!skipped && SQL_RES.has(r)) {
      const query = asText(or(or(get(i, 'query'), get(i, 'sql')), ''));
      if (query) {
        const concat = /\{\{[^}]*\}\}/.test(query) && /(['"]\s*\+|\+\s*['"]|\)\s*\+\s*)/.test(query);
        const pillInQuote = /'[^']*\{\{[^}]*\}\}[^']*'/.test(query);
        if (concat || pillInQuote) {
          add('SEC_SQL_CONCAT', 'HIGH', n,
            'SQL is assembled from workflow values inside the query text',
            'pass values as parameters/bindings instead of splicing them into the SQL; a value carrying '
            + 'a quote and a statement changes what the query does');
        }
      }
    }

    // --- triggers ----------------------------------------------------------
    if (!skipped && START_TYPES.has(get(n, 'type'))) {
      const triggerType = upper(or(get(or(get(n, 'trigger'), {}), 'type'), ''));
      if (EXTERNAL_TRIGGERS.has(triggerType)) {
        const keys = Object.keys(or(get(n, 'inputs'), {}));
        const authish = keys.filter(key => /(auth|token|secret|apikey|api_key|policy|profile|verif|signature)/i.test(key));
        if (!authish.length) {
          add('SEC_OPEN_TRIGGER', 'MEDIUM', n,
            `${triggerType} trigger declares no authentication in the definition`,
            'confirm on the tenant which access profile / endpoint policy guards this trigger and say so '
            + 'in the review. If nothing does, the automation runs for anyone who knows the URL');
        }
      }
    }

    // --- session variables holding a token --------------------------------
    if (r === 'variable_by_unifyapps_set_session_variable' || r === 'variable_by_unifyapps_create_variables') {
      for (const [key, value] of isDict(i) ? Object.entries(i) : []) {
        if (typeof value === 'string' && /(token|secret|password|key)/i.test(key)
            && !NOT_SECRET_KEYS.test(key) && isLiteralSecret(value)) {
          add('SEC_TOKEN_IN_VARIABLE', 'HIGH', n,
            `session variable '${key}' is set to a literal secret`,
            'set it from the connection/environment instead; session variables are readable by later '
            + 'nodes and are echoed into run details');
        }
      }
    }
  }

  // -------------------------------------------------------------- best practice
  const ids = new Set(byId.keys());

  for (const n of nodes) {
    const r = res(n);
    const i = or(get(n, 'inputs'), {});
    const loops = enclosingLoops(n, byId);

    // dangling datapill: a reference no node can produce. Grouped per reference: one removed node
    // leaves dozens of live datapills behind, and thirty lines saying so is one finding, not thirty.
    const dangling = new Map();
    for (const [at, text] of walkStrings(or(get(n, 'inputs'), {}))) {
      for (const ref of new Set(datapills(text))) {
        if (ROOT_SCOPES.has(ref) || ids.has(ref) || get(n, 'id') === ref) continue;
        if (!dangling.has(ref)) dangling.set(ref, []);
        dangling.get(ref).push(`inputs.${at}`);
      }
    }
    for (const [ref, paths] of dangling) {
      const shown = paths.slice(0, 3).join(', ') + (paths.length > 3 ? ` (+${paths.length - 3} more)` : '');
      add('BP_DANGLING_REF', 'ERROR', n,
        `'${ref}' is referenced but is not a node in this flow: ${shown}`,
        're-point the datapill at a real node, or delete it. A dangling reference does not fail at save '
        + 'time — it resolves to null at run time, and the null travels downstream');
    }

    if (get(n, 'skip') === true) {
      add('BP_SKIPPED_NODE', 'LOW', n,
        'node is skipped (skip=true) but still saved in the definition',
        'delete it. A skipped node is a live node that does not run: it hides intent, survives export, and '
        + 'reads as an active step in every review of this flow');
    }

    if (LOOPS.has(r)) {
      const depth = loops.length + 1;
      if (depth > 2) {
        add('BP_NESTED_LOOPS_3', 'MEDIUM', n,
          `loop nested ${depth} levels deep (attempted: not proven at scale this deep)`,
          'flatten to at most 2 levels: a batch sub-automation per outer page, or a set operation '
          + '(Run SQL query on list) instead of the inner scan');
      }
      if (get(i, 'captureIterations') === true) {
        add('BP_CAPTURE_ITERATIONS', 'LOW', n,
          'captureIterations=true',
          "turn it off once testing is done; it records every iteration's input and output, and "
          + 'can use up the run\'s memory and delay run reporting on a long loop. Trade-off: with it off you cannot '
          + 'read one past iteration back');
      }
      const batchSize = get(i, 'batchSize');
      if (isNumber(batchSize) && batchSize > 1000) {
        add('BP_BATCH_TOO_BIG', 'MEDIUM', n,
          `batchSize=${whole(batchSize)}`,
          'keep it <= 1000; large batches are one blocking unit and blow the per-execution resource budget');
      }
    }

    if (r === 'loop_for_each') {
      const listSource = get(i, 'listSource');
      if (!truthy(listSource)) {
        add('BP_FOR_EACH_NO_LIST', 'HIGH', n,
          'for-each loop with no listSource',
          'map a list into it; an unmapped for-each iterates nothing and the body silently never runs');
      } else if (!asText(listSource).includes('{{') && !asText(listSource).startsWith('[')) {
        add('BP_FOR_EACH_NO_LIST', 'MEDIUM', n,
          `listSource is a fixed value (${asText(listSource).slice(0, 40)})`,
          'map the list from the node that produces it; a hard-coded list in a for-each is a '
          + 'batch call configured as a fixed list');
      }
    }

    if (r === 'callables_call_automation_batch') {
      const parametersList = get(i, 'parametersList');
      const source = isDict(parametersList) ? get(parametersList, 'source') : null;
      if (typeof source === 'string' && source.includes('{{')) {
        const children = childResources(bundle, asText(get(i, 'automationId')));
        const reads = [...STORAGE_READS].filter(name => children.has(name)).sort();
        add('BP_BATCH_CALL_UNBOUNDED', reads.length ? 'MEDIUM' : 'LOW', n,
          `batch call over a run-time list (${source.trim().slice(0, 60)}): every item starts a child at once, `
          + 'with no cap' + (reads.length ? `; each child runs ${reads.join(', ')}` : ''),
          'cap it: page the list through a for-each loop with a batchSize, or bound the list where it is '
          + 'built. distributeWorkflowLoad (CHECK_23) spreads the children over pods but does not cap them. '
          + 'Every extra trigger starts the whole batch again, so a few at once can overload the database the children read');
      }
    }

    if (r === 'loop_while') {
      const condition = or(get(i, 'condition'), {});
      const ops = new Set();
      const trivial = [];
      const flags = [];
      if (isDict(condition)) {
        const filters = or(get(condition, 'filters'), []);
        for (const each of Array.isArray(filters) ? filters : []) {
          const entry = or(each, {});
          const filter = or(get(entry, 'filter'), {});
          const op = upper(or(get(filter, 'operator'), ''));
          const prop = or(get(entry, 'property'), '');
          const value = get(filter, 'value');
          if (op) ops.add(op);
          const propLiteral = prop != null && !asText(prop).includes('{{');
          const valueLiteral = value != null && !asText(value).includes('{{');
          if (propLiteral && valueLiteral && asText(prop) === asText(value)) trivial.push(asText(prop)); // '1' == '1': always true
          else flags.push(asText(prop)); // two different literals, or a literal against a datapill
        }
      }
      if (trivial.length) {
        // `while (1 == 1)` with a break in the body is the shipped idiom for "loop until a condition
        // inside decides": it ends, so it is a note; without a break nothing can end it. The break may
        // sit at any depth inside the loop, but it ends the loop it is directly in: a break in an inner
        // loop leaves this one running, so only a break whose innermost loop is this one counts.
        const id = get(n, 'id');
        const body = nodes.filter(b => containers(b, byId).some(([head, kind]) => head === id && kind === 'l'));
        const hasBreak = body.some(b => res(b) === 'break' && enclosingLoops(b, byId)[0] === id && id !== undefined);
        add('BP_WHILE_NO_CAP', hasBreak ? 'LOW' : 'MEDIUM', n,
          `while-loop condition cannot become false (${trivial.slice(0, 3).join(', ')})`
          + (hasBreak ? ', ending only on the break inside the body' : ', with no break inside'),
          'a condition whose property equals its value is true on every pass. Ending it on a break is '
          + 'fine if every path reaches that break; otherwise give it a counter the body increments and a '
          + 'max, so a payload that never satisfies the break cannot hold the run');
      } else if (!['LT', 'LTE', 'GT', 'GTE'].some(op => ops.has(op))) {
        add('BP_WHILE_NO_CAP', 'LOW', n,
          `while-loop driven only by ${flags.slice(0, 2).join(', ') || 'a flag'}, with no numeric guard`,
          'a flag-based loop is the accepted paging shape, so this is a note: make sure the body can '
          + 'also end it (a fetch that returns an empty page flips the flag, a failing call must not leave '
          + 'it set) or add an iteration cap as the second filter');
      }
    }

    if (r === 'if_else_condition' && !truthy(or(get(i, 'filters'), []))) {
      add('BP_IF_NO_FILTER', 'MEDIUM', n,
        'if-else with no condition filter',
        'add the filter, or delete the node: an unfiltered if-else takes one branch for every input');
    }

    if (HTTP_RES.has(r)) {
      const timeout = get(i, 'requestTimeoutInSecs');
      if (timeout == null || timeout === -1) {
        add('BP_HTTP_NO_TIMEOUT', 'MEDIUM', n,
          'outbound call with no timeout (-1 / unset)',
          'set one. With no timeout a slow target holds a workflow thread until the run is killed, and '
          + 'the run itself is what the caller is waiting on');
      } else if (isNumber(timeout) && timeout >= 60 && get(i, 'isAsync') !== true) {
        add('BP_HTTP_SYNC_LONG', 'LOW', n,
          `timeout ${whole(timeout)}s but the call is synchronous`,
          'make a >=60s call async (or shorten it) so the wait does not hold the run\'s thread');
      }
      const options = or(get(n, 'options'), {});
      const retry = or(get(options, 'retryConfig'), {});
      if (get(retry, 'enabled') !== true) {
        add('BP_HTTP_NO_RETRY', 'LOW', n,
          'retries are not enabled on an outbound call',
          'enable retry with back-off for timeouts and 5xx; a single 502 currently fails the whole run');
      }
      if (get(options, 'stepError') === 'MANUAL' && !hasErrorPath(get(n, 'id'), byId)) {
        add('BP_HTTP_NO_ERROR_PATH', 'MEDIUM', n,
          'step error is MANUAL but no error-path node is attached',
          "wire the error branch (groupId '<node>@<group>@error') or switch the node to STOP if the "
          + 'failure must fail the run — MANUAL with nothing attached swallows the error');
      }
      const base = get(i, 'baseUrl');
      if (typeof base === 'string' && base && !base.includes('{{')) {
        add('BP_HARDCODED_BASE_URL', 'LOW', n,
          `base URL is hard-coded (${base.slice(0, 60)})`,
          'move it to an environment variable: the tenant, the stage and the DR environment then differ by '
          + 'configuration, not by a code change and a redeploy');
      }
    }

    if (r === 'schedule_default') {
      const unit = upper(or(get(i, 'frequency'), ''));
      const interval = toFloat(or(get(i, 'interval'), 0));
      const everySeconds = interval === null ? null : interval * (PER_UNIT_SECONDS[unit] ?? 0);
      if (everySeconds !== null && everySeconds > 0 && everySeconds < 60) {
        add('BP_SCHEDULE_TOO_FREQUENT', 'LOW', n,
          `schedule every ${asText(get(i, 'interval'))} ${unit.toLowerCase()} (${whole(everySeconds)}s)`,
          'keep schedules at a minute or more; a sub-minute schedule queues runs faster than they can be '
          + 'executed and it is the run history that grows without bound');
      }
    }

    // wait-for-signal/latch: the wait is bounded by duration+unit. Emit and the loop variants are not waits.
    if (typeof r === 'string' && r.includes('wait') && !r.includes('emit') && !r.endsWith('_loop')) {
      const present = ['duration', 'timeout', 'timeoutInSeconds'].filter(key => get(i, key) != null);
      if (!present.length) {
        add('BP_SIGNAL_NO_TIMEOUT', 'MEDIUM', n,
          'wait-for-signal with no duration or timeout',
          'set one (duration + unit). A wait with no bound parks the run in progress until the platform '
          + 'kills it, and it does not come back on its own when the signaller dies');
      }
    }

    if (LLM_HINT.test(r)) {
      for (const key of ['max_tokens', 'maxTokens', 'max_output_tokens', 'maxCompletionTokens']) {
        const value = get(i, key);
        if (isNumber(value) && value > 0) {
          add('BP_MODEL_LIMIT_HARDCODED', 'LOW', n,
            `${key}=${whole(value)} typed into the node`,
            "map it from the model's own config; a hard-coded limit larger than the model allows fails "
            + 'the call (64k against a 32768-token model)');
        }
      }
    }
  }
  return out;
}

export function load(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read ${file}: ${error.message}`);
  }
}

export function nameOf(doc, file) {
  for (const key of ['name', 'lcName']) {
    if (isDict(doc) && truthy(get(doc, key))) return doc[key];
  }
  const wf = or(findWorkflow(doc), {});
  return or(get(wf, 'name'), path.basename(file));
}

export function verdict(findings) {
  const severities = new Set(findings.map(found => found.severity));
  if (severities.has('ERROR') || severities.has('HIGH')) return 'BLOCK';
  if (severities.has('MEDIUM')) return 'REVIEW';
  if (severities.has('LOW')) return 'PASS-WITH-NOTES';
  return 'PASS';
}

// ---------------------------------------------------------------- command line

/** A command line that cannot run. Its exitCode is 2. */
export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.exitCode = 2;
  }
}

/**
 * Reads `argv` against `spec`: {flags: {'--name': 'value' | 'append' | 'switch'}, choices: {'--name': [...]}}.
 * Returns {files, '--name': value}. An unknown flag or a value outside its choices is a UsageError.
 */
export function parseArgs(argv, spec) {
  const parsed = { files: [] };
  for (let index = 0; index < argv.length; index += 1) {
    let arg = argv[index];
    let inline;
    if (arg.startsWith('--') && arg.includes('=')) [arg, inline] = [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)];
    if (!arg.startsWith('-') || arg === '-') {
      parsed.files.push(arg);
      continue;
    }
    const kind = spec.flags[arg];
    if (!kind) throw new UsageError(`unrecognized arguments: ${argv[index]}`);
    if (kind === 'switch') {
      parsed[arg] = true;
      continue;
    }
    const value = inline ?? argv[index += 1];
    if (value === undefined) throw new UsageError(`argument ${arg}: expected one argument`);
    const choices = spec.choices?.[arg];
    if (choices && !choices.includes(value)) throw new UsageError(`argument ${arg}: invalid choice: '${value}'`);
    if (kind === 'append') (parsed[arg] ??= []).push(value);
    else parsed[arg] = value;
  }
  return parsed;
}

/** Counts in first-seen order, most first, as a list of [key, count]. */
export function mostCommon(keys) {
  const counts = new Map();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

/** Compares two values the way a sorted report orders them. */
export function compareText(a, b) {
  const left = asText(a);
  const right = asText(b);
  return left < right ? -1 : left > right ? 1 : 0;
}

function fileStem(file) {
  const base = path.basename(file);
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

const write = (stream) => (text) => stream.write(text);

/** Runs the command line. Answers the exit code; a UsageError carries exit code 2. */
export function main(argv = process.argv.slice(2), { out = write(process.stdout), err = write(process.stderr) } = {}) {
  const print = (text = '') => out(`${text}\n`);
  const args = parseArgs(argv, {
    flags: { '--rule': 'append', '--family': 'value', '--min-severity': 'value', '--json': 'value', '--list-rules': 'switch' },
    choices: { '--family': ['security', 'best-practice'], '--min-severity': Object.keys(SEV_ORDER) },
  });
  const minSeverity = args['--min-severity'] ?? 'LOW';

  if (args['--list-rules']) {
    for (const rule of Object.keys(FAMILY).sort()) print(`${rule.padEnd(28)} ${FAMILY[rule].padEnd(14)} ${BPC[rule] ?? ''}`);
    return 0;
  }
  const files = args.files;
  if (!files.length) throw new UsageError('give files or --list-rules');

  const all = [];
  const docs = [];
  for (const file of [...new Set(files)].sort()) {
    let doc;
    try {
      doc = load(file);
    } catch (error) {
      err(`skip ${file}: ${error.message}\n`);
      continue;
    }
    const wf = findWorkflow(doc);
    if (!truthy(wf)) {
      err(`skip ${file}: no workflow nodes found\n`);
      continue;
    }
    docs.push([file, doc, wf]);
  }
  const bundle = {};
  for (const [file, doc, wf] of docs) {
    const id = or(isDict(doc) ? get(doc, 'id') : null, fileStem(file));
    bundle[asText(id)] = new Set(or(get(wf, 'nodes'), []).map(res));
  }
  for (const [file, doc, wf] of docs) {
    for (const found of lint(wf, bundle)) {
      if (args['--rule'] && !args['--rule'].includes(found.rule)) continue;
      if (args['--family'] && found.family !== args['--family']) continue;
      if (SEV_ORDER[found.severity] > SEV_ORDER[minSeverity]) continue;
      found.file = file;
      found.automation = nameOf(doc, file);
      found.bpc = BPC[found.rule] ?? null;
      all.push(found);
    }
  }

  all.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity]
    || compareText(a.automation, b.automation) || compareText(a.node, b.node));
  if (files.length > 1) {
    print('## Findings by rule\n');
    for (const [rule, count] of mostCommon(all.map(found => found.rule))) print(`- ${rule}: ${count}`);
    print();
  }

  let current = null;
  for (const found of all) {
    if (found.automation !== current) {
      current = found.automation;
      print(`\n### ${asText(current)}  (${found.file})  verdict ${verdict(all.filter(other => other.automation === current))}`);
    }
    const bpc = found.bpc ? `  [BPC ${found.bpc}]` : '';
    print(`- [${found.severity}] ${found.rule} node=${asText(found.node)} (${asText(found.resource)}) `
      + `"${asText(found.title)}": ${found.message}${bpc}\n    fix: ${found.fix}`);
  }

  if (files.length === 1) print();
  print(`verdict: ${verdict(all)}  (${all.length} findings, ${all.filter(found => found.family === 'security').length} security)`);
  if (!all.length) print('no findings');

  if (args['--json']) fs.writeFileSync(args['--json'], JSON.stringify({ verdict: verdict(all), findings: all }, null, 1));
  return verdict(all) === 'BLOCK' ? 1 : 0;
}

/** Runs `main` as a program: a usage error prints and exits 2. */
export function runCli(entry) {
  try {
    process.exitCode = entry() ?? 0;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = error.exitCode ?? 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) runCli(() => main());
