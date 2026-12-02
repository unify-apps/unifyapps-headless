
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

