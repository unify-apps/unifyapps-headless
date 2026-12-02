=== concepts/functions ===
---
title: "Page functions — `page.properties.pageFunctions`"
type: reference
surface: concept
---

# Page functions — `page.properties.pageFunctions`

A **page function** is a named, reusable JavaScript snippet that lives on the
page. It runs, produces a value, and that value is readable from any binding
elsewhere on the page. Think of it as a computed field: you write the logic
once, and blocks/variables/other functions read its output by id.

Stored as an id-keyed map at `page.properties.pageFunctions`.
Each entry's
id starts with `func`.

## The stored shape — every key

The value under each id is a `JavaScriptFunction`:

| Key | Type | Who writes it | Meaning |
|---|---|---|---|
| `id` | string | TOOL | `func…` id, also the map key. Set by the tool, never by the agent. |
| `createdTime` | number | TOOL | epoch ms, stamped at create. |
| `name` | string | agent (optional) | display label, e.g. `Mask_DOB`. Used by the builder UI and for uniqueness; **not** how the function is referenced. Omit it and the tool auto-names (`function<N>`). |
| `functionBody` | string | agent (required) | the JavaScript to run — see below. |
| `dataSourceIds` | string[] | TOOL (derived) | ids of the automatic data sources the body reads. The tool scans `functionBody` and computes this on every create and update. It is not an input: `create_page_functions` and `update_page_functions` refuse the key. |
| `dpOn` | `[{id, p:[…]}]` | TOOL | dependency ledger, computed on every write. **Never hand-write it.** See concepts/dependency-bookkeeping.md. |
| `parentId` | string | agent (optional) | id of the explorer folder the function sits in (`create_folders`); omit it for the top level. Folders are one level deep — see `concepts/folders.md`. |
| `runBehaviour` | `'manual'` \| `'automatic'` | agent (required on create) | when the function runs (see below). `create_page_functions` refuses a function without it; an absent value on a stored function behaves as automatic. |

Minimal illustrative entry (the live shape comes from the read tools):

```json
"func_iPZON": {
  "id": "func_iPZON",
  "name": "Mask_DOB",
  "createdTime": 1747645757997,
  "functionBody": "…return { \"maskDob\": dob };",
  "dataSourceIds": ["e_680e53d87df99b640811d327"],
  "dpOn": [{ "id": "var_gHQCb", "p": ["var_gHQCb['value']"] }]
}
```

## The `functionBody` contract

The body is a **script, not a declared function** — it runs top-to-bottom and
must end with a `return` statement. Whatever it returns becomes the function's
output value.

Two things share the body:
1. **Plain JavaScript.** You can declare helper functions, loops, etc.
2. **`{{ … }}` bindings, inline.** Live values are pulled in with the same
   binding syntax used everywhere else. Before the script runs, the braces are
   stripped and what was inside them runs as plain JavaScript, with the page's
   blocks, data sources and variables in scope by id. It is not resolved to a
   value first.
   Example from a real body:
   `const dob = maskDob({{ e_680…['data']['dob'] }}, {{ var_gHQCb['value'] }});`
   Those `{{ … }}` expressions are exactly what `dpOn` gets derived from.

   So a path through a missing key THROWS and the whole function fails (see
   **Errors** below), where the same path in a block binding only resolves to
   nothing. Bind the part that always exists and guard the rest in the script:
   `const start = {{ b_filters['state'] }}?.dateTimeFilter?.epoch?.startTime;`

Return an **object** to expose several named results at once — the common
pattern is `return { maskDob: dob };`. A bare
value works too; consumers just read `['value']` directly.

**Synchronous only.** The runtime evaluates the body synchronously and captures
the returned value — there is no `await` of the function itself.
Return a resolved
value; do not rely on the body awaiting async work.

**Errors** are caught: on a thrown error the function's `value` becomes
`undefined` and an `error: { message, stack }` is recorded instead.

**`window` is not the real window.** A page function sees the same restricted
`window` an `executeScript` sees, with no copy of `window.<name>` of its own. A
name is there only if a script on the page copied it first, and then it keeps
that first value. Read a browser global as `globalThis.<name>`, or hand a value
over through the DOM (a `data-` attribute read with `document.querySelector`).

## How other config reads the result

Reference the function **by its id, at the top level of a binding**, then
`['value']`, then (if the body returned an object) the key you want:

```
{{ func_iPZON['value']['maskDob'] }}
{{ func_32fth['value'] }}
```.
Note:

- Referenced by **id, not name**. Renaming a function does not change how
  consumers read it; consumers key off the `func…` id.
- `['value']` is the returned value; `['error']` holds the failure if it threw.
- `{{ __PAGE_FUNCTIONS__['func_…']['value'] }}` also resolves but is a
  wrapper alias —
  prefer the bare id.

## Automatic vs manual (`runBehaviour`)

- **Automatic** (default when `runBehaviour` is absent or `'automatic'`):
  the function is mounted and **re-runs by itself** whenever a value in its
  `dpOn` changes or its body is edited, debounced ~300ms; it waits for any
  automatic data sources it depends on to finish loading first.
  Every
  fixture function relies on this default (no `runBehaviour` set).
- **Manual** (`runBehaviour: 'manual'`): **not** auto-mounted; it only runs
  when something explicitly triggers it.
  The trigger is the `triggerFunction` action, whose payload is just
  `{ functionId }`.
  So a manual function needs a caller (a block event wired to `triggerFunction`)
  or it never runs.

`create_page_functions` needs `runBehaviour` on every function and refuses one
without it, so choose: `'manual'` when the function should run only when
something triggers it, `'automatic'` otherwise. An absent value on a function
that is already stored behaves as automatic.

## Page scope vs app/global scope

Everything above is **page scope** — functions on one page's
`page.properties.pageFunctions`, visible to that page only.

There is also an **app/global scope**: the same `JavaScriptFunction` shape,
available across pages. The global page is an ORDINARY page entity — see
`concepts/global-page.md` — with its own `properties.pageFunctions` map. The
interface record's `Interface.appFunctions` is never read or written; the
global page's `pageFunctions` is where app-level functions actually live.

**Our create/update/delete tools write whichever page's id you pass them.**
Point `apply_page_edits`' `pageId` at the global page's id
(`e_global_<interfaceId>`, from `get_app_overview`) to author an app-level
function — the same `create_page_functions` step, on that page instead of
one of its own.

**A public page cannot read app functions or app variables.** A page anyone
can open without signing in loads without the global page, so every
`func_<id>` and `var_<id>` declared there resolves to nothing on it, silently.
Anything a public page needs — its constants, its validator — is declared on
that page itself, even when a second public page repeats it.

## Write the body so a person can read it

A function body is code a person will open to debug the page, so format it
like code, whether it is manual or automatic:

- **one statement per line**, ending in `;`;
- **two-space indent** inside every `{ … }`, one level per nesting;
- a returned object spread over several lines, one key per line;
- no `\n` packed into one long line, no whole body on a single line.

```js
const email = ({{ var_email['value'] }} || '').trim();
const isValid = new RegExp({{ var_EMAIL_PATTERN['value'] }}).test(email);

return {
  email: {
    valid: isValid,
    error: isValid ? '' : {{ var_MSG_INVALID_EMAIL['value'] }},
  },
  canContinue: isValid,
};
```

**A function takes no arguments.** `triggerFunction` sends only the
function's id, so a body cannot be handed a value. It reads what it needs from
page state — variables, block values, data sources, page inputs — through
`{{ }}`, which is also what makes it re-runnable from any trigger.

**Prefer a page function to an inline script.** A body is stored once, read
back, re-run on demand, and its result is readable by every block. An
`executeScript` action, or logic written inline in a binding, is a last resort
for the case no block, action or page function covers —
`actions/execute-script.md` says when that is. `concepts/data-layer.md` shows
how one page's constants, validator and blocks fit together.

## What the tools do vs what the agent supplies

Three verbs exist and are registered:

- **create** — agent supplies `functionBody` (required), `runBehaviour` and
  optional `name`, `parentId`. Tool generates `id`, `createdTime`, resolves a
  unique `name`, and computes `dpOn` and `dataSourceIds` by scanning the body
  — `dataSourceIds` is never an input the agent passes.
- **update** — agent supplies `id` and a `set` of
  `{ name?, functionBody?, parentId?, runBehaviour? }`. Tool recomputes `dpOn`
  and `dataSourceIds` from the new body every time (full replace, never
  merged).
- **delete** — agent supplies `id`.

The agent's job is `name` and `functionBody`. `id`, `createdTime`, `dpOn` and
`dataSourceIds` are all tool-owned — see concepts/dependency-bookkeeping.md
for why the agent must never write any of those derivations by hand.

update and delete return a `danglingRefs` list — block/function ids whose text
still calls the old name after a rename, or references a deleted function. It is
a **report, not a refusal**: the write goes through; the agent should read the
list and fix stale references.

## Shaping data for a block: a manual function, bound by plain reference

When a block needs data reshaped — filtered, sorted, grouped, renamed,
totalled — do the work in a page function and bind the block to its result
with a plain reference. Never write the logic into the block's own binding:
no `filter`/`map`/`sort`/`reduce` chains, no arrow functions or `function`
bodies, nothing with more than one statement. A plain reference is one read —
`{{ func_<id>['value'] }}`, `{{ e_<dsId>['data'] }}`, `{{ var_<id>['value'] }}` —
and a short display expression (joining two fields, one ternary) is still fine.

**Why.** An expression in a block's binding is evaluated again every time
anything it reads changes, and once per ROW when the block sits inside a
Repeatable's row template — a filter-and-sort chain there runs for every row
on every keystroke. It is also unreadable in the block's config and cannot be
shared: a second block wanting the same list repeats it. A manual function
runs once per trigger, stores one result, and every block bound to it reads
that result.

The recipe, in order:

1. **Create the function with `runBehaviour: 'manual'`.** Its body reads its
   inputs through `{{ }}` and returns the shaped value. Take the record path
   from `get_data_source_output_schemas`; the one below is illustrative.

   ```js
   const rows = {{ e_<dsId>['data']['records'] }} || [];
   const term = ({{ b_<searchId>['value'] }} || '').toLowerCase();
   return rows
     .filter(function (row) { return String(row['name']).toLowerCase().includes(term); })
     .sort(function (left, right) { return String(left['name']).localeCompare(String(right['name'])); });
   ```

2. **Trigger it with `triggerFunction` (`{ functionId }`) at every point its
   inputs change** — wire it to each of these that applies:
   - the data source's own `onSuccess`, when the body reads a data source.
     `onPageLoad` fires before any page-load query has returned, so a function
     triggered only there reads an empty source (concepts/data-source-events.md);
   - the page's `onPageLoad`, when it reads only page variables, page inputs or
     storage;
   - the input that should re-run it — a search field's `onChange` (the field's
     own value is already updated when its `onChange` actions run), a filter's
     change, a tab change.
3. **Bind the block to the plain reference**, as one whole-string binding so a
   list stays a list: `content.data: "{{ func_<id>['value'] }}"`.

Until the first trigger the function's value is empty, so a block bound to it
renders empty — that is what the `onSuccess` / `onPageLoad` trigger is for. An
automatic function would also re-run on its own, but it re-runs whenever
anything its body reads changes; manual makes the run points the ones you
chose.

## Traps

- **Do not shape data inside a block's binding.** Filter/map/sort/reduce
  chains and function bodies belong in a manual page function, triggered on
  load or `onSuccess` and on the input that changes it; the block binds
  `{{ func_<id>['value'] }}`. See the section above.
- **Do not reference a function by name in bindings.** Consumers use the
  `func…` id (`func_x['value']…`). The `name` is a label only.
- **Do not hand-write `dpOn` or the `dataSourceIds` derivation.** dpOn is
  recomputed on every write; a hand value drifts and breaks reactivity.
- **`dataSourceIds` is derived, not an input.** The tool scans `functionBody`
  for automatic data sources it reads and recomputes this on every create and
  update, and both steps refuse the key if you send it. A data source the
  context could not read is dropped from the derivation with a warning, so a
  reference to it stays unlinked and the function will not re-run when that
  source refreshes.
- **End the body with `return`.** No return means the value is `undefined`.
- **Don't rely on async.** The body runs synchronously; return a resolved value.
- **A manual function with no trigger never runs.** If you set (or need)
  `runBehaviour: 'manual'`, something must call `triggerFunction`.
- **Empty `functionBody` is refused** by both create and update.

## See also

- `concepts/data-layer.md` — writing a page's rules once: constants, one
  validator function, and blocks that only read its result.
- `concepts/bindings.md` — the read forms, and why a block binding stays a
  plain reference.
- `concepts/global-page.md` — where app functions and app variables live, and
  why a public page cannot read them.
- `concepts/folders.md` — the one-level folders a function can sit in.
- `actions/trigger-function.md` — the action that runs a manual function.
- `actions/execute-script.md` — the inline script, and why it comes last.
- `concepts/dependency-bookkeeping.md` — `dpOn`, which the tools write.
=== concepts/data-source-events ===
---
title: "Data-source events — running actions when a fetch finishes"
type: reference
surface: concept
---

# Data-source events — running actions when a fetch finishes

## The model

A data source is its own entity (id `e_…`). It has two events:

- `onSuccess` — fires each time the source shows a successful result:
  after every fetch (first load, refetch, polling), and also when
  changed inputs go back to a result still fresh in the cache, which
  shows that result without a call.
- `onFailure` — fires when its run errors. (The platform word is
  "failure", not "error".)

Actions attached to these events are ordinary action nodes (see
ai-editing/action-nodes.md). To edit them, target the DATA SOURCE by its
own `e_…` id with `update_event_actions` — same tool as block events,
different target type.

## The classic pattern (and the classic mistake)

Request: *"click the button → call the data source → then show a success
snackbar and go to a URL."*

- CORRECT: button `onClick` gets `showNotification` (info) +
  `controlDataSource` (trigger). The success snackbar and `navigate` go
  on the DATA SOURCE's `onSuccess` event.
- WRONG: putting all four actions on `onClick` in a row. The later
  actions would not wait for the fetch result and would run even if the
  fetch fails.
- ALSO WRONG for this case: hanging them as `onSuccessActions` of the
  trigger action — for TWO code-verified reasons. (1) Timing: only the
  automatic-loaded and manual paths resolve after the fetch completes;
  the automatic-not-yet-loaded path resolves at STAGING time, before
  any data exists. (2) Meaning:
  the trigger's promise resolves on success AND on failure alike — its
  `onSuccessActions` fire even when the fetch ERRORED.
  The data source's own
  success/failure events are the only true completion signal.

## How it is stored (tool hides this — do not write it by hand)

Real apps store these events under `properties.callbacks` of the data
source entity, in two formats:

- Arrays: `callbacks.successEvents` / `callbacks.failureEvents`, each
  entry `{ "action": {…}, "id": "evt_…", "eventType": "onSuccess" }`.
- Id-keyed objects: `callbacks.onSuccess` / `callbacks.onFailure` with
  the same entry shape inside.

`update_event_actions` with `event: "onSuccess"` on a data-source target
handles both. Never write `callbacks` paths directly.

## Reading a data source's result in bindings

- `{{ e_<dsId>['data']…' }}` — the fetched data.
- `{{ e_<dsId>['rawData']… }}` — raw response variant.
- `{{ e_<dsId>['error']['message'] }}` — the error message (useful in
  onFailure actions).
- `{{ e_<dsId>['isLoading'] }}` — loading flag. (from the product docs)
- `{{ e_<dsId>['executionInstanceId'] }}` — the id of the run behind the
  result (the builder's "Run Id" pill). A callable-automation source
  fills it from the response on success and from the error payload on
  failure, so an onFailure handler reads the FAILED run's own id, not the
  previous good run's. Storage "Fetch records" and streaming sources
  leave it empty.

## Run behavior

`properties.advancedOptions.runBehaviour` holds `"manual"` (run only when
triggered) vs automatic modes.
A manual data source runs ONLY via a `controlDataSource` trigger action.
=== concepts/data-source-output-schema ===
---
title: "Data-source output schema — knowing what a run returns"
type: reference
surface: concept
---

# Data-source output schema — knowing what a run returns

## What it is

A data source MAY carry `properties.outputSchema`: a JSON Schema
describing the shape of the data its run produces.

Fetch it with `get_data_source_output_schemas({ dataSourceIds: [dataSourceId] })`.

## What it is FOR

Before binding anything to a data source's result — a URL to navigate
to, a value to show, a list to repeat over — confirm the exact path in
the output schema. Bind only to paths the schema declares:

```
{{ e_<dataSourceId>['data']…path from the schema… }}
```

(Also available on results: `['error']['message']` in failure handlers,
`['isLoading']` for loading states — see data-source-events.md.)

## Type-check the TOP LEVEL first

The FIRST question about any schema is not "which field" but "what TYPE
is the whole thing" — then match that type against what the consuming
key expects. Binding a single-record OBJECT where an ARRAY is expected
(e.g. into a Repeatable's `data`) renders nothing, silently — no error
appears anywhere.

- Schema top-level `"type": "object"` describing ONE record usually
  means the source FETCHES one record (fetch-records with
  `inputs.numberOfRecordsToFetch: "SINGLE"`). It contains no array at
  all. If a consumer needs a list: CONFIRM with the user first (a data
  source is shared — other pages may rely on its current shape), then on
  approval reconfigure (`update_data_sources`:
  `numberOfRecordsToFetch: "MULTIPLE"`) — never bind and hope, never
  reconfigure silently.
- List-fetching sources wrap the records: the array lives INSIDE the
  envelope — `['data']['objects']` (fetch-records; VERIFIED ×98) or
  `['data']['content']` (VERIFIED preference-mngmnt). Bind the inner
  array, never the envelope object.
- ANY array is not THE array. An array field inside a single record
  (`tags`, attachments…) is data OF one record, not a list of records —
  binding it repeats per tag, not per record. Match the
  array's CONTENTS against what the user asked to repeat; when the only
  arrays are record fields, treat the source as single-record and ASK
  before switching it to "MULTIPLE".
- The same discipline applies to EVERY binding, both directions: the
  path must exist in the schema AND its declared type must match what
  the consuming key expects (array vs object vs string). A
  type-mismatched binding is as broken as an invented path — it just
  fails silently instead of visibly.

## Why a source has one (the transformer decides)

Whether the entity carries `outputSchema` at all follows one fact:

- **No transformer configured** — the result shape is standard for the
  resource, so the platform derives the schema on demand and the entity
  need not store one.
- **A transformer configured** — the result is post-transform and no
  longer standard, so every run saves the transformed schema onto the
  entity.

Either way a RUN is what produces it; it is never hand-written. The
transformer itself lives at `properties.options.transformerConfig` —
see concepts/data-source-settings.md.

## What its ABSENCE means (the important part)

Most data sources have NO output schema (82 of 102 real ones don't).
No schema = you CANNOT confirm any result path. The rules:

- Never invent a result field ("the response probably has a url…" —
  no). A wrong path renders empty, silently.
- Say plainly: "I can't confirm what <name> returns — there's no output
  schema." Then either ask the user for the exact value/path (fold it
  into your ONE bundled clarification) or use a value the user already
  gave you.
- A schema that exists but lacks the field you need means the same
  thing: that field is not confirmable — ask.

## A shape can come back incomplete, with nothing saying so

The platform works out a source's shape FROM its inputs, resolving them against
live page state first.
An input that is a binding has no value outside a running page, and the answer
that comes back is a schema with whatever depended on that input left out, no
error attached.

`get_data_source_output_schemas` reports this as `partialShape`, naming the bound
inputs. When it is present, the fields listed are real and the absence of a
field proves nothing. A path from such a source is confirmed with the user, not
concluded from the schema. For a source that only reads, `run_data_source`
confirms it against real rows: give each bound input a plain value in its
`inputs` and read what comes back.

The endpoint's own `dynamic` flag comes back as `derivedIsDynamic`. It means the
shape was computed from the inputs rather than being fixed, which is not the
same as incomplete: a fully resolved multi-record fetch is dynamic and complete.

## Only APPLICATION sources have an editor

A data source stores one of three types, and the builder's data-source panel
implements one of them. `API_ENDPOINT` and `QUERY_BY_UA` route to a component
that renders "Not implemented".
So `APPLICATION` is the type a source is created with; the other two describe
records that exist but cannot be opened or configured.

## Nuances

- The schema describes the RAW run result. What bindings see is the
  result under the data-source id (`e_…['data']`, `['rawData']`) —
  match the schema's structure under those roots.
- Schema presence says nothing about WHEN data exists — a manual data
  source still returns nothing until triggered (runBehaviour, see
  data-source-events.md).
=== ai-editing/data-source-resource-shape ===
---
title: "Data-source resource shape — seeing a resource's real input fields before writing them"
type: reference
surface: concept
---

# Data-source resource shape — seeing a resource's real input fields before writing them

A data source's `properties.inputs` mirrors the parameters of the resource it
calls. Those parameter names are not guessable, and a wrong one resolves to
nothing without an error. `get_data_source_resource_shape(appName, resourceName)`
is how you see them BEFORE writing, instead of creating a source and inspecting
what landed.

Some fields do not even exist until another field is settled. Storage's
filter/sort/search fields ARE the chosen object's own fields, so there is no
fixed list to read — the list only appears once an object is picked. The tool
handles that by telling you what it is still waiting on.

## The order to do it in

1. `get_data_source_options(kind: 'apps')` — pick the app.
2. `get_data_source_options(kind: 'resources', appName)` — pick the resource.
3. `get_data_source_resource_shape(appName, resourceName)` — every input field
   comes back. Fields with no prerequisite are already resolved.
4. When the user named a thing informally (a display name, not an id), call
   again with `search: { <fieldName>: "<what the user said>" }`. You get ranked
   `candidates`.
5. **Confirm the choice with the user** (see below), then call a third time with
   `inputs: { <path>: <the confirmed value> }`, nested the way the source stores
   it — `contact: { id: 'c_1' }`, not `'contact.id': 'c_1'`. One call resolves
   everything gated on that choice — filter, sort and search fields, and for
   Create record the whole record shape — not one call per field.
6. `create_data_sources`, building `properties.inputs` only from values this tool
   returned and the user confirmed.

`inputs` carries values you have already settled, keyed by the dotted `path`
each field row reports, nested as an object. `search` is keyed by field NAME,
because a resource can have more than one open lookup at a time (Analytics
Query's `group` and `entityType` may both need narrowing in the same call) and
because it names a field to search IN, not an address to write to. This is the
one asymmetry to hold onto: `inputs` and `search` are keyed differently on
purpose, and copying a name from one into the other's slot is wrong.

An `inputs` entry for a path nothing depends on is accepted and ignored, so
widening `inputs` defensively is safe.

## Why `inputs` is keyed by PATH, not by field name

Earlier this tool took a `chosen` map keyed by field name. That broke silently
whenever one leaf name sat at more than one writable address — 618 of the
14,470 corpus resources that declare an `input.schema` object have a leaf name
repeated that way, and a name-keyed value could not say which one it meant. `inputs` fixes
that by keying on the field's own `path`, exactly as reported on each row:

```json
{ "contact": { "id": "c_1" } }
```

not `{ "contact.id": "c_1" }` — the key nests, it is not a literal dotted
string. Write it as a normal nested object matching the field's `path`
segments.

A placeholder inside a lookup's payload (the `{{ }}` the platform substitutes)
resolves the same way: first against a dotted path into `inputs`, then against
the field's own schema default, then — for `contextData.` — against `context`.
For a bare name that is not itself a top-level path, there is exactly one
fallback: if that name sits at exactly one path across the whole resource, a
value at that path is used. A name sitting at two or more paths is left
unresolved rather than guessed — you get it back in `needs` or `gap`, never a
silently wrong pick.

## "Lookup" is not a separate kind of resource

Storage's _Fetch record by ID_ looks like a different thing from _Fetch records_.
It is not. It is the same mechanism with one lookup field (`object_type`) and no
dependents — `id` is plain free text. Do not go looking for a special path for
"lookups"; run the same three steps.

## The five classifications

Every field comes back tagged with exactly one `kind`. These five are the whole
set — there is no `dynamicSchema` kind:

| `kind`            | What it means                                                                                                                                                      | What you do next                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `free`            | Plain value — you get `type`, `title`, `description`, `default`, `required`.                                                                                       | Write it directly.                               |
| `enum`            | A closed set. `options` holds every `{ value, title }` pair from the schema, never sampled, never truncated.                                                       | Pick one of the listed `value`s exactly.         |
| `lookup`          | An option list the platform owns, already fetched. `candidates` holds `{ value, label }` rows, plus `truncated` when there were more rows than the page asked for. | Confirm one with the user, then use its `value`. |
| `dependentLookup` | Blocked, but only on other fields. `needs` lists the field paths not settled yet (or `contextData.connectionId` — see below).                                      | Settle those, call again with `inputs`.          |
| `knownGap`        | The tool could not resolve this field at all. `gap` names why.                                                                                                     | Ask the user. Never guess.                       |

The last two both hold the guided flow at `need_input`, and they tell you to do
opposite things. `dependentLookup` means the answer is reachable and you go and
get it. `knownGap` means it is not, and guessing is the failure. Read `kind`
before you decide, never the field's name.

A field whose whole shape used to be fetched from elsewhere (the old
`dynamicSchema` kind) is resolved BEFORE you ever see it: the tool reads the
resource through `getNodeSchema`, the same reader the workflow node builder
uses, and that reader runs every such loader and merges the answer straight
into the schema. What reaches you is an ordinary `free` / `enum` / `lookup` row
at the field the loader fills — never a separate container to unwrap.

A loader that could NOT be resolved says so ON the row at the field it would
have filled. There is only ever one row per field, so that row IS the answer —
if it reads `free`, the field is free.

Which of the two unresolved kinds the row gets says why the loader did not run:

- It was waiting on other fields — a `dependentLookup` row, with `needs` naming
  them. Analytics Query's `record` needs `params`; Call Automation's
  `parameters` needs `automationId`. Settle them and call again.
- It could not be resolved at all — a `knownGap` row, with `gap` carrying the
  loader's own reason.

The row keeps everything the schema declares about the field — its `type`, its
`title`, the `condition` it sits under. All of that is still true; what changed
is that the shape you would write into it was never loaded. HTTP Call's `body`
is the case to picture: it is declared as a plain string under
`requestContentType is 'text/plain'`, and a loader was supposed to replace that
with the real body fields. It comes back `dependentLookup`, `needs:
["bodySchema"]`, and still carrying that condition.

**One exception, and it is not blocked.** When the row also carries
`showingDefaultSchema: true`, the form really does render that field — from the
loader's own default shape rather than from a lookup. The `kind` stays whatever
the schema says and you can write it. The flag is the warning that the shape on
offer is a stand-in. Return to Automation's `result` is the live case, and the
`notes` say the same thing in a sentence.

Each field also carries `path` — dotted, with an array's element level spelled
`items`, e.g. `updateFields.items.fieldName`. That path string is what the
platform's own validation names the field, and it is also the key you nest
`inputs` under, so write it as given rather than re-deriving it from the
nesting. An array is always supplied WHOLE at its own path — you cannot address
one element of `updateFields` on its own, only the array.

A field that only exists under an `if`/`then` branch carries `condition` as a
plain sentence (`page.paginateBy is 'OFFSET'`). It is a real field only under
that branch. A branch can allow several values, and then the sentence lists
them: `fileType is 'csv' or 'xlsx'`.

When you pass a `search` term for a field, each candidate also carries
`matchType`, one of exactly `exact`, `startsWith`, `contains`. `exact` sorts
first, then `startsWith`, then `contains`. With no search term there is no
`matchType` and the platform's own order is kept.

A term can be a label or a value. When you were given an id (an object's
`e_page_templates_task_listing`), search for the id itself: a candidate whose
value is the term exactly, same case, is `exact` and comes before every label
match, even when the platform's own list would not show that row. Do not
rewrite the id into a label or a shorter name to search with; a look-alike
row (`task_listing`) is a different object.

## `connectionId` is not part of `inputs`

Pass a connector's connection as its own top-level `connectionId` argument to
the tool, never as a key inside `inputs`. 285 of the corpus's 475 loaders read
`contextData.connectionId` — a lookup keyed on the connection rather than on
any field the user fills in — and those cannot resolve at all until you pass
`connectionId`. A field blocked on it reports `needs: ["contextData.connectionId"]`;
that entry is answered by supplying `connectionId`, not by inventing a matching
key in `inputs`. Pass it and the entry goes away on the next call: 4,602 of the
corpus's 5,290 lookup rows name it, and every one of them is read against the
connection you gave.

## The four envelope fields beside `fields`

Every answer also carries four fields you should read, not just the field list:

- **`normalizedInputs`** — the `inputs` you sent, with the resource's own
  defaults filled in. This is a REPORT, not a corrected write payload: nothing
  here strips out what `violations` flagged. An unknown key named in
  `violations` can still be sitting in `normalizedInputs`, right beside the
  defaults it filled — `cleanNodeInputs` reports problems, it does not clean
  them. Fix what `violations` names yourself, in `inputs`, before you build the
  `create_data_sources` / `update_data_sources` call; do not assume writing
  `normalizedInputs` verbatim is safe.
- **`violations`** — problems the platform found in the `inputs` you sent,
  reported rather than thrown. An input key the resource does not declare is
  named here together with the key it probably meant; it is NOT refused, so an
  unfixed key is still stored exactly as sent — including inside
  `normalizedInputs` above. Read this before you write.
- **`notes`** — plain sentences about what the read changed and what it could
  not settle. A note saying a field is showing a PLACEHOLDER schema (its
  layout's own default, not a resolved lookup) means: do not fill that field
  from guesswork.
- **`unresolvedLoaders`** — the raw list behind those loader rows, for when you
  need the loader's own operation id rather than just the field it would have
  filled. Every entry has a row at its `targetFieldName`, and that row shows
  it: either one of the two unresolved kinds, or `showingDefaultSchema: true`.
  Each entry carries the same `needs` its row does, when it has one. You should
  not have to read this list to stay safe — the rows carry the warning.

## Confirm before you write

**This is the rule agents skip when they are in a hurry. Do not skip it.**

Any id you resolved through `search` — an entity, an automation, anything — is
shown to the user before it is written:

- Present the name AND the id.
- When the match was not a single clean `exact` hit, present the runner-up
  candidates too, and let the user pick.
- Use the value only once the user confirms it.

An agent that searches, silently takes the top candidate, and writes it into
`create_data_sources` **has failed this rule even when the guess turns out to be
right**. The failure is not presenting the choice, not the choice itself. A
data source points at one specific object or automation; picking the wrong one
produces a page that loads real data from the wrong place, which reads as
working.

The single narrow exception: exactly one candidate came back and its `matchType`
is `exact`. Even then, read it back as a one-line confirmation before writing.

## Field names from an ENTITY_FIELD lookup are not the object's field names

This is the correctness trap of the whole feature, and the two names look so
obviously related that it is easy to "fix" the right one into the wrong one.

When a field's lookup is an `ENTITY_FIELD` lookup, the names it returns are the
platform's STORAGE-INTERNAL identifiers. They are NOT the field names the
object declares in its schema. These fields are backed that way:

- `sortBy.items.field`
- `triggerInputCondition.filters.items.property`
- `searchField.fields`
- `updateFields.items.fieldName`

Live on the object `axisNoCodeTeam`:

| Field the object declares | Name the lookup returns                                                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `name`                    | `properties_name`                                                                               |
| `identifierPrefix`        | `properties_identifierPrefix`                                                                   |
| `archived`                | nothing named `properties_archived` — the sortable list carries `properties_archivedAt` instead |

The last row is why a rule of thumb does not work here. You cannot build the
returned name by putting `properties_` in front of the declared one and stop
there: `archived` is declared, `properties_archived` is not offered, and what the
list does carry is a differently-named neighbour. Whether `properties_archivedAt`
is the same underlying field is not something the lookup tells you, so do not
assume it is. Read the returned list; do not compute it.

**The rule: write the string the LOOKUP returned, verbatim.** Never the name you
read from the object's declared schema (`get_data_source_options`). The tool
relays these names unchanged on purpose — it does not strip `properties_`,
because the stripped name is not what the platform accepts.

### The same object gives three different lists

`sortable`, `filterable` and `searchable` are separate lookups and they return
genuinely different sets. They are not one set relabelled. For `axisNoCodeTeam`:

- `sortable: true` → `properties_name`, `properties_archivedAt`, plus platform
  bookkeeping fields.
- `filterable: true` → adds `properties_color`, `properties_icon` and more, plus
  `properties_archivedBy`, `properties_archivedVia`.
- `searchable: true` → ONLY `properties_identifierPrefix` and `properties_name`.

So never carry a name from one capability's list into another's slot. A field
you can filter on may not be sortable, and a field you can sort on is very often
not searchable.

### Some returned names are not object fields at all

The lists include platform bookkeeping that corresponds to no declared field:

- `cTm` — created time
- `mTm` — modified time
- `pId` — parent id
- `oUId` — owner id
- `id`, `deploymentTag`, `deploymentNotes`, `lMBy` — also platform bookkeeping.
  (`lMBy` reads as last-modified-by, but that expansion is unconfirmed.)

These are legitimate values to sort or filter by. They are just not what a user
means when they say "sort by name", so do not offer one because it happened to
be in the list.

## Composite dependencies

`needs` is a flat list of paths, but the underlying `ua:dependent_fields` can
declare a single entry that is ITSELF an array of names. Analytics Query's
`searchField.fields` declares `[["group", "entityType"]]`, which means both must
be supplied together — settling only `group` unblocks nothing.

The tool flattens this for you, so a composite reaches you as
`needs: ["group", "entityType"]`. Treat every entry in `needs` as required, and
supply them in one `inputs` call rather than one at a time.

A dependency can also point at a plain, non-lookup field. Analytics Query's
`sorts.field` depends on `group`, `entityType` and `projections`, and
`projections` is an ordinary free multi-select — you still have to settle it
before that field resolves.

A prerequisite you never wrote can still be settled, and then it is not in
`needs` at all. A field is settled three ways: you wrote it into `inputs`, the
schema declares a `default` for it, or it is `contextData.connectionId` and you
passed `connectionId`. Analytics Query's `group` declares
`default: "ENTITY_REPORTING"`, so `entityType` comes back as a resolved `lookup`
on the very first call with no `inputs` at all — do not send a value back for a
name you cannot find in `needs`.

## What `knownGap` means

`knownGap` is the tool saying "I cannot answer this one", with the reason named
in `gap`. It happens when:

- A loader (what used to be classified as `dynamicSchema`) names an operation
  the tool does not have an endpoint for. The `gap` names the operation.
- A lookup call failed. The `gap` carries the HTTP status.
- A loader ran and the platform answered nothing at all for it.
- A field's own option list is keyed on something this call cannot resolve to
  a value.

What it does NOT mean is "waiting for another field". A loader that has not run
because `params` or `automationId` is still empty is a `dependentLookup` with
those names in `needs`, and the right move there is to write them and call
again, not to ask anybody.

One `knownGap` never hides the rest of the resource — the other fields still
come back fully resolved.

A `knownGap` can land on a field the schema also describes — HTTP Call's `body`,
Freshsales Create Contact's `custom_field`. The `type` and `title` on that row
are real, and the shape behind them is not: a declared `{ type: 'object' }` with
no fields under it is the placeholder the loader was meant to replace. Do not
read a bare `object` there as "send whatever you like".

**The correct response to a `knownGap` is to ask the user what to put there.**
Do not infer a value from the field's name, its `title`, or a similar field on
another resource. A `knownGap` is the one place where the tool is explicitly
telling you it does not know, and inventing a value there throws away the only
warning you get.

## Pagination

For a fetch-records resource the shape includes `page.paginateBy` as an `enum`,
with `limit`, `offset` and `cursor` arriving as fields carrying a `condition`
(`offset` under `OFFSET`, `cursor` under `CURSOR`). The whole `page` group is
itself gated on `numberOfRecordsToFetch`.

That gating is the exact schema behind the SINGLE / MULTIPLE claim in
`concepts/data-sources/run-behavior-and-triggering.md` — `MULTIPLE` is what puts
a source on the page-by-page path. Read that sheet for what the run actually
does; it is not repeated here.

## What a run RETURNS

`output.schema` is what the shape tool got back when it asked the platform to
resolve the output for these exact inputs. `output.source` says how it got
there: `'resolved'` means the platform answered the resolve call, so
`output.schema` carries the chosen object's real record shape. `'resourceDeclared'`
means that resolve call answered nothing, and `output.schema` is instead the
generic shape the resource DECLARES — for a resource whose real output depends
on which object was picked, that generic shape will not carry that object's own
fields. Read `output.source` before binding a page to `output.schema`; a
`'resourceDeclared'` answer is a fallback, not a confirmation.

There is a third case, and `output.source` is ABSENT for it. When the resolve
call answered nothing AND the resource declares no output schema either,
`output.schema` is `null` and no `source` comes back at all — the two values
above both describe a schema, and there is none to describe. 92 of the corpus's
14,480 resources declare no output schema of their own, so this is a real
answer rather than a fault. Nothing on this call knows that resource's output
shape: read it from a real run afterwards with
`get_data_source_output_schemas`, or ask the user. Do not bind a page to a shape
nothing returned.

`output.recordsPath`, when present, names which key inside the output payload
holds the real rows.

See `concepts/data-source-output-schema.md` for the fuller output-side
picture — this sheet is the input side.

## See also

- `concepts/data-sources.md` — the entity, its `properties.*` map, and the
  create/update/delete verbs.
- `concepts/data-sources/run-behavior-and-triggering.md` — when a source runs,
  and the SINGLE/MULTIPLE pagination consequence.
- `concepts/data-source-output-schema.md` — what a run RETURNS, once the
  inputs on this page are written. This sheet is the input side only.
- `concepts/data-source-settings.md` — caching, the transformer, and where
  `context` / `inputs` sit under `properties`.
=== concepts/interface-record/app-navigation ===
---
title: "App navigation — the menu, the home page, and the routing maps that must agree"
type: reference
surface: concept
---

# App navigation on the interface record

> **On a MOBILE app, read `concepts/interface-record/mobile-navigation` first.** The phone reads
> only `appearance.SM`, has one navigator (bottom tabs, drawer or none), and ignores most of what
> this sheet says about menus and appearance. The item grammar below still applies.

`properties.navigation` is the app's menu plus the page it opens on. It lives
only on the interface record — no page carries any of it.

```json
"navigation": {
  "primary": [],
  "secondary": [],
  "defaultPageId": "e_6a566c9caa47c9644b0d47a7",
  "appearance": { "SM": {...}, "MD": {...}, "LG": {...}, "XL": {...} }
}
```

| Key | Shape | Notes |
|---|---|---|
| `primary` | `NavItem[]`, REQUIRED | the main menu |
| `secondary` | `NavItem[]?` | the secondary strip (this is where a user menu lives) |
| `defaultPageId` | value-or-condition over a page id | the app's home page for signed-in visitors |
| `defaultPublicPageId` | value-or-condition over a page id | the home page for public visitors |
| `pageTransition` | `SLIDE_HORIZONTAL` · `FADE` | web only, one value for the whole app; written by `set_navigation_style` |
| `appearance` | per-breakpoint map, `XL` `LG` `MD` `SM` | a DERIVED shadow, see below |
| `basePath` | string | never write it here; the live one is `properties.basePath` |

`defaultPageId` and `defaultPublicPageId` are the ONLY home-page setting
anywhere. Either holds a plain page id, or a RULE object that picks the home
page per visitor:

```json
{
  "conditionalValueFilters": [
    { "propertyValue": "<page id for admins>",
      "conditions": { "type": "filter", "payload": { … } } }
  ],
  "defaultValue": "<page id for everyone else>"
}
```

Read it first-true-wins: the branches are evaluated in order and the first
whose condition holds gives the page; `defaultValue` is the otherwise page, and
it is REQUIRED — a visitor no branch matches opens no page at all without it, so
`apply_navigation_edits` refuses a rule that leaves it out. Each branch is
`{propertyValue: <page id>, conditions: <condition object>}`, and a branch of
any other shape resolves to nothing, so it is refused too. A branch's
`conditions` is the same condition object as everywhere else
(`ai-editing/condition-objects`), evaluated against the visitor's context, so a
rule keyed on `{{ userContext… }}` is how an app lands admins on one page and
everyone else on another. Every page id the rule names — each branch's
`propertyValue` and the `defaultValue` — must be a page of this app, and the
builder only offers pages with a static address as a default page.

`primary` is required and is read unguarded by the sync helpers. A record
that has never had navigation configured can carry `navigation` with no
`primary` array, and the path sync throws on it rather than returning an
empty result.
Check the shape before writing.

## The nav item grammar

Every item is a discriminated union on `type`, and every variant shares
`{id, name, permissions?, breakpointVisibility?, showNestedDetails?}`.

| `type` | Its own fields | Notes |
|---|---|---|
| `PAGE` | `pageId`, `slug`, `path?`, `pageParams?`, `pageInputs?`, `icon`, `activeIcon?` | `slug` and `path` are DERIVED from the linked page; `path` is left out when it equals the slug (a page at the root) |
| `URL` | `url`, `openInNewTab?`, `icon`, `activeIcon?` | external or absolute link |
| `MODULE` | `moduleId`, `slug`, `pageInputs?`, `icon`, `activeIcon?` | also writes `entityDetailsMap`, see below |
| `GROUP` | `items: NavItem[]`, `icon`, `activeIcon?` | nests, recursively |
| `USER_MENU` | `profilePage?`, `menuItems?` | `menuItems` may be URL, PAGE, BUTTON, LANGUAGE_SWITCHER or COLOR_SCHEME_SWITCHER items |
| `ACTION` | `action?: 'showNotifications' \| 'showHelp'`, `icon`, `activeIcon?` | a built-in behavior, not a link |
| `BUTTON` | `interactions?: {events?}`, `icon` | runs actions on click |
| `COLOR_SCHEME_SWITCHER` | — | light/dark toggle |
| `LANGUAGE_SWITCHER` | — | needs `locale.supportedLocales` to be non-empty to do anything |

The fields the edit form actually keeps per type are narrower than the union
in one place worth knowing: a `BUTTON` item keeps no `activeIcon`, and a
`USER_MENU` item keeps no `icon` or `permissions`.

Required fields, per the edit form's own schema: every item needs `type`,
`name` and `icon`; a `PAGE` item also needs `pageId`; a `URL` item needs
`url`; a `MODULE` item needs `moduleId` AND `slug`; a group needs `name` and
`icon`.

## Working with it through the tools

Read with `get_navigation`. It returns `primary`, `secondary`, `defaultPageId`
and `defaultPublicPageId` as stored, and one `destinations[<pageId|moduleId>]`
entry per PAGE or MODULE item: the destination's address (`path`, e.g.
`/orders/:orderId/details`), its `:` segment names (`params`), and the
`inputs` it declares. Those two lists are the ONLY legal keys for
`pageParams` and `pageInputs` on that item. It also returns `navigationBar`
per breakpoint and `modules`, this app's MODULE pages. The rest of
`appearance` is not returned.

Write with `apply_navigation_edits`, a batch of ops in order: `addItem`,
`updateItem`, `removeItem`, `moveItem`, `setDefaultPage`,
`setDefaultPublicPage`. `setDefaultPage`'s `pageId` and
`setDefaultPublicPage`'s take a plain page id OR the rule object above — so
`{op:'setDefaultPage', pageId:{conditionalValueFilters:[…], defaultValue:'…'}}`
is how the home page depends on a condition. `setDefaultPublicPage` also takes
`pageId: null` to clear it. Nothing is written if any op is refused.

What the tool does for you:

- gives every new item its id, nested items included: a `nav_` id, or the
  builder's fixed id for the one-of-a-kind items (see Reserved item ids);
  re-derives `slug` and `path` of EVERY PAGE item in the
  menu from where its page lives now (values you send for either are
  ignored), and re-derives `appearance` once over the finished tree. `path` is
  left out when it equals the slug, as the builder stores a page at the root;
  the link opens `path`, else `slug`;
- refuses an `icon` or `activeIcon` that is neither a name in the icon
  registry nor a picture address (`/…`, `https://…`, `data:…`): the menu would
  draw nothing for it. The refusal lists the icon names that contain what you
  sent; resolve names with `get_icon_options`;
- refuses a `pageId` outside this app, or a page the host cannot read — a
  default page's rule included, where EVERY page id it names is checked. So a
  menu entry comes AFTER its page: create the page with `create_pages` first,
  then add the item that opens it;
- checks `pageInputs` against the destination's `inputs`: an undeclared name
  or a literal of the wrong type is refused; a required input you leave out
  is a warning, because the page may default it;
- checks `pageParams` against the destination's `params`: every `:` segment
  needs one non-empty literal `{key, value}` row, and an unknown or repeated
  key is refused. A PAGE whose address has segments cannot be added without
  them — an unresolved segment renders the item as an invalid link;
- refuses `pageParams` on a MODULE item. Module navigation reads only `slug`
  and `pageInputs`.

Both values are substituted LITERALLY at render time — `pageParams` into the
address, `pageInputs` into the query string. The builder's picker offers a
`{{ }}` binding for them, but navigation never evaluates one: the binding text
itself becomes the value. The tool refuses a binding in either.

In an `updateItem` patch, `pageInputs: null` and `pageParams: null` clear the
value. Re-pointing an item at another page checks its old `pageParams`
against the NEW address, so clear them in the same patch.

Example — a nav item into an order page whose address is
`/orders/:orderId/details` and which declares a `tab` input:

```json
{ "op": "addItem", "item": {
  "type": "PAGE", "name": "Latest order", "icon": "SvgPackage",
  "pageId": "e_6a5…", "pageParams": [{ "key": "orderId", "value": "42" }],
  "pageInputs": { "tab": "summary" } } }
```

What `pageInputs` and `pageParams` mean on the receiving page is in
`concepts/data-binding/page-inputs` and `concepts/pages/page-parameters`.

## Reserved item ids

Three ids are magic and are matched by STRING, independent of `type`. Never
invent a second item with one of these ids, and never rename an existing
one's id. `apply_navigation_edits` gives them for you: a `USER_MENU` is always
`userMenu` and the `showNotifications` ACTION is always `notifications`, and
a `LANGUAGE_SWITCHER` or `COLOR_SCHEME_SWITCHER` takes its type name as its
id, as the builder's add menu does. Send no id for these.

| id | Meaning |
|---|---|
| `userMenu` | the user menu is found by this id, and is force-sorted last |
| `notifications` | force-sorted second-to-last, just before `userMenu` |
| `BRAND_NAVIGATION` | the brand/logo item at the head of `primary`; its name and logo are read off the record, not off the item |

## New items are scaffolded, not hand-written

A new nav item id is `nav_` plus a 5-character generated suffix.

A new PAGE item is seeded as
`{type:'PAGE', id, name:'<the panel's item label> N+1', icon/activeIcon: a
random matched icon pair, pageId: the app's default page, slug: that page's
slug, url:''}`, and a new group as
`{type:'GROUP', id, name:'Nav Group N+1', icon/activeIcon, items:[]}`, where N
counts the existing non-group items or groups respectively.

That seeding, the id generation and the icon pairing are the builder panel's.
Through `apply_navigation_edits` the agent supplies `type`, `name`, `icon`
and the target (`pageId`, `moduleId` plus `slug`, or `url`); the id, a PAGE
item's `slug` and `path`, and the `appearance` entry are the tool's.

## `appearance` is a derived shadow — except its `navigationBar`

`primary` and `secondary` are canonical. `appearance` mirrors them per
breakpoint (`XL`, `LG`, `MD`, `SM`)
so each size can hide,
reorder and restyle the same items. A real record's per-breakpoint entry
carries `{primary, secondary, navigationItem, navigationBar, styles}`.

`navigationBar` is the one part that is NOT a mirror. It holds where the bar
sits (`position`), its Position Type (`type`: `fixed`, or `floating` with the
`floatingOffset` it draws at) and what draws it (`navigatorType`,
`navigatorModuleId`) — settings in their own right, derived from nothing,
written by `set_navigation_style` and read back by `get_navigation`. A
`floating` bar is legal wherever the bar sits: the panel offers it at `top` on
XL and at every position on MD and LG, and the container draws it there. The
tool writes the same inset, border and padding the builder adds on that
change. The rest of the entry is rebuilt on every content save, so nothing
read there is a fact to act on.

The page transition is not per breakpoint: `pageTransition` sits at the top of
`navigation`, one value for the whole app, and `set_navigation_style` writes it
the same way. Neither it nor `type` exists on a mobile app, whose bar is drawn
by the drawer or the bottom tabs.

The builder re-derives `appearance` through `syncNavigationAppearance` after
EVERY navigation-content change: it drops appearance entries whose ids no
longer exist, appends entries for new items, keeps a user's manual reorder
where one was recorded, force-sorts `notifications` and `userMenu` last, and
drops `appearance.userMenu` entirely when the USER_MENU item is removed from
`secondary`.

Editing `primary` or `secondary` WITHOUT that re-derivation leaves dangling
ids and missing entries in `appearance`, and the new item is then invisible
at every breakpoint. This is tool-side: whatever writes nav items must run
the same sync.

## A module can draw the bar instead of the platform

`set_navigation_style` picks, per breakpoint, whether the platform's own bar
draws the navigation (`standard`) or a MODULE of the app does (`custom`). The
module replaces the CHROME, not the menu: items still live in `primary` and
`secondary`, and the module reads them through
`interfaceRecord['navigation']`.

Two shapes, because the runtime checks two different things:

| Where | What makes it custom |
|---|---|
| web `XL` `LG` `MD` | `navigatorType: 'Custom'` |
| `SM`, and a mobile app anywhere | `navigatorModuleId` being set, whatever the type says |

So going back to `standard` has to DELETE `navigatorModuleId`: writing
`navigatorType: 'Standard'` over it leaves the phone still custom. And a
mobile app is never given `navigatorType: 'Custom'` — that would wipe the
Drawer or Bottom-tabs choice the attached module was built for.

`custom` with no module is refused. On web it switches the platform's bar off
and leaves nothing drawing it: a blank strip, no error. For the same reason
`get_navigation` warns when an attached module no longer exists.

A `createModule` seeds a working bar for the position the breakpoint already
uses — a side rail, a top bar and a bottom bar are three different designs —
and attaches it in the same write, so a module is never created-but-attached-
to-nothing. Asking for one across breakpoints whose bars sit in different
places is refused: one seed cannot be two designs.

## Menu links follow their page

When a page's slug or folder changes, `syncNavigationPagePaths` rewrites
`slug` and `path` on every PAGE item in `primary` and `secondary`, inside
`GROUP.items` and inside a `USER_MENU` item's `menuItems`. Page creates,
`update_pages`, `update_page_paths` and every `apply_navigation_edits` save
run it.

A PAGE item can still hold an old address if something wrote the page's
address without it. `get_navigation` names such an item in `warnings`; any
`apply_navigation_edits` save repairs it.

## MODULE items write a second place

Saving a nav item of `type: 'MODULE'` writes the module's slug in TWO places
in the same operation: the item's own `slug`, and
`entityDetailsMap[moduleId] = {slug, type: 'MODULE'}`. If the item's
`moduleId` changed, the OLD module's entry is deleted first.

The slug rule: switching an existing item's type TO `MODULE` seeds
`slug = <the nav item's own id>`; otherwise `slug = <the form's slug> ||
<the nav item's id>`.

Deleting a MODULE item has to clean its `entityDetailsMap` entry up too. The
builder does that automatically on every navigation-content edit: it keeps
every PAGE entry unconditionally and drops any MODULE entry whose module is
no longer referenced anywhere in `primary` or `secondary` (recursing into
groups).

## One nav item reaches outside `navigation` entirely

An `ACTION` item with `action: 'showNotifications'` also writes
`properties.notifications.tags` on the record in the same save.
Editing that item is a two-key change, not a menu-only change.

A PUBLIC app drops that item at render time, next to `userMenu`:
notifications are a per-user inbox, so an anonymous visitor has none to
open. The same holds for one nested inside a group, at any depth; a group
left with no items is dropped with it. Writing it for a public app is not
an error — the entry and its tags stay saved — but nothing of it shows
until the app is private again.

## The routing maps and the drift guard

Four maps on the record index the app's pages. `entityDetailsMap` is the
canonical one:

```json
"entityDetailsMap": {
  "e_6a566c9caa47c9644b0d47a7": { "slug": "homepage", "isPublic": false, "type": "PAGE" }
},
"interfacePageIdVsSlugMap": { "e_6a566c9caa47c9644b0d47a7": "homepage" },
"publicPageIds": [],
"paths": { "f_root": { "id": "f_root", "segment": "", "children": [...], "path": "/" } }
```

`interfacePageIdVsSlugMap` and `publicPageIds` are mirrors of
`entityDetailsMap`, and are still written on every page-settings
save. Read
`entityDetailsMap`; do not read that pair.

But the SAVE-TIME GUARD still reads `interfacePageIdVsSlugMap`. Before the record is
persisted, the builder compares every live page's slug against
`interfacePageIdVsSlugMap` and treats a missing entry, an empty entry or a
stale entry as drift.

On drift it does NOT immediately block. It first REPAIRS: it rebuilds
`interfacePageIdVsSlugMap` from the live page list and rebuilds the PAGE
entries of `entityDetailsMap`, preserving every non-PAGE entry.
Only if drift SURVIVES the repair — which happens exactly when some page has
a genuinely empty slug — does it show an error and abandon the save.

Two consequences:

1. The repair lives in the builder's own save path. A write that reaches the
   record by another route does not get it for free. Whatever writes a page
   slug or `entityDetailsMap` has to write the maps together in one
   operation, or run the same repair.
2. An empty page slug is the one thing that hard-blocks. Everything else
   self-heals on the next builder save.

The page half of this — which settings land on the page and which on the
record, and the whole-form-overwrite trap — is in `ai-editing/page-settings`.

## Common mistakes

- **Adding an item to `primary` and stopping there.** `appearance` must be
  re-derived or the item shows up nowhere.
- **Hand-writing a nav item id.** Ids are generated with the `nav_` prefix.
- **Hand-setting `slug` or `path` on a PAGE item.** Both come from the page;
  the write tool stamps them and ignores what you send.
- **Reading a PAGE item with no `path` as broken.** A page at the root is
  stored with only its slug. A stale address is the one `get_navigation`
  names in `warnings`.
- **Guessing a `pageInputs` key or a `pageParams` key.** Read them off
  `get_navigation.destinations`; a name the destination does not declare is
  refused, and a `{{ }}` in either value is stored as text, never evaluated.
- **Reusing `userMenu`, `notifications` or `BRAND_NAVIGATION` as an id.**
- **Adding a MODULE item without its `entityDetailsMap` entry**, or removing
  one without cleaning it up.
- **Reading `interfacePageIdVsSlugMap` or `publicPageIds` as the truth.**
  They are mirrors; `entityDetailsMap` is canonical. The save-time
  drift check is the one thing that still reads that map.
- **Looking for the home page on a page.** It is `navigation.defaultPageId`.
- **Building a `LANGUAGE_SWITCHER` item on an app with one locale.** It
  renders nothing useful — see `concepts/interface-record/app-settings`.

## See also

- `concepts/interface-record/mobile-navigation` — tabs, drawer, the navigator module on a MOBILE app

- `concepts/interface-record/app-settings` — the record overview, the
  ownership split, and the locale set a language switcher depends on.
- `concepts/interface-record/identity-and-type` — `entityDetailsMap[].type`
  and its three lookalike enums.
- `ai-editing/page-settings` — the page half of every routing write.
- `concepts/data-binding/page-inputs` — what a `pageInputs` value becomes on
  the destination page.
- `concepts/pages/page-parameters` — `:segment` values versus query inputs.

