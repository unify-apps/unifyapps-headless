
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

