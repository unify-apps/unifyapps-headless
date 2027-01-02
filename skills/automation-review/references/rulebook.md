# Automation review rulebook

Every rule this skill applies to one automation and its callables. `scripts/review.mjs` decides 66 of them from the JSON. A reader judges the rest, using the facts the script prints. `coverage.md` maps each rule to the in-product Best Practice checks.

## Contents

- Severity and verdict
- Decisions this rulebook makes
- Required rules (AR-01 to AR-04)
- New rules (AR-05 to AR-07)
- Performance: the optimised axis
- Rules a reader judges
- Rules the scripts decide
- Known gaps: reader-judged patterns
- Existing rules carried by another rule
- Existing rules left out

## Severity and verdict

Every finding is `critical`, `high`, `medium` or `low`. These are the words the product's check catalogue uses for impact.

| Verdict | When |
|---|---|
| `BLOCK` | Any finding is critical or high |
| `REVIEW` | No critical or high finding, and at least one medium |
| `PASS-WITH-NOTES` | Every finding is low |
| `PASS` | No finding |

Sources that use other words are mapped once. The ported linters' ERROR is critical.

A finding the product and the skill both report appears once, with both ids and the higher of its own severity and the product check's impact. A product row joins one finding only. When several rules cite the same check on the same step, the most severe takes the row, and the rule that comes first in the script output wins a tie.

## Decisions this rulebook makes

Each of these is a decision for this skill. They override the older automation review rules wherever the texts disagree.

1. **Code step size.** A code step passes up to 150 code lines and is medium over 150 (AR-02).
2. **Split, never merge.** The older rule `BP_CONSECUTIVE_CODE` and aord-5.17 say to merge a code step that directly follows another. This rulebook asks for one job per code step, so that rule is not ported. Two adjacent code steps are a finding only when they do the same job and would fit in 150 lines together (AR-03).
3. **No cap on code steps per automation.** Splitting logic into smaller steps raises that count, so no cap is enforced. Code only where nothing native does the job (AR-03) still applies.
4. **Step limit.** An automation is medium over 40 steps (AR-01). The product's CHECK_34 still marks 175 steps or more as high.
5. **Corrected check citations in the ported linters.** The ported rules give the same finding on the same input as the linters they come from. Only the cited check ids changed:

| Rule | The linters cited | This skill cites |
|---|---|---|
| `BP_WHILE_NO_CAP`, `LOOP_WHILE_NO_CAP` | `CHECK_LOOP_2` | `CHECK_10` |
| `BP_NESTED_LOOPS_3` | `CHECK_LOOP_3` | `CHECK_11` |
| `BP_CAPTURE_ITERATIONS` | `CHECK_LOOP_7` | `CHECK_37` |
| `PER_RECORD_WRITE_IN_LOOP` | `CHECK_LOOP_5` | `CHECK_26` |
| `ACCUMULATE_ROWS_IN_LOOP` | `CHECK_LOOP_6` | `CHECK_27` |
| `N_PLUS_ONE_READ` | `CHECK_LOOP_5`, `CHECK_86` | none. CHECK_26 covers writes in a loop and CHECK_86 covers unindexed fields |
| `LLM_IN_LOOP` | `CHECK_18` | none. CHECK_18 is an LLM automation called in batch mode |
| `HEAVY_WORK_IN_MEMORY` | `CHECK_23` | none. CHECK_23 is `distributeWorkflowLoad` on a batch call |
| `BP_FOR_EACH_NO_LIST` | `CHECK_64`, `CHECK_68` | `CHECK_64`. CHECK_68 is a one-item batch list |
| `SEC_SECRET_LITERAL` | `CHECK_39` | `CHECK_39`, `CHECK_99` |
| `SEC_TOKEN_IN_VARIABLE` | none | `CHECK_39` |
| `SEC_SSL_VERIFY_OFF` | none | `CHECK_93` |
| `SEC_PLAINTEXT_URL` | none | `CHECK_94` |
| `SEC_SSRF_USER_URL` | none | `CHECK_90` |

   The `CHECK_LOOP_<n>` names are labels from a code comment in the product's loop check automation. The live ids are the ones the report shows.
6. **The two while-loop rules.** `LOOP_WHILE_NO_CAP` and `BP_WHILE_NO_CAP` differ on a few inputs, so both are ported. When both fire on one node the report shows `BP_WHILE_NO_CAP` once and lists the other as an overlap.
7. **Size never blocks.** AR-01, AR-02, AR-08 and AR-09 stop at medium, so a size finding alone gives REVIEW, not BLOCK. High is kept for correctness, data loss and security. A product row keeps its own impact when it joins a size finding, so CHECK_34 (175 steps or more) and CHECK_44 (nested scope) still make it high.
8. **Performance is a first-class review axis, and a per-item call in a data-driven loop is sized by its list.** A connector, storage, LLM, SQL or callable call made once per item inside a loop that iterates records, rows or pages (`data_driven`), where a batch form exists, is high severity; an HTTP or sub-automation call is high only when the loop's list can be large (see the table). A list taken from an enclosing data-driven loop counts as data-driven too. Only the rules below changed from the linters they come from; every other ported severity stays as ported.

| Rule | Old severity | New severity | Reason |
|---|---|---|---|
| `SEQUENTIAL_SUBFLOW_IN_LOOP` | medium in a data-driven loop, else low | low when the call has `synchronous: false`; otherwise high in a data-driven loop over single items (a `loop_for_each` without `repeatMode: BATCH`) whose list can exceed 200 rows (a fetch with a fixed limit over 200, a missing or run-time limit, or a for-each inside a paging `loop_while`), medium when a fetch caps it at 200 or less, else medium in a data-driven loop, else low | A callable per item is a per-item call where a batch callable exists; a small list or async call is not a blocker. |
| `HTTP_IN_LOOP` | always low | high in a data-driven loop over single items whose list can exceed 200 rows (a fetch with a fixed limit over 200, a missing or run-time limit, or a for-each inside a paging `loop_while`), medium when a fetch caps it at 200 or less, else low (a data-driven `loop_while` or batch for-each stays low, as before) | A custom HTTP call per item is a per-item connector call; a small list is not a blocker and the API may have no bulk endpoint. |
| `LLM_IN_LOOP` | medium in a data-driven loop, else low | high in a data-driven loop over single items, else medium in a data-driven loop, else low | An LLM call per item is a per-item call where one prompt or a batch callable fits. |

`PER_RECORD_WRITE_IN_LOOP` and `N_PLUS_ONE_READ` were already high in a data-driven loop and stay as they are.

## Required rules

These four come first in every review. Where another rule disagrees with one of them, the required rule wins.

### AR-01. Split a big automation into a root and one callable per job

- **Script.** Medium over 40 steps. Every node counts, the way the product's CHECK_32 to CHECK_34 count.
- **Reader.** An automation under the limit that does two business jobs still fails, at medium. A job is something a person would name separately, such as "validate the order", "reserve stock" or "notify the customer". The "Needs a read" list gives the step count, the loops and the callees for any automation over 20 steps.
- **The finding names the split.** Say which steps move to which new callable, and give that callable's inputs and outputs by name. "Split this automation" alone is not a finding.
- Cites CHECK_32, CHECK_33, CHECK_34.

### AR-02. Keep each code step to 150 lines

- **Script.** Counts lines that are not blank and not a comment. Up to 150 passes and over 150 is medium.
- **The fix names the parts.** Say which part of the script becomes its own step, following AR-03.

### AR-03. One job per code step

- **Reader**, using the per-step lines under "Needs a read". Medium.
- A script that validates, transforms, builds a request and formats in one step is split. The finding names each part, the step it moves to, and that step's inputs and outputs.
- Do not move logic into code when a native operation does it. A filter, a lookup, a field mapping, a date format or a branch that a platform step expresses stays a platform step.
- Two adjacent code steps that do the same job and fit in 150 lines together are one job split in two. That is the only case where the fix is to merge.
- Cites CHECK_43.

### AR-04. No sloppy code in code steps

| Id | What fails | Decided by | Severity | Cites and carries |
|---|---|---|---|---|
| AR-04a | Debug printing left in | script | low, or medium when it takes a CHECK_60 to CHECK_63 row | CHECK_60 to CHECK_63 |
| AR-04b | Commented-out code | script | low |  |
| AR-04c | Dead code: a function or variable nothing uses | reader | low |  |
| AR-04d | A copy-pasted block: the same 6 or more code lines twice | script | medium |  |
| AR-04e | Control flow nested deeper than 3 levels inside a script | script | medium | none. AR-08 is the same limit for the flow |
| AR-04f | Unclear names: single letters, `data2`, `tmp`, `flag` | reader | low |  |
| AR-04g | An input read with no presence check | script for Groovy, reader for JavaScript and Python | medium | CHECK_42 |
| AR-04h | A caught error turned into a fake success | reader. The script lists every empty catch block | high |  |

AR-04 also carries the product's code checks CHECK_35, CHECK_87, CHECK_88 and CHECK_100. When Get Score reports one of them on a code step, report it under its check id.

For AR-04a the product's CHECK_60 to CHECK_63 ask for Capture Stdout to be on when a script prints. AR-04a asks for the print to go. The finding's evidence says whether Capture Stdout is on.

## New rules

No existing rule or product check covers these.

### AR-05. A write is safe to repeat

- **Reader.** High. "Needs a read" lists every write step.
- Retries and webhook redelivery are normal. A create with no key lookup, no upsert and no idempotency key makes a second record when the same event arrives twice. A counter increment or a list append on a retried step has the same problem.
- Passes when the write is an upsert on a business key, or a lookup guards the create, or the trigger cannot redeliver.
- CHECK_29 is the nearest product check.

### AR-06. A branch has a default arm

- **Reader.** Medium. "Needs a read" lists every branch with no default arm, or with a default arm that holds no steps.
- A value no arm matches ends the run green with nothing done, and nobody is told. An empty default arm is fine only when doing nothing is the intended result for every other value. Otherwise the default arm raises an error or records the unknown value.
- A script cannot decide this. Most real branches have a default arm that is empty on purpose.

### AR-07. No LLM call for a job a native operation does

- **Reader.** Medium. "Needs a read" lists every LLM call.
- Parsing a fixed format, formatting text, picking from a fixed list by exact match, or doing arithmetic through a model costs tokens on every run and can answer differently each time.
- CHECK_111 is the nearest product check.

## Performance: the optimised axis

Performance is a first-class review axis, reported in its own `Performance` block in the report. A finding here is decided by script or read by the reviewer like any other; this rulebook never restates the guidance — its Fix columns hold links only, and each script finding's fix is one sentence naming the rewrite plus the link to the skill section or example that owns it: [skills/performance/SKILL.md](../../performance/SKILL.md) and `skills/automation-performance/SKILL.md`. Where neither skill covers a rewrite, the fix stays one sentence with no link.

When `fetch.mjs` saved run timing, the `Performance` block lists the slowest steps of the newest `COMPLETED` run (or the newest finished run when none completed), preferring a run that did not fail or cancel, and prints a `note:` when that run executed a different deployed definition than the draft under review, or, on an automation that is not `standard`, when the draft version differs from the deployed workflow version (a standard automation's draft is one version ahead of the deployed one even with no change). A step inside a loop is read from the loop's last pass only and is marked `, last pass only`. This skill does not mark a finding `measured`: per-iteration totals are read by the product's run view (`POST /api/workflow-runs/loop-iterations`), not here.

### Performance rules the scripts decide

| Id | What fails | Severity | Cites | Source | Fix |
|---|---|---|---|---|---|
| PER_RECORD_WRITE_IN_LOOP | A single-record storage write runs once per loop iteration. | high in a data-driven loop, else low | CHECK_26 | wf-lint.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| N_PLUS_ONE_READ | A storage read (get by id, fetch, count) runs once per loop iteration. | high in a data-driven loop, else low |  | wf-lint.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| SEQUENTIAL_SUBFLOW_IN_LOOP | A sub-automation is called once per loop iteration, serially. | low when `synchronous: false`; otherwise high in a data-driven loop over single items (a `loop_for_each` without `repeatMode: BATCH`) whose list can exceed 200 rows (a fetch with a fixed limit over 200, a missing or run-time limit, or a for-each inside a paging `loop_while`), medium when a fetch caps it at 200 or less, else medium in a data-driven loop, else low |  | wf-lint.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| LLM_IN_LOOP | An LLM call runs once per loop iteration. | high in a data-driven loop over single items, else medium in a data-driven loop, else low |  | wf-lint.mjs | skills/performance/SKILL.md#looping |
| HTTP_IN_LOOP | A custom HTTP call runs once per loop iteration. | high in a data-driven loop over single items whose list can exceed 200 rows (a fetch with a fixed limit over 200, a missing or run-time limit, or a for-each inside a paging `loop_while`), medium when a fetch caps it at 200 or less, else low (a data-driven `loop_while` or batch for-each stays low, as before) | CHECK_15 | wf-lint.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| SMALL_PAGE_IN_LOOP | A paging loop fetches under 2000 rows per iteration. | medium |  | wf-lint.mjs | skills/performance/SKILL.md#data-fetching |
| FETCH_NO_PROJECTION | fetch_records inside a loop returns full records with no fields projection. | low | CHECK_78 | wf-lint.mjs | skills/performance/SKILL.md#data-fetching |
| APPEND_IN_LOOP | excel append_files runs inside a loop. | high |  | wf-lint.mjs | skills/performance/SKILL.md#looping |
| EXCEL_WRITE_IN_LOOP | write_list_to_sheet or list_to_excel_file runs inside a loop (O(N^2) workbook rewrites). | high in a data-driven loop, else medium | CHECK_74 | wf-lint.mjs | skills/performance/SKILL.md#looping |
| DOWNLOAD_IN_LOOP | A file download runs once per loop iteration. | medium in a data-driven loop, else low |  | wf-lint.mjs | skills/performance/SKILL.md#looping |
| DEEP_OFFSET_SQL_IN_LOOP | An analytics query paged with OFFSET runs inside a loop. | medium |  | wf-lint.mjs | skills/performance/SKILL.md#data-fetching, skills/automation-performance/SKILL.md#3-make-each-read-cheap |
| ACCUMULATE_ROWS_IN_LOOP | add_item_to_list or add_items_to_list grows a list every loop iteration. | low | CHECK_27 | wf-lint.mjs | skills/performance/SKILL.md#looping |
| BP_BATCH_TOO_BIG | A loop's batchSize is over 1000. | medium | CHECK_48 | wf-review.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| BP_BATCH_CALL_UNBOUNDED | callables_call_automation_batch runs over a run-time list with no concurrency cap. | medium when a child in the same run does a storage count/aggregate/fetch, else low |  | wf-review.mjs | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| NLY_FETCH_ALL_FOR_DISTINCT | fetch_records with no filter feeds a code step that passes those records into a unique/distinct/Set call (through parameters, local variables or a multi-line chain; comments ignored); push a distinct query to the source. | medium |  | ar-perf-patterns.mjs | skills/performance/SKILL.md#data-fetching |
| NLY_BATCHED_CREATE_TIMESTAMP | A scheduled flow's non-SINGLE fetch_records has no filter condition at all (a `status = PENDING` or `mTm GT …` filter in `filters`, `filter`, `filterInput`, `searchField` or `triggerInputCondition` counts). Sorting, projecting or paging by a time-named field is not a filter. | medium |  | ar-perf-patterns.mjs | skills/performance/SKILL.md#data-fetching, skills/automation-performance/SKILL.md#2-shape-the-work |

### Performance rules a reader judges

| Id | What fails | Severity | Product checks on the same topic | Fix |
|---|---|---|---|---|
| aord-5.06 | Duplicate loops over one table that a single query would serve. | medium |  | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#3-make-each-read-cheap |
| aord-5.07 | Batch size with no stated reason: ask for it; large batches blow the 256 MiB budget. | medium |  | skills/performance/SKILL.md#looping |
| aord-5.08 | A fetch inside a loop that does not depend on the iteration: move it out. | medium |  | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| aord-5.09 | Holding whole result sets in memory: operate inside the loop and write as you go. | medium |  | skills/performance/SKILL.md#looping |
| PM_BATCH_CHILD_MEMORY | Firing every batch child at once shrinks the per-child memory budget (~256 MiB at 1, ~102 MiB at 4); bound concurrency with a chunk. | medium |  | skills/automation-performance/SKILL.md#2-shape-the-work |
| NLY_INCONSISTENT_PAGING | Paging against external sources (e.g. SOQL): page size and cursor must agree. | high |  | skills/performance/SKILL.md#data-fetching |
| NLY_FETCH_UPDATE_APPEND | Fetch-then-update to append to a list: the update node's ADD_TO_SET action appends in place without reading the record back. | medium |  | skills/performance/SKILL.md#looping |
| NLY_PER_RECORD_UPDATE_SAME_VALUE | Bulk fetch then one update per record to set the same value: use one update-by-filter. | medium | CHECK_26 | skills/performance/SKILL.md#looping, skills/automation-performance/SKILL.md#2-shape-the-work |
| NLY_WRAPPER_SINGLE_RECORD | Wrapper automations or loops around single-record processing, identical branches on both sides of a condition: collapse into one path. | medium |  | skills/performance/SKILL.md#looping |
| NLY_FETCH_ALL_FOR_DISTINCT | Indirect form of the script rule: the script checks only a fetch feeding one code step directly; judge an unfiltered fetch-all whose records reach a unique/distinct/Set call through several steps, a list passed on from one code step to the next, or code the script cannot follow. | medium |  | skills/performance/SKILL.md#data-fetching |
| NLY_BATCHED_CREATE_TIMESTAMP | Indirect form of the script rule: the script checks only the direct unfiltered fetch; judge a scheduled fetch-all whose filter is built at run time or assembled across steps. | medium |  | skills/performance/SKILL.md#data-fetching, skills/automation-performance/SKILL.md#2-shape-the-work |

## Rules a reader judges

Judge each against the definition, the facts block and the fetched files. Report a finding only with evidence: the node, the field and the value. A rule you could not judge goes under "Not verified" with the reason.

### Correctness (14)

| Id | What fails | Severity | Product checks on the same topic | Needs |
|---|---|---|---|---|
| FP01_RESELECTION_LOOP | A selection filter's field is mutated by the automation's own write (e.g. filtering on mTm), so records re-qualify forever. | critical |  |  |
| FP03_SILENT_TRUNCATION | A fetch with a limit and no paging, or a paging loop capped by a magic number, drops records silently. | medium |  |  |
| FP05_PROPERTY_MISMATCH | A condition reads a property that does not exist on the referenced object, so the guard never matches. | high |  |  |
| FP06_GUARD_ORDERING | A node consuming an input runs before the guard that checks the input is present. | high |  |  |
| FP11_BOOL_AS_STRING | Conditions compare against the strings "true"/"false" with inconsistent defaults for a missing flag. | medium |  |  |
| FP12_GROUPID_MEMBERSHIP | A refactor leaves a node inside or outside the wrong loop via its groupId. | high |  |  |
| FP13_SELF_RETRIGGER_GUARD | An intentionally self-retriggering automation loses its counter increment or limit check. | critical |  |  |
| aord-5.25 | Missing error path, especially on LLM and external HTTP; handle predictable input failures. | high | CHECK_25 |  |
| aord-5.30 | API-endpoint timeout shorter than the run's duration. | high |  |  |
| aord-5.32 | No dedup in a call-graph or recursive walk. | high |  |  |
| PM_CROSS_POD_LOCAL_FILE | With distributeWorkflowLoad, a child must return CLOUD_STORAGE files; a LOCAL fileDetails fails in the parent with 'File does not exist'. | high |  |  |
| FP14_EMBEDDING_DIM_MISMATCH | An indexing flow routes embeddings of one dimension into an entity sized for another. | critical |  |  |
| PM_XLSX_ROW_CAP | (limit) Over 1,048,576 rows: split files or use CSV. | high |  |  |
| PM_FIXED_HEADERS_ACROSS_CHUNKS | Variable column sets across export chunks: fix the header list upstream so the positional append lines up. | high |  |  |

### Other optimization (6)

| Id | What fails | Severity | Product checks on the same topic | Needs |
|---|---|---|---|---|
| aord-5.10 | No time filter on a fetch/analytics node: full scan; also ask for a default range. | medium |  |  |
| aord-5.12 | Fetch-then-create per page: transform in groovy, then bulk create. | medium |  |  |
| aord-5.14 | Separate queries that one query answers, especially across branches: combine. | medium |  |  |
| aord-5.15 | Looped storage fetch instead of a set operation: fetch once, use Run SQL query on list. | medium |  |  |
| PM_TRIGGER_PAYLOAD_SIZE | A large trigger/start payload is copied per reporting event with no cap; pass ids/refs and fetch inside. | medium |  |  |
| aord-5.13 | Regex or derivation inside analytics: store the value as a column. | medium |  |  |

### Design and SOLID (6)

| Id | What fails | Severity | Product checks on the same topic | Needs |
|---|---|---|---|---|
| aord-5.05 | Per-record notifications: send one summary email with a table. | medium |  |  |
| aord-5.16 | Platform actions beaten by hand-rolled code (e.g. parsing xlsx base64 in python). | medium |  |  |
| aord-5.19 | Sequential independent conditions: use parallel branches or one branch node instead of chained if-else. | medium | CHECK_22 |  |
| aord-5.20 | Heavy row-by-row validation inline in the parent: move it to an async child. | medium |  |  |
| aord-5.24 | No failure alert on a scheduled or client-facing automation. | medium |  |  |
| PM_PRESERVE_STYLES_OPTION | (option) Styles lost on append: set preserveStyles=true. | medium |  |  |

### Security judgement calls (2)

| Id | What fails | Severity | Product checks on the same topic | Needs |
|---|---|---|---|---|
| aord-8.1 | IDOR: ownership validated on every request. | high | CHECK_95 |  |
| aord-8.6 | PII masking and keeping chat bodies out of observability. | high |  |  |

## Rules the scripts decide

`review.mjs` runs these. Do not re-judge them. Read a row when a finding needs explaining.

### New in this skill (13)

| Id | What fails | Severity | Cites | Replaces or overlaps |
|---|---|---|---|---|
| AR-01 | The automation has more than 40 steps. Every node counts, the way CHECK_32 to CHECK_34 count. | medium over 40 | CHECK_32, CHECK_33, CHECK_34 |  |
| AR-02 | A code step has more than 150 lines that are not blank and not a comment. | medium over 150 |  |  |
| AR-04a | Debug printing is left in a code step. | low, or medium when it takes a CHECK_60 to CHECK_63 row | CHECK_60, CHECK_61, CHECK_62, CHECK_63 |  |
| AR-04b | A code step holds commented-out code. | low |  |  |
| AR-04d | The same 6 or more code lines appear twice, in one script or across two code steps. | medium |  |  |
| AR-04e | Control flow inside one script nests deeper than 3 levels. | medium |  |  |
| AR-04g | Groovy: a step input is dereferenced with no presence check anywhere in the script. | medium | CHECK_42 |  |
| AR-08 | Loops, ifs and branches in the flow nest 4 levels or deeper. | medium at 4 or more | CHECK_11, CHECK_22, CHECK_44 |  |
| AR-09 | A callable takes more than 8 inputs. A platform interface (`__ua__…`) is exempt, since the platform sets its inputs. | medium over 8 |  |  |
| AR-10 | An environment variable the automation reads is not UPPER_SNAKE_CASE. | low |  |  |
| FP04_OBJECTS0_IN_LOOP | A step inside a loop reads the looped fetch's `objects[0]` instead of the loop item. | high |  |  |
| FP10_DUPLICATE_FETCH | Two get-record-by-id steps fetch the same object type and id, with no write, call or delay between them. | medium |  |  |
| FP15_VERSION_KEY_HYGIENE | Repo asset files only: version fields are missing, `deployedAssets` has a key other than `LAST_DEPLOYED`, or `versions` lacks the deployed version. | medium |  |  |

### Ported linter rules (37, performance rules above)

| Id | What fails | Severity | Cites | Source |
|---|---|---|---|---|
| SEC_SECRET_LITERAL | A literal password, API key, secret or token sits in node inputs, including headersList/queryParamsList entries. | high (medium when the key is a client/app id) | CHECK_39, CHECK_99 | wf-review.mjs |
| SEC_TOKEN_IN_VARIABLE | A session or create-variables node sets a variable to a literal secret. | high | CHECK_39 | wf-review.mjs |
| SEC_SSL_VERIFY_OFF | A custom HTTP node has sslVerify=false. | high | CHECK_93 | wf-review.mjs |
| SEC_PLAINTEXT_URL | A custom HTTP node's base URL starts with http://. | medium | CHECK_94 | wf-review.mjs |
| SEC_NO_AUTH_ON_HTTP | An outbound HTTP call has no connection, no auth/cookie header and no auth type. | medium | CHECK_75 | wf-review.mjs |
| SEC_SSRF_USER_URL | A custom HTTP base URL or path is built from a WEBHOOK/API/FORM/PUBLIC_API trigger input. | high | CHECK_90 | wf-review.mjs |
| SEC_CREDS_INTO_FLOW | get_connection_details runs with includeCredentials=true, pulling credentials into run data. | medium |  | wf-review.mjs |
| SEC_PUBLIC_FILE_URL | generate_public_url exposes a file as a public URL. | low when expiryTime is 24h or less, else medium |  | wf-review.mjs |
| SEC_SQL_CONCAT | An analytics query splices a datapill into the SQL text (concatenation or inside quotes). | high | CHECK_79 | wf-review.mjs |
| SEC_OPEN_TRIGGER | A WEBHOOK/API/FORM/PUBLIC_API start declares no auth-like input in the definition. | medium |  | wf-review.mjs |
| BP_DANGLING_REF | A datapill names a node id that is not in the flow; it resolves to null at run time. | critical |  | wf-review.mjs |
| BP_SKIPPED_NODE | A node is saved with skip=true. | low | CHECK_45 | wf-review.mjs |
| BP_IF_NO_FILTER | An if-else node has no condition filter. | medium | CHECK_54 | wf-review.mjs |
| BP_FOR_EACH_NO_LIST | A for-each loop has no listSource, or a fixed non-list value. | high when listSource is unset, medium when it is a fixed value | CHECK_64 | wf-review.mjs |
| BP_WHILE_NO_CAP | A while loop's condition cannot become false (literal tautology), or is flag-only with no numeric guard. | medium for a tautology with no break in the loop, low for a tautology with a break or a flag-only condition | CHECK_10 | wf-review.mjs |
| BP_NESTED_LOOPS_3 | A loop is nested more than 2 levels deep. | medium | CHECK_11 | wf-review.mjs |
| BP_CAPTURE_ITERATIONS | A loop has captureIterations=true. | low | CHECK_37 | wf-review.mjs |
| BP_HTTP_NO_TIMEOUT | An HTTP node's requestTimeoutInSecs is unset or -1. | medium | CHECK_8 | wf-review.mjs |
| BP_HTTP_SYNC_LONG | An HTTP node with a timeout of 60s or more is synchronous. | low | CHECK_6 | wf-review.mjs |
| BP_HTTP_NO_RETRY | An HTTP node does not have retries enabled. | low | CHECK_14 | wf-review.mjs |
| BP_HTTP_NO_ERROR_PATH | An HTTP node has stepError=MANUAL with no error-path node attached. | medium | CHECK_25 | wf-review.mjs |
| BP_HARDCODED_BASE_URL | An HTTP node's base URL is a literal, not a variable. | low | CHECK_30 | wf-review.mjs |
| BP_SCHEDULE_TOO_FREQUENT | A schedule trigger runs more often than once a minute. | low | CHECK_55 | wf-review.mjs |
| BP_SIGNAL_NO_TIMEOUT | A wait-for-signal node has no duration or timeout. | medium | CHECK_65 | wf-review.mjs |
| BP_MODEL_LIMIT_HARDCODED | An LLM node has max_tokens (or similar) typed in as a number. | low |  | wf-review.mjs |
| BATCH_NODE_TYPE | callables_call_automation_batch is not typed CALL_WORKFLOW. | critical |  | wf-lint.mjs |
| LOOP_WHILE_NO_CAP | A loop_while condition has no numeric bound (LT/LTE/GT/GTE). | low | CHECK_10 | wf-lint.mjs |
| FETCH_PAGE_TOO_BIG | A fetch_records page limit is over 50000 (gRPC 100MB cap). | high |  | wf-lint.mjs |
| EXPORT_FILETYPE_CASE | export_records.fileType is not the uppercase enum (XLSX/CSV). | critical |  | wf-lint.mjs |
| EXPORT_FIELD_NAMES | export_records.fieldsToExport uses bare names instead of properties_<field>. | high |  | wf-lint.mjs |
| CREATE_VARS_NO_SCHEMA | create_variables has an empty outputSchema stub, so the builder shows empty panels. | low |  | wf-lint.mjs |
| GROOVY_IMPORT | A Groovy node uses import, which a tenant that limits imports rejects. | low |  | wf-lint.mjs |
| GROOVY_LAZYMAP | A Groovy node uses JsonSlurper (LazyMap) instead of JsonSlurperClassic. | medium |  | wf-lint.mjs |
| GROOVY_STRING_CHURN | A Groovy node in a loop slices strings with substring/trim inside its own loops. | low |  | wf-lint.mjs |
| HEAVY_WORK_IN_MEMORY | export_records or append_files sits in a flow that triggers IN_MEMORY runtimes. | medium |  | wf-lint.mjs |
| NODE_LOGGING_ON_HOT | Node-level logging is on in a flow with data-driven loops or batch fan-out. | low |  | wf-lint.mjs |
| VARIABLE_LOGGING_ON | enableVariableLogging is on in a flow with more than 30 nodes. | low |  | wf-lint.mjs |

## Known gaps: reader-judged patterns

- **Patterns not turned into script rules, and why:**
  - Fetch-all for distinct values and batched create timestamp filter: now script rules (`NLY_FETCH_ALL_FOR_DISTINCT`, `NLY_BATCHED_CREATE_TIMESTAMP`); the reader still judges the indirect forms the scripts cannot see (several code steps passing a list from one to the next, or a filter built at run time). Fetch-then-update to append (`NLY_FETCH_UPDATE_APPEND`) stays a reader rule: the script check flagged ordinary field copies and could not see a list built in code.
  - Per-record update to the same value (`NLY_PER_RECORD_UPDATE_SAME_VALUE`) stays a reader rule: a per-record write in a loop already fires `PER_RECORD_WRITE_IN_LOOP`, and telling "the same value for every record" apart from a different value per record needs the code inside the loop, which the JSON does not always show.
  - Wrapper automations / loops around single-record processing and identical branches on both sides of a condition: whether two arms are identical is a reading of the branch conditions, kept as a reader rule.
  - Inconsistent external paging (SOQL and similar): cursor and page-size fields differ per connector; kept as a reader rule.
  - Mixed runtimes on batch children (runs stuck in Waiting): needs run history and runtime settings on the children, kept as a reader rule.
  - Per-iteration loop timing and a `measured` label are a later follow-up: the product reads them through `POST /api/workflow-runs/loop-iterations`, and its call cap is to be decided by the `automation-review` skill maintainer.

## Existing rules carried by another rule

Cite the carrying rule. The old id appears on the finding as an overlap.

| Existing rule | Carried by |
|---|---|
| BP_CONSECUTIVE_CODE | AR-03 |
| FP02_UNBOUNDED_WHILE | BP_WHILE_NO_CAP |
| FP07_DANGLING_REF | BP_DANGLING_REF |
| FP09_SKIP_NODE_OR_FLIP | BP_SKIPPED_NODE |
| LOOP_WHILE_NO_CAP | BP_WHILE_NO_CAP, only on a node where both fire. Otherwise it is reported under its own id. |
| NLY_LARGE_SOURCE_FILES | HEAVY_WORK_IN_MEMORY |
| NLY_MIXED_RUNTIME_WAITING | PM_BATCH_CHILD_MEMORY |
| PM_GROOVY_DECODE_PER_ITEM | GROOVY_STRING_CHURN |
| PM_GROOVY_LOOP_BINDING | AR-04g |
| PM_HELPER_OBJECT_EXPORT | HEAVY_WORK_IN_MEMORY |
| aord-5.02 | PER_RECORD_WRITE_IN_LOOP |
| aord-5.03 | SEQUENTIAL_SUBFLOW_IN_LOOP |
| aord-5.04 | HTTP_IN_LOOP |
| aord-5.17 | AR-03 |
| aord-5.18 | BP_SKIPPED_NODE |
| aord-5.21 | AR-04 (cites CHECK_35) |
| aord-5.22 | BP_CAPTURE_ITERATIONS |
| aord-5.23 | SEC_SECRET_LITERAL |
| aord-5.26 | BP_MODEL_LIMIT_HARDCODED |
| aord-5.27 | AR-04 (cites CHECK_87, CHECK_88) |
| aord-5.28 | HEAVY_WORK_IN_MEMORY |
| aord-5.29 | BP_BATCH_CALL_UNBOUNDED |
| aord-5.31 | BP_WHILE_NO_CAP |

## Existing rules left out

| Rule or prefix | Why |
|---|---|
| aord-6. | Not about a workflow: object design. |
| aord-7. | Not about a workflow: AI agents. |
| aord-8.2, aord-8.3, aord-8.4 | Not about a workflow: an agent or platform security setting. |
| PM_STREAMING_APPEND_PLATFORM | Nothing to check: already fixed in the platform. |
| PM_FIELD_NAME_LEADING_DIGIT | Not about a workflow: object field names, and the platform rejects them at save. |
