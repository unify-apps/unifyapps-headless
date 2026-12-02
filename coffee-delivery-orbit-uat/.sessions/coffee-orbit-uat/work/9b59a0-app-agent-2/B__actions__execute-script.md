
---
title: 'executeScript — run a piece of JavaScript against the live page, for its side effects only'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/executeScript/ai/validate.ts
verified: 2026-08-09
instead: actions/control-data-source.md, actions/set-page-variable.md, actions/trigger-function.md
---

# executeScript — run a piece of JavaScript against the live page, for its side effects only

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `executeScript` — write this string exactly.
- **Does:** run a piece of JavaScript against the live page, for its side effects only.
- **Not to be confused with:**
  - `controlDataSource` — the checked way to re-run ONE data source. Prefer it; use a script only to fire several at once.
  - `setPageVariable` — the checked way to write a page variable. A script can do it too, but nothing can verify the script.
  - `triggerFunction` — the checked way to run one saved page function. A script reaches the same thing as `func_<id>.trigger()`, with none of the checking.
  - `evalJS` — a separate sibling, not a shorter spelling of this one. It runs only when its script IS a `{{ }}` expression — a plain script is returned untouched and nothing happens — it evaluates one expression rather than statements, and the only name it puts in scope is `console`: no entities, no page context, no `router`. Always prefer `executeScript`.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
One key: `script`.

**The id is `executeScript`, whatever it is called on screen.** The action is
labelled **Run Script**, so `runScript` and `run-script` both look right and
neither exists. An actionType outside the known set is refused outright, so this
one is caught rather than silent — `get_interaction_options` lists the ids.

**A last resort.** Use it only when no block, no action and no page function can
do the job. Setting a variable, triggering a data source, navigating and showing a
message each have their own action, and those can be read back, checked and refused
when they are wrong. Combining values, looping over a list, or testing a rule is a
page function's job: it runs once per trigger and every block can read its result
(`concepts/functions.md`). Firing several data sources at the same moment
is one of the few jobs left to a script. A script can only be run. `apply_page_edits`
and `update_event_actions` return a warning for every `executeScript` action
they store, as a prompt to check that nothing else fits.

**When you do write one, write it readable**: one statement per line, two-space
indent inside every block, never the whole script on one line.

**Fetch the ids before you write the code.** Everything the script can touch is
named by its entity id, so a script drafted from the names a person uses is a
script that throws on its first line. `get_page_outlines` gives you the block,
variable and function ids; `get_data_sources` gives you the data-source ids.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
— none
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/executeScript/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.method` | any |  |  | Residue. Some stored nodes carry `"method": "trigger"`, left behind by the builder's action picker. Nothing reads it. Leave it alone on a node that already has it; never add it to one you write. |
| `payload.script` | text |  | yes | the JavaScript to run. The code, as one string, run for its side effects — its return value is discarded and nothing downstream can bind to it. `{{ }}` behaves differently here than at any other key, because the whole value is already code: the braces come off and what was between them stays exactly where it stood, as part of the script. So `{{ var_a['value'] }}` and `var_a['value']` are the same script, both forms appear in real pages, and what is inside the braces has to be valid JavaScript in its own right. Everything in scope is named by its ENTITY ID — `b_<id>`, `var_<id>`, `e_<id>`, `func_<id>` — never by the display name shown in the builder, so fetch the ids with `get_page_outlines` and `get_data_sources` before drafting the code. A script that is only whitespace is refused, because it is worse than a missing one: it gets as far as being run, parses to nothing, and still reports success. |

**Also enforced, and not visible in the table above.**

- The CONTENT of the script is never checked. It is arbitrary JavaScript, so no rule here can tell a working script from a broken one — a syntax error, a display name used where an id was needed, and a typo in a key all land as "ran, did nothing".
- A script that throws is caught and the action still resolves, so the chain continues as though it worked. Nothing is shown to the person using the app. While the page is open in the BUILDER the throw is recorded in the maker-facing runtime debugger; in the published app it is recorded nowhere but the browser console. To make a failure visible to the page, catch it in the script and write the outcome somewhere the page can read.
- A script only ever half-runs after a throw. Execution stops at the failing line and every statement below it is skipped, so a script that writes three variables can leave one written and two not.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/executeScript/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the minimum — one string of code, run for its effect**

```json
{
  "actionType": "executeScript",
  "payload": { "script": "var_kiOKw.setValue('done')" }
}
```

**firing three data sources together, which chained action nodes cannot do — each trigger returns immediately, so all three start back-to-back**

```json
{
  "actionType": "executeScript",
  "payload": {
    "script": "e_69a02e1737163e7e85892237.trigger();\ne_68eedbe0d6573d08fcf700f6.trigger();\ne_6950c0f9b1a7f364544e82ef.trigger();"
  }
}
```

**the `{{ }}` form, which real pages use — the braces are stripped and the inside is left as code, so this is one ordinary script that reads two values and writes one**

```json
{
  "actionType": "executeScript",
  "payload": {
    "script": "const rows = {{ b_eFaug['data'] }} ?? [];\nconst chosen = {{ var_wqNu9['value'] }};\nconst match = rows.find((row) => row.id === chosen);\n{{ var_kiOKw.setValue(match ? match.total : 0) }}"
  }
}
```

**making a failure visible, since the action itself never can — the catch writes the outcome somewhere a later action can branch on**

```json
{
  "actionType": "executeScript",
  "payload": {
    "script": "try {\n  const parsed = utils.parseJson(var_wqNu9.value);\n  var_kiOKw.setValue(parsed.total);\n  var_nPr8q.setValue('');\n} catch (err) {\n  var_nPr8q.setValue(err.message);\n}"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
Whatever the script does, and nothing else — the action itself writes nothing and
returns nothing. A value the script returns is discarded, so no later action and
no block can bind to the result.

Writes made from inside a script go through the same machinery as the matching
action, so they land in the page the same way: a variable written with
`var_<id>.setValue(…)` is immediately readable from any block bound to it.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**It does not wait for anything asynchronous.** The action finishes when the
script's last synchronous line has run. A `fetch`, a promise, a `setTimeout` or a
`setInterval` started inside it is still outstanding when the next chained action
begins, and there is nowhere for its result to go. A step that depends on that
work will run too early, every time.

**Entity methods do not wait either.** `e_<id>.trigger()`,
`var_<id>.setValue(…)`, `b_<id>.<method>(…)` all return `undefined` — there is no
promise to await. The script hands the work off and carries on.

**A failing script does not stop the chain.** The error is caught, the action
reports success, and the next action runs. What the chain cannot see is that the
script stopped where it threw: everything below that line was skipped, so a
half-applied script and a fully-applied one look identical from the outside.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.script`.

**Nothing checks these.** A wrong value lands and the step quietly does nothing, so get them right the first time: `payload.method`.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check the `script` text is exactly what you meant — that is the only part of
this action anything can inspect.

For the script's EFFECT, read back whatever it was supposed to change: the
variable, the data source's records, the block's state. Never treat the chain
continuing as evidence, and never treat an `onSuccessActions` branch running as
evidence — both happen whether the script worked, half-worked, or threw on its
first line.

While the page is open in the BUILDER, a script that throws is recorded in the
maker-facing runtime debugger with the message and the failing source. In the
published app that recording does not happen at all — the throw reaches the
browser console and nowhere else. Either way the person using the app sees
nothing.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Nothing tells you it went wrong.** No toast, no notification, no rejected
action. A syntax error, an unbound name and a working script are indistinguishable
from anywhere outside the script. If a failure has to change what the page does,
`catch` it yourself and write the outcome to a page variable, then branch on that
variable.

**A blank or missing `script` is a silent no-op** — the action still finishes and
still reports success, so a node that appears to do nothing is worth reading back
before it is rewritten. A script of nothing but whitespace is a third case and the
worst one: too "present" to be skipped, so it is run and parses to nothing. Writing
one is refused, but an already-stored one just sits there looking configured.

**Firing several data sources at once** is the one job this is clearly better at
than the dedicated action. Chained `controlDataSource` nodes run one after
another; calling each source's own `trigger()` from one script starts them
back-to-back, because none of them waits.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.method` — Copying `method: "trigger"` forward from a stored node into a new one. It is picker leftovers, never read — a new `executeScript` payload is `{ script }` and nothing else.
- `payload.script` — Relying on a script to signal failure. A throw inside it is caught and the action still succeeds, so `onErrorActions` never fire — set a page variable in a `catch` and branch on that instead.
- `payload.script` — Naming an entity the way the builder labels it — `ordersTable.refresh()`, `status.setValue(1)`. Only ids are in scope, so a display name is an unbound identifier: it throws a ReferenceError that is caught, and every later line of the script is skipped with nothing reported.
- `payload.script` — Writing a template — `"const msg = 'Hello {{ var_x['value'] }}'"`. Braces are stripped everywhere in the string, including inside quotes, so that lands as the literal text `Hello var_x['value']`. Build the string in JavaScript instead.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**What is in scope.** The same names a `{{ }}` binding reaches, spread in as plain variables — every
entity by its **id** (`b_<id>`, `var_<id>`, `e_<id>`, `func_<id>`) plus the fixed
context names (`pageInputs`, `userContext`, `interfaceRecord`, `utils`, `theme`,
`envVariables`, and the rest). `concepts/data-binding.md` has the id grammar;
`concepts/data-binding/binding-context.md` has the full list of context names and what each
holds. There is no name-based form and no `variables.` / `blocks.` namespace.

A bare name that is in neither set is not a variable at all: referencing it throws
a `ReferenceError`, which is caught, so the script stops there and the rest of it
never runs.

**A variable and a function are objects, not values.** `var_<id>` is `{ value, setValue }`, so the value is `var_<id>.value` and
`var_<id>` on its own is the wrapper. `func_<id>` is the function's record plus a
`trigger`, so `func_<id>()` is a `TypeError` — call `func_<id>.trigger()` and read
its last result at `func_<id>.value`. Only functions set to run manually get a
`trigger`; on an automatic one the key is absent and `func_<id>.trigger()` throws.

`e_<id>` is the data source's last result with a `trigger` added, so
`e_<id>.data` reads and `e_<id>.trigger()` re-runs it.

**Driving the page from inside a script.** Each of these fires the matching action and returns `undefined` immediately —
nothing to await, nothing to check:

| Call | Does the same as |
| --- | --- |
| `var_<id>.setValue(value)` | `setPageVariable`, operation `SET` |
| `b_<id>.<methodId>(payload)` | `controlBlockMethod` |
| `e_<id>.trigger()` | `controlDataSource`, method `trigger` |
| `func_<id>.trigger()` | `triggerFunction` (manual functions only) |
| `localStorage.setValue(key, value)` / `localStorage.clear()` | `setLocalStorage` |
| `sessionStorage.clear()` | `setInterfaceSessionStorage`, operation `CLEAR` |

**`sessionStorage.setValue(key, value)` is the exception and it stores nothing.**
It is present and callable, it does not throw and nothing is logged, and the value
is dropped — a read of that key afterwards still gives `undefined`. Its
local-storage namesake takes the same two arguments and DOES write, which is what
makes it so easy to reach for. There is no working method form of a session write:
use the `setInterfaceSessionStorage` action instead
(`concepts/data-binding/session-storage.md`).

A block's legal `methodId` is the exact id from that block's own sheet, under
Methods — read it with `get_app_builder_knowledge`. Labels are not ids, and a guessed one is a
silent no-op.

**localStorage and sessionStorage are not the browser ones.** Both names are taken by the platform's own storage objects, which shadow the
browser globals of the same name. So `localStorage.getItem(…)` and
`localStorage.setItem(…)` are `undefined` and calling either throws.

Read a stored value straight off the object — `localStorage['lastTab']` — and
write with `localStorage.setValue(key, value)`. If you genuinely need the
browser's Storage API, reach it as `globalThis.localStorage`.

**Which globals are replaced, and which are the real ones.** Replaced before the script runs:

- `alert`, `prompt`, `confirm` — do nothing. The call succeeds and no dialog appears.
- `setTimeout`, `setInterval` — wrappers that catch whatever the callback throws
  and log it. A throw inside a timer callback never escapes, so it cannot be
  caught outside either.
- `window` — a restricted object carrying only `location`, `open`, `opener`,
  `addEventListener`, `removeEventListener`, `dispatchEvent`, `print`,
  `postMessage`, `getUnifyAppsSettings`, `setTimeout`, `setInterval`, and the
  `ReactNativeWebView` / `flutter_inappwebview` bridges. Anything else on the real
  window is absent unless it is punched through (below).

Added:

- `router` — `push(url)`, `replace(url)`, `back()`, plus `pathname`, `searchParams`
  and `pathParams` for reading the current address. Prefer the `navigate` and
  `navigateToPage` actions over pushing a URL by hand; those resolve a page id for
  you, and a hand-built URL is not checked against anything.
- `checkAuth` — a mobile session re-check. Inside a web app it is an empty
  promise that does nothing, so do not build a web flow on it.

Everything NOT in that list is the page's real global and behaves normally —
`document`, `fetch`, `console`, `JSON`, `Math`, `Promise`, `clearTimeout`,
`clearInterval`. This is not a sandbox; it is a scope with a few names taken.

**Reaching a real window property.** The source is scanned for literal `window.<name>` before it runs, and each name
found is copied across from the real window if the restricted `window` does not
already define it. So `window.analytics` works.

The scan is textual and matches `window.<name>` only. `window['ana' + 'lytics']`,
`window[key]`, or a reference built at runtime is never scanned and stays
`undefined`. Write the property access out in full.

The copy is made ONCE and kept. The restricted `window` is one object shared by every script and
page function on the page, and a name already on it is never copied again, so a later change to the
real global (a library that loads late, a value another script replaces, a property deleted) is not
seen until the page reloads. Read a global that can change as `globalThis.<name>`, which is always
the real one. A page function gets no copy of its own: it sees `window.<name>` only if a script on
the page copied it first, so read it there as `globalThis.<name>` too.

**Names an event adds on top.** The event that fired the action can put extra names into scope alongside the page
context, and which ones depends entirely on the block and the event — two blocks
that both hand you "the row" do not agree on where to put it. A `Repeatable`'s
item-select adds `selectedItem`, `itemKey` and `index` at the top level; a
`UAEntityTable`'s row events add `currentRow` at the top level; a `Table` instead
hangs it under the block itself, at `b_<tableId>.context.currentRow` beside
`currentRowIndex` and `currentColumn`. Any event carrying a payload adds
`eventPayload`.

No tool lists these per event, so do not write a script that depends on one unless
you have seen it in a working config. The stable route is to read the state off
the block by id, which is present no matter what fired the action.

A name that is not a legal JavaScript identifier is not in scope at all — the
generated per-row block ids are the case that hits, because a row key can contain
a dash. Reach those through `runtimeBlocks['<runtimeId>']` rather than by bare
name.

**Where it runs.** Available on every app type; nothing gates it. On a server-rendered pass the
injected `window` is an empty object, so anything reading a browser-only member of
it is `undefined` there. Inside the mobile app the two native bridges are present
on `window`.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/control-data-source.md`
- `actions/set-page-variable.md`
- `actions/trigger-function.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/local-storage.md`
- `concepts/data-binding/runtime-blocks.md`
- `concepts/data-binding/session-storage.md`
- `concepts/data-layer.md`
- `concepts/functions.md`
- `concepts/interface-record/custom-code.md`
<!-- /gen -->
