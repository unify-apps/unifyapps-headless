
---
title: 'controlDataSource — re-run a data source on demand'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts
verified: 2026-08-09
requires: concepts/data-sources.md
instead: actions/execute-script.md
---

# controlDataSource — re-run a data source on demand

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `controlDataSource` — write this string exactly.
- **Does:** re-run a data source on demand.
- **Not to be confused with:**
  - `executeScript` — calls a data source's own trigger from an expression, which is how you fire several at once. This action node is the wiring form.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Two keys carry the whole action: `dataSourceId` and `method: "trigger"`.
Write `method` out even though the builder shows it pre-filled — the stored
payload does not inherit that default.

**Resolve the id first.** `get_data_sources` returns every source on the page
and on the app, each with its `runBehaviour` — which is the thing that decides
what a trigger will actually do to it. Writing an id from memory, or guessing it
from the name shown in the builder, produces an action that runs and does
nothing.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
| `method` | builder label | payload keys it reads | available | chaining |
|---|---|---|---|---|
| `trigger` | Trigger | `dataSourceId`, `queryKeyPrefix` | always | returns BEFORE its work lands — never sequence a step that depends on the result straight after it. |
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.dataSourceId` → the id of a data source on this page or on the app, as `get_data_sources` returns it. Fetch with `get_data_sources`. Wrong value: the app's data sources are tried with the same payload, so an app-level id still works from any page; an id that nothing has at either level finishes silently, with nothing run and nothing reported.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.dataSourceId` | text |  | yes | the data source to re-run. Not free text — fetch a legal value with `get_data_sources`. The data source's own `e_…` id. **Three wrong values, three different outcomes.** Left out or empty: nothing runs, anywhere. Names nothing on this page: the same payload is handed outward to the app's data sources, which is how an app-level source works from any page — and only when neither level has it does the action finish having done nothing. Which page counts as "this page" is the one the event fired on, with one addition covered in *Beyond the keys*. A source that was deleted behaves like an id that names nothing. Nobody is told in any of the three cases. All three are what happens WHEN IT RUNS. Before that, the write tools do one check the payload rules cannot: a literal id that is none of the app's own is refused outright, as is a missing or empty one, so a made-up id never reaches stored config in the first place. A `{{ }}` expression is the one form they let through unchecked — which makes a binding the only way a dead id gets stored, and the only case where the run-time outcomes above are what you actually see. |
| `payload.method` | enum-closed: trigger | no | yes | the operation to perform; `trigger` is the only one. A binding here is dead config — the value is matched as the raw string `trigger`, so an unresolved expression runs nothing and takes the app-level retry down with it. Write `"trigger"` literally. It is the only value with any behaviour behind it, and the schema's default fills the BUILDER FORM rather than the stored payload — so an omitted `method` is not read as `trigger`. Leave it out or misspell it and nothing runs AND, unlike a missing `dataSourceId`, the app's data sources are never tried either, so an app-level target is doubly dead. Nothing is reported. |
| `payload.queryKeyPrefix` | text |  |  | Programmatic only: it is in the payload this action reads but not in the builder form, and platform blocks are what set it — a nested Table writes one per row, a comment list one per comment. It gives a run its OWN result slot: the result is stored under `<queryKeyPrefix><dataSourceId>`, so `{{ e_… }}` on the source itself stays empty and only `{{ <prefix>e_… }}` sees the data. Set it only when you deliberately want several independent runs of one source side by side. Omit it and the result lands on the data source's own id, which is what every ordinary binding reads. |

**Also enforced, and not visible in the table above.**

- This action can never fail. A missing id, a source that was deleted, a run that errored — every one of them finishes as a success, so `onErrorActions` on this node are dead config and `onSuccessActions` mean "the trigger ran", never "the data arrived". Branch on the DATA SOURCE's own success and failure events instead; see `concepts/data-source-events.md`.
- Not every target is reliably re-run. A source with no declared `runBehaviour` takes one of three paths depending on how far the page has already got with it, and one of those paths runs nothing and reports nothing. Give such a source an explicit `runBehaviour` before wiring a trigger at it — the per-target table is in *Beyond the keys*.
- An app-level data source can be triggered from anywhere. A page's own can be triggered from that page, and from a page shown inside it by a modal or a drawer. Nothing else reaches it: not a sibling page, and not a page embedded by a Module block, whose miss goes straight past the host page to the app level.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts -->
| Key | Where it leaks from | What happens to it |
|---|---|---|
| `pageId` | a node retyped from a navigate action, which leaves its whole old payload behind — stored `controlDataSource` nodes turn up carrying `pageId`, `target`, `history` and `pageInputs` together | nothing reads it. It does not scope the trigger to a page and it does not navigate. Harmless where you find it; never write one. |
| `target` | the same retyped navigate node | nothing reads it; it does not open anything in a new tab |
| `history` | the same retyped navigate node | nothing reads it |
| `pageInputs` | the same retyped navigate node | nothing reads it, and it is NOT how you pass inputs to a data source — a source reads its own configured inputs, so change those instead. Seeing values in here is the clearest sign the node was meant to be a navigate. |
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the whole action — there is only one shape**

```json
{
  "actionType": "controlDataSource",
  "payload": {
    "dataSourceId": "e_6892214e9efc774c8c7f5a2f",
    "method": "trigger"
  }
}
```

**the third key, which platform blocks write and you almost never should — shown so you recognise it in existing config**

```json
{
  "actionType": "controlDataSource",
  "payload": {
    "dataSourceId": "e_6892214e9efc774c8c7f5a2f",
    "method": "trigger",
    "queryKeyPrefix": "reply_c_41d2"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The named source runs again and every binding that reads it recomputes.

What the action does NOT change is how that source is configured. It is a re-run,
not an override: inputs, filters and run behaviour all stay as they are. To run a
source with different inputs, change the inputs — an automatic source re-runs
itself when they change.

One target is an exception to the first line: a source with no declared
`runBehaviour` is not guaranteed to run at all. See *Beyond the keys*.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**The promise this node returns is not a promise that data arrived.**

Whether it waits depends on the target. A Manual source, and an Automatic one
already on screen, both finish their work before this node resolves. An Automatic
source that has not loaded yet is only queued, so this node resolves straight away
and the fetch happens afterwards. A source with no declared run behaviour may not
run at all, and this node resolves just the same.

So a next step that reads the data is right on some targets and wrong on others —
and on the one target where it is reliably right, a Manual source, it stops being
right the day someone switches that source to Automatic, with nothing to say so.
Put anything that depends on the RESULT on the data source's own success event
instead: that fires on the fetch, on every path. See
`concepts/data-source-events.md`.

**Several sources at once**: two of these nodes in a row fire one after the other,
because each is awaited. To fire them together, use one `executeScript` action
calling each source's own trigger.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.method`, `payload.queryKeyPrefix`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.dataSourceId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check the payload carries `dataSourceId` and `method: "trigger"`, then confirm
that id against `get_data_sources`.

The run happens in the published app, and this action writes no result anywhere it
could show you. If you need to see that the data arrived, look at the data source,
not at this node.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**An onError branch here never runs.** Not on a wrong id, not on a deleted source,
not on a run that failed. Failure handling belongs on the data source's own
failure event.

**onSuccess means "the trigger ran".** It fires even when the fetch errored, so a
"saved!" message wired here shows over a request that failed.

**A wrong `method` and a wrong `dataSourceId` go wrong differently.** An id
this page does not have is tried again further out, so an app-level source still
runs. A `method` other than `"trigger"` stops even that, so nothing is tried
anywhere. Neither reports anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.dataSourceId` — Deriving the id from the data source's display name. Names repeat across an app and are not ids; resolve it with `get_data_sources` first — a name written where an id belongs is refused by the write tools, so the action never even gets as far as running nothing.
- `payload.method` — Writing a method that reads like the intent — `refresh`, `run`, `reload`. Only `trigger` exists; the rest run nothing and also stop the app-level data sources being tried.
- `payload.queryKeyPrefix` — Adding it to an ordinary trigger — to namespace the call, or to force a stuck source with no `runBehaviour` to run. The run happens, but its result is filed under `<prefix><dataSourceId>` and every binding that reads the source's own id shows nothing, with no error. Fix a stuck source by giving it an explicit `runBehaviour` instead.
- `method = trigger` — Hanging the "saved!" snackbar — or any step that reacts to the fetched data — on this node's `onSuccessActions`, or a retry on its `onErrorActions`. This node reports that the trigger ran, not that data arrived: its success branch fires even when the fetch errored, and its error branch never fires at all. Both belong on the data source's own success and failure events.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which sources this can reach.** A data source belongs either to one page or to the app. An app-level source can be
triggered from anywhere.

A page's own source is reachable from that page, and from a page shown inside it
by a modal or a drawer — an id the inner page does not have is handed out to the
page around it, and only then to the app.

Two places it is NOT reachable, and both finish as a plain success with nothing
run and nothing reported: a SIBLING page, and a page embedded by a Module block,
whose miss skips the host page and goes straight to the app level.

`get_data_sources` lists both scopes together for a page, so one call tells you
whether the id you have is reachable from where you are wiring it.

**What a trigger actually does, per target.** The target's `runBehaviour` decides it — including whether anything happens at all. Read it with `get_data_sources` before relying on either the result or the timing.

| Target | What the trigger does | When this node resolves |
|---|---|---|
| **Manual** | A real run: the source and anything it depends on are queued and executed — a manual source is otherwise only run by `{{ myDs.trigger() }}` in a script, or once at page load if `runQueryOnPageLoad` is on. | after the run finishes — on an error as well as on success |
| **Automatic**, already loaded | Not a fresh call: the cached result is marked stale and refetched. | after the refetch |
| **Automatic**, not loaded yet | Queued to run in the page's normal loading order. | at once, before the fetch |
| **No `runBehaviour` set** | Whichever of the above the page has already got to with it: a refetch once it has loaded, a fresh run in most other states, and in one of them nothing at all — no run, no refresh, no error. | whichever of the above applies |

That last row is the one to watch, and the fix is to give the source an explicit
`runBehaviour` — `manual` if this action is meant to be the thing that runs it.
Do not reach for `queryKeyPrefix` to force it: that makes it run and files the
result where no ordinary binding reads it.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `ai-editing/action-nodes.md`
- `concepts/data-source-events.md`
- `concepts/data-sources.md`
- `concepts/data-sources/run-behavior-and-triggering.md`
<!-- /gen -->
