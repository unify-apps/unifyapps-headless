# Coverage: product checks and existing rules

Where each of the product's 114 Best Practice checks and each older review rule this skill keeps ends up in it. Read it when a finding cites a check id, or to see why an older rule is not reported. `rulebook.md` holds the rules themselves.

## Contents

- How Get Score computes the score
- Checks
- Existing rules that overlap no check

The check rows are a snapshot of the product's catalogue taken in December 2026. A tenant's live catalogue can differ, and the live one sets the score.

## How Get Score computes the score

score = ceil(100 x passed weight / (passed weight + failed weight)). A check weighs 100 when its impact is critical, 50 for high, 25 for medium and 10 for low, times its multiplier. A failed check counts once for every node that fails it and is not ignored. The skill does not predict the score. With an automation id it reads the real score and the failing rows from the product.

Of the 114 checks, 110 run as Groovy, 2 are judged by a model (CHECK_84, CHECK_85), and 2 never run (CHECK_3 is commented out, CHECK_89 has no code).

## Checks

| Check | Group | Category | Impact | Weight | Run by | From JSON | Script rules | Read rules | In this skill | Tests | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CHECK_1 | AUTOMATION | usability | medium | 25 | Groovy | yes |  | FP08_DEAD_NODE, aord-5.18 | Cited by a read rule | Unused Node Output |  |
| CHECK_2 | NODE | security | critical | 100 | Groovy | needs a read |  |  | Left to Get Score | Potentially Sensitive Field Visible |  |
| CHECK_3 | NODE | performance | low | 10 | never run | yes |  |  | Left to Get Score | Loop node with capture iterations on (code is commented out of NODE_CHECKS, so never evaluated) | Never reported: its line is commented out of the NODE group code. BP_CAPTURE_ITERATIONS tests the same condition and cites the live CHECK_37. |
| CHECK_4 | NODE | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Unoptimised Retry Configuration |  |
| CHECK_5 | STORAGE | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Redundant Fetch After Record Output |  |
| CHECK_6 | CUSTOM_HTTP | performance | medium | 25 | Groovy | yes | BP_HTTP_SYNC_LONG |  | Ported script rule | Long running Custom HTTP should be async |  |
| CHECK_7 | LOOP | performance | low | 10 | Groovy | yes |  |  | Left to Get Score | Loop node whose counter is 1 (loop that does not repeat) |  |
| CHECK_8 | CUSTOM_HTTP | performance | low | 10 | Groovy | yes | BP_HTTP_NO_TIMEOUT |  | Ported script rule | API call timeout must be configured |  |
| CHECK_9 | STORAGE | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Analytics SQL Query - Large Data Scan Warning |  |
| CHECK_10 | LOOP | performance | critical | 100 | Groovy | yes | BP_WHILE_NO_CAP, LOOP_WHILE_NO_CAP | FP02_UNBOUNDED_WHILE, aord-5.31 | Ported script rule | Loop with no max iterations or guaranteed exit condition | The linters call it CHECK_LOOP_2, a code-comment label. |
| CHECK_11 | LOOP | performance | medium | 25 | Groovy | yes | BP_NESTED_LOOPS_3, AR-08 |  | Ported script rule | Loops nested more than 2 deep | The linters call it CHECK_LOOP_3, a code-comment label. |
| CHECK_12 | LOOP | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Break or Continue node wrapped in an If/Else instead of using its own condition |  |
| CHECK_13 | STORAGE | performance | medium | 25 | Groovy | yes |  | aord-5.11 | Left to Get Score | Fetch Records Used Only for Count |  |
| CHECK_14 | CUSTOM_HTTP | performance | medium | 25 | Groovy | yes | BP_HTTP_NO_RETRY |  | Ported script rule | External HTTP requests should have retries enabled |  |
| CHECK_15 | CUSTOM_HTTP | performance | low | 10 | Groovy | yes | HTTP_IN_LOOP |  | Ported script rule | Cache should be enabled for Custom HTTP inside loops | HTTP_IN_LOOP flags every Custom HTTP call in a loop, whether or not its cache is on. |
| CHECK_16 | UTILITY | performance | low | 5 | Groovy | yes |  |  | Left to Get Score | For large datasets, prefer file-based operations over list-based ones |  |
| CHECK_17 | LLM | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Missing JSON Deserialization After LLM Call |  |
| CHECK_18 | LLM | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | LLM Called in Batch Operation | wf-lint LLM_IN_LOOP cites this check wrongly. It tests LLM automations called in batch mode. |
| CHECK_19 | UTILITY | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Avoid spaces in datapills used for Excel/CSV headers |  |
| CHECK_20 | CALLABLE | performance | medium | 25 | Groovy | yes |  | FP08_DEAD_NODE | Left to Get Score | Callable called with wait for completion but output not used |  |
| CHECK_21 | CALLABLE | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | API-triggered automation with no non-success response status configured and used |  |
| CHECK_22 | AUTOMATION | usability | medium | 25 | Groovy | yes | AR-08 | aord-5.19 | Cited by a script rule | Nested condition nodes |  |
| CHECK_23 | CALLABLE | performance | high | 50 | Groovy | yes |  |  | Left to Get Score | Ensure distributeWorkflowLoad is enabled for callable call automation (batch) when RuneType is IN_MEMORY | wf-lint HEAVY_WORK_IN_MEMORY and wf-review BP_BATCH_CALL_UNBOUNDED cite this check wrongly. |
| CHECK_24 | STORAGE | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Multiple Data Joins in SQL Query |  |
| CHECK_25 | CUSTOM_HTTP | usability | medium | 25 | Groovy | yes | BP_HTTP_NO_ERROR_PATH | aord-5.25 | Ported script rule | Consider adding an explicit error path for Custom HTTP nodes |  |
| CHECK_26 | LOOP | performance | medium | 25 | Groovy | yes | PER_RECORD_WRITE_IN_LOOP | NLY_PER_RECORD_UPDATE_SAME_VALUE, aord-5.02 | Ported script rule | Check for Storage Operations inside Loop (Use Bulk instead) Config Driven: Uses checkMeta.include.resources to determine which nodes to check | Scores writes only. wf-lint N_PLUS_ONE_READ cites it (as CHECK_LOOP_5) for reads, which it does not test. The linters call it CHECK_LOOP_5, a code-comment label. |
| CHECK_27 | LOOP | performance | medium | 25 | Groovy | yes | ACCUMULATE_ROWS_IN_LOOP |  | Ported script rule | Check for List Add Item inside Loop Config Driven: Uses checkMeta.include.resources | The linters call it CHECK_LOOP_6, a code-comment label. |
| CHECK_28 | STORAGE | performance | low | 16 | Groovy | yes |  |  | Left to Get Score | Large Batch Operation Without Pagination |  |
| CHECK_29 | STORAGE | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Conditional Create/Update Pattern |  |
| CHECK_30 | CUSTOM_HTTP | usability | medium | 25 | Groovy | yes | BP_HARDCODED_BASE_URL |  | Ported script rule | Custom HTTP base URL should be variable |  |
| CHECK_31 | CUSTOM_HTTP | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Base URL should not contain path |  |
| CHECK_32 | AUTOMATION | usability | medium | 25 | Groovy | yes | AR-01 |  | Cited by AR-01 | Too Many Nodes (75+) |  |
| CHECK_33 | AUTOMATION | usability | medium | 37.5 | Groovy | yes | AR-01 |  | Cited by AR-01 | Excessive Nodes (125+) | Title says "Low Usability Warning" but impact is medium x1.5. |
| CHECK_34 | AUTOMATION | performance | high | 50 | Groovy | yes | AR-01 |  | Cited by AR-01 | Extreme Nodes (175+) | Title says "Low Performance Warning" but impact is high. |
| CHECK_35 | CODE | performance | low | 10 | Groovy | yes |  | aord-5.21 | Cited by AR-04 | Use Groovy for Better Performance | impactMultiplier is 0.0. Inferred from the code, not run: Groovy reads zero as false, so it weighs 1x. |
| CHECK_36 | AUTOMATION | usability | high | 50 | Groovy | needs a read |  |  | Left to Get Score | Undefined environment variables |  |
| CHECK_37 | LOOP | performance | low | 10 | Groovy | yes | BP_CAPTURE_ITERATIONS | aord-5.22 | Ported script rule | Do not turn on Capture Iterations in loops unless debugging | The linters call it CHECK_LOOP_7, a code-comment label. |
| CHECK_38 | NODE | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Direct Node Pill should not be mapped |  |
| CHECK_39 | NODE | security | critical | 100 | Groovy | yes | SEC_SECRET_LITERAL, SEC_TOKEN_IN_VARIABLE | aord-5.23 | Ported script rule | Adding hardcoded critical input/outputs instead of storing as variables |  |
| CHECK_40 | CUSTOM_HTTP | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Avoid setting Content-Type in headers for Custom HTTP requests |  |
| CHECK_41 | CUSTOM_HTTP | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Using Execute REST request action in Custom HTTP Node for multipart request use other action | Title says "mulitple" and means multipart. |
| CHECK_42 | CODE | usability | low | 10 | Groovy | yes | AR-04g |  | Cited by AR-04g | Always validate input availability using binding.hasVariable in Groovy nodes |  |
| CHECK_43 | CODE | usability | medium | 25 | Groovy | yes |  |  | Cited by AR-03 | Output Schema Defined in Code by UnifyApps node | Title contains a leaked JSON fragment. |
| CHECK_44 | AUTOMATION | usability | high | 50 | Groovy | yes | AR-08 |  | Cited by a script rule | Avoid using nested scope |  |
| CHECK_45 | NODE | usability | medium | 37.5 | Groovy | yes | BP_SKIPPED_NODE | FP09_SKIP_NODE_OR_FLIP, aord-5.18 | Ported script rule | For Skip Nodes Present in Automation |  |
| CHECK_46 | STREAMS | usability | high | 50 | Groovy | yes |  |  | Left to Get Score | Enable DLQ Tracking for Event Streams |  |
| CHECK_47 | STREAMS | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Enable Concurrency for Stream Triggers Ensures 'triggerAfterCompletion' is false to allow parallel execution. |  |
| CHECK_48 | LOOPS | performance | low | 10 | Groovy | yes | BP_BATCH_TOO_BIG |  | Ported script rule | For-each loop batchSize above 1000; group LOOPS has no route but the function filters to loop nodes itself | Catalogue group LOOPS has no route (the route is LOOP). The check still runs. |
| CHECK_49 | VARIABLE | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Create-variables variable with no initial value that no later node updates; runs on every node because its group VARIABLE has no route, so any node input that is empty can fail it | Catalogue group VARIABLE has no route (the route is VARIABLES). Inferred: it runs on every node type. |
| CHECK_50 | VARIABLE | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Variable schema property typed array; runs on every node because its group VARIABLE has no route, so any node whose inputSchema has an array property fails it | Catalogue group VARIABLE has no route (the route is VARIABLES). Inferred: it runs on every node type. |
| CHECK_51 | NODE | performance | low | 10 | Groovy | yes |  | aord-5.27 | Left to Get Score | Excessive In-Memory Delay (>2 and <=5 minutes) |  |
| CHECK_52 | NODE | performance | medium | 25 | Groovy | yes |  | aord-5.27 | Left to Get Score | Critical In-Memory Delay (>5 minutes) |  |
| CHECK_53 | STORAGE | performance | high | 50 | Groovy | yes |  |  | Left to Get Score | Analytics Query Inside For-Each Loop Detects when an Analytics Query Report node is executed inside a "For Each" loop. |  |
| CHECK_54 | NODE | usability | medium | 25 | Groovy | yes | BP_IF_NO_FILTER |  | Ported script rule | IF_ELSE node must have at least one condition filter |  |
| CHECK_55 | NODE | performance | high | 50 | Groovy | yes | BP_SCHEDULE_TOO_FREQUENT |  | Ported script rule | Scheduler Frequency should not be < 1 minute |  |
| CHECK_56 | UTILITY | performance | low | 10 | Groovy | yes |  |  | Left to Get Score | Redundant Text Encoding Change |  |
| CHECK_57 | UTILITY | performance | low | 15 | Groovy | yes |  |  | Left to Get Score | Utility - Convert File MIME Type - Source and Target MIME Type should not be same |  |
| CHECK_58 | UTILITY | performance | low | 15 | Groovy | yes |  |  | Left to Get Score | Excel - Convert Excel format - Source and Target File Type should not be same |  |
| CHECK_59 | AUTOMATION | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | More than 2 Create Variable nodes in main flow (ignore branch scope) |  |
| CHECK_60 | CODE | usability | medium | 25 | Groovy | yes | AR-04a |  | Cited by AR-04a | Code - Python - Require Capture Stdout for log statements | Title starts "f log statement". The "I" of "If" is cut off. |
| CHECK_61 | CODE | usability | medium | 25 | Groovy | yes | AR-04a |  | Cited by AR-04a | Code - Groovy - Require Capture Stdout for log statements | Title spells "capature" and ends in a stray quote. |
| CHECK_62 | CODE | usability | medium | 25 | Groovy | yes | AR-04a |  | Cited by AR-04a | Code - Java - Require Capture Stdout for log statements | Title spells "capature". |
| CHECK_63 | CODE | usability | medium | 25 | Groovy | yes | AR-04a |  | Cited by AR-04a | Code - C# - Require Capture Stdout for log statements | Title spells "capature". |
| CHECK_64 | LOOPS | usability | high | 50 | Groovy | yes | BP_FOR_EACH_NO_LIST |  | Ported script rule | For-each loop listSource is not a list or array; group LOOPS has no route but the function filters to loop_for_each itself | Catalogue group LOOPS has no route (the route is LOOP). The check still runs. |
| CHECK_65 | SIGNAL | performance | high | 50 | Groovy | yes | BP_SIGNAL_NO_TIMEOUT |  | Ported script rule | Ensures Wait Signal actions have a defined timeout duration |  |
| CHECK_66 | CODE | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Validate format of the `result` variable's final assignment. Convention: code must assign its final output to a `result` variable. Validates: Groovy, Java, C#, Python, JavaScript, and Playwright. |  |
| CHECK_67 | EXCEL | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Create or update variables inside a loop set with a string concatenation formula (& or CONCATENATE) |  |
| CHECK_68 | CALLABLE | usability | low | 10 | Groovy | yes |  |  | Left to Get Score | Call Workflow Batch configured with a singleton hard-coded parameter list (Fixed List) | wf-review BP_FOR_EACH_NO_LIST cites this check wrongly in its fix text. |
| CHECK_69 | STORAGE | usability | high | 50 | Groovy | yes |  |  | Left to Get Score | Race Condition in Storage Create-Create Fails if a record is created in the same object across different parallel branches. |  |
| CHECK_70 | EXCEL | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Do not use LEN>0 or len>=1, Use 'Is present' Instead |  |
| CHECK_71 | EXCEL | usability | medium | 25 | Groovy | yes |  |  | Left to Get Score | Do not use LEN=0, Use 'Is not present' Instead |  |
| CHECK_72 | STORAGE | usability | high | 50 | Groovy | yes |  |  | Left to Get Score | Race Condition in Storage Update-Update Fails if a record is updated in the same object across different parallel branches. |  |
| CHECK_73 | STORAGE | usability | high | 50 | Groovy | yes |  |  | Left to Get Score | Race Condition in Storage Create-Update Fails if a record is created in one branch and updated in a parallel branch. |  |
| CHECK_74 | EXCEL | performance | high | 50 | Groovy | yes | EXCEL_WRITE_IN_LOOP |  | Ported script rule | Data added in Excel row by row (Excel node inside a loop directly using loop output in dataSource) |  |
| CHECK_75 | CUSTOM_HTTP | security | medium | 50 | Groovy | yes | SEC_NO_AUTH_ON_HTTP |  | Ported script rule | Unauthorized API Execution |  |
| CHECK_76 | EXCEL | performance | high | 50 | Groovy | yes |  |  | Left to Get Score | Flag Excel 'Extract Data from Sheet' actions as risky | Title has a double space. |
| CHECK_77 | EXCEL | performance | high | 50 | Groovy | yes |  |  | Left to Get Score | Streaming not enabled for iterate over rows action | Its include scope ORs the node filter with the resource filter, so every Excel node is in scope. |
| CHECK_78 | STORAGE | security | medium | 25 | Groovy | yes | FETCH_NO_PROJECTION |  | Ported script rule | Fetch Records Returns All Columns Detects if a fetch_records node is missing the 'fields' array, meaning it is pulling every column from the database. |  |
| CHECK_79 | NODE | security | high | 50 | Groovy | yes | SEC_SQL_CONCAT |  | Ported script rule | SQL text built from pills instead of bind parameters |  |
| CHECK_80 | EXCEL | performance | medium | 25 | Groovy | yes |  |  | Left to Get Score | Extract headers action using excelize enabled |  |
| CHECK_81 | STORAGE | usability | medium | 50 | Groovy | yes |  |  | Left to Get Score | Storage create/update missing data mapping Simply checks if the payload keys exist and are not empty. |  |
| CHECK_82 | RECURSION | performance | critical | 100 | Groovy | needs a read |  | aord-5.01 | Cited by a read rule | Call automation node that leads to a callee chain calling this automation back (call cycle) |  |
| CHECK_83 | RECURSION | performance | critical | 100 | Groovy | needs a read |  |  | Left to Get Score | Node, or a callee it calls, acts on the same object or stream that triggers this automation |  |
| CHECK_84 | LLM | security | medium | 25 | model | needs a read |  |  | Left to Get Score | Model scans every node input and output for PII and sensitive data categories (best_practice_llm_trigger instructions) | Judged by a model, and only when BPC_LLM_CHECKS_CONNECTION resolves. Title is a prompt fragment. |
| CHECK_85 | LLM | security | medium | 25 | model | needs a read |  |  | Left to Get Score | Model reviews code steps for security vulnerabilities and malicious patterns (best_practice_llm_trigger instructions) | Judged by a model, and only when BPC_LLM_CHECKS_CONNECTION resolves. |
| CHECK_86 | STORAGE | performance | medium | 25 | Groovy | needs a read |  | aord-6.1 | Cited by a read rule | Missing Index for Object Queries Identify queries in workflow that run on unindexed fields of Mongo collections or StarRocks tables, which slows down performance and forces full table scans | wf-lint N_PLUS_ONE_READ cites this check wrongly. It tests queries on unindexed fields. |
| CHECK_87 | CODE | performance | critical | 200 | Groovy | yes |  | aord-5.27 | Cited by AR-04 | Avoid Sleep Calls from Groovy Code |  |
| CHECK_88 | CODE | performance | critical | 200 | Groovy | yes |  | aord-5.27 | Cited by AR-04 | Avoid Sleep Calls in Python Code |  |
| CHECK_89 | STORAGE | performance | medium | 25 | never run | yes |  |  | Left to Get Score | Raw analytics SQL on ENTITY_* tables without deleted = false (no code behind the row, never evaluated) | Never reported: no group automation in the repo has code for it. |
| CHECK_90 | CUSTOM_HTTP | security | critical | 100 | Groovy | yes | SEC_SSRF_USER_URL |  | Ported script rule | HTTP URL or host comes from trigger input (SSRF) |  |
| CHECK_91 | NODE | security | critical | 100 | Groovy | yes |  |  | Left to Get Score | Trigger input spliced into a SQL or analytics query |  |
| CHECK_92 | UTILITY | security | critical | 100 | Groovy | yes |  |  | Left to Get Score | Decoded JWT trusted with no signature check (API or webhook automations) |  |
| CHECK_93 | CUSTOM_HTTP | security | high | 50 | Groovy | yes | SEC_SSL_VERIFY_OFF |  | Ported script rule | TLS certificate verification disabled |  |
| CHECK_94 | CUSTOM_HTTP | security | medium | 25 | Groovy | yes | SEC_PLAINTEXT_URL |  | Ported script rule | Plain http: endpoint |  |
| CHECK_95 | STORAGE | security | high | 50 | Groovy | yes |  | aord-8.1 | Cited by a read rule | Record read, changed or deleted by a request-supplied id with no user scope (IDOR) |  |
| CHECK_96 | STORAGE | security | high | 50 | Groovy | yes |  |  | Left to Get Score | Owner, role, status or amount set from request input (mass assignment) |  |
| CHECK_97 | STORAGE | security | high | 50 | Groovy | yes |  |  | Left to Get Score | Object type chosen by the caller |  |
| CHECK_98 | CALLABLE | security | high | 50 | Groovy | yes |  |  | Left to Get Score | Called automation id chosen by the caller |  |
| CHECK_99 | CUSTOM_HTTP | security | high | 50 | Groovy | yes | SEC_SECRET_LITERAL | aord-5.23 | Ported script rule | Hard-coded secret in HTTP headers or query parameters |  |
| CHECK_100 | CODE | security | high | 50 | Groovy | yes |  | aord-5.23 | Cited by AR-04 | Hard-coded secret in code Comments are scanned too: a key pasted in a comment leaks the same way. |  |
| CHECK_101 | NODE | security | high | 50 | Groovy | yes |  |  | Left to Get Score | File uploaded with public access |  |
| CHECK_102 | NODE | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | File validation off on upload in an API or webhook automation |  |
| CHECK_103 | NODE | security | high | 50 | Groovy | yes |  |  | Left to Get Score | File uploaded from a URL the caller supplies |  |
| CHECK_104 | NODE | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | Cache key leaves out the user or request values the step reads |  |
| CHECK_105 | CALLABLE | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | Whole node output or error details returned to the API caller |  |
| CHECK_106 | NODE | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | Decode, lookup or auth step set to continue on error (fail-open) |  |
| CHECK_107 | AUTOMATION | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | API or webhook automation writes records with no user or token check |  |
| CHECK_108 | LLM | security | high | 50 | Groovy | yes |  |  | Left to Get Score | Prompt injection risk Trigger text concatenated into a prompt string with no delimiters. A pill that is the whole field value goes in as its own message and is not flagged. |  |
| CHECK_109 | LLM | security | high | 50 | Groovy | yes |  |  | Left to Get Score | LLM output used unvalidated in a sink (SQL, code, HTTP URL, HTML body) |  |
| CHECK_110 | LLM | security | high | 50 | Groovy | yes |  |  | Left to Get Score | LLM output picks the record or URL of a delete or update with no approval step |  |
| CHECK_111 | LLM | security | medium | 25 | Groovy | yes |  |  | Left to Get Score | LLM call inside a loop with no max tokens |  |
| CHECK_112 | AUTOMATION | security | high | 50 | Groovy | needs a read |  |  | Left to Get Score | Secret-named environment variable not marked sensitive |  |
| CHECK_113 | AUTOMATION | security | high | 50 | Groovy | needs a read |  |  | Left to Get Score | Run, variable or node logging on in an automation that handles secrets or credentials |  |
| CHECK_114 | RECURSION | security | medium | 25 | Groovy | needs a read |  |  | Left to Get Score | Request input passed to a called automation that uses it in a query, URL, record selector or automation id |  |

## Existing rules that overlap no check

| Rule | Source | Detected by | What it says | In this skill |
|---|---|---|---|---|
| SEC_CREDS_INTO_FLOW | wf-review.mjs | script | get_connection_details runs with includeCredentials=true, pulling credentials into run data. | Ported script rule |
| SEC_PUBLIC_FILE_URL | wf-review.mjs | script | generate_public_url exposes a file as a public URL. | Ported script rule |
| SEC_OPEN_TRIGGER | wf-review.mjs | script | A WEBHOOK/API/FORM/PUBLIC_API start declares no auth-like input in the definition. | Ported script rule |
| BP_DANGLING_REF | wf-review.mjs | script | A datapill names a node id that is not in the flow; it resolves to null at run time. | Ported script rule |
| BP_CONSECUTIVE_CODE | wf-review.mjs | script | A code node is directly followed by another code node; merge them. | Folded into AR-03 |
| BP_BATCH_CALL_UNBOUNDED | wf-review.mjs | script | callables_call_automation_batch runs over a run-time list with no concurrency cap. | Ported script rule |
| BP_MODEL_LIMIT_HARDCODED | wf-review.mjs | script | An LLM node has max_tokens (or similar) typed in as a number. | Ported script rule |
| BATCH_NODE_TYPE | wf-lint.mjs | script | callables_call_automation_batch is not typed CALL_WORKFLOW. | Ported script rule |
| N_PLUS_ONE_READ | wf-lint.mjs | script | A storage read (get by id, fetch, count) runs once per loop iteration. | Ported script rule |
| SEQUENTIAL_SUBFLOW_IN_LOOP | wf-lint.mjs | script | A sub-automation is called once per loop iteration, serially. | Ported script rule |
| HTTP_IN_LOOP | wf-lint.mjs | script | A custom HTTP call runs once per loop iteration. | Ported script rule |
| APPEND_IN_LOOP | wf-lint.mjs | script | excel append_files runs inside a loop. | Ported script rule |
| DOWNLOAD_IN_LOOP | wf-lint.mjs | script | A file download runs once per loop iteration. | Ported script rule |
| LLM_IN_LOOP | wf-lint.mjs | script | An LLM call runs once per loop iteration. | Ported script rule |
| DEEP_OFFSET_SQL_IN_LOOP | wf-lint.mjs | script | An analytics query paged with OFFSET runs inside a loop. | Ported script rule |
| FETCH_PAGE_TOO_BIG | wf-lint.mjs | script | A fetch_records page limit is over 50000 (gRPC 100MB cap). | Ported script rule |
| SMALL_PAGE_IN_LOOP | wf-lint.mjs | script | A paging loop fetches under 2000 rows per iteration. | Ported script rule |
| EXPORT_FILETYPE_CASE | wf-lint.mjs | script | export_records.fileType is not the uppercase enum (XLSX/CSV). | Ported script rule |
| EXPORT_FIELD_NAMES | wf-lint.mjs | script | export_records.fieldsToExport uses bare names instead of properties_<field>. | Ported script rule |
| CREATE_VARS_NO_SCHEMA | wf-lint.mjs | script | create_variables has an empty outputSchema stub, so the builder shows empty panels. | Ported script rule |
| GROOVY_IMPORT | wf-lint.mjs | script | A Groovy node uses import, which a tenant that limits imports rejects. | Ported script rule |
| GROOVY_LAZYMAP | wf-lint.mjs | script | A Groovy node uses JsonSlurper (LazyMap) instead of JsonSlurperClassic. | Ported script rule |
| GROOVY_STRING_CHURN | wf-lint.mjs | script | A Groovy node in a loop slices strings with substring/trim inside its own loops. | Ported script rule |
| HEAVY_WORK_IN_MEMORY | wf-lint.mjs | script | export_records or append_files sits in a flow that triggers IN_MEMORY runtimes. | Ported script rule |
| NODE_LOGGING_ON_HOT | wf-lint.mjs | script | Node-level logging is on in a flow with data-driven loops or batch fan-out. | Ported script rule |
| VARIABLE_LOGGING_ON | wf-lint.mjs | script | enableVariableLogging is on in a flow with more than 30 nodes. | Ported script rule |
| PM_BATCH_CHILD_MEMORY | performance patterns | read | Firing every batch child at once shrinks the per-child memory budget (~256 MiB at 1, ~102 MiB at 4); bound concurrency with a chunk. | Adopted as a read rule |
| PM_CROSS_POD_LOCAL_FILE | performance patterns | read | With distributeWorkflowLoad, a child must return CLOUD_STORAGE files; a LOCAL fileDetails fails in the parent with 'File does not exist'. | Adopted as a read rule |
| PM_FIXED_HEADERS_ACROSS_CHUNKS | performance patterns | read | Variable column sets across export chunks: fix the header list upstream so the positional append lines up. | Adopted as a read rule |
| PM_GROOVY_LOOP_BINDING | performance patterns | read | Groovy in a loop body reads bound values through inputs.parameters and getBindingVar. | Folded into AR-04g |
| PM_STREAMING_APPEND_PLATFORM | performance patterns | read | (platform, fixed) 'Stuck at append' at 200k+ rows was fixed by streaming append in the platform. | Left out. Nothing to check: already fixed in the platform. |
| PM_PRESERVE_STYLES_OPTION | performance patterns | read | (option) Styles lost on append: set preserveStyles=true. | Adopted as a read rule |
| PM_FIELD_NAME_LEADING_DIGIT | performance patterns | read | (manual) Object field names must match ^[a-zA-Z_][a-zA-Z_0-9]*$; a leading digit is rejected (5004/5008). | Left out. Not about a workflow: object field names, and the platform rejects them at save. |
| PM_HELPER_OBJECT_EXPORT | performance patterns | read | (manual) Per-record transform plus huge export: bulk_create into a helper object, then one streaming export_records. | Folded into HEAVY_WORK_IN_MEMORY |
| PM_XLSX_ROW_CAP | performance patterns | read | (limit) Over 1,048,576 rows: split files or use CSV. | Adopted as a read rule |
| PM_GROOVY_DECODE_PER_ITEM | performance patterns | read | (manual) Whole-document/base64 payloads decoded per item: decode once and downscale early. | Folded into GROOVY_STRING_CHURN |
| PM_TRIGGER_PAYLOAD_SIZE | performance patterns | read | A large trigger/start payload is copied per reporting event with no cap; pass ids/refs and fetch inside. | Adopted as a read rule |
| NLY_FETCH_UPDATE_APPEND | performance patterns | read | Fetch-then-update to append to a list: use the update node's ADD_TO_SET. | Adopted as a read rule |
| NLY_FETCH_ALL_FOR_DISTINCT | performance patterns | read | Fetching all records to get one field's unique values: use fetch distinct values. | Adopted as a read rule |
| NLY_WRAPPER_SINGLE_RECORD | performance patterns | read | Wrapper automations or loops around single-record processing, identical branches on both sides of a condition: collapse into one path. | Adopted as a read rule |
| NLY_INCONSISTENT_PAGING | performance patterns | read | Paging against external sources (e.g. SOQL): page size and cursor must agree. | Adopted as a read rule |
| NLY_BATCHED_CREATE_TIMESTAMP | performance patterns | read | Batched record creation: batch ~5k and add a timestamp filter so recurring jobs read only what changed. | Adopted as a read rule |
| NLY_LARGE_SOURCE_FILES | performance patterns | read | Very large source files (hundreds of MB to GB): split and process in chunks. | Folded into HEAVY_WORK_IN_MEMORY |
| NLY_MIXED_RUNTIME_WAITING | performance patterns | read | Runs stuck in Waiting with batch children under mixed runtimes: note runtimes, batch size and distributeWorkflowLoad before changing anything. | Folded into PM_BATCH_CHILD_MEMORY |
| FP01_RESELECTION_LOOP | failure patterns | read | A selection filter's field is mutated by the automation's own write (e.g. filtering on mTm), so records re-qualify forever. | Adopted as a read rule |
| FP03_SILENT_TRUNCATION | failure patterns | read | A fetch with a limit and no paging, or a paging loop capped by a magic number, drops records silently. | Adopted as a read rule |
| FP04_OBJECTS0_IN_LOOP | failure patterns | script | A node in a loop body reads the fetch's objects[0] instead of the loop item. | Adopted as a script rule |
| FP05_PROPERTY_MISMATCH | failure patterns | read | A condition reads a property that does not exist on the referenced object, so the guard never matches. | Adopted as a read rule |
| FP06_GUARD_ORDERING | failure patterns | read | A node consuming an input runs before the guard that checks the input is present. | Adopted as a read rule |
| FP07_DANGLING_REF | failure patterns | script | An input references a node not in the workflow, or not join-visible from here, or an undefined_ literal. | Folded into BP_DANGLING_REF |
| FP10_DUPLICATE_FETCH | failure patterns | script | Two get_record_by_id nodes fetch the same object_type and id. | Adopted as a script rule |
| FP11_BOOL_AS_STRING | failure patterns | read | Conditions compare against the strings "true"/"false" with inconsistent defaults for a missing flag. | Adopted as a read rule |
| FP12_GROUPID_MEMBERSHIP | failure patterns | read | A refactor leaves a node inside or outside the wrong loop via its groupId. | Adopted as a read rule |
| FP13_SELF_RETRIGGER_GUARD | failure patterns | read | An intentionally self-retriggering automation loses its counter increment or limit check. | Adopted as a read rule |
| FP14_EMBEDDING_DIM_MISMATCH | failure patterns | read | An indexing flow routes embeddings of one dimension into an entity sized for another. | Adopted as a read rule |
| FP15_VERSION_KEY_HYGIENE | failure patterns | script | workflowVersion/deployedWorkflowVersion not bumped or mismatched; deployedAssets keyed by a version string. | Adopted as a script rule |
| aord-5.03 | automation and object review guide | script | Per-record child automation calls: pass the list; call async or use signals. | Folded into SEQUENTIAL_SUBFLOW_IN_LOOP |
| aord-5.04 | automation and object review guide | script | Per-record external API calls: look for a bulk endpoint, mind every caller's mapping. | Folded into HTTP_IN_LOOP |
| aord-5.05 | automation and object review guide | read | Per-record notifications: send one summary email with a table. | Adopted as a read rule |
| aord-5.06 | automation and object review guide | read | Duplicate loops over one table that a single query would serve. | Adopted as a read rule |
| aord-5.07 | automation and object review guide | read | Batch size with no stated reason: ask for it; large batches blow the 256 MiB budget. | Adopted as a read rule |
| aord-5.08 | automation and object review guide | script | A fetch inside a loop that does not depend on the iteration: move it out. | Adopted as a read rule |
| aord-5.09 | automation and object review guide | read | Holding whole result sets in memory: operate inside the loop and write as you go. | Adopted as a read rule |
| aord-5.10 | automation and object review guide | read | No time filter on a fetch/analytics node: full scan; also ask for a default range. | Adopted as a read rule |
| aord-5.12 | automation and object review guide | read | Fetch-then-create per page: transform in groovy, then bulk create. | Adopted as a read rule |
| aord-5.13 | automation and object review guide | read | Regex or derivation inside analytics: store the value as a column. | Adopted as a read rule |
| aord-5.14 | automation and object review guide | read | Separate queries that one query answers, especially across branches: combine. | Adopted as a read rule |
| aord-5.15 | automation and object review guide | script | Looped storage fetch instead of a set operation: fetch once, use Run SQL query on list. | Adopted as a read rule |
| aord-5.16 | automation and object review guide | read | Platform actions beaten by hand-rolled code (e.g. parsing xlsx base64 in python). | Adopted as a read rule |
| aord-5.17 | automation and object review guide | script | Consecutive groovy nodes: merge; ask whether a groovy node is needed at all. | Folded into AR-03 |
| aord-5.20 | automation and object review guide | read | Heavy row-by-row validation inline in the parent: move it to an async child. | Adopted as a read rule |
| aord-5.24 | automation and object review guide | read | No failure alert on a scheduled or client-facing automation. | Adopted as a read rule |
| aord-5.26 | automation and object review guide | script | Hardcoded model parameters such as maxOutputTokens above the model cap. | Folded into BP_MODEL_LIMIT_HARDCODED |
| aord-5.28 | automation and object review guide | read | Runtime assumption: app- or agent-triggered runs are IN_MEMORY whatever the setting. | Folded into HEAVY_WORK_IN_MEMORY |
| aord-5.29 | automation and object review guide | read | Connection pool pressure from repeated or batched calls to one connection. | Folded into BP_BATCH_CALL_UNBOUNDED |
| aord-5.30 | automation and object review guide | read | API-endpoint timeout shorter than the run's duration. | Adopted as a read rule |
| aord-5.32 | automation and object review guide | read | No dedup in a call-graph or recursive walk. | Adopted as a read rule |
| aord-6.2 | automation and object review guide | read | No retention on a high-volume table. | Left out. Not about a workflow: object design. |
| aord-6.3 | automation and object review guide | read | Reporting on with no analytics use case. | Left out. Not about a workflow: object design. |
| aord-6.4 | automation and object review guide | read | Analytics Store for a low-volume, non-analytics object: use JSON Store. | Left out. Not about a workflow: object design. |
| aord-6.5 | automation and object review guide | read | JSON Store where analytics-node updates are expected. | Left out. Not about a workflow: object design. |
| aord-6.6 | automation and object review guide | read | Unknown expected count: ask. | Left out. Not about a workflow: object design. |
| aord-6.7 | automation and object review guide | read | Several identical objects split by a name value: collapse into one with a discriminator. | Left out. Not about a workflow: object design. |
| aord-6.8 | automation and object review guide | read | A huge object indexed as knowledge: prefer a tool call past a few thousand rows. | Left out. Not about a workflow: object design. |
| aord-7.1 | automation and object review guide | read | Agent token bloat: budget the prompt. | Left out. Not about a workflow: AI agents. |
| aord-7.2 | automation and object review guide | read | Agent tool description bloat. | Left out. Not about a workflow: AI agents. |
| aord-7.3 | automation and object review guide | read | Redundant default tools in agent context. | Left out. Not about a workflow: AI agents. |
| aord-7.4 | automation and object review guide | read | Knowledge metadata bloat: strip system/audit fields. | Left out. Not about a workflow: AI agents. |
| aord-7.5 | automation and object review guide | read | Prompt hygiene: too many few-shots, repeated instructions. | Left out. Not about a workflow: AI agents. |
| aord-7.6 | automation and object review guide | read | Agent platform switches mis-set: caching, compaction, parallel tool calls, reasoning effort. | Left out. Not about a workflow: AI agents. |
| aord-7.7 | automation and object review guide | read | Agent ignoring tool results or re-fetching knowledge in one turn. | Left out. Not about a workflow: AI agents. |
| aord-7.8 | automation and object review guide | read | Latency per agent tool: check a trace. | Left out. Not about a workflow: AI agents. |
| aord-7.9 | automation and object review guide | read | Prove an agent prompt/tool change with a before/after eval. | Left out. Not about a workflow: AI agents. |
| aord-8.2 | automation and object review guide | read | Promptguard on any publicly embedded agent. | Left out. Not about a workflow: an agent or platform security setting. |
| aord-8.3 | automation and object review guide | read | Open redirect: enforce.validate.redirect.url must be TRUE. | Left out. Not about a workflow: an agent or platform security setting. |
| aord-8.4 | automation and object review guide | read | Secrets: client id/secret encrypted in IdP config, never inline. | Left out. Not about a workflow: an agent or platform security setting. |
| aord-8.5 | automation and object review guide | read | Rate limiting per user on public surfaces. | Left out. Not judged in this skill. |
| aord-8.6 | automation and object review guide | read | PII masking and keeping chat bodies out of observability. | Adopted as a read rule |
