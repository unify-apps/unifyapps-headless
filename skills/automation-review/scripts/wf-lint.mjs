#!/usr/bin/env node
// Static performance lint for UnifyApps automations (WORKFLOW_DEFINITION JSON).
//
// Flags the design patterns that made real automations slow, run out of memory, hang or fail
// across pods, each with the fix that worked. Offline and read-only.
//
//   node wf-lint.mjs <file.json> [<file.json> ...]
//   node wf-lint.mjs <file> --rule N_PLUS_ONE_READ     # one rule
//   node wf-lint.mjs <file> --json out.json            # machine-readable findings
//
// Accepts a repo asset (deployedAssets.LAST_DEPLOYED / latestAsset), a draft from the API
// ({nodes, edges, settings}), or anything nesting one of those. Severity words (ERROR, HIGH,
// MEDIUM, LOW) are this linter's own; review.mjs maps them. LOOP_WHILE_NO_CAP stays beside
// wf-review.mjs's BP_WHILE_NO_CAP because the two rules fire on different inputs.
//
// Findings are hints: each names the node and the rule. Read the node before changing it: a loop
// over 5 records does not need a batch node. Rank by how hot the path is.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  asText, compareText, containers, findWorkflow, get, isDict, isNumber, load, mostCommon, nameOf, or, parseArgs, repr,
  res, runCli, truthy, UsageError,
} from './wf-review.mjs';
import { withRefs } from './performance.mjs';

export { findWorkflow, res, nameOf, load, containers };

export const SEV_ORDER = { ERROR: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
// The in-product Best Practice Checks each rule overlaps, printed with the finding so both agree.
export const BPC = {
  PER_RECORD_WRITE_IN_LOOP: 'CHECK_26 storage op inside loop',
  ACCUMULATE_ROWS_IN_LOOP: 'CHECK_27 list add item inside loop',
  FETCH_NO_PROJECTION: 'CHECK_78 fetch returns all columns',
  HTTP_IN_LOOP: 'CHECK_15 cache for Custom HTTP inside loops',
  LOOP_WHILE_NO_CAP: 'CHECK_10 infinite loop risk',
  EXCEL_WRITE_IN_LOOP: 'CHECK_74 Excel row by row inside loop',
};

export const PER_RECORD_WRITES = new Set([
  'storage_by_unifyapps_create_record',
  'storage_by_unifyapps_update_record_by_id',
  'storage_by_unifyapps_update_record_fields_by_id',
  'storage_by_unifyapps_upsert_record',
  'storage_by_unifyapps_delete_record_by_id',
]);
export const PER_RECORD_READS = new Set([
  'storage_by_unifyapps_get_record_by_id',
  'storage_by_unifyapps_fetch_records',
  'storage_by_unifyapps_count_records',
]);
export const LOOPS = new Set(['loop_for_each', 'loop_while']);

export function enclosingLoops(node, byId) {
  return containers(node, byId)
    .filter(([head, kind]) => kind === 'l' && LOOPS.has(res(get(byId, head) ?? {})))
    .map(([head]) => head);
}

export const DATA_SOURCES = ['storage_by_unifyapps_fetch_records', 'standard_entities_fetch_entities',
  'analytics_by_unifyapps_query_reports', 'analytics_by_unifyapps_execute_query',
  'custom_http_endpoint_execute', 'salesforce_execute_soql', 'storage_by_unifyapps_semantic_query_records'];

/** True when the loop iterates records or rows or pages (loop_while), directly or from an enclosing data-driven loop. */
export function dataDriven(loopId, byId, seen = new Set()) {
  if (seen.has(loopId)) return false;
  seen.add(loopId);
  const loop = or(get(byId, loopId), {});
  if (res(loop) === 'loop_while') return true;
  const source = asText(or(get(or(get(loop, 'inputs'), {}), 'listSource'), ''));
  const ancestors = enclosingLoops(loop, byId);
  for (const match of source.matchAll(/\{\{\s*([\p{L}\p{N}_-]+)\.outputs/gu)) {
    const ref = match[1];
    if (DATA_SOURCES.includes(res(get(byId, ref) ?? {}))) return true;
    if (ancestors.includes(ref) && dataDriven(ref, byId, seen)) return true;
  }
  return false;
}

/** Fixed page limit of the fetch feeding the loop's list, or null when it is missing, dynamic or not a fetch. */
export function fetchLimit(loopId, byId, seen = new Set()) {
  if (seen.has(loopId)) return null;
  seen.add(loopId);
  const loop = or(get(byId, loopId), {});
  const source = asText(or(get(or(get(loop, 'inputs'), {}), 'listSource'), ''));
  const ancestors = enclosingLoops(loop, byId);
  for (const match of source.matchAll(/\{\{\s*([\p{L}\p{N}_-]+)\.outputs/gu)) {
    const ref = match[1];
    const nodeRef = get(byId, ref) ?? {};
    if (res(nodeRef) === 'storage_by_unifyapps_fetch_records') {
      const page = get(or(get(nodeRef, 'inputs'), {}), 'page');
      const limit = isDict(page) ? get(page, 'limit') : undefined;
      return typeof limit === 'number' && Number.isFinite(limit) ? limit : null;
    }
    if (ancestors.includes(ref)) {
      const inner = fetchLimit(ref, byId, seen);
      if (inner !== null) return inner;
    }
  }
  return null;
}

/** Severity of a per-item HTTP or sub-automation call in a loop.
 * A data-driven single-item loop is high when its list can grow past 200 rows (fixed fetch limit over 200,
 * missing or run-time limit, or a for-each inside a paging loop_while) and medium when a fetch caps it at 200 or
 * less. Loops that were not high before keep their old severity. */
export function callLoopSeverity(loops, byId, hot, singleItemHot) {
  if (!singleItemHot) return 'LOW';
  for (const loopId of loops) {
    const loop = or(get(byId, loopId), {});
    if (res(loop) !== 'loop_for_each' || !dataDriven(loopId, byId)) continue;
    if (enclosingLoops(loop, byId).some(ancestor => res(get(byId, ancestor) ?? {}) === 'loop_while')) return 'HIGH';
    const limit = fetchLimit(loopId, byId);
    if (limit === null || limit > 200) return 'HIGH';
  }
  return 'MEDIUM';
}

const LLM_RESOURCE = /(openai|azure_openai|litellm|anthropic|bedrock|gemini|call_llm|completion|invoke_agent)/;

export function lint(wf) {
  const nodes = or(get(wf, 'nodes'), []);
  const byId = new Map(nodes.map(node => [get(node, 'id'), node]));
  const settings = or(get(wf, 'settings'), {});
  const out = [];

  const add = (rule, severity, n, message, fix) => {
    out.push({ rule, severity, node: n ? get(n, 'id') ?? null : '-', resource: n ? res(n) : '-', message, fix: withRefs(rule, fix) });
  };

  for (const n of nodes) {
    const r = res(n);
    const type = get(n, 'type');
    const inputs = or(get(n, 'inputs'), {});
    const loops = enclosingLoops(n, byId);
    const inLoop = loops.length > 0;
    const hot = loops.some(loop => dataDriven(loop, byId));
    const loopSeverity = hot ? 'HIGH' : 'LOW';
    const singleItemHot = loops.some(loopId => res(get(byId, loopId) ?? {}) === 'loop_for_each'
      && get(or(get(get(byId, loopId), 'inputs'), {}), 'repeatMode') !== 'BATCH' && dataDriven(loopId, byId));

    // --- wiring errors -------------------------------------------------
    if (r === 'callables_call_automation_batch' && type !== 'CALL_WORKFLOW') {
      add('BATCH_NODE_TYPE', 'ERROR', n,
        `batch node typed ${asText(type)}; engine routes it to the connector executor`,
        "set type=CALL_WORKFLOW (error otherwise: 'No config found for resource "
        + "callables_call_automation_batch in app callables'); saveAndDeploy with the current version");
    }

    // --- N+1 and per-record work inside loops ---------------------------
    if (inLoop && PER_RECORD_WRITES.has(r)) {
      add('PER_RECORD_WRITE_IN_LOOP', loopSeverity, n,
        `one storage write per iteration of loop ${loops[0]}`,
        'collect the rows and write them once with one bulk upsert');
    }
    if (inLoop && PER_RECORD_READS.has(r)) {
      add('N_PLUS_ONE_READ', loopSeverity, n,
        `storage read per iteration of loop ${loops[0]}`,
        'fetch the related records once before the loop and join them by key');
    }
    if (inLoop && r === 'callables_call_automation') {
      let subflowSeverity;
      if (get(inputs, 'synchronous') === false) subflowSeverity = 'LOW';
      else if (singleItemHot) subflowSeverity = callLoopSeverity(loops, byId, hot, singleItemHot);
      else subflowSeverity = hot ? 'MEDIUM' : 'LOW';
      add('SEQUENTIAL_SUBFLOW_IN_LOOP', subflowSeverity, n,
        `sub-automation called once per iteration of loop ${loops[0]} (loops are strictly sequential)`,
        'call the sub-automation in bounded chunks with a batch callable');
    }
    if (inLoop && r === 'custom_http_endpoint_execute') {
      add('HTTP_IN_LOOP', callLoopSeverity(loops, byId, hot, singleItemHot), n,
        `HTTP call per iteration of loop ${loops[0]}`,
        'use a bulk endpoint or a batch callable instead of one call per item');
    }
    if (inLoop && r === 'excel_by_unifyapps_append_files') {
      add('APPEND_IN_LOOP', 'HIGH', n, 'Excel append inside a loop re-reads/re-writes the growing file each pass',
        'collect the chunk files and append them once after the loop');
    }

    if (inLoop && (r === 'excel_by_unifyapps_write_list_to_sheet' || r === 'excel_by_unifyapps_list_to_excel_file')) {
      add('EXCEL_WRITE_IN_LOOP', hot ? 'HIGH' : 'MEDIUM', n,
        `Excel sheet write per iteration of loop ${loops[0]}`,
        'append pages with csv_by_unifyapps_append_list_to_csv_file and convert to XLSX once after the loop');
    }
    if (inLoop && typeof r === 'string' && r.includes('download')) {
      add('DOWNLOAD_IN_LOOP', hot ? 'MEDIUM' : 'LOW', n, `file download per iteration of loop ${loops[0]}`,
        'download the file once before the loop only if it is the same file');
    }
    if (inLoop && LLM_RESOURCE.test(r)) {
      add('LLM_IN_LOOP', singleItemHot ? 'HIGH' : hot ? 'MEDIUM' : 'LOW', n,
        `LLM call per iteration of loop ${loops[0]}`,
        'batch several items into one prompt, or run the calls in a batch callable');
    }
    if (inLoop && r === 'analytics_by_unifyapps_execute_query' && /\bOFFSET\b/i.test(asText(or(get(inputs, 'query'), '')))) {
      add('DEEP_OFFSET_SQL_IN_LOOP', 'MEDIUM', n, 'SQL paged with OFFSET inside a loop',
        'page by a stable key instead of a deep OFFSET');
    }
    if (r === 'loop_while') {
      const condition = get(inputs, 'condition');
      const filters = isDict(condition) ? or(get(or(condition, {}), 'filters'), []) : [];
      const ops = new Set((Array.isArray(filters) ? filters : []).map(each => get(or(get(or(each, {}), 'filter'), {}), 'operator')));
      if (!['LT', 'LTE', 'GT', 'GTE'].some(op => ops.has(op))) {
        add('LOOP_WHILE_NO_CAP', 'LOW', n, 'loop_while has no numeric bound in its condition',
          'add an iteration counter and a max (e.g. counter LT 500) next to the hasMore flag; a flag that '
          + 'never flips keeps the run in the loop indefinitely (seen: a while loop still running after 2 months)');
      }
    }

    // --- fetch sizing ---------------------------------------------------
    if (r === 'storage_by_unifyapps_fetch_records') {
      const page = isDict(get(inputs, 'page')) ? get(inputs, 'page') : {};
      const limit = get(page, 'limit');
      if (isNumber(limit) && limit > 50000) {
        add('FETCH_PAGE_TOO_BIG', 'HIGH', n, `page limit ${Math.trunc(Number(limit))}`,
          'keep pages <= 50000 unless rows are tiny (projected fields): the api<->entity gRPC message cap is 100MB; a 100k page of 90-col rows was ~111MB -> RESOURCE_EXHAUSTED');
      }
      if (inLoop && isNumber(limit) && limit < 2000 && get(inputs, 'numberOfRecordsToFetch') !== 'SINGLE') {
        add('SMALL_PAGE_IN_LOOP', 'MEDIUM', n, `paging loop fetches ${Math.trunc(Number(limit))} rows per iteration`,
          "raise the page to the connector's documented maximum, 5k to 50k rows");
      }
      if (!truthy(get(inputs, 'fields')) && get(inputs, 'numberOfRecordsToFetch') !== 'SINGLE' && inLoop) {
        add('FETCH_NO_PROJECTION', 'LOW', n, 'full records fetched in a loop',
          'project only the fields the step reads; field names need the properties. prefix');
      }
    }

    // --- exports ----------------------------------------------------------
    if (r === 'storage_by_unifyapps_export_records') {
      const fileType = get(inputs, 'fileType');
      if (typeof fileType === 'string' && fileType && !fileType.includes('{{') && fileType !== fileType.toUpperCase()) {
        add('EXPORT_FILETYPE_CASE', 'ERROR', n, `fileType '${fileType}'`,
          'use the enum value in UPPERCASE (XLSX/CSV); lowercase throws No enum constant FileType');
      }
      const fields = get(inputs, 'fieldsToExport');
      if (Array.isArray(fields) && fields.length && fields.every(field => typeof field === 'string' && !field.startsWith('{{'))) {
        const bare = fields.filter(field => !field.startsWith('properties_'));
        if (bare.length) {
          add('EXPORT_FIELD_NAMES', 'HIGH', n, `fieldsToExport has bare names e.g. ${repr(bare.slice(0, 3))}`,
            'for custom objects use the aggregation name properties_<field>; bare names match nothing '
            + '-> file with the right row count and zero cells');
        }
      }
    }
    // --- builder render ---------------------------------------------------
    if (r === 'variable_by_unifyapps_create_variables') {
      const schema = isDict(get(inputs, 'outputSchema')) ? or(get(inputs, 'outputSchema'), {}) : {};
      if (isDict(inputs) && Object.hasOwn(inputs, 'outputSchema') && !truthy(get(schema, 'schema'))) {
        add('CREATE_VARS_NO_SCHEMA', 'LOW', n, 'create_variables has an empty outputSchema stub',
          'fill inputSchema.schema + outputSchema.schema per variable (API-authored flows otherwise run '
          + 'but render empty update-variable panels in the builder)');
      }
    }

    // --- groovy -----------------------------------------------------------
    if (r === 'code_by_unifyapps_groovy') {
      const code = typeof get(inputs, 'code') === 'string' ? get(inputs, 'code') : '';
      if (/^\s*import\s+[\p{L}\p{N}_.]+/mu.test(code)) {
        add('GROOVY_IMPORT', 'LOW', n, 'groovy node uses import',
          "a tenant that limits which classes a script may import rejects it ('unable to resolve class'); use core String/"
          + 'collection methods, no imports');
      }
      if (/\bJsonSlurper\s*\(/.test(code) && !code.includes('JsonSlurperClassic')) {
        add('GROOVY_LAZYMAP', 'MEDIUM', n, 'JsonSlurper returns a lazily-parsed LazyMap',
          'use JsonSlurperClassic (LazyMap serialized concurrently by reporting -> random {} / first-key-only output)');
      }
      if (inLoop && code.length > 0 && /\.(substring|trim)\(/.test(code) && /\bwhile\s*\(|\bfor\s*\(/.test(code)) {
        add('GROOVY_STRING_CHURN', 'LOW', n, 'string slicing inside nested loops',
          'check for O(n^2) substring/trim chunking (a document chunker allocated ~16 GB/doc this way); walk indices instead');
      }
    }

    // --- in-loop accumulation ----------------------------------------------
    if (inLoop && (r === 'variable_by_unifyapps_add_item_to_list' || r === 'variable_by_unifyapps_add_items_to_list')) {
      add('ACCUMULATE_ROWS_IN_LOOP', 'LOW', n, `list grows every iteration of loop ${loops[0]}`,
        'accumulate small handles (file refs, ids, counts), not full rows; rows belong in a helper object '
        + '(bulk_create) or a file');
    }
  }

  // --- workflow level -------------------------------------------------------
  const runtimes = new Map();
  for (const n of nodes) {
    const inputs = or(get(n, 'inputs'), {});
    for (const key of ['runtimeType', 'triggerWorkflowWithRuntimeType']) {
      const value = get(inputs, key);
      if (typeof value === 'string') runtimes.set(value, (runtimes.get(value) ?? 0) + 1);
    }
  }
  const heavy = nodes.filter(n => res(n) === 'storage_by_unifyapps_export_records' || res(n) === 'excel_by_unifyapps_append_files');
  if (heavy.length && runtimes.get('IN_MEMORY')) {
    add('HEAVY_WORK_IN_MEMORY', 'MEDIUM', heavy[0],
      'export/append work in a flow that triggers IN_MEMORY runtimes',
      'IN_MEMORY runs the export job inside the run\'s own process, which has little disk, and a restart '
      + 'there loses the whole run; run large exports in DEFAULT runtime');
  }
  const hotFlow = nodes.some(n => res(n) === 'loop_while' || (LOOPS.has(res(n)) && dataDriven(get(n, 'id'), byId)))
    || nodes.some(n => res(n) === 'callables_call_automation_batch');
  if (get(settings, 'enableNodeLevelLogging') === true && hotFlow) {
    add('NODE_LOGGING_ON_HOT', 'LOW', null, 'node-level logging on a flow with data-driven loops / batch fan-out',
      'every node execution in every iteration is reported; high-volume flows with node logging on are a '
      + 'common cause of run history arriving late and the platform slowing down. '
      + 'Keep it on only while debugging');
  }
  if (get(settings, 'enableVariableLogging') === true && nodes.length > 30) {
    add('VARIABLE_LOGGING_ON', 'LOW', null, 'enableVariableLogging on a large flow',
      'fine for debugging; on hot production flows turn it off (every variable write is reported)');
  }
  return out;
}

const write = (stream) => (text) => stream.write(text);

/** Runs the command line. Answers the exit code; a UsageError carries exit code 2. */
export function main(argv = process.argv.slice(2), { out = write(process.stdout), err = write(process.stderr) } = {}) {
  const print = (text = '') => out(`${text}\n`);
  const args = parseArgs(argv, {
    flags: { '--rule': 'append', '--min-severity': 'value', '--json': 'value' },
    choices: { '--min-severity': Object.keys(SEV_ORDER) },
  });
  const minSeverity = args['--min-severity'] ?? 'LOW';
  const files = args.files;
  if (!files.length) throw new UsageError('give at least one file');

  const all = [];
  for (const file of [...new Set(files)].sort()) {
    let doc;
    try {
      doc = load(file);
    } catch (error) {
      err(`skip ${file}: ${error.message}\n`);
      continue;
    }
    const wf = findWorkflow(doc);
    if (!truthy(wf)) continue;
    for (const found of lint(wf)) {
      if (args['--rule'] && !args['--rule'].includes(found.rule)) continue;
      if (SEV_ORDER[found.severity] > SEV_ORDER[minSeverity]) continue;
      found.file = file;
      found.automation = nameOf(doc, file);
      if (Object.hasOwn(BPC, found.rule)) found.bpc = BPC[found.rule];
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
      print(`\n### ${asText(current)}  (${found.file})`);
    }
    const bpc = Object.hasOwn(BPC, found.rule) ? `  [BPC ${BPC[found.rule]}]` : '';
    print(`- [${found.severity}] ${found.rule} node=${asText(found.node)} (${asText(found.resource)}): ${found.message}${bpc}\n    fix: ${found.fix}`);
  }
  if (!all.length) print('no findings');
  if (args['--json']) fs.writeFileSync(args['--json'], JSON.stringify(all, null, 1));
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) runCli(() => main());
