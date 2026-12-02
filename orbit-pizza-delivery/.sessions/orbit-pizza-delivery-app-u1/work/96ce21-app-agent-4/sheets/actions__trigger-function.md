
---
title: 'triggerFunction — run a page function on demand'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/triggerFunction/ai/validate.ts
verified: 2026-08-09
instead: actions/execute-script.md, actions/control-data-source.md, actions/set-page-variable.md
---

# triggerFunction — run a page function on demand

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `triggerFunction` — write this string exactly.
- **Does:** run a page function on demand.
- **Not to be confused with:**
  - `executeScript` — runs JavaScript written inline in the action itself. Reach for a page function when the same logic is wanted in more than one place, or when its result needs to be readable from bindings.
  - `controlDataSource` — re-runs a data source. A data source fetches and can await; a page function is your own synchronous logic.
  - `setPageVariable` — writes a value you already have. Use it to feed a function that needs input, not instead of one.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
`update_event_actions` writes this action, and the whole payload is one key:
`functionId`.

It is checked against the functions REACHABLE from the page being edited — that
page's own, plus the app/global page's — so an id naming a function on some other
page is refused with the nearest match rather than landing as a node that silently
runs nothing.

**Set up what the function reads first.** There is no key for arguments. A function
that needs values reads them from page variables, and those have to be written by an
earlier action in the same chain.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.functionId` → a page function's `func_…` id — the map key of the entry, never its `name`, so a rename does not change what you write here. Page-scope ids come back as the `functions` list on `get_page_outlines`; app-scope ids come back as `appFunctions` on `get_app_overview`. Neither reports `runBehaviour`, so neither tells you whether a function is manual. Fetch with `get_page_outlines`. Wrong value: three outcomes, and none of them is an error you can catch. Absent or empty: a console error, then the action RESOLVES, so `onSuccessActions` run as though it worked. Well-formed but naming no function reachable from here: the lookup tries the firing page, then the app/global page, finds nothing, and also resolves silently. A `{{ }}` expression: the same silent miss, because the text is compared as written
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/triggerFunction/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.functionId` | text | no | yes | the page function to run. A binding here is dead config — this key is read straight off the payload and never resolved, so a binding is matched against real ids as the raw text you wrote. Not free text — fetch a legal value with `get_page_outlines`. The function's body runs immediately and the action waits for it, so the next step starts only once the body has returned. The result never comes back on the action; it lands on the FUNCTION, readable as `{{ func_<id>['value'] }}` and `{{ func_<id>['error'] }}`. It runs whatever the id names. Whether the function is manual or automatic is never checked here, so pointing at an automatic function is legal and simply forces one extra evaluation on top of the one the platform already does for it. The manual-only rule is the builder picker filtering its own list, not something the runtime enforces. The page the action fires from wins. An id is looked for on that page first and only then on the app/global page, so a page-scope function shadows an app-scope one with the same id — and a function that lives on a DIFFERENT page is unreachable, because page scope is not shared. Nothing else in the payload is read, so any extra key you leave in place is ignored rather than refused. A function you author for this action should be created with `runBehaviour: "manual"`. The page-function create and update verbs accept that key, and leaving it out gives you `automatic` — a function that already re-runs on its own, so triggering it here fires it a second time. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/triggerFunction/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the whole action — the payload is one id and nothing else**

```json
{
  "actionType": "triggerFunction",
  "payload": { "functionId": "func_iPZON" }
}
```

**an error branch that is worth wiring, because it catches the one case that gates: the body throwing**

```json
{
  "actionType": "triggerFunction",
  "payload": { "functionId": "func_iPZON" },
  "onErrorActions": [
    {
      "actionType": "showNotification",
      "payload": { "type": "error", "title": "Could not refresh the summary" }
    }
  ]
}
```

**passing a value in, since there is no key for it — set the page variable the body reads, then trigger**

```json
[
  {
    "actionType": "setPageVariable",
    "payload": {
      "variableId": "var_gHQCb",
      "operationDetails": { "operation": "SET", "value": "{{ b_input1['value'] }}" }
    }
  },
  {
    "actionType": "triggerFunction",
    "payload": { "functionId": "func_iPZON" }
  }
]
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The function's body runs once, immediately, and the action waits for it.

Its result lands on the FUNCTION, not on the action. On a clean run the function's
state becomes the returned value; on a body that throws it becomes an error instead,
and the value is emptied. Either way every binding reading that function recomputes:

```
{{ func_iPZON['value'] }}          the returned value
{{ func_iPZON['value']['total'] }} one key of it, when the body returned an object
{{ func_iPZON['error'] }}          { message, stack } when the body threw
{{ func_iPZON['isEvaluated'] }}    true once the function has run at all
```

`isEvaluated` is the only one of the three that answers "has this run yet": it is
ABSENT until the first run and `true` from then on, and it never goes back. It is not a
success signal — a body that threw sets it exactly as a clean one does, and an automatic
function already has it set without this action ever firing.

The action itself produces no output to chain from. Nothing else on the page changes
unless the body changes it.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: DEPENDS.** This action can reject on some paths and not others, so an `onErrorActions` branch is live for some uses and dead config for others. Read the rest of this section before relying on either branch.

**The failures a caller actually makes do NOT gate.** An absent `functionId`, an empty
one, an id that names nothing, and a binding that was never going to match all finish
as a success — `onSuccessActions` run, and nothing anywhere says the function did not
run. So an error branch wired to catch "it did not run" is dead config for every one
of those.

**Only the body failing gates.** The action rejects when the function's body throws, or
when the body cannot be built at all, and then `onSuccessActions` are skipped and
`onErrorActions` fire. That second case is worth knowing because it has nothing to do
with your payload: the body is built with every name currently in scope on the page,
and one name anywhere on that page that is not a legal JavaScript identifier — a
hyphen, a reserved word — breaks the build for the whole run. Nothing in the payload
can fix that; the offending block, variable, function or data source has to be renamed.

There is one more rejection, and it is an addressing bug rather than anything about the
function: when the action fires inside an embedded page instance whose store no longer
exists, the lookup throws before the function is ever found. It gates like a thrown body
but means something else entirely, so do not read an error branch firing as proof the
function ran and failed.

**It waits, but only for synchronous work.** The action finishes when the body returns.
Work the body kicked off and did not finish is still in flight when the next step
starts, and a returned Promise is discarded rather than awaited.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.functionId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
**Verify the wiring, and be honest that you cannot verify the run.**

Check `functionId` against the `functions` list from `get_page_outlines` (or
`appFunctions` from `get_app_overview` for an app-scope function) — a literal, exact
match, character for character. That match is the only check available: nothing refuses
a wrong id, and no read tool exposes a function's result, so whether the function
actually ran and what it produced can only be seen by a person opening the running app
and reading `func_<id>['value']`.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**No arguments key.** The way values get in is page state: write a page variable in an
earlier action and read it from the body. The body also sees the triggering event's own
context, so where the event carries a payload the body can read `eventPayload`
directly — but only when it is triggered by that event, which makes it a manual-function
pattern rather than a general one.

**Ask for the function you actually want.** The page-function create and update verbs take
`runBehaviour`, and omitting it gives you `automatic`. A function written for this action
should be created with `runBehaviour: "manual"`, or it runs on its own as well as when
the action fires it.

**A silent success is the normal failure.** An id that names nothing produces no warning
anywhere, no toast, no error state on the function, and a green chain — an absent id at
least reaches the developer console, but a merely wrong one does not. Getting the id
right the first time is the entire defence.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.functionId` — Wrapping this in a binding — `"functionId": "{{ var_x['value'] }}"`. The text is never resolved, so it is matched against real `func_…` ids as the literal string `{{ var_x['value'] }}` and matches nothing. There is no way to choose the function at runtime; write the id.
- `payload.functionId` — Looking for a key to pass arguments in. There is none — the payload is this id and nothing else. Write the values into page variables before this action runs and let the body read them.
- `payload.functionId` — Wiring `onErrorActions` to catch "the function did not run". A missing id and an unknown id both resolve, so that branch never fires for either; only a body that throws or fails to build reaches it.
- `payload.functionId` — Writing an async body and expecting the awaited value — `return fetchSomething()`. A returned Promise (and a returned function or symbol) is quietly replaced with `undefined` and NO error is recorded, so the function reports a clean run with an empty value. Anything that needs to wait belongs in a data source.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**A binding can trigger a function too.** Every page function is also reachable as `{{ func_<id>.trigger() }}` from anywhere a
binding is evaluated. It dispatches this same action, so the same lookup and the same
silent misses apply — but it is fire-and-forget: nothing waits for it, and it has no
success or error branch. Prefer the action node whenever the result matters to what
happens next.

**Offered on every kind of app.** Unlike the actions whose payloads differ between web and mobile, this one is registered
with no app-type condition, so it behaves the same wherever the page runs and there is
no `appType` to check first.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/execute-script.md`
- `ai-editing/action-nodes.md`
- `concepts/functions.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->
