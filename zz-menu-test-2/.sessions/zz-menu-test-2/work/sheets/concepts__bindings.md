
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

## What a write refuses, and what a read lists

Every write that stores a binding is checked for the ids it reads. That is a
block, an event action, a variable `initialValue`, a function body, a form
field and a data-source input. A `b_`, `var_`, `func_` or `e_` id that is not
on this page, the app page or among the app's data sources is refused. So is
a name written as an id: the refusal names the real id.

A condition that compares a block's state to a value the block never holds is
refused too. Today that is a STATIC StepperV2's `activeStepId` against its
steps' `value`s, and a manual Tabs' `activeTab.value` against its tabs.

Only what the write stores is judged, so an old break never blocks an edit.
`get_dependency_graph` lists what a page already stores under
`danglingRefs`. A `delete_blocks` step names each binding that still reads a
deleted block. Neither rewrites anything.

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

## A `{{ }}` binding runs READ-ONLY

A binding is evaluated in read-only mode by default — the platform's
evaluator fails closed, so every block prop, variable `initialValue` and
condition leaf runs read-only unless the surface is one that asked for more
(see the exception below). Understand that before reaching for a browser API
from a binding. An app can opt out for all of its expressions at once: the
Developer options flag `allowReadWriteExpressions` — "Let expressions use the
browser directly" — puts the whole app on the read-write context, so `fetch`,
`document` and the timers work in every binding there (`indirectEval.ts:14-18`;
the flag is read by `getEvalMode` in `utils/getShouldEvaluateResult.ts`).

In read-only mode the platform's host objects take the place of the browser's.
`READ_ONLY_ABSORBED_GLOBALS` in
`packages/carbon/src/no-code/utils/readOnlyContext/readOnlySafeGlobalContext.ts`
is the exact set of globals shadowed — read it there rather than from a copy;
`window`, `document` and `navigator`, shadowed the same way, have mirrors
beside it in that directory. Reading a shadowed name never throws: it comes
back as a quiet stand-in, shaped by whether the real global is a function or a
value (`readOnlyContext/absorbedMember.ts`) — a shadowed FUNCTION stays
CALLABLE and returns `undefined`, a shadowed OBJECT reads `undefined`. So:

- `{{ fetch("/api/x") ? "yes" : "no" }}` reads `"no"` — and the request never
  leaves the page. `{{ document.getElementById("x") }}` and `{{ setTimeout(…) }}`
  are the same shape: a callable that returns `undefined`.
- `{{ history.pushState(…) }}` throws instead, because the object-valued names
  read `undefined` before the call. The evaluator swallows the throw.

`localStorage`, `sessionStorage` and `location` are the exception: the page's
own entities are spread OVER the read-only base before a binding runs, so
those three are not stand-ins — their READS work, and only their writes are
missing.

Either way the block renders empty or wrong, and a production build says
nothing in the console and nothing in Pulse — a development build logs a
`[no-code] read-only expression tried to use …` line for every shadowed name
when it first builds the read-only context (`warnBlockedAccess` in
`readOnlyContext/absorbedMember.ts`). Which is why this is the hardest kind of
binding to debug from the page. A binding that quietly produces nothing is
worth checking against this rule before anything else.

The read/write line falls between READING and WRITING, not between names:

- `localStorage` / `sessionStorage` — the stored values READ
  (`{{ localStorage['<key>'] }}`); the entity is not the browser `Storage`
  object, so it carries no `getItem`/`setItem`, and
  `{{ localStorage.getItem("k") }}` throws a `TypeError` the evaluator
  swallows, reading `undefined`.
- `location` — `href`, `pathname`, `search`, `hash` and the other fields READ;
  `location.assign()` / `.replace()` / `.reload()` do not exist on the entity,
  and `location.href = …` writes only to the snapshot and navigates nowhere.
- Writes belong to the actions that own them: `setLocalStorage`,
  `setURLParameters`, `navigateToPage`.

**The exception: three surfaces run read-write.** A page function's body, the
`executeScript` action (labelled **Run Script** on screen; `runScript` is not
its id) and `evalJS` evaluate against the real window, so `fetch` and the
timers work there. That is also why work that needs them belongs in one of
those, not in a prop. Prefer the purpose-built action over a script where one
exists. A fourth, app-wide one is the Developer options flag
`allowReadWriteExpressions` ("Let expressions use the browser directly"), which
puts every binding in that app on the read-write context.

So when a `{{ }}` needs to fetch, time, store or navigate, route it:

- **Data** — a data source, read as `{{ e_<dsId>['data']… }}`
  (data-sources.md). This is the only way to get a server response a binding
  can read.
- **A write or a side effect** — the action for it: actions/set-page-variable.md,
  actions/control-data-source.md, actions/trigger-function.md,
  actions/set-local-storage.md, actions/navigate-to-page.md.
- **Logic over several values, or anything needing the real window** — a page
  function (functions.md) that the block then reads as
  `{{ func_<id>['value'] }}`.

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
runs — functions.md), variable `initialValue` strings
(page-variables.md), action payload fields, and the `property` leaves of a
condition/`runCondition` tree (condition-objects.md). The reachability fence
(which variables a given context can see) is a scope question, covered in
page-variables.md.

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

## Keep a block's binding a plain reference

The braces hold real JavaScript, so a whole `filter`/`map`/`sort`/`reduce`
chain or an arrow function "works" inside a block prop. Do not put one there.
A block binding is evaluated again every time anything it reads changes, and
once per row when the block sits inside a Repeatable's row template, so data
shaping written into it runs for every row on every change; it is also
unreadable in the block's config and cannot be reused by a second block.

Put the shaping in a page function with `runBehaviour: 'manual'`, trigger it
with `triggerFunction` on the data source's `onSuccess` (or `onPageLoad` when
it reads no data source) and on the input that should re-run it — a search
field's `onChange` — and bind the block to the plain reference
`{{ func_<id>['value'] }}`. The full recipe is in `concepts/functions.md`.
A single read, joining two fields, or one ternary for display is still fine
inline. A rule — a pattern test, a limit, a message — is never written inline
at all: it lives once in the page's validator function and every block reads
the result (`concepts/data-layer.md`).

## Type preservation and coercion

- A value that is **exactly one binding** keeps the referenced value's type
  — an array stays an array, an object stays an object. This is what lets
  Repeatable bind `content.data` to `{{ e_<dsId>['data'] }}` and get a real
  array.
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
- **No data-shaping logic in a block binding.** A filter/map/sort chain or a
  function body in a block prop re-runs per row on every change; move it to a
  manual page function and bind `{{ func_<id>['value'] }}` (see above).

## See also

- `concepts/page-variables.md` — declaring/reading variables, the
  reachability fence (which context sees which variables).
- `concepts/functions.md` — the `functionBody` contract; `{{ … }}`
  inline inside a function body; the manual-function recipe for shaping a
  block's data.
- `concepts/data-layer.md` — a page's rules written once: constants, one
  validator, blocks that only read its result.
- `concepts/data-sources.md` + `concepts/data-source-output-schema.md` —
  the `e_<dsId>['data']…` shape and how to find the path.
- `ai-editing/condition-objects.md` — bindings as the `property` leaves of a
  condition tree (and the CODE proof that binding text is real JavaScript).
- `actions/control-block-method.md` — calling a block's methods with `()`.
