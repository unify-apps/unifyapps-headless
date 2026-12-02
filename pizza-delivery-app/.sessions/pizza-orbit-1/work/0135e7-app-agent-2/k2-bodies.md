=== concepts/data-binding ===
---
title: "Bindings — the `{{ … }}` expression grammar (entity by id, never by name)"
type: reference
surface: concept
---

# Bindings — the `{{ … }}` expression grammar (entity by id, never by name)

A **binding** is a live value pulled into config with double curly braces:
`{{ … }}`. It is the single most-used piece of syntax on the platform —
block props, page-function bodies, variable initialValues, action payloads,
and condition trees all read live values through it. Get this grammar wrong
and the config renders **empty with no error** (platform physics: things
fail silently). This sheet is the one authoritative home for the grammar;
per-entity sheets link here.

## The one fact everything follows from: the braces hold real JavaScript

The text inside `{{ … }}` is **evaluated as real JavaScript**, against a
context object where **every entity is already in scope as a variable named
by its id** — `var_<id>`, `func_<id>`, `e_<id>` (data sources), `b_<id>`
(blocks) — plus a few context globals (e.g. `userContext`).
In a page-function
body the braces are stripped and the referenced values injected before the
script runs.

Because it is real JavaScript over id-named objects, three things are true at
once and none of them are guesses:

- `{{ var_PQPB0['value'] }}` works — `var_PQPB0` is a real in-scope object.
- `{{ variables.selectedPlan }}` **fails silently** — there is no object
  named `variables` in scope, so it evaluates to `undefined` → empty.
- `{{ b_form1.submitForm() }}` works — `b_form1` is in scope and the call is
  a real method call.

So the grammar is not "our convention"; it is what JavaScript does with the
objects the platform puts in scope. Learn the scope, and every read form
below is obvious.

## The one rule: reference an entity by its ID, then its keys

```
{{ <entityId>['<key>']['<subkey>'] … }}
```

- The handle is always the **id**, and each id is one complete token with
  its type prefix baked in — `e_…` (data sources), `var_…`, `func_…`,
  `b_…`. Use the id exactly as a tool returned it; the prefix is part of the
  id, never something you prepend or strip. Never the display name: there is
  **no name-based read form** and **no `variables.` / `functions.` /
  `blocks.` namespace** — those do not exist in the scope.
- Get the id from a read tool (`get_page_outlines`) or from the create-tool
  envelope. Never invent, guess, or abbreviate one.
- **Bracket `['key']` and dot `.key` are equivalent** — both are ordinary
  JavaScript property access. Real configs use both:
  `{{ b_FzudK['data']['F_xx3Lo']['F_rc7RW'] }}` and
  `{{ b_FzudK.data.F_xx3Lo.F_z905e }}` both appear.
  Prefer
  **bracket** — it survives keys that aren't valid identifiers (ids with
  dashes, field keys, spaces). The builder writes the bracket form.

## Why a name-based binding is the silent-failure trap

This is the exact class of bug that motivated this sheet. An agent that
writes `{{ variables.selectedPlan }}`, `{{ functions.planSummary() }}`, or
`{{ selectedPlan.value }}` (by name) is reaching for a namespace that other
low-code tools have but this platform does not. Each one evaluates against a
scope with no such object → `undefined` → the block renders blank, the
function returns nothing, the action becomes a no-op. **No error is thrown.**
The fix is always the same: swap the name for the entity's id.

| The generic-habit form (WRONG, renders empty) | The real form |
|---|---|
| `{{ variables.selectedPlan }}` | `{{ var_PQPB0['value'] }}` |
| `{{ functions.planSummary() }}` | `{{ func_FnVNT['value'] }}` |
| `{{ selectedPlan.value }}` (by name) | `{{ var_PQPB0['value'] }}` |
| `{{ self['value'] }}` / `{{ actionContext.value }}` (a block's value in a handler) | `{{ b_<id>['value'] }}` — the block, by its id, or bare `{{ value }}` inside the actions of an event that sends it (§ Reading state inside an event handler) |
| bare `{{ formData['field'] }}` outside a Form event's actions | `{{ b_<formId>['data']['field'] }}` — the form, by its id (§ Reading state inside an event handler) |

**A read through a missing key voids the whole binding, fallback too.**
`{{ e_<ds>['data']['properties']['stage'] || '—' }}` shows nothing, not `—`,
while `['data']` or `['properties']` is absent (a source still loading, a
record without that object): reading a key of `undefined` throws, and the
platform catches the throw and gives the WHOLE expression `undefined`, so the
`||` never runs. Guard each level that can be missing:
`{{ (e_<ds>['data']?.['properties'] || {})['stage'] || '—' }}`.

## Read forms per entity

Each entity puts a small object in scope under its id. The common keys
[all VERIFIED 2026-07-20 across real app exports unless noted]:

| Entity | Read form | Notes |
|---|---|---|
| Page/app variable | `{{ var_<id>['value'] }}` | `['value']` is the current value. Name-based reads do not exist.|
| Page function | `{{ func_<id>['value'] }}` | The computed result. If the body returned an object, add the key: `{{ func_<id>['value']['maskDob'] }}`. `['error']` holds a thrown failure. **Read, never called** — see next section. |
| Data source | `{{ e_<dsId>['data']…path… }}` | The result. Also `['rawData']`, `['isLoading']`, and `['error']` / `['error']['message']` for state. A callable-automation source adds `['executionInstanceId']`, the run behind the result (the builder's "Run Id"). Bind the INNER array for lists (`['data']['objects']` or `['data']['content']`), never the wrapper.|
| Block value | `{{ b_<id>['value'] }}` | Input-like blocks (SingleSelect, Checkbox…) expose the selected/entered value at `['value']`.|
| Form data | `{{ b_<formId>['data']['<fieldKey>'] }}` | Field keys are opaque (`F_…` / `field1`); read them from `list_form_fields`.|
| Repeatable item | `{{ b_<id>['context']['item']['<col>'] }}` | Inside a Repeatable's template: `['context']['item']`, `['context']['index']`, `['context']['primaryKey']`.|
| Module I/O | `{{ b_<id>['output']['<key>'] }}`, `{{ b_<id>['state']['<key>'] }}` | For embedded module blocks.|
| Global context keys | `{{ userContext.name }}`, `{{ localStorage… }}`, … | A FIXED, small set in scope directly by bare name (not id-keyed) — the only bare names outside an event's actions. Full list + the id-only rule → § Reading state inside an event handler.|

## Reading state inside an event handler — and the handful of global keys

Outside an event's actions, everything a `{{ }}` can see is one of two kinds:

1. **A fixed, small set of GLOBAL keys**, always available by their bare
   name: `localStorage`, `sessionStorage`, `location`,
   `utils`, `pageInputs`, `pageParams`, `userContext`, `deviceContext`,
   `interfaceRecord`, `runtimeBlocks`, `dataSourcesMeta`, `walkthrough`,
   `envVariables`, `queryMeta`, `mediaUploads`, `theme`, `actions`,
   `appsAndIntegrations`, `serverUtils`. That handful is the ENTIRE
   bare-name vocabulary, apart from the values an event sends (below). (The aliases `__PAGE_VARS__` /
   `__PAGE_FUNCTIONS__` / `__SESSION_STORAGE__` also exist but are
   never the ones to author.)
2. **Every entity's state — reached BY ITS ID.** Page variables
   (`var_<id>`), functions (`func_<id>`), blocks (`b_<id>`), and data
   sources (`e_<id>`) are spread at the root under their id. There is NO bare name for a block's value or a
   form's data — the state store has ONE door: the id.

**Inside an event's actions there is one more kind: the values the event
sent.** A block sends values with most events, and the runtime spreads them
onto the TOP level of the context for that event's actions
(`getActionContext`). So they are read by their bare name, and only there:

| Event | Sends | Read inside its actions as |
|---|---|---|
| an input's change event (Toggle `onChange`, Checkbox `onCheckChange`, Slider, PinInput, Password, …) | `{ value }` | `{{ value }}` |
| a Form's `onChange` / `onFocus` / `onBlur` | `{ formData, fieldId }` | `{{ formData['<fieldKey>'] }}`, `{{ fieldId }}` |
| a Form's `onSubmit` | `{ formData }` | `{{ formData['<fieldKey>'] }}` |

Each block's sheet lists what its events send. The block's id still works
too, once the block has stored the value: `{{ b_<id>['value'] }}`,
`{{ b_<formId>['data']['<fieldKey>'] }}`.

There is NO `actionContext` key: `{{ actionContext.value }}` reads nothing.
`self` / `this` / `event` are not keys either. Outside the actions of the
event that sent it, a bare `value` or `formData` is not a key. Each of these
resolves to `undefined` with no error, and a `setPageVariable` SET fed that
`undefined` silently CLEARS the variable. When in doubt about a state read,
find the entity's id and go through it.

**A `{{ }}` binding runs READ-ONLY.** `fetch`, `XMLHttpRequest`, the timers,
`history`, `document` and the other browser hosts are replaced by quiet
stand-ins, so a call there gives nothing and the block renders empty or wrong.
The page's `localStorage` / `sessionStorage` / `location` values READ, but
their write methods do not exist. The set, the silent failure shapes and where
the work belongs instead are in § A `{{ }}` binding runs READ-ONLY in
concepts/bindings.md.

## Functions vs block methods vs actions — where `()` is legal

The `()` in the incident (`{{ functions.planSummary() }}`) came from blurring
three different things. Keep them apart:

- **A page function is READ, not called.** It runs on its own (automatic) or
  via the `triggerFunction` action (manual), and its result sits at
  `func_<id>['value']`. You never write `func_<id>()` — there is no callable
  there, only a value object.
- **A block METHOD is called with `()`** — but through the block id, and
  almost always inside an action/method context, not a display prop:
  `{{ b_form1.submitForm() }}`. The
  block object really does carry callable methods.
- **An action DOES a thing** and is configured as an action node, not a
  binding at all (see action-nodes.md). Never try to "call" an action from
  inside `{{ }}`.

Rule of thumb: inside `{{ }}` you READ values (`['value']`, `['data']`) and
may call a block's own METHOD `(…)`; you never "call" a function or an
action.

## Where bindings are legal

Anywhere the platform evaluates config against the page context: block prop
values, page-function bodies (inline, braces stripped before the script
runs — concepts/functions.md), variable `initialValue` strings
(concepts/pages/page-variables.md), action payload fields, and the `property` leaves of a
condition/`runCondition` tree (condition-objects.md). The reachability fence
(which variables a given context can see) is a scope question, covered in
concepts/pages/page-variables.md.

**In a block's `content` and `appearance`, evaluation reaches EVERY
position.** It is a single walk over the whole config that evaluates every
string it meets; no schema is consulted and no key opts in or out. So nothing in a block's schema
tells you whether a key "accepts" a binding — the schema is not what decides.

**What decides is the key's editor in the property panel.** A key edited
through a text input takes a binding in place of its declared type, string or
not: `content.data` on Repeatable is an array key bound to
`{{ e_<dsId>['data'] }}`, and a single option's `value` is bound the same way.
A key edited through a STRUCTURED editor — a list builder, a lookup picker, a
colour swatch — stores only the shape that editor writes, and that shape is
the whole contract. `content.options` on the select blocks is the standing
example: its editor adds, edits, reorders and deletes entries and writes back
an array every time, so the option list is an array,
and options that come from somewhere else have their own key —
`optionsType: "LOOKUP"` with a `foreignKeyReference`. Blocks enforce this:
`validateConfig` refuses a bound option list and points at the lookup source.

The question to ask before binding an array or object key is therefore "what
does the panel put here?" — a typed value, or a builder's output. The answer
per key is carried as a Grammar label in every action and block sheet's key
table; `config-key-grammar.md` is what those labels mean.

**The exception is an action payload key its reader consumes RAW.** Action
payloads do not all go through that walk, so here the per-key answer is real
and has to be checked per action. `setPageVariable`'s `variableId` is matched
as a literal string, so a bound id can never name a variable and the action
dies silently — use the static `var_` id. Its
sibling `controlBlockMethod.blockId` does tolerate one. `controlUser`'s
`setLanguage` operation computes only the condition objects inside its
payload, so its `language` key resolves a conditional-value object and passes
a plain string through untouched.

**Two questions hide behind the word "bindable", and their answers differ.**
Whether a binding placed here is EVALUATED: everywhere in block config, and
per-action inside a payload. Whether the key ACCEPTS one: decided by the key's
editor in block config, and by the reader in an action payload. A key whose
editor writes a structure takes that structure and nothing else, however
reliably a binding put there would have been evaluated. So neither answer is
automatic anywhere, and both are carried per key as the Grammar label in the
block's or action's own key table.

## Type preservation and coercion

- A value that is **exactly one binding** keeps the referenced value's type
  — an array stays an array, an object stays an object. This is what lets
  Repeatable bind `content.data` to `{{ e_<dsId>['data'] }}` and get a real
  array.
- **The braces hold an expression, not only a read.** A literal is a legal
  expression, so `{{ ['png','jpg','pdf'] }}` is a real array and `{{ 42 }}` a
  real number. With type preservation above, that is how a non-string value
  is written at a key whose grammar is `text` — the key stores a string, the
  platform sees the array. See `concepts/config-key-grammar.md`.
- **Mixing** literal text with a binding (`"Hi {{ b_x['value'] }}"`) makes
  the whole value a **string** — the binding is stringified into the text.
- Where a prop expects a string but the binding yields something else, the
  renderer coerces it rather than erroring: Typography prints a non-string
  as pretty JSON, Tag calls
  `toString()`. No error is thrown, so a type mismatch shows
  up as odd-looking output, never a crash.

## Traps

- **Never reference by name or a `variables.`/`functions.` namespace.** Use
  the id. Name-based bindings resolve to `undefined` and render empty, with
  no error — the most common silent break on the platform.
- **A page function is read (`func_<id>['value']`), never called (`()`).**
  Calling it is a generic-platform habit that resolves to nothing.
- **Get the id from a tool, never guess it.** Ids are minted by tools; the
  create envelope and `get_page_outlines` are the only sources.
- **Bind the inner array of a data source, not the envelope.** A wrapper
  object bound where an array is expected renders nothing (repeatable.md).
- **An array key edited by a structured builder is not bindable.** A select
  block's `content.options` is the list itself; dynamic options are
  `optionsType: "LOOKUP"` plus a `foreignKeyReference`.
- **A single binding preserves type; text + binding becomes a string.** If
  you need the real array/object, the value must be the binding alone.

## See also

- `concepts/data-binding/binding-context.md` — the fixed set of bare names a binding can reach,
  and what each one holds. This sheet is the grammar; that one is the contents.

- `concepts/pages/page-variables.md` — declaring/reading variables, the
  reachability fence (which context sees which variables).
- `concepts/functions.md` — the `functionBody` contract; `{{ … }}`
  inline inside a function body.
- `concepts/data-sources.md` + `concepts/data-source-output-schema.md` —
  the `e_<dsId>['data']…` shape and how to find the path.
- `ai-editing/condition-objects.md` — bindings as the `property` leaves of a
  condition tree (and the CODE proof that binding text is real JavaScript).
- `actions/control-block-method.md` — calling a block's methods with `()`.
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
=== concepts/pages/page-variables ===
---
title: 'Page variables — declaring a page''s in-memory state slots'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageVariables/ai/validate.ts
instead: actions/set-page-variable.md, concepts/data-binding/page-inputs.md, concepts/data-binding/page-params.md
---

# Page variables — declaring a page's in-memory state slots

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page variables.
- **What it is:** declaring a page's in-memory state slots.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `actions/set-page-variable.md`, `concepts/data-binding/page-inputs.md`, `concepts/data-binding/page-params.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
Declarations live at `properties.pageVariables` on the page, as a map keyed by each
variable's own id — one entry per variable, and the key repeats the `id` inside the entry.

```
properties.pageVariables["var_DSBrc"] = { id: "var_DSBrc", … }
```

**Reading it back gives you a different address from the one you write.** You write
`properties.pageVariables`; a settings read hands the same map back under `settings`, and the
tree view leaves it out entirely — so a reader that checked the tree and saw nothing has not
learned that this page has no variables.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
Declarations are written through `apply_page_edits`, which is the only way to run
any of them. There is no standalone create tool — `create_page_variables`,
`update_page_variables` and `delete_page_variables` are STEPS of that one call, and a
one-step call is the direct way to make a single change.

- **create_page_variables** — `{ name?, type, initialValue?, parentId? }`. Only `type` is
  required. The id and the creation stamp are assigned for you; omit `name` and it
  auto-names `variable<N>`. A name you pass is kept as written or the step is refused — the
  `name` row lists the checks, including the 3-character minimum. Read the envelope back
  for the id, because that is the only handle a binding can use.
- **update_page_variables** — `{ id, set: { name?, type?, initialValue? } }`. A rename reports
  references to the old name as warnings and rewrites nothing.
- **delete_page_variables** — `{ id }`. Reports remaining references as warnings and deletes
  regardless.

An app-wide variable is not a different entity or a different type. It is an ordinary page
variable declared on the GLOBAL page, whose id is `e_global_<interfaceId>`, so making one
means pointing the same call at that page.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageVariables/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `pageVariables.<variableId>.createdTime` | number |  | yes | Epoch milliseconds, stamped by the create verb. Nothing at runtime reads it. It has a row because a reader inspecting an existing page will meet it, not because anyone should write it. |
| `pageVariables.<variableId>.id` | text | no | yes | A binding here is dead config — the id IS the binding handle, so an expression here would be stored as the handle itself and match nothing. The stable handle, minted as `var_` plus a random suffix. **Every binding reaches the variable by this id, never by its name** — `{{ var_<id>['value'] }}` — so a rename leaves working bindings alone. Never write one by hand: `create_page_variables` assigns it and returns it, and an id that names nothing resolves to `undefined` with no error, no warning and no console line. |
| `pageVariables.<variableId>.initialValue` | text |  |  | A STRING for every type — `"42"`, `"false"`, `"{'status':'new'}"` — or a `{{ … }}` expression. Never a raw number, boolean, object or array. The empty string `""` is a legal value too: the platform stores it, and the conversion table says what it becomes for each type. It is evaluated once when the page loads and the result is coerced to the declared `type`; whatever cannot be coerced becomes `undefined`, silently. Omit it and the variable starts `undefined`, which is a real choice rather than a blank. It is also the ONLY part of a variable that persists: the live value lives in memory and resets to this on every reload. |
| `pageVariables.<variableId>.name` | text |  | yes | What a maker sees in the builder, and no binding reads it. Leave it out of `create_page_variables` and the variable is named `variable<N>` for you. A name you pass is stored exactly as written, or the whole step is refused with the reason — it is never adjusted. It must start with a letter, be at least 3 characters long (`me` is refused with "Name must be at least 3 characters long"), and hold only letters, digits and `_`. It must not be a reserved word: JavaScript, SQL and Java keywords, and browser globals such as `window`, `document` and `history`. It must also be free, ignoring case: not the name of another variable, function, block or folder on this page or the global page, of a walkthrough step on this page, or of any data source in the app. The same checks run on a rename. Renaming does not rewrite anything: `update_page_variables` REPORTS references to the old name as warnings and leaves them where they are, which is harmless for the id-based bindings everything actually uses. |
| `pageVariables.<variableId>.parentId` | text |  |  | Groups the variable under a folder in the builder’s left-hand tree. It has no effect on scope, on bindings, or on anything at runtime — a variable is reachable from exactly the places its PAGE makes it reachable from, folder or no folder. The write verbs take it, and passing `null` on an update moves the variable back to the top level. |
| `pageVariables.<variableId>.type` | enum-closed: string, number, boolean, object, array |  | yes | The five values are lowercase and exact; there is no `date`, `integer`, `json` or `any`. It decides two separate things: which `setPageVariable` operations are legal later, and how `initialValue` is turned into a starting value. Changing the type of a variable that already has an `initialValue` re-runs that conversion, so a seed that was valid can silently become `undefined`. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Only `initialValue` is converted; every other key is read exactly as stored.

It is a STRING whatever the declared type says, and it is turned into the starting value once,
when the page loads. **There are two conversion paths and they do not accept the same text.**

| declared `type` | a LITERAL string becomes | a `{{ … }}` result becomes |
|---|---|---|
| `string` | itself. `"false"` stays the text `"false"` | the value as text — unless it is an object, a function or nothing at all, which all become `undefined` |
| `number` | the number, or `undefined` if it is not numeric. An EMPTY string is `0` | the same |
| `boolean` | `"true"` / `"false"` in any casing become the boolean; every other non-empty string is `true` and only the empty string is `false` | the same |
| `object` | JSON, and failing that JS-style syntax — single quotes and unquoted keys are accepted. Anything that is not a plain object becomes `undefined` | a real object only. A STRING is parsed as strict JSON, so JS-style text becomes `undefined` |
| `array` | JSON, and failing that the same JS-style syntax | a real array only. A string is NEVER parsed here, however much it looks like a list |

The last two rows are the split worth remembering: the identical text is accepted written out and
rejected arriving from an expression.

Nothing reports any of this. A value that cannot be converted becomes `undefined`, which is what
an omitted `initialValue` gives you too, so the two are indistinguishable from every binding.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
Declaring a variable adds one entry to the page's variable map and one name at the
context root, reachable as `{{ var_<id>['value'] }}`. Nothing else on the page changes and no
block starts reading it until you bind something.

**Where it can be read is decided by the page it sits on, and the fence is one-way.** A binding
on a page sees that page's own variables AND every global one. A binding at app level — an
app-level data source, an app event, a global-page variable's own seed — sees ONLY the global
ones. So an app-level data source cannot read a page variable, and neither can a second page.
Nothing reports the miss; the expression simply resolves to nothing. If a value has to be reached
from anywhere outside one page, declare it on the global page.

**A public page cannot read global variables.** A page anyone can open without signing in loads
without the global page, so every app variable resolves to nothing there, silently. Declare what a
public page needs — its constants, its field values, its touched flags — on that page itself, even
when another public page repeats the same constant.

**Deleting one changes nothing else either.** Every binding that referenced it stays exactly as it
was and now resolves to `undefined`, silently. The delete step reports those references as
warnings, and acting on them is yours to do.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
No key here points at another entity, so there is no id to fetch first.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**One stored declaration, as it sits on the page**

```
"pageVariables": {
  "var_DSBrc": {
    "id": "var_DSBrc",
    "name": "show_pan",
    "type": "boolean",
    "createdTime": 1750196246281,
    "initialValue": "false"
  }
}
```

**Reading it — always by id, always through value**

```
{{ var_DSBrc['value'] }}
```

**An object seed, written as a literal**

```
"initialValue": "{'status':'new','retries':0}"
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A page variable is not storage.** Only `initialValue` is written to the page. The live
value lives in memory and is thrown away on every reload, so anything that has to survive one
belongs in local storage or a user preference instead.

**The starting value can be decided somewhere you cannot see from the page.** When an outside
seed supplies a value for a variable — the app-variable values a delta-matrix hand-off carries —
that value wins and `initialValue` is never evaluated at all. A page whose JSON plainly says
`"initialValue": "false"` can therefore start at something else, and nothing on the page records
that it happened.

**A seed expression is evaluated against a deliberately thin context.** It can read blocks, page
inputs, page params, and the whole app state including global variables. It cannot read this
page's other variables — that map is empty at the moment seeds are computed — and if the context
is not ready at all, evaluation is skipped and the variable simply starts `undefined`.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `pageVariables.<variableId>.id` — Reading a variable by its name. `{{ show_pan['value'] }}` resolves to nothing at all, because the context root is keyed by id — and the binding stores fine, so nothing reports it. Fetch the id from `get_page_outlines` and write `{{ var_<id>['value'] }}`.
- `pageVariables.<variableId>.initialValue` — Writing the same object text in an expression that worked as a literal. A literal `"{'a':1}"` is accepted — single quotes and unquoted keys are converted for you — but the identical text arriving from a `{{ … }}` is parsed as strict JSON, fails, and lands as `undefined`. An array is worse: an expression that resolves to a STRING is never parsed at all, whatever it looks like. Have the expression resolve to a real object or array.
- `pageVariables.<variableId>.initialValue` — Seeding one variable from another. An initialValue expression is evaluated against a context whose page-variable map is EMPTY, so `{{ var_<other>['value'] }}` reads nothing — even though the same expression works everywhere else on the page. Global variables are the exception and do resolve, because they arrive with the app state.
- `pageVariables.<variableId>.initialValue` — Reading `"0"` into a boolean and expecting false. Only `"true"` and `"false"` (any casing) are parsed as words; every other non-empty string is truthy, so `"0"` and `"no"` both start the variable at true. And for a number, an EMPTY string is 0 rather than undefined.
- `pageVariables.<variableId>.parentId` — Setting it to change where a variable can be read. Scope is decided by which page holds the variable and nothing else; moving it between folders changes what a maker sees in a tree and no behaviour at all.
- `Page variables` — Treating an app variable as its own kind of thing. There is no app-variable entity and no sixth type — an app variable is this same declaration written on the global page, and the only difference is who can read it.
- `Page variables` — Expecting a page variable to survive a reload because its value is in the page JSON. What is in the JSON is the SEED. The value resets to it every single time the page loads.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Renaming is safe; re-typing is not.** Bindings address the id, so a rename cannot
break one. Changing `type` re-runs the conversion over the stored `initialValue`, so a seed
that was valid under the old type can quietly become `undefined` under the new one. Read the
variable back after a type change.

**Checking your work.** Read the config back with `get_page_outlines`; do not judge it by what the
builder canvas shows. The declaration is the only part of a variable that is stored, so the
config read-back is the whole evidence available.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `actions/set-page-variable.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/data-layer.md`
- `concepts/global-page.md`
<!-- /gen -->
=== concepts/blocks ===
---
title: 'Blocks — the shape every block shares'
type: reference
surface: concept
---

# Blocks — the shape every block shares

Read this before configuring any block. A per-block sheet documents what is
special about that block. This documents what is true of all of them, so the
per-block sheets do not repeat it and cannot disagree about it.

## Where config lives

```
block
├── component
│   ├── componentType     the exact id, PascalCase, e.g. "SingleSelect"
│   ├── content           what the block holds or shows
│   ├── appearance        how it looks
│   └── slots             named positions holding other blocks
├── visibility            whether it renders at all
├── permissions           who can see it in the running app
├── additional            customCSS, htmlAttributes
├── events                what it does when something happens
└── computed bookkeeping  written for you, never by you
```

A per-block sheet writes paths from `content` and `appearance` down, because that
is where nearly every setting lives. **Those paths sit under `component`.**
`content.label` in a table is `component.content.label` in the block JSON that
`get_blocks` reads back.

**A write path never starts with `component.`** An `update_blocks` op path and a
`create_block` prop path begin inside `component`, so they take the sheet's path
as it is: `content.label`, never `component.content.label`, which is refused. The
only block-root keys a write names are `visibility` and `permissions`, each
written whole by `update_blocks`, and `additional.customCSS` and
`additional.htmlAttributes`.

Anything at the block root is written as `block.x` or named as a root key, so the
two levels stay distinguishable.

**`content` versus `appearance` is not a judgement call.** A block's sheet lists
every key it accepts in one half or the other. If a key is not where you expect,
read the sheet rather than guessing, because a key written into the wrong half is
stored and ignored, silently.

## Whether a block renders

`visibility` is at the **block root**, a sibling of `component`.

```json
{ "visibility": { "value": true } }
```

Absent means visible. `{"value": false}` hides it. `{"value": "conditions"}`
defers to a `conditions` object beside it, whose shape is in
`ai-editing/condition-objects.md`. The direction is that a condition evaluating
TRUE **shows** the block.

**The trap.** The runtime reads exactly one path. A condition written at
`component.visibility`, `component.appearance.visibility` or
`component.appearance.styles.visibility` is **silently ignored**, and the block
renders unconditionally. There is no error. The page simply shows something that
was supposed to be hidden.

**Hidden means not mounted.** A block whose visibility is false is not rendered
at all: it and everything under it leave the page, so page or app custom code
that queries the DOM (a `[data-block-id]` selector, a `data-*` attribute, a
click relayed to it) finds nothing, and a Repeatable that is hidden renders no
rows.

## Who can see it

`permissions` is at the **block root** too, a sibling of `component` and
`visibility`. It is a permission-group map, not a role name and not a condition.

It only HIDES the block in the running app — it does not stop the block's data
source from loading, and it does nothing in the builder preview, so a maker
always sees the block while editing.

**No `permissions` key means everyone sees the block.** That is the default, and
writing `{}` is the way back to it. A group listed with an EMPTY name list
requires nothing from that group.

**A wrong id does the opposite of nothing.** A map naming a group id or a
permission name that does not exist is accepted with nothing reported, and it
hides the block from EVERYONE. The check asks whether the signed-in user holds
that group and every name listed under it, and nobody holds one that is not
real. The builder and the preview always show the block, so this only appears in
the running app. Resolve real ids and names first.

The map shape, the AND rule that makes every listed group required, and the tool
that returns the real ids are all in `concepts/permissions.md`. Read it before
writing one.

## Bindings

A `{{ }}` expression is read at nearly every key. Where it is not, that key's row
says so.

**A binding satisfies the grammar of the key it sits on.** A `{{ }}` string at a
key whose grammar says `boolean` is legal: what is stored is an expression, and
the grammar describes what it resolves to. So "disable this until a region is
picked" is a binding at a boolean key, not a shape you have to invent.

Grammar for the expressions themselves is in `concepts/data-binding.md`.

## Reading a block's own value

Inside an event handler on the block, read its value by the block's **id**:

```
{{ b_<id>['value'] }}
```

Inside the actions of an event that sends the value (most input blocks send
`{ value }` with their change event), bare `{{ value }}` reads it too. The
block's sheet lists what each event sends.

Not `{{ self['value'] }}`. Not `{{ this.value }}`. Not
`{{ actionContext.value }}`.

None of those is in scope. Each resolves to `undefined`, and each
**silently clears** whatever you were writing. There is no error to tell you.

**A control's click does not reach its parent's `onClick`.** A Button,
IconButton, Link, Checkbox, RadioButton or Toggle marks its own click as
handled, and a parent Stack's or Card header's `onClick` skips a marked click.
A nested Stack with its own `onClick` does not mark it, so both fire. A
Repeatable row's `onSelectItem` ignores the mark: when a row holds controls,
put the row's click on its template block's `onClick`.

## Two kinds of state, and the difference matters

**Declared state** is what a block's sheet lists under Exposed state. It comes
from the block's own state schema and is the surface its author committed to.

**Runtime state** mirrors the block's resolved config, with bindings already
evaluated. It exists whether or not anything was declared, which is why a block
whose Exposed state reads `— none` can still be read from elsewhere.

So `— none` under Exposed state means "its author declared nothing", not "nothing
here is readable". When a per-block sheet knows what its runtime state holds, it
says so beneath that table.

## `appearance.theme`: the palette a block pins

`appearance.theme` sets which palette a block and everything inside it resolve
their colour tokens against. `light` or `dark` pins that palette whatever the page
uses, so a dark panel keeps its own colours on a light page. `inherit` (what a new
Stack, Card or Container is seeded with) or no value takes the palette around the
block. Blocks inside follow it unless they pin their own.

The shared block renderer reads it, not the block. But it only paints where the
block draws itself inside the element the renderer marks, and a few blocks — the
dialogs that build their own frame — do not. So on a WEB app the block's own sheet
decides:

- **Its Appearance table lists `appearance.theme`:** the key works on that block.
  Where it covers only part of the block, that row says which part.
- **Its sheet does not list it:** the key does nothing on that block, and the write
  is refused. Leave it out.

It is read from the block's RAW stored `appearance`, not from evaluated state, so a
`{{ }}` expression written there pins nothing — write a literal `light`, `dark` or
`inherit`. Dropdown lists, menus and pop-overs a block opens are drawn in a
floating layer outside the block, so they do not take its palette.

On a MOBILE app nothing reads it: every block is drawn in the app's current light
or dark palette. Where a phone sheet lists `appearance.theme`, it is only accepted
and stored.

## Keys you never write

Some keys on a block are computed. Writing them by hand produces config that is
either overwritten or wrong.

- `dP`, `cP`, `dpOn` and `dataSourceIds` are dependency bookkeeping. The tools
  maintain them. See `concepts/dependency-bookkeeping.md`, which is the one place
  their shapes are described.
- A key a block's sheet leaves out entirely is a key that block stores and reads
  with nothing. Writing one is accepted and changes nothing.

## The escape hatches

`additional.customCSS` takes a raw CSS string on a WEB app; on a MOBILE app it
takes strict JSON of phone style keys instead, parsed into
`appearance.customStyles` (see `ai-editing/native-custom-styles.md`).
`additional.htmlAttributes` takes
an ARRAY of `{ key, value }` pairs, not an object — each pair is emitted onto the
rendered element as an attribute, and the `value` may be a `{{ }}` binding.

```json
{ "additional": { "htmlAttributes": [{ "key": "data-role", "value": "primary" }] } }
```

Both live at the **block root**, not under `appearance`, and both are rarely the
right answer. Reach for a block's own appearance keys first. Carry them forward
where a block already has them; do not invent them.

## See also

- `concepts/data-binding.md`
- `ai-editing/condition-objects.md`
- `concepts/permissions.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/slots.md`
- `concepts/config-key-grammar.md`
=== blocks/table ===
---
title: 'Table — a grid of records, one column object per field, with row actions and inline editing'
type: reference
surface: block
generatedFrom: packages/blocks/src/Table/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, ai-editing/condition-objects.md
instead: GroupTable, blocks/table/columns/nested-table.md, UAEntityTable, Repeatable
---

# Table — a grid of records, one column object per field, with row actions and inline editing

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Table` — builder label "Data Table", category Rich.
- **Kind:** parent.
- **Not to be confused with:**
  - `GroupTable` — stores the same columns plus a `groupConfig` that groups ROWS under headings. Reach for it only when a user asks for grouped rows; everything else on this page applies to it too
  - NestedTable — the block that hosts a `NESTED_TABLE` column — a whole table inside a row. A plain Table drops such a column before it is built
  - `UAEntityTable` — a different block with an unrelated config shape. Nothing on this page applies to it and nothing should create one
  - `Repeatable` — the one to use when the request is cards or tiles rather than columns and rows
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Table/ai/validate.ts -->
The options this block supports under `content` and `appearance` that have a
rule written for them. A key not listed here is undescribed rather than
disallowed. Breaking a rule that IS listed refuses the write whole — nothing
lands.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Documented on a sheet of their own.** Every write is still checked against these keys; their rows are printed on the part's sheet, not here, and a write that reaches one needs that sheet read first.

- **Table toolbar** → `blocks/table/toolbar.md`: the bar above the rows: search, filter and sort controls, custom buttons, saved views, and what the table remembers between visits. It holds the keys under `content.addOns.topToolbar`, `content.addOns.stateSettings`, `content.inputs`, `appearance.totalHitsVariant`; methods `applyKeywordSearch`, `addSort`, `addFilterItem`, `clearSort`, `clearFilter`, `clearKeywordSearch`, `createView`, `updateView`, `deleteView`; state `filters`, `activeView`, `views`.
- **Table inline editing and saving** → `blocks/table/inline-edit-changeset.md`: saving the cells a user edits and the rows a user drags, through the save add-on and the pending changeset. It holds the keys under `content.addOns.saveAction`, `content.addOns.rowOrdering`; events `onChange`, `onOrderChange`; methods `clearChangeset`, `clearRowOrderChangeset`; state `changesetList`, `rowOrderChangesetList`.
- **Table row selection and expansion** → `blocks/table/row-selection-and-expansion.md`: letting a user tick rows and act on them together, and opening a row to show sub-rows or a detail panel. It holds the keys under `content.rowSelection`, `content.showSelectionColumn`, `content.selectionDisabled`, `content.bulkActions`, `content.addOns.subRows`, `content.addOns.detailPanel`; events `onRowSelectionChange`; methods `selectAllRows`, `selectRows`, `clearRowSelection`, `expandAllRows`, `collapseAllRows`, `expandRow`, `collapseRow`, `toggleRowExpansion`; state `selectedRows`, `selectedRowKeys`; slots `detailPanel`.
- **Table pagination** → `blocks/table/pagination.md`: showing rows a page at a time, and moving between pages from events and methods. It holds the keys under `content.addOns.page`; events `onPageChange`; methods `goToNextPage`, `goToPreviousPage`, `goToPage`, `setPageSize`.
- **Table appearance** → `blocks/table/appearance.md`: row height, colours, grid line colour, header and cell styling, and how columns share the width. It holds the keys under `appearance.rowHeight`, `appearance.hideHeaders`, `appearance.wrapColumnHeader`, `appearance.enableStickyHeader`, `appearance.gridLineColor`, `appearance.rowHoverColor`, `appearance.selectedRowHoverColor`, `appearance.cellAppearance`, `appearance.headerAppearance`, `appearance.cellStyles`, `appearance.headerStyles`, `appearance.rowActions`, `content.uaColumnOptions`, `content.addOns.layoutMode`.
- **Table empty state** → `blocks/table/empty-state.md`: what the table shows when there are no rows: its own message, or a block of your own. It holds the keys under `content.isDataEmpty`, `appearance.emptyMessage`; slots `emptyState`.
- **Table columns built from data** → `blocks/table/mapped-columns.md`: columns derived at runtime from a list in the data, instead of listed one by one. It holds the keys under `content.mappedColumn`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | The table`s optional features: the toolbar, pagination, row expansion, persistence, the save button and the summary row. **Write them nested here, but BIND to them one level up.** A binding from elsewhere reads `{{ b_<id>["content"]["page"]["offset"] }}` — with no `addOns` in the path — even though the stored key is `content.addOns.page.offset`. Mirroring the stored path in a binding resolves to nothing and nothing explains why. |
| `content.addOns.columnOrdering` | object |  |  | Lets a user drag columns into a new order: `{ "enabled": true }`. It works in the published app only — dragging does nothing while building. |
| `content.addOns.columnResizing` | object |  |  | Lets a user drag column edges to resize: `{ "enabled": true }`. It also turns on remembering those widths between visits — with resizing off, nothing about column widths is saved. This block gives a column no minimum width of its own, so pair it with a `minWidth` on the columns you care about or a user can drag one down to the table library`s own floor. |
| `content.addOns.summary` | object |  |  | The footer totals row. It takes TWO things: this object, and a `columnAddOns.summary` on each column that should show a figure. Setting only this renders an empty footer; setting only the column halves renders nothing at all. The table adds nothing up: each cell shows the value in its own `columnAddOns.summary.value`, so bind the figure there (`{{ rows.reduce((sum, row) => sum + row.amount, 0) }}`). A NUMBER summary with no `value` shows NaN. `flatten` gives one footer row aligned to the leaf columns when column groups are in play. |
| `content.collectChildStates` | boolean |  |  | Publishes each row's own cell-block state onto this block as a row array, one entry per row the table is currently SHOWING, in the order it shows them — so sorting, filtering and paging move the entries with the rows. Read it as `{{ b_<id>['instances'][<index>][<childBlockId>] }}` for that row's cell blocks, `[<index>]['currentIndex']` for its position in this array, and `[<index>]['currentPrimaryKey']` for the key its cell blocks are mounted under. Cell blocks mount under the row's position even with `content.identifier` set, so `currentPrimaryKey` is that position in `content.data` as text, NOT the position in this array once the table sorts, filters or pages. Detail Panel and header blocks mount under other keys, so `instances` never holds them. Off by default; with it off `instances` is absent and such a binding resolves to nothing. |
| `content.columns` | list |  |  | The columns, in display order, and nothing shows until there is at least one. Live while `columnType` is `manual` or absent. An empty list is not an empty table — it replaces the whole body with a "no columns" empty state. A `mapped` table still carries the key: switching to `mapped` moves the columns into `mappedColumn` and leaves `columns` behind as an empty list, so write `[]` rather than dropping the key. Each entry`s own keys are on the column pages; start from the shared column page and add the keys for the `type` you pick. |
| `content.columns[]` | object |  |  | Each entry is documented on `blocks/table/columns/common.md`, with its rules and the mistakes to avoid. Read that sheet before writing an entry. |
| `content.columnType` | enum-closed: manual, mapped |  |  | Which of the two column sources is live. `manual` (the default when absent) builds columns from `columns`; `mapped` ignores `columns` ENTIRELY and derives them at runtime from `mappedColumn`. Switching to `mapped` without a `mappedColumn.data` leaves the table with no columns at all — the body is replaced by an empty state, not by blank rows. |
| `content.data` | text |  |  | A `{{ }}` expression resolving to the array of rows. A new table arrives with a small inline sample written here, so the rows you see before you touch anything are placeholders — replacing this expression is the first edit, and leaving it renders the sample in the published app. It is the ONLY place rows come from: `entityId` and `dataSourceId` are notes the builder keeps for its own pickers and no part of the runtime reads either. What makes a table entity-backed is that the expression inside this key is an entity data source, which is also what switches on `content.inputs` and the automatic total count. |
| `content.identifier` | object | no |  | A binding here is dead config — the runtime takes this off the stored config, never the computed one, so an expression is used as a literal field NAME: it matches no column on any row, and selection, expansion and every inline edit behave exactly as they do when the key is missing. Which field uniquely identifies a row: `{ "path": "id", "key": "id" }`. Selection, row expansion and inline editing all key on it. Leave it out and cell edits are DISCARDED the moment they are committed — nothing is added to the changeset and nobody is told. The column`s own change event still fires on every edit, so wiring one and watching it run does not prove the edit landed; check the changeset instead. Point it at a field that is genuinely unique per row; a repeated value makes selection and expansion act on the wrong rows. |
| `content.rowActions` | list |  |  | Buttons on each row: `{ "id": "…", "label": "Delete", "visibility": "VISIBLE" }`. `visibility` is `VISIBLE` (drawn in the row) or `OVERFLOW` (tucked into the ⋯ menu) and there are no other values; absent counts as `VISIBLE`. `buttonType` is `button` or `icon-button` — an icon button reads `appearance.icon` and drops the label, so resolve that icon with `get_icon_options`. `menuActions` nests further entries of the same shape to make a dropdown. What a click DOES is not stored here — wire an `onClick` event whose `targetId` is this entry`s `id`. The clicked row is set as the selected row before your handler runs, so read it from the table`s selected-row state rather than expecting it in the action. Keep `id` stable: changing it deletes the handler on the next edit to the block. |
| `content.rowActions[].appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-row disabled condition. Greys the action out on some rows; it stays visible but cannot be clicked. **It DISABLES on true**: store `{ "type": "filter", "payload": <condition> }` with the condition true for the rows that should be BLOCKED, reading the row as `{{ <table id>['context']['currentRow']['<field>'] }}`, or `{ "type": "boolean", "payload": true }` for every row. A disabled action shows `addOns.disabledTooltip.content` on hover. A half-written wrapper, such as a `payload` of `"yes"` on a `boolean`, leaves the action enabled. |
| `content.rowActions[].appearance.visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-row visibility condition. Hides this action on some rows. **It SHOWS on true**: store `{ "value": "conditions", "conditions": { "type": "filter", "payload": <condition> } }` with the condition true for the rows that should KEEP the action, reading the row as `{{ <table id>['context']['currentRow']['<field>'] }}`. `{ "value": false }` hides it on every row. Absent means shown. This is not the entry's own top-level `visibility` (`VISIBLE` or `OVERFLOW`), which only says whether the action sits in the row or in the ⋯ menu. |
| `content.rowActions[].menuActions` | list |  |  | Turns the action into a dropdown of further entries, each `{ "id": "…", "label": "…" }` in the same shape. Each entry is wired on its own: an `onClick` event whose `targetId` is that ENTRY's `id` — a handler on the parent action's id does not run for a click on an entry. An entry can be disabled per row like the action itself, but its `appearance.visibility` is not read, so an entry cannot be hidden on some rows. The dropdown only exists on an action drawn in the row — on an action with `visibility: "OVERFLOW"` the entries are never shown. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.gridLineAxis` | enum-closed: x, xBetween, y, yBetween, both, bothBetween, none |  |  | Which grid lines are drawn. `x` is horizontal, `y` vertical, `both` is both, `none` is none; the `Between` variants (`xBetween`, `yBetween`, `bothBetween`) draw only the INTERNAL lines and leave the outer edge bare. **Always write it.** Nothing defaults it, and on a table that shows a selection checkbox or radio column, leaving it out makes the block fail to render at all rather than fall back. `both` is what every path that creates a table writes. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the block`s own box. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The table`s outer box — padding, margin, width and height, and the border keys. Setting any of `borderWidth`, `borderStroke` or `borderRadius` here is what switches the table onto the modern border path. Colour is the exception: a `borderColor` here applies to the block`s own outer box, while the border drawn around the table itself takes its colour from `gridLineColor`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Also enforced, and not visible in the table above.**

- An inline edit persists NOTHING on its own. A committed edit lands in the table's changeset in memory and stops there; it reaches the data source only if the table carries the save add-on AND an `onSave` handler wired to the fixed target `tableSaveActionAddOn` that performs the update itself. Without both, every edit is lost on reload and nobody is warned.
- A cell edit is discarded outright when the table has no `content.identifier`. Nothing reaches the changeset and nobody is told — but the edited column's own change event still fires, so a handler running is not evidence that the edit was recorded.
- Add-ons are stored nested under `content.addOns` and READ one level up. A binding from elsewhere reads `{{ b_<id>["content"]["page"]["offset"] }}`, never `["addOns"]["page"]`, and mirroring the stored path in a binding silently resolves to nothing.
- A row action, a bulk action and a toolbar action carry no behaviour of their own. Each is wired by an `onClick` event whose `targetId` is that entry's own `id`. Re-minting an id deletes its handler the next time the block is edited, silently — the same is true of a column id and of every event keyed on one.
- Turning a column into a `CUSTOM` cell is two steps, not one. Setting the type creates no slot and no block, so the column renders empty until a block is placed at the `<columnId>_cell` slot on this block.
- Sub-rows and the detail panel drive one expansion mechanism and cannot both be used. Configure both and sub-rows wins, with the detail panel silently doing nothing.
- `content.source`, `content.entityId` and `content.dataSourceId` are builder bookkeeping with no runtime effect. `content.data` is the only binding that supplies rows, and what makes a table entity-backed is the expression stored there.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onRowSelect` | On Select Row | Fires on a click anywhere in a row, in EVERY selection mode including none, and sets the selected row and its key before the handler runs. It does NOT fire when a row action or a bulk action button is pressed — those swallow the click — so read it as "the user picked this row", not "the user did something to this row". |
| `onClickCell` | On Click Cell | Fires on a click on any cell, and fires TWICE for that one click: once for the block with no `targetId`, and once carrying the clicked column's id. So a handler wired on the block and a handler wired on that column BOTH run for a single click, and the clicked row becomes the selected row either way. |
| `onRightClickCell` | On Right Click Cell | Fires on a right click on a cell — desktop only, as there is no touch equivalent, and never in the mobile app. Like a cell click it fires TWICE for that one action: once for the block with no `targetId`, and once carrying the clicked column's id, and the clicked row becomes the selected row either way. It replaces the browser's own right-click menu, but ONLY on the cells that can act on it: wire it on the block and every data cell loses that menu, wire it on one column and only that column does. Even then the browser wins where it has something better to offer — over a link, an image, or text the user has selected — and it never fires while the cell is being edited, so cut, copy and paste keep working in the editor. It also never fires on the tick box, expand arrow or row action columns. A dialog opened from it anchors to the cell that was clicked rather than to the table.<br><br>    Watch out for wiring it at BOTH block and column level with a contextual dialog set to Toggle: the two emits cancel each other — the first opens the dialog, the second sees it already open on that same cell and closes it — so the dialog never appears. Pick one level. |
| `onReceiveNotification` | On Receive Notification | Nothing the table itself does fires this. It fires when a notification reaches the signed-in user's inbox, and every block on the page listening for it hears the same one — so a handler has to say which notification type it is for, and a handler that names none never runs, whatever arrives. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `copyAsText` | Copy as Text | — | Puts the table's visible columns, header first, and every row on the clipboard as tab-separated text, so a paste into a spreadsheet lands in cells. A column read from a field is written the way the table's own Ctrl/Cmd+C writes it: a tag as its label or `labelMapping`, a date as it shows unless its format would paste back as a different date (then ISO), numbers as stored. A duration is written as it shows. It does not look up a tag's option-list labels, a per-row `value` expression or a mapped column's per-row type, so those columns copy what is stored. It copies a data source's resolved rows, a plain list, or the rows a `{{ }}` binding resolves to (none when the binding is not a list), and leaves out columns a condition hides. Hidden from the method picker: a Copilot table reply's Copy calls it when the Copilot's `appearance.tableCopyFormat` is `text`. |
| `exportData` | Export Data | `{ fileName: string, fileType: string, exportHiddenColumns: boolean }` | Sends the table's data off to be turned into a file; it runs in the background and arrives as a notification rather than an immediate download. It exports what the DATA SOURCE returns rather than the rows currently on screen, leaves hidden columns out unless asked for them, and shows an error on screen instead when the table's data is a plain list rather than a data source. |
| `refetchData` | Refetch Data | — | Re-runs the data source behind the table so the rows reload; pending cell edits and row moves are kept. It does nothing at all, and reports nothing, when the table's data is a plain list rather than a data source. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['content'] }}` | object | The table's own STORED config handed back for reading — `data`, `columns`, `identifier`, and `page` carrying its `size`, `offset`, `current` and `total`. Add-ons are flattened onto it, so a paging value reads at `content.page` with no `addOns` in the path.<br><br>STORED means as written, not as rendered: a key holding a `{{ }}` expression hands back that expression's TEXT rather than its value. `content.data` is where that bites, because a real table is always bound — reading it gives you the binding string, not the rows. For the rows read `currentData` instead.<br><br>`content.page` is the exception: with page-based pagination the block writes `current`, `size` and `offset` back as the user pages, so those three track the live position rather than the configured one. |
| `{{ b_<id>['context'] }}` | object | The per-row scope a column's own expressions are evaluated against: `currentRowIndex` and `currentRow`, plus `currentColumn` and `currentColumnAction` where the table's columns supply them. It is reached under the table's own id — `<id>.context.currentRow` — and never as a bare name at the top of an expression. |
| `{{ b_<id>['currentData'] }}` | array | The resolved rows with the pending inline edits and any row-reordering already applied — it is the whole of `content.data`, NOT one page, and paging, filtering and sorting are not reflected in it. Filled only when `content.data` resolved to a real data source; an inline-array table never fills it. |
| `{{ b_<id>['events'] }}` | object | What the event hands to the actions wired on it. Readable ONLY from inside one of those actions — it is the action's own context rather than block state, so it holds nothing before the event fires and nothing once the action has finished. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Table",
  "slots": {},
  "content": {
    "data": "{{ [{\"id\":1,\"name\":\"Alice\",\"role\":\"Developer\",\"cTm\":1726499972961,\"tags\":[\"AWS\",\"CI/CD\"],\"site\":\"https://tech.alice.dev\",\"bio\":\"Cloud expert focusing on AWS and automation.\"},{\"id\":2,\"name\":\"Bob\",\"role\":\"Designer\",\"cTm\":1716499972961,\"tags\":[\"UI\",\"UX\"],\"site\":\"https://designhub.io/bob\",\"bio\":\"Specializes in creating seamless UI/UX experiences.\"},{\"id\":3,\"name\":\"Charlie\",\"role\":\"Product Manager\",\"cTm\":1706499972961,\"tags\":[\"Agile\",\"Scrum\"],\"site\":\"https://pmexpert.net/charlie\",\"bio\":\"Drives product delivery using Agile methodologies.\"},{\"id\":4,\"name\":\"David\",\"role\":\"QA Engineer\",\"cTm\":1696499972961,\"tags\":[\"Testing\",\"Automation\"],\"site\":\"https://qa.davidlee.io\",\"bio\":\"Focused on test automation and reliability.\"},{\"id\":5,\"name\":\"Eve\",\"role\":\"Backend Developer\",\"cTm\":1686499972961,\"tags\":[\"Node.js\",\"Database\"],\"site\":\"https://backenddevs.com/eve\",\"bio\":\"Backend systems expert with focus on Node.js.\"},{\"id\":6,\"name\":\"Frank\",\"role\":\"Frontend Developer\",\"cTm\":1676499972961,\"tags\":[\"React\",\"JavaScript\"],\"site\":\"https://frontendpro.frank.dev\",\"bio\":\"Creates dynamic and responsive frontend apps.\"},{\"id\":7,\"name\":\"Grace\",\"role\":\"Data Scientist\",\"cTm\":1666499972961,\"tags\":[\"ML\",\"Python\"],\"site\":\"https://grace-data.io\",\"bio\":\"Works with machine learning to extract insights.\"},{\"id\":8,\"name\":\"Hank\",\"role\":\"DevOps Engineer\",\"cTm\":1656499972961,\"tags\":[\"Docker\",\"Kubernetes\"],\"site\":\"https://devops.life/hank\",\"bio\":\"DevOps professional focusing on containers.\"},{\"id\":9,\"name\":\"Ivy\",\"role\":\"UX Researcher\",\"cTm\":1646499972961,\"tags\":[\"Research\",\"Prototyping\"],\"site\":\"https://uxivy.io\",\"bio\":\"Researches user behavior for better UX design.\"},{\"id\":10,\"name\":\"Jack\",\"role\":\"Security Engineer\",\"cTm\":1636499972961,\"tags\":[\"Security\",\"Testing\"],\"site\":\"https://secure.co/jack-smith\",\"bio\":\"Ensures systems security and prevents vulnerabilities.\"}] }}",
    "rowActions": [],
    "bulkActions": [],
    "columns": [
      {
        "id": "_<minted>",
        "label": "ID",
        "type": "TEXT",
        "fieldKey": {
          "path": "id",
          "key": "id"
        },
        "columnComponentProps": {
          "appearance": {
            "width": 40,
            "weight": "medium"
          }
        }
      },
      {
        "id": "_<minted>",
        "label": "User",
        "type": "AVATAR",
        "fieldKey": {
          "path": "name",
          "key": "name"
        },
        "addOns": {
          "imageUrl": ""
        },
        "columnComponentProps": {
          "appearance": {
            "avatar": {
              "size": "xs",
              "color": "brand_subtle"
            },
            "width": 140
          }
        }
      },
      {
        "id": "_<minted>",
        "label": "Role",
        "type": "TAG",
        "fieldKey": {
          "path": "role",
          "key": "role"
        },
        "addOns": {
          "colorMapping": {},
          "labelMapping": {}
        },
        "columnComponentProps": {
          "appearance": {
            "width": 160
          }
        }
      },
      {
        "id": "_<minted>",
        "label": "Created At",
        "type": "DATE",
        "fieldKey": {
          "path": "cTm",
          "key": "cTm"
        },
        "addOns": {
          "format": "dmyhms"
        }
      },
      {
        "id": "_<minted>",
        "label": "Tags",
        "type": "TAG",
        "fieldKey": {
          "path": "tags",
          "key": "tags"
        },
        "addOns": {
          "colorMapping": {},
          "labelMapping": {}
        },
        "columnComponentProps": {
          "appearance": {
            "width": 200
          }
        }
      },
      {
        "id": "_<minted>",
        "label": "Site",
        "type": "LINK",
        "fieldKey": {
          "path": "site",
          "key": "site"
        },
        "addOns": {
          "url": "",
          "isExternal": true
        },
        "columnAddOns": {
          "tooltip": {
            "type": "overflow"
          }
        },
        "columnComponentProps": {
          "appearance": {
            "grow": true
          }
        }
      },
      {
        "id": "_<minted>",
        "label": "Bio",
        "type": "TEXT",
        "fieldKey": {
          "path": "bio",
          "key": "bio"
        },
        "columnComponentProps": {
          "appearance": {
            "width": 240
          }
        }
      }
    ],
    "identifier": {
      "path": "id",
      "key": "id"
    },
    "rowSelection": "SINGLE",
    "source": "mapped"
  },
  "appearance": {
    "styles": {
      "gap": {
        "all": "gap-md"
      }
    },
    "rowHeight": "compact",
    "gridLineAxis": "both"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Nothing you edit inline is saved.** This is the trap that costs the most, because
every visible signal says it worked. Setting a column's `editable` gives you a working
editor: the cell opens, the value changes on screen, and the change lands in the table's
changeset. It reaches the data source only if BOTH of these exist — `content.addOns.saveAction`,
and an `onSave` event handler whose `targetId` is the exact string `tableSaveActionAddOn`
that performs the update itself, reading the pending edits out of the table's changeset state.
Miss either and every edit is lost on the next reload, with no error at any point. The save
add-on and the changeset it saves are on `blocks/table/inline-edit-changeset.md`.

**Write add-ons nested, bind to them flat.** They are stored under `content.addOns.page`,
`content.addOns.topToolbar` and so on — but the table publishes them one level up, so a
binding from anywhere else reads `{{ b_<id>['content']['page']['offset'] }}` with no
`addOns` in the path. A binding that mirrors the stored path resolves to nothing and
nothing explains why. This bites most often on pagination, where a data source has to bind
to the table's own offset and page size.

**An id is a wire, and re-minting one cuts it.** A column id, a row-action id, a bulk-action
id and a toolbar-action id are each the `targetId` of that thing's event handler. Change one
and the handler is deleted the next time the block is edited — silently, permanently. A column
id is also the prefix of every slot it owns, so changing it strands the blocks in those slots
as well. Edit in place; never re-mint.

**Actions carry no behaviour.** A row action, a bulk action and a toolbar action are all
presentation: the entry says how the button looks, and an `onClick` event whose `targetId`
is that entry's own `id` says what it does. A row action sets its row as the selected row
before the handler runs, so read the row from the table's selected-row state; a bulk or
toolbar action has no row in scope at all.

**Four features need a second half, and each looks configured with only the first.**
Bulk actions need `content.rowSelection: "MULTI"` or the bar never appears. The detail panel
needs both its field key and a block in its slot. The summary row needs the block-level add-on
AND a `columnAddOns.summary` on each column that should show a figure. A `CUSTOM` column
needs a block placed at its `<columnId>_cell` slot — setting the type alone renders an empty
column. None of the four reports anything.

**A table fed by a page function gets no loading spinner and no header sorting.** Both follow
the data source at the head of `content.data`. The table shows a spinner in place of itself only
while that source's first load runs, and no key turns the spinner on by hand. With
`{{ func_<id>['value'] }}`, a page variable or an inline list there, no source is named, so the
table shows its no-rows message until the rows arrive. For a loader, put a block in the
`emptyState` slot — a Loader shown while the source the function reads is loading, and your
no-rows text otherwise — and make `content.isDataEmpty` true while that source is loading or
the rows are empty; the condition shape is on `blocks/table/empty-state.md`.

Clicking a header never sorts, on any table, and rows are never sorted in the browser. The
header menu offers sort items only while a sort control is on the toolbar AND the source reports
the column's field as sortable — a Storage fetch, an analytics report or an entity source
reports its fields; a page function never does. To sort a function's rows, give the columns
header menu items in `columnActions`, wire each item's `onClick` (its `targetId` is the
item's `id`) to set a page variable, and sort inside the function by that variable.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns` — Binding to `{{ b_<id>["content"]["addOns"]["page"]["size"] }}`. Add-ons are flattened onto `content` when the table publishes its state, so the readable path has no `addOns` segment and the binding silently reads nothing.
- `content.collectChildStates` — Reading `instances[N]` as a stable identity for a row. The array follows what is on screen, not `content.data`: sorting, filtering and paging renumber the entries, so bind through a column value you can compare rather than through the position you see.
- `content.columns` — Removing the `columns` key rather than emptying it. An empty list renders a "no columns" empty state; the key missing altogether is worse than that — the block throws instead of rendering. Write `[]`.
- `content.columns` — Rewriting this array to drop a column and treating the column as gone. Writing the array removes the entry and nothing else: the column`s `<columnId>_<suffix>` slot entries stay on the block, the blocks sitting in them stay on the page, and every handler whose `targetId` was that column stays in the events list. Reading the block back shows all of it, and none of it is reachable any more, because the slot menu is derived from the columns that are still there. Clear a column`s slots and re-point or remove its handlers BEFORE you write the shorter array.
- `content.columnType` — Setting `columnType: "mapped"` and leaving `columns` populated, expecting the hand-written ones as a fallback. They are dropped, and the table renders its no-columns empty state.
- `content.identifier` — Making a column editable on a table with no `identifier`. Every edit is silently thrown away.
- `content.rowActions` — Expecting a row action to carry its own behaviour. Nothing happens until an `onClick` event targets the action`s `id`.
- `content.rowActions[].appearance.disabled` — Writing the disabled condition for the rows that SHOULD be clickable. It disables on true, so the inverted condition blocks exactly the wrong rows and reports nothing.
- `appearance.gridLineAxis` — Leaving `gridLineAxis` out. On a table with row selection turned on it is not a missing style, it is a broken block — the selection column`s sizing reads the value as text and there is no default behind it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Two more events, carried by things inside the block.** The Events table above is the BLOCK's own list. Two events a table needs are not on it,
because they belong to things the block contains rather than to the block:

- **`onClick`** — every row action, bulk action and toolbar action. The `targetId` is that
  action's own `id`. This is the ONLY thing that makes an action do anything; the entry itself is
  presentation.
- **`onSave`** — the save add-on's button. The `targetId` is the fixed string
  `tableSaveActionAddOn`, and it is a legal target only while `content.addOns.saveAction`
  exists. It is the ONLY thing that persists an inline edit.

Neither has a block-level form: an `onClick` with no `targetId` is not "any action clicked", it
is a handler that never runs. And a handler whose target has gone stops working at once while
still sitting in stored config: delete the save add-on, or re-mint an action's `id`, and the
handler reads back whole, fires for nobody, and is dropped the next time the block is edited.
Reading the block back is no evidence the handler survived — keep the ids instead.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/appearance.md`
- `blocks/table/columns/common.md`
- `blocks/table/empty-state.md`
- `blocks/table/inline-edit-changeset.md`
- `blocks/table/mapped-columns.md`
- `blocks/table/pagination.md`
- `blocks/table/row-selection-and-expansion.md`
- `blocks/table/toolbar.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/dropdown-options.md`
- `concepts/permissions.md`
<!-- /gen -->

## State note

<!-- gen:state-note source=knowledge.prose.ts -->
**This is the state worth reading, and it is wider than what the block declares.**
Some of it is declared — `filters` among it — and the rest is grafted on at runtime or by the
block's own methods, so treat the declared surface as a floor rather than the list. Read a key
with `{{ b_<id>['<key>'] }}`.

| Key | Holds | Filled |
|---|---|---|
| `selectedRow`, `selectedRowKey` | the one clicked or picked row, and its identifier | on `SINGLE`; ALSO set by any row click, row action or cell click in every mode |
| `selectedRows`, `selectedRowKeys` | the ticked rows and their identifiers | on `MULTI`; `SINGLE` writes a one-entry array too |
| `filters` | what the toolbar has applied — `search`, `sort`, `filter` | as a user uses the toolbar |
| `changesetMap`, `changesetList` | pending inline edits, waiting for a save | as cells are edited |
| `rowOrderChangesetList` | pending row reordering | with row ordering on |
| `currentData` | the rows as displayed, after pending edits and reordering | only when `content.data` resolved to a real data source |
| `activeView`, `views` | the saved view in use, and the list of them | only with a `views` control on the toolbar |

**Before anyone touches the table, the selection and changeset keys are empty rather than absent**,
so a binding to them resolves to nothing rather than erroring. `currentData` is the exception worth
knowing: a table whose `data` is an inline array rather than a data source never fills it at all.

The builder advertises `selectedRow`/`selectedRowKey` only under `SINGLE` and
`selectedRows`/`selectedRowKeys` only under `MULTI`. That is the autocomplete being stricter
than the runtime — a binding to the un-advertised one still resolves.

**What is inside the keys that are not scalars.** Reaching a field of one of these takes its
own names, and they are not the names the key suggests.

`selectedRow`, each entry of `selectedRows` and each entry of `currentData` are rows,
shaped exactly as the data source hands them over — `currentData` with pending edits and
reordering already applied.

The shapes of the changeset keys are on `blocks/table/inline-edit-changeset.md`, and those of
`filters`, `activeView` and `views` on `blocks/table/toolbar.md`.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**`create_block` with `componentType: "Table"` mints a table that already has
columns.** It seeds around seven of them — an id, a person, a status tag, a date and so on — each
with a freshly minted id. So the usual first edit is a change to what is already there rather than
an addition, and a new table is never a blank one. Those ids differ every time, so read them back
before naming one anywhere; never construct a column id, or a slot id built from one.

Both `create_block` and `update_blocks` are STEPS of `apply_page_edits`, not tools of their
own — one call carries as many steps as the edit needs, and a single step is still the direct way to
make one change.

Then `update_blocks` with the two keys nothing works without:

- **`content.data`** — a `{{ }}` expression resolving to the rows. Resolve a source
  with `get_data_sources`. This is the only key that supplies rows; `content.source`,
  `content.entityId` and `content.dataSourceId` are notes the builder keeps for its
  own pickers and no part of the runtime reads any of them.
- **`content.identifier`** — the field that uniquely identifies a row, as
  `{ "path": "id", "key": "id" }`. Selection, row expansion and inline editing all
  key on it, and cell edits are thrown away without it.

Then the columns. Each entry of `content.columns` takes the shared column keys plus
the ones its `type` adds — read `blocks/table/columns/common.md` first, then the page
for the type you are using. A column's `type` is the single most consequential key on
it: it decides what the cell renders AND which `addOns` keys mean anything.

**Order matters more here than on most blocks.** `content.identifier` before anything
that depends on a row identity; `content.rowSelection` before bulk actions, which need
`MULTI`; the save add-on and its handler before making a column editable.
<!-- /gen -->
=== concepts/appearance-styles ===
---
title: "Appearance styles — the style-key universe and how it stores"
type: reference
surface: concept
---

# Appearance styles — the style-key universe and how it stores

Code paths below are relative to
 unless
noted otherwise.

## What `appearance.styles` is, and how to use this sheet

A block's visual styling lives at `appearance.styles`: a flat map of
style KEY → value (`{ "padding": {...}, "backgroundColor": "bg-workspace",...
}`).

You are blind to the valid VALUES. This sheet gives you two things: the
KEY UNIVERSE (which keys exist, and what KIND of value each one takes)
and the CAVEATS (the shapes and traps). It does NOT list the valid
values themselves.

- Pick the KEY(S) you need from this sheet.
- Call `get_style_options(keys[], applicationType?)` for the actual valid
  values of those keys.
- A value that is on the key's option list is applied as that Tailwind
  class. Any other value is written straight into CSS as that property's
  value. So a real CSS value such as `"18px"` lands exactly as typed,
  while a class id that is not on the list becomes an invalid declaration
  and the browser drops it — silently, with no error.
- The preset list is therefore a shortlist, not the whole grammar. When
  the size you need is not on it, reach for the CSS value, never for a
  class id of your own construction. `get_style_options` returns
  `acceptsCustomValue` per key, which says whether the panel offers that
  free-text value beside its presets.

The key list and value-KINDS are in this sheet. The value LIST comes from
the tool. See the Fetch map at the bottom.

## The KEY UNIVERSE

Every key below comes from `getStyleItemConfig` (the authoritative panel
map). Each key is tagged with its
value-KIND (defined in the next section). Fixture column is what real
stored values look like.

**Spacing**
- `padding` — directional (all, x, y, t, r, b, l)
- `margin` — directional (all, x, y, t, r, b, l)
- `gap` — directional (all, x, y)
- `gapSecondary` — directional (all, x, y). Marked "TODO: Remove" in
  code; prefer `gap`.
- `legendsPadding` — directional (Chart-specific; uses the padding config)
- `tableCellPadding` — directional (all, t, r, b, l); its preset ids are
  themselves raw px strings (Table-specific)

**Border** — `borderWidth`, `borderStyle` and `borderColor` are edited
through one `borderStroke` control, which wraps each in a direction (see
Caveats). `borderRadius` has its own control.
- `borderWidth` — directional (all, t, r, b, l); values are CSS lengths
- `borderStyle` — static-enum (per-side custom also allowed)
- `borderColor` — color-token (per-side custom t, r, b, l also allowed)
- `borderRadius` — directional (all, tl, tr, bl, br)
- `borderStroke` — SPLITTER, never stored as-is (see Caveats)

**Outline**
- `outlineWidth` — enum+custom-unit (px)
- `outlineStyle` — static-enum
- `outlineColor` — color-token
- `outlineOffset` — enum+custom-unit (px)

**Sizing**
- `width`, `height` — enum+custom-unit (px, %)
- `minWidth`, `minHeight`, `maxWidth`, `maxHeight` — enum+custom-unit (px, %)
- `dividerWidth`, `dividerHeight` — enum+custom-unit (px, %) (Divider-specific)

**Color**
- `backgroundColor` — color-token
- `color` — color-token (CSS `color`; e.g. icon/text foreground)
- `chartHoverColor`, `chartActiveColor` — color-token (Chart-specific)

**Layout / flex**
- `layout` — static-enum
- `flexWrap`, `flexDirection`, `justifyContent`, `alignItems` — static-enum
- `display` — static-enum
- `overflow` — directional (`all`, `x`, `y`; no per-side custom)
- `breakAfter` — static-enum

**Background**
- `backgroundImage` — image URL (custom object; see Caveats)
- `backgroundSize`, `backgroundRepeat` — static-enum
- `boxShadow` — static-enum (distinct from `effects`, see Caveats)

**Position**
- `position` — static-enum
- `top`, `left` — enum+custom-unit (px, %)
- `offsetX`, `offsetY` — enum+custom-unit (px, %)

**Typography-ish**
- `fontFamily` — static-enum
- `textDecoration` — static-enum
- `lineHeight`, `letterSpacing` — enum+custom-unit (rem, px, em)

**Misc**
- `visibility` — static-enum (`visible` / `invisible`)
- `rotation` — input string, stored `{custom: "0deg"}`
- `opacity` — input number 0–100 (stored as the number string; renderer
  divides by 100)

## WHERE a value sits vs WHAT a value is — two separate questions

Every key answers both, and the answers are independent. Read WHERE off
`isDirectional`, which `get_style_options` returns for every key.

- **Directional** (`padding`, `margin`, `gap`, `gapSecondary`,
  `borderWidth`, `borderRadius`, `overflow`, `legendsPadding`,
  `tableCellPadding`) — the value sits under a direction key.
  `{ all: <value> }` puts one value on every side;
  `{ custom: { t: <value>, r: <value> } }` sets sides separately, keyed by
  `customDirectionKeys`. `borderStyle` and `borderColor` join them when
  written through the stroke control (see Caveats).
- **Every other key** — the value sits DIRECTLY at
  `appearance.styles.<key>`, with no wrapper. That is 41 of the 51 keys:
  every colour key, every sizing key, every flex key.

```
"padding": { "all": "p-xl" } directional → under a direction
"backgroundColor": { "custom": "#FF0000FF" } otherwise → at the key
"backgroundColor": "bg-workspace" a listed token, same place
```

One style object commonly holds both shapes, because the shape follows the
key rather than the block. `isDirectional` is the whole rule, and
`get_style_options` also returns `storedExample` — a copy-ready stored
value for that key, built from its own option list.

The `all` / `x` / `y` names inside `get_style_options`' `options` group the
PRESET LIST by which side a preset applies to. They describe that list, not
the stored value.

**A direction slot resolves as a border colour when it holds an object.**
The renderer walks a style value's direction keys, and any slot holding an
object is passed to the border-colour resolver, which emits `borderColor` /
`border<Side>Color` without reading the style key.

On a colour key that is the intended result, so `borderColor` legitimately
stores `{ all: { custom: "var(--border-tertiary)" } }` — a colour on every
side. On every other key it is not: a `{ custom: … }` leaf there belongs at
the value root (`{ custom: <value> }`) or under a per-side `custom` map
(`{ custom: { t: <value> } }`). The write tools refuse the shapes this
misroutes, and the refusal carries the correct one.

## Value-kind contracts (the stored shapes)

**static-enum** — a single Tailwind class id STRING.
```
"backgroundSize": "bg-contain"
"boxShadow": "shadow-none"
"visibility": "visible"
```
The valid id list per key comes from `get_style_options`.

**enum+custom-unit** — a preset id STRING, OR a custom object
`{ "custom": "150px" }`. The custom string is a number plus one of the
key's own units: `^\d+(\.\d+)?(px|%)$`, or rem/px/em for lineHeight &
letterSpacing.
```
"height": { "custom": "56px" }
"minHeight": "min-h-[200px]"
"maxWidth": { "custom": "440px" }
```
Several preset ids are themselves square-bracket Tailwind classes, like
the `min-h-[200px]` above. They work because they are ON the list; the
`{ custom }` object is how a size the list does not carry is expressed.

**color-token** — a token id STRING, a hex string, an rgba string, or a
`{ custom }` object. Color fields are DELIBERATELY unconstrained in the
schema — any of these shapes validates. All non-directional, so no `all` wrapper.

A CUSTOM colour is always stored 8-digit uppercase — `{ custom:
"#FF0000FF" }`, the trailing `FF` being full opacity. That is what the
builder's own picker commits, and the picker's label reads the alpha out
of digits 7-9, so a 6-digit value shows as `NaN%` in the panel. The write
tools normalize a 6-digit, lowercase, or named colour to this form for
you.
```
"backgroundColor": "bg-workspace"
"color": "text-primary"
"borderColor": "border-tertiary"
```
Still fetch the token ids from `get_style_options` — an unknown token id
resolves to nothing even though the schema won't reject it.

**directional** — a plain STRING (applies to `all`), a per-axis object
`{ "all"|"x"|"y"|"t"|"r"|"b"|"l": id }`, or a custom object
`{ "custom": { <axis>: id,... } }`. The axis keys differ per key:
- `gap`, `gapSecondary` → `x`, `y`
- `padding`, `margin`, `legendsPadding` → `t`, `r`, `b`, `l` (plus `x`, `y`)
- `borderWidth`, `borderColor`, `borderStyle` → `t`, `r`, `b`, `l`
- `borderRadius` → `tl`, `tr`, `bl`, `br`
- `overflow` → `all`, `x` or `y`, one per value, and no custom object.
  An axis takes only the ids listed under it: `{ "x": "overflow-x-auto" }`
  scrolls sideways on web. An id from the `all` list under `x`
  (`{ "x": "overflow-auto" }`) is written out as CSS and does nothing.
```
"borderRadius": { "all": "rounded-none" }
"borderWidth": { "t": "border-t" }
"margin": { "custom": { "t": "mt-0", "r": "me-4xl", "b": "mb-0", "l": "ms-0" } }
```

A directional key also takes a CSS value the preset list does not carry,
and it holds that value BARE in the same slot an id would occupy — there
is no `custom` wrapper around it. `{ all: "5px" }` puts a 5px border on
every side; `{ custom: { t: "5px", b: "2px" } }` sets sides separately.
The directional keys that accept this are `padding`, `margin`, `gap`,
`gapSecondary`, `legendsPadding`, `tableCellPadding`, `borderWidth` and
`borderRadius`; `overflow` takes listed ids only. Two non-directional
keys accept one too, in their own `{ custom }` wrapper: `borderStyle` and
`boxShadow`. `get_style_options` answers this per key as
`acceptsCustomValue`, and hands back a `typed` example beside the listed
one.
```
"borderWidth": { "all": "5px" }
"padding": { "custom": { "t": "18px", "b": "18px" } }
```

**input** — `rotation` and `opacity` use a free input, not an id list.
`rotation` stores `{ "custom": "0deg" }`; `opacity` stores a bare number
0–100.

## CAVEATS (the traps)

**A fixed `height` inside a column Stack can shrink.** A Stack's children are
flex items that may shrink, and the page body `root_id` is a column with
`height: h-full`. Once its children are taller than the screen, a child's
`height` is only a starting size: a Chart or Loader written at 320px can draw
at 70px while `get_blocks` still reads 320px. Write `minHeight` with the same
value beside it, or `layout: "flex-shrink-0"`, whenever the block must keep its
height.

**`borderStroke` splits into three stored keys.** The panel's combined
border control is `borderStroke`, but writing it produces `borderWidth` +
`borderStyle` + `borderColor`. No `borderStroke` key is ever stored. Set
those three keys directly.

That control is also the ONLY editor those three keys have, and it wraps
each of them in a direction — including `borderStyle` and `borderColor`,
whose own entries are not directional. One stroke edit stores:
```
"borderWidth": { "all": "1px" }
"borderStyle": { "all": "border-solid" }
"borderColor": { "all": { "custom": "var(--border-secondary)" } }
```
A plain value is accepted on these keys either flat or wrapped, and the
wrapped one is what an existing page holds — so match it when you edit a
border rather than flattening it. A CONDITION goes inside the direction,
because that is where the value it replaces sits. Width is a CSS length:
`{ all: "5px" }` is a 5px
border on every side. A palette colour is stored as its CSS variable, so
`border-tertiary` becomes `{ custom: "var(--border-tertiary)" }`; call
`get_style_options(['borderStroke'])` for the token list and the exact
stored shape of each of the three.

**Device variants — a value may be a device ARRAY.** Instead of a single
value, a key may hold `[base, tablet, mobile]`, where each slot is the
SAME value-kind and `0` marks "no override at this breakpoint". Index 0
is the base (desktop) value. This is extremely common in real pages.
```
"minHeight": ["min-h-[200px]", 0, 0]
"padding": [{ "all": "p-0" }, 0, 0]
"backgroundColor": ["bg-transparent", "bg-secondary"]
```
Read the existing value's shape before writing: if it is an array, keep
the array form; a scalar write onto an array key drops the breakpoint
overrides.

**Conditional styles — a condition stands in for a VALUE, so it sits where
the value sits.** A condition object is
`{ conditionalValueFilters: [ { propertyValue, conditions }, … ], defaultValue?: <value> }`,
and it replaces the value in that value's own slot. Which slot that is comes
from `storedContainer` in `get_style_options`:

- `at-key` — the value sits at the key, so the condition does too.
  ```json
  "backgroundColor": {
    "conditionalValueFilters": [ { "propertyValue": "bg-error-solid", "conditions": { … } } ],
    "defaultValue": "bg-primary"
  }
  ```
- `direction-map` — the value sits under a direction, so the condition goes
  inside the direction.
  ```json
  "borderColor": {
    "all": {
      "conditionalValueFilters": [ { "propertyValue": { "custom": "var(--border-error)" }, "conditions": { … } } ],
      "defaultValue": { "custom": "var(--border-secondary)" }
    }
  }
  ```

`propertyValue` and `defaultValue` carry the SAME shape as the value they
stand in for. Under a stroke-written `borderColor` that is
`{ "custom": "var(--border-…)" }`; on a key that holds a bare token id it is
that id. Condition bookkeeping paths (`cP` / `dP`) name the slot too, so on a
`direction-map` key they carry the `.all.` segment.

Whether the property panel can EDIT a condition on a key is a separate fact,
served as `conditional.editable`. The panel mounts a condition editor on the
colour keys; on every other key it offers a plain value. A condition written
where there is no editor resolves and paints correctly, and afterwards no
control in the builder can open or change it — so it is reachable only from
here. Prefer a plain value unless the condition is the point.

Do not overwrite a conditional value with a flat value unless you mean to drop
the conditions.

**`effects` is a SEPARATE array from `boxShadow`.** `appearance.effects`
sits beside `appearance.styles`, NOT inside it, and is Stack-only.
 It is
a Figma-style layer list; each entry is:
- drop-shadow / inner-shadow → `{ id, type, visible?, x, y, blur, spread, color }`
- layer-blur / background-blur → `{ id, type, visible?, blur }`

 The four `type`
values are `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`.
Numeric axes are px numbers. `color` is a hex object `{ custom: "#00000040" }`
or a BACKGROUND color token id — NOT a Tailwind border id (a bare class id
poisons the CSS declaration).
Rendering works on web and native Stack; the builder exposes the effects
EDITOR on the mobile Stack panel only.

**`applicationType` (web/mobile) changes some option lists — pass it.**
Mobile drops `position: fixed` and `position: sticky`, and adds
safe-area inset options (`p-safe`, `px-safe`, …) to padding/margin;
width/height/overflow lists also differ. So
pass `applicationType` to `get_style_options` when you know the surface.

**On a mobile interface `overflow` scrolls a Stack and nothing else.** React
Native has no `overflow: auto` and no `overflow: scroll`, so the phone turns
the token into scrolling on one block only. A **Stack** whose `overflow` is
`overflow-y-scroll`, `overflow-y-auto`, `overflow-scroll` or `overflow-auto`
puts its children in a vertical scroll view, and one whose `overflow` is
`overflow-x-scroll` or `overflow-x-auto` in a horizontal one. On any other
block, and with any other token, a box clips what runs past its edge. The page
body itself is a plain bounded View, so content taller than the screen is CUT
OFF rather than scrolled unless something inside it scrolls: such a Stack, a
**Scrollable** block, or a **Repeatable** with `content.scrollable` (a
Repeatable's own `overflow` never scrolls it). The same `overflow` value
scrolls ANY block on web, so a page that scrolls fine in the web builder can
still render a clipped screen on mobile when the block carrying it is not a
Stack. See `native/blocks/stack` for the scrolling Stack's own rules.

**Panels show a subset; JSON writes are NOT block-gated.** A block's
appearance panel only surfaces the keys that make sense for it, but the
JSON accepts ANY style key on ANY block. Some keys are only meaningful on
one block, though: `dividerWidth`/`dividerHeight` → Divider,
`chartHoverColor`/`chartActiveColor`/`legendsPadding` → Chart,
`tableCellPadding` → Table.

**Stored keys outside the panel map.** Real JSONs also carry
`hoverColor` and `activeColor` (state-variant color, stored as a
state-prefixed Tailwind class like `"hover:text-brand-secondary"`); these
are not in `getStyleItemConfig`. The schema also lists a `textColor`
color-field alongside `color`. Treat them as color-token when you
meet them; don't add them speculatively.

## `appearance.customStyles` — not a style key, and the write rule is PER APP TYPE

`appearance.customStyles` is absent from `getStyleItemConfig` and from
`STYLE_SCHEMA_PROPS` — it is not panel-editable, and this sheet's style
vocabulary above does not cover it. Whether you may write it depends on the
app type, not on this sheet:

- **On a WEB app, each block's own sheet says whether to write `appearance.customStyles`.**
  Nothing else fills this key in or clears it there, so a value written here
  is the only value it will ever have — `additional.customCSS` does not reach
  it, because on web that string is served as a real stylesheet instead.
  Several blocks read a hand-written value (Stack, Card, Icon, Typography and
  others), some say never to write a new one (Button, Drawer, Modal), and a
  few declare it `inert` (RichText has no custom-styles hook wired in).
- **On a MOBILE app, write `additional.customCSS` instead of `appearance.customStyles`: the platform rebuilds `appearance.customStyles` from it.**
  Every builder save re-parses `additional.customCSS` into this key, and a
  save with no `additional.customCSS` DELETES it — so a hand-written value
  does not survive a reload. Write the JSON object into
  `additional.customCSS` as text, and let this key follow.

Block sheets document the shape and point back here rather than re-explaining
the vocabulary; read the block's own sheet for whether it is `inert` on this
key before relying on either branch above.

## Custom CSS and HTML attributes — writable (T12, shipped 2026-07-20)

`additional.htmlAttributes` and `additional.customCSS` are real stored
fields, writable through `create_block`'s `props` and `update_blocks`'
`ops[].path` (`'additional.htmlAttributes'` / `'additional.customCSS'`).
Everything
else under `additional` (`isRootBlock`, `isSlotRoot`, `slotName`,
`isCustomCSSValid`) stays platform-managed and refused.

**`additional.htmlAttributes`** — an array of `{key, value}` pairs
(NOT a flat map). Set the
WHOLE array on every write, same as the real builder's own field —
there's no per-key upsert. Diffs per device exactly like content/
appearance (pass `device` on the edit to target a variant). Values
containing `{{binding}}` expressions ARE evaluated at render time and
DO feed the dependency graph on write — this is real platform behavior,
though it's an
emergent property of a generic scanner, not a documented/tested
feature — treat it as real but unofficial.

**`additional.customCSS`** — a raw CSS string. **No per-device
variant exists on this platform** — the real builder's own CSS field
always writes one shared value across all devices; a `device` on the
edit is silently ignored for this one path (matches the platform's
own lack of a per-device affordance here, not a tool limitation).
**No dynamic bindings** — `{{...}}` inside `customCSS` is never
evaluated (confirmed: the write path skips dependency recompute for
it, and the render path reads the raw block data straight into a
`<style>` tag, never the evaluated state). Write only literal, static
CSS.

**A theme colour in custom CSS is its CSS variable.** Write the same
`var(--…)` string a colour style key stores — the `value` of each colour
`get_style_options` returns for that key, such as
`var(--border-secondary)` for a border or `var(--palette-brand-600)` — not a
hex. The variable follows the app theme; a hex freezes one shade.

**The selector convention (web) — this is the part an agent must get
right for the CSS to do anything:** there is no auto-scoping. Every
top-level rule must carry `[data-block-id='<this block's own id>']`
as its selector, exactly like the platform's own "add custom CSS"
button seeds:
```css
[data-block-id='b_Abc123'] {
  /* rules here */
}
```
A wrong or missing selector doesn't error — it silently targets the
wrong block or nothing. The tool WARNS (doesn't refuse) on this and on
invalid CSS syntax, and auto-computes `isCustomCSSValid` for you —
read the warning and fix the CSS text, don't ignore it.

**The stored text is always pretty-printed, not whatever you sent
verbatim** — minified/single-line CSS you write
comes back 2-space-indented, one declaration per line, one blank line
between rules. Cosmetic only, the rules themselves aren't rewritten.
Read the write's response back rather than assuming your original
formatting survived. **One exception:** the platform's pretty-printer
strips the quotes off an attribute selector when it re-serializes the
stored text — `[data-block-id='b_Abc123']` comes back as
`[data-block-id=b_Abc123]`. Functionally identical (both match the same
element), but don't diff the read-back text against what you sent
character-for-character and treat a quote difference as a real change.

**Mobile apps are a different feature entirely.** On `applicationType:
MOBILE`, "Custom CSS" is relabeled "Custom Styles" in the builder and
is JSON (a React Native inline style object), not CSS — no selector,
no `data-block-id`. Check the app's `appType` (via `get_app_overview`)
before writing `additional.customCSS` — CSS syntax is a web-only
convention.

**No built-in transition/animation exists.** There is no declarative
transition/animation key anywhere in the style panel system [checked
 for `transition`/`animation` — zero hits] — custom
CSS is the only route to any kind of animation on this platform.

## Fetch map

Options for ANY key on this sheet come from one tool:
`get_style_options(keys[], applicationType?)`. This sheet is the KEY list
and the value-KINDS; the tool is the value list.
=== ai-editing/condition-objects ===
---
title: 'Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression'
type: reference
surface: concept
---

# Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression

The platform never stores show/hide or run/skip logic as a raw
`{{ a && b }}` expression. It stores a CONDITION OBJECT and evaluates
it with a fixed menu of operators. This sheet is the operator menu and
— more importantly — what each operator ACTUALLY returns for the edge
values (empty array, empty string, 0, false, null).

## The two shapes

```typescript
type ConditionEvaluationObject =
  | { type: 'boolean'; payload: boolean }
  | { type: 'filter'; payload: UIFilter };
```

Only `filter` is evaluated — its payload is walked for `{{ }}`, which is also
what registers the dependency. `boolean` is returned verbatim, so its payload
must already BE the answer: the literal `true` or `false`. An expression there
stays the string it is, and a non-empty string reads as satisfied everywhere.
Anything depending on page state is `filter`, with the expression as a leaf's
`property`; `boolean` is for a constant.

A `UIFilter` payload is either a GROUP or a LEAF — and groups nest
RECURSIVELY (OR inside AND inside OR is legal):

```json
{ "operator": "AND", "filters": [ <group or leaf>, … ] }

{ "property": "{{ e_…['data'] }}",
  "filter": { "operator": "MISSING" } } ← leaf; "value" added for
                                                  operators that need one
```

The parser accepts a bare leaf as the whole payload,
but EVERY stored real-app example
wraps leaves in a group — always write
`{"operator": "AND", "filters": [<leaf>]}` even for one condition,
so your JSON matches the builder's stored shape.

Block visibility wraps it one level deeper:

```json
"visibility": { "value": "conditions", "conditions": { "type": "filter", "payload": { … } } }
```

Consumers: block visibility, action `runCondition`,
`appearance.disabled` / `appearance.loading`, data-source disabled.condition-objects.md

One more consumer nests the same object one level down. A key whose
grammar carries `+conditional` may hold a conditional-value object, where
each entry pairs a `propertyValue` with a `conditions` key holding exactly
the `type: 'filter'` shape above. The full wrapper and its `defaultValue`
fallback are in `concepts/config-key-grammar.md`.

A style key under `appearance.styles` is that consumer too, with one extra
rule: a conditional-value object stands in for the key's VALUE, so it goes in
the slot that value occupies. On a key whose value sits under a direction the
object goes inside the direction (`"borderColor": { "all": { … } }`); on a key
whose value sits at the key it goes at the key. `get_style_options` reports the
slot per key as `conditional.slot`, and `concepts/appearance-styles.md` carries the
worked examples.

## The leaf's three keys

| key               | Grammar       | holds                                                     |
| ----------------- | ------------- | --------------------------------------------------------- |
| `property`        | `text`        | what you are testing — almost always a `{{ … }}` binding. |
| `filter.operator` | `enum-closed` | exactly one name from the table below.                    |
| `filter.value`    | `text`        | what you are testing it against.                          |

Grammar labels are defined in `concepts/config-key-grammar.md`. `value` being `text`
is the fact the whole table follows from: the property panel mounts ONE
variable text input on it for **every** operator, so the stored operand is a
string whatever the operator wants, and anything not naturally a string is
written as a `{{ … }}` binding that evaluates to it.

Groups take `AND` or `OR`. Everything else is a leaf operator:

<!-- gen:condition-operators source=carbon/no-code/validation/conditionObjects.ts -->

| Operator                     | Builder label                         | Right-hand side          | Coerced as | Offered on                                                                                                                | Notes                                                                                                                          |
| ---------------------------- | ------------------------------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `CONTAINS`                   | Contains                              | one scalar               | string     | block conditions · any field                                                                                              | Substring, case-sensitive. Not array membership — that is `IN`.                                                                |
| `DATE_IS_AFTER`              | Is after                              | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_BEFORE`             | Is before                             | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_AFTER`        | Is on or after                        | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_BEFORE`       | Is on or before                       | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `ENDS_WITH`                  | Ends with                             | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `EQUAL`                      | Equals to                             | one scalar               | as-is      | block conditions · any field                                                                                              | Strict `===` after coercion. An empty string coerced as a number is NaN, which equals nothing — not even another empty string. |
| `EXISTS`                     | Is present                            | — omit `value`           | as-is      | block conditions · any field                                                                                              | Anything that is not null/undefined, including `[]`, `""`, `0` and `false`.                                                    |
| `GT`                         | Greater than                          | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `GTE`                        | Greater than or equal to              | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `IN`                         | In                                    | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | Membership of a LIST. Both sides are stringified, so `1` matches `"1"`; case is not normalised. An empty list is always false. |
| `IREGEX`                     | Matches regex case insensitive        | one scalar               | string     | block conditions                                                                                                          | The only case-insensitive text test there is — `ICONTAINS` is not a real operator.                                             |
| `LT`                         | Less than                             | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `LTE`                        | Less than or equal to                 | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `MAX_LENGTH`                 | Maximum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY, as `MIN_LENGTH`.                                                                                                  |
| `MIN_LENGTH`                 | Minimum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY. A non-string — an array included — is false, so `MAX_LENGTH 0` does not detect an empty list.                     |
| `MISSING`                    | Is not present                        | — omit `value`           | as-is      | block conditions · any field                                                                                              | Literally null or undefined. An EMPTY ARRAY IS NOT MISSING, and neither is `""`, `0` or `false`.                               |
| `NOT_CONTAINS`               | Does not contain                      | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_ENDS_WITH`              | Does not end with                     | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `NOT_EQUAL`                  | Does not equal                        | one scalar               | as-is      | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_IN`                     | Not in                                | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | The inverse of `IN`. An empty list — including a binding that failed to resolve — is always TRUE.                              |
| `NOT_IREGEX`                 | Does not match regex case insensitive | one scalar               | string     | block conditions                                                                                                          |                                                                                                                                |
| `NOT_REGEX`                  | Does not match regex                  | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_STARTS_WITH`            | Does not start with                   | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `REGEX`                      | Matches regex                         | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `STARTS_WITH`                | Starts with                           | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `TIME_IS_AFTER`              | Is after                              | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_BEFORE`             | Is before                             | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_EQUAL_TO`           | Is equal to                           | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_AFTER`  | Is equal to or after                  | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_BEFORE` | Is equal to or before                 | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |

<!-- /gen:condition-operators -->

Reading the table:

- **Right-hand side** is what `filter.value` holds. `— omit \`value\``means
the key is not read at all;`a list, as {{ [ … ] }}` means a raw JSON array
  is the wrong form even though it evaluates (see below).
- **Coerced as** is what BOTH sides are converted to before comparing, taken
  from the operator's own runtime declaration. It explains most surprises:
  `string` is why `MIN_LENGTH` returns false for an array, and `number` is why
  an empty string never equals anything (it coerces to NaN). `as-is` means the
  type is inferred from the property rather than forced.
- **Offered on** is which picker a MAKER can choose it from. An operator
  offered on neither is still writable and still evaluates — it just cannot be
  chosen or re-edited in the builder, so a human cannot maintain it. Field-type
  names list the form-field types whose validation menu carries it.

**An operator outside this table is not a degraded condition — it is a dead
one.** The parser looks the name up in a fixed map and THROWS on a miss; the
throw is caught one level up, where the whole condition object — every sibling
leaf and group in the same tree — resolves to `undefined` and reads false.
`ICONTAINS` and `NOT_ICONTAINS` are the pair to know about: they read like
members of the family and appear in old stored configs, and they are not in
the map. Case-insensitive matching is `IREGEX` / `NOT_IREGEX`.

**A value the block never holds is refused.** A leaf whose `property` is a
STATIC StepperV2's `{{ b_<id>['activeStepId'] }}` compares to one of its
steps' `value`s. A manual Tabs' `{{ b_<id>['activeTab']['value'] }}` compares
to one of its tabs' `value`s. Any other literal there, on `EQUAL`,
`NOT_EQUAL`, `IN` or `NOT_IN`, never changes the leaf's answer, so the write
refuses it and names the values the block has. Add the step or tab first, in
the same batch or before it.

## Writing a list for `IN` / `NOT_IN`

Write the list as a `{{ }}` expression, not as raw JSON:

```json
{
  "property": "{{ b_row['context']['item']['fileType'] }}",
  "filter": { "operator": "IN", "value": "{{ ['png','jpg','jpeg','gif','webp','svg'] }}" }
}
```

Every dynamic path in a condition is resolved before the filter runs —
`value` included — and the resolved value keeps its type, so this arrives
at the evaluator as a real array. Binding a list you already have is better
than retyping one: `"value": "{{ e_ds_types['data']['allowed'] }}"`.

A raw JSON array (`"value": ["png","jpg"]`) also evaluates correctly, and
that is what makes it worth naming: it passes every runtime test. What it
does not survive is the builder. The condition panel renders `value` with a
single variable text input — there is no multi-value or chip widget for
`IN` on any surface — and that input shows a blank box for anything whose
`typeof` is `object`, which an array is. So a maker who opens that condition
sees an EMPTY value, and the moment they touch it and press Set, the blank
is saved over the list. Nothing warns. The binding form is a string, so it
renders as its own text, reads clearly, and is written back unchanged.

Two more facts about the list:

- **Both sides are stringified before comparison**, so `1` matches `'1'`.
  Case is not normalised: `'PNG'` does not match `'png'`. If the data's
  casing varies, lower-case the property side.
- **An empty list makes `IN` always false and `NOT_IN` always true** —
  nothing is a member of nothing. A binding that fails to resolve lands
  here, so a mistyped binding silently turns `NOT_IN` into always-true.

## What the operators ACTUALLY return (the trap table)

| Property value → | `null`/`undefined` | `[]`                      | `''`           | `0`      | `false`  | `{}`     |
| ---------------- | ------------------ | ------------------------- | -------------- | -------- | -------- | -------- |
| `MISSING`        | **true**           | false                     | false          | false    | false    | false    |
| `EXISTS`         | false              | **true**                  | **true**       | **true** | **true** | **true** |
| `MIN_LENGTH n`   | true iff n ≤ 0     | **false (not a string!)** | true iff n ≤ 0 | false    | false    | false    |
| `MAX_LENGTH n`   | true iff n ≥ 0     | **false (not a string!)** | true iff n ≥ 0 | false    | false    | false    |

- `MISSING` is literally `value === null || undefined`.
  An EMPTY ARRAY IS NOT MISSING. An empty string is not missing. 0 and
  false are not missing.
- `MIN_LENGTH`/`MAX_LENGTH` are STRING-ONLY — a non-string (including
  an array) returns false via `typeof this.value !== 'string'`.
  `MAX_LENGTH 0` does
  NOT detect an empty array.
- `CONTAINS` is string-only too: both sides go through `.toString()`
  then `String.includes`, and it is case-sensitive — `IREGEX` is the
  case-insensitive substring test. It does not test array
  membership — that's `IN`/`NOT_IN`.
- `EQUAL` compares with strict `===` after per-dataType coercion
  (numbers via `Number()`, empty string → NaN → never equal; objects
  via lodash `isEqual`; mismatched dataTypes are simply not equal).
- A `property` binding that fails to resolve is treated as `undefined`
  → `MISSING` fires, `EXISTS` doesn't.

## RECIPE — "data source returned empty"

Two different reads look identical and mean opposite things, and this
is the recipe's whole job to separate:

| the source | `isLoading` | `data` | the row list inside it |
|---|---|---|---|
| never mounted — manual before its first trigger | missing | missing | — |
| fetching | `true` | missing | — |
| mounted but shut by its own `disabled` condition | `false` | missing | — |
| failed | `false` | missing | — |
| came back with nothing | `false` | present | `[]` |

So **count the rows; never read missing data as empty data.** Only
"came back with nothing" is an empty result; the other four are a
source that has no answer for you yet.

**"Not asked yet" is longer than one frame, and how long depends on the
source's own run settings.** One with `runQueryOnPageLoad` on is queued
before any block mounts, so it is only unasked for the first render.
With the flag off — the default — it is queued by the block that reads
it, on that block's own mount, so the page draws at least once with the
block present and the source untouched. That is the window an empty
state must not fire in, and it is wide enough to see.

**The row count does not live at `data['length']`, and this is the
mistake that makes an empty state unreachable.** `data` is the whole
adapted response, an object, and the row list sits INSIDE it at a path
that particular source decides — `['data']['objects']` for a
fetch-records source, `['data']['content']` for others. `['length']` on
the envelope is `undefined` forever, so an `EQUAL "0"` leaf written
against it never fires and the empty state never shows.

So the count leaf is **whatever expression you bound the rows to, plus
`['length']`** — the same path, never a shorter one. Resolve it with
`get_data_source_output_schemas` rather than guessing. `MAX_LENGTH 0`
does not work on arrays either, so the length has to be read directly:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "false" }
    },
    { "property": "{{ e_<dsId>['error'] }}", "filter": { "operator": "MISSING" } },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } },
    {
      "property": "{{ e_<dsId>['data']['objects']['length'] }}",
      "filter": { "operator": "EQUAL", "value": "0" }
    }
  ]
}
```

`['objects']` there is the example source's path, not a constant.
Replace it with the one your rows are bound to.

Why it holds: the response arrived with an empty list → `data` exists,
the count is 0 → both leaves fire. A non-empty list → the count leaf is
false. No response at all → the `EXISTS` leaf is false, whatever
`isLoading` says, so nothing fires while a source is waiting, gated or
broken.

**`isLoading` is not `true` before a source is asked — it is missing.**
The flag only exists once the request is queued, so until then there is
no flag and no data. `EQUAL false` reads false against a missing value,
so the first leaf happens to block the empty state there. Do not lean
on that alone.

**`EXISTS` is the leaf that covers a source nobody has asked to run**,
and it is the only leaf that covers both halves of that case. The two
halves read differently, which is why `isLoading` alone cannot do the
job: a manual source before its first trigger has no store entry at
all, so `isLoading` is MISSING; one that mounted and is held shut by its
own `disabled` condition has an entry and reads `false`. Neither has
data, and in both the empty state would show permanently rather than
for a frame.

Do NOT reach for `data MISSING` here. It fires on four of the five rows
above and the reader cannot tell which, so an empty state written that
way announces "nothing found" before anything has been asked for.

## RECIPE — "still waiting"

The mirror of the one above, for a `Loader` or a skeleton. `isLoading`
alone is not enough, and the unasked window is why: there is no flag
yet, so `EQUAL true` is false and the loader is DARK in exactly the
stretch it exists for. That stretch is the first render for a source
with `runQueryOnPageLoad` on, the first render plus its block's mount
for one with the flag off, and open-ended for a manual or gated source.
Cover both with an OR:

```json
{
  "operator": "OR",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "MISSING" } }
  ]
}
```

This is the one place `data MISSING` is the right leaf: "no data yet"
is exactly what a loading state is for, and it is the only one of the
two that is true before the source has been asked. On a manual source, decide which
you want in the untriggered window — a loader, or a prompt to run it —
because this shape chooses the loader, and holds it for as long as
nobody triggers the source.

## RECIPE — the opposite condition, written out

Every loader instruction in the corpus says to give the real content
"the opposite condition", and this is what that looks like. **There is
no `NOT` group and no negation wrapper** — groups take only `AND` and
`OR` — so an inverse is built by hand, swapping the group operator and
each leaf for its opposite. Getting this wrong shows the loader and the
content at the same time.

The two leaf inverses you need here:

| leaf | its opposite | against a MISSING value |
|---|---|---|
| `EQUAL` `"true"` | `NOT_EQUAL` `"true"` | `EQUAL` is false, so `NOT_EQUAL` is TRUE |
| `MISSING` | `EXISTS` | `MISSING` is true, `EXISTS` is false |

So the mirror of the OR above is an AND, not another OR:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "NOT_EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } }
  ]
}
```

**A failed source spins the loader forever**, because `data` is missing
on an error too and the OR cannot tell a failure from a wait. With
three siblings — loader, error, content — gate the first and last on the
error as well, and the three become mutually exclusive:

| sibling | `visibility` condition |
|---|---|
| loader | `AND(` `error` MISSING `,` `OR(` `isLoading` EQUAL `"true"` `,` `data` MISSING `))` |
| error | `error` EXISTS |
| content | `AND(` `error` MISSING `,` `isLoading` NOT_EQUAL `"true"` `,` `data` EXISTS `)` |

Groups nest, so the loader's `OR` goes inside its `AND` as one entry of
`filters` — the same `{operator, filters}` shape, one level down.

Error state stays simple: `{{ e_<dsId>['error'] }}` `EXISTS`.

## Edge cases

- `{type:'boolean', payload:true|false}` — returned as-is; this is
  what a plain checkbox toggle stores.
- Empty `filters: []` array — evaluates by group operator: empty AND
  → TRUE (MatchAll), empty OR → FALSE (MatchNone); and a group with NO
  `filters` key at all evaluates FALSE (the builder path bails before
  the operator is consulted).
  Still never WRITE an empty
  group (give every group at least one leaf) — but when READING old
  configs, know an empty-AND group is an always-true condition, not a
  broken one.
- Which props accept `{type:'boolean'|'filter', payload}` condition
  objects — the enumerable set: `disabled` (near-universal on
  interactive blocks, but not on a web SingleSelect: its
  `appearance.disabled` takes only `true`/`false` or a `{{ }}` binding,
  and a condition object there is refused), `loading` (Button, ButtonGroup options,
  IconButton, TextInput, TemplateComponent, Table save/toolbar
  actions), `readOnly` (Form + form fields), `error` (Tabs, per-tab),
  and Table custom-cell conditional formatting's `conditions`. The
  runtime recognizes the shape only under these keys.
  `visibility` is the OTHER
  grammar — `{value: true|false|'conditions', conditions}` — common to
  all blocks; never conflate the two shapes.

