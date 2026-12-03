
---
title: 'controlBlockMethod — call a block''s own method from any event'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlBlockMethod/ai/validate.ts
verified: 2026-08-09
---

# controlBlockMethod — call a block's own method from any event

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `controlBlockMethod` — write this string exactly.
- **Does:** call a block's own method from any event.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Two required keys, plus `methodPayload` — optional to this action and required
by plenty of the methods you will call.

**Resolve the target before you write anything.** `get_page_outlines` gives you
the block ids on the page and each one's componentType; the componentType is what
you then read with `get_app_builder_knowledge` to get that block's method ids. Written the
other way round — a method id first, then a block to run it on — you will invent
a method that does not exist.

Extra payload keys are neither refused nor stripped. They are stored exactly as
written and read by nothing, so a misspelt `methodPayload` sits in the config
looking configured while the method runs without it.

There is no per-method actionType. There is no `moveToNextStep` action; there
is a `submitForm` SHORTCUT action, and `controlModal`, `controlDrawer` and
`controlBottomSheet` are shortcuts too — each one is this action with the
method id already filled in. This generic form works everywhere they do.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
`methodName` picks the operation, but which values are legal is decided by the TARGET block — its componentType, its own current config, and the app type (a ButtonGroup registers `toggleButton` only while its `content.type` is `toggle`) — never by anything in this payload. An operation from the wrong menu is a silent no-op. The menu is in that block's own sheet, under Methods — get the componentType from `get_page_outlines`, then read the sheet with `get_app_builder_knowledge`. Nothing serves the filtered list for one CHOSEN block, so a block type with no sheet in this corpus leaves you with no way to look its methods up: ask rather than guess.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.blockId` → a block on the current page — the TARGET, whose method runs, not the block whose event fired. Fetch with `get_page_outlines`. Wrong value: nothing on the node checks it, but the page-builder tools do — a literal id that is not a block on this page is refused with a nearest-match hint, so only a binding or config written by hand gets a wrong one past. At runtime it does NOT error: the same action is handed to the page CONTAINING this one, and when no page above holds the id either, nothing happens and nobody is told. A binding that resolves to nothing is the exception — see the key's own note.
- `payload.methodName` → a method id the TARGET block registers — decided by its componentType, by that block's OWN config, and by the app type. Fetch with `get_app_builder_knowledge`. Wrong value: nothing runs, nothing is handed upward, and the node still resolves as a success — so `onSuccessActions` fire over a step that did nothing at all. An absent name, a mis-cased one, and a real method belonging to a different block type all land here.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlBlockMethod/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.blockId` | text |  | yes | the block whose method runs. Not free text — fetch a legal value with `get_page_outlines`. The block you want to act on, which is almost never the block the event sits on. It is resolved before the lookup, so a binding works. Fired from inside a Repeatable row, a STATIC id pointing at a block in that same row auto-resolves to that row's own instance — write the static id and the right row is targeted for you; write a runtime id yourself and auto-resolution is skipped, hitting exactly the instance you named. Absent, or a binding that resolves to `undefined` or to anything that is not a string, is the one LOUD failure this action has: the node rejects, so `onSuccessActions` are skipped and `onErrorActions` fire. An empty string is quiet instead — it matches no block and the action is handed up to the containing page. |
| `payload.methodName` | text | no | yes | the method's exact id from the target block's own sheet; labels are not ids. A binding here is dead config — the block's method list is searched for this exact stored string, so a templated name matches nothing and the step quietly does nothing; write the literal method id. Not free text — fetch a legal value with `get_app_builder_knowledge`. Matched as an exact, case-sensitive string against the ids the target block registers, so it must be the id and not the builder's label. Which ids are legal is not a property of this action: it depends on the block's componentType, on that block's own config (a ButtonGroup registers `toggleButton` only while its `content.type` is `toggle`, and nothing at all otherwise), and on the app type. Leaving it out is not a distinct case — it behaves exactly like a name the block does not have. |
| `payload.methodPayload` | object |  |  | The method's own parameters. Optional to this action and mandatory to plenty of methods — which is a fact about the method, not about this payload, so the Required column cannot show it and the target block's sheet is where it is written. Its keys are the method's; nothing here checks them, though a value that is not an object is refused. Values are resolved, so bindings work at any depth inside it. Leaving it out splits two ways: a method that reads its keys defensively runs on its own defaults, and a method that reads them straight off throws — which skips `onSuccessActions` and fires `onErrorActions`. Getting a key INSIDE it wrong is quieter than leaving it out: a key the method does not read is neither refused nor stripped, it is stored and handed over exactly as written, and the parameter the method did want reads as absent — so a Form `setFieldsValue` whose list key is misspelt returns without touching a field, and a StepperV2 `moveToStep` whose `stepId` is misspelt writes back the step it was already on. Both resolve as a success, so a mistyped parameter name looks identical to a call that worked. Copy every key from the target block's sheet rather than typing it. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlBlockMethod/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**a method that takes no parameters**

```json
{
  "actionType": "controlBlockMethod",
  "payload": { "blockId": "b_5KJ5B", "methodName": "submitForm" },
  "id": "act_fyMKl"
}
```

**a method with parameters, whose keys come from the target block’s sheet**

```json
{
  "actionType": "controlBlockMethod",
  "payload": {
    "blockId": "b_5VBTp",
    "methodName": "setFieldValue",
    "methodPayload": { "fieldId": "field3", "value": true }
  },
  "id": "act_t95sN"
}
```

**a methodPayload that is not flat — several fields in one call**

```json
{
  "actionType": "controlBlockMethod",
  "payload": {
    "blockId": "b_5VBTp",
    "methodName": "setFieldsValue",
    "methodPayload": {
      "fields": [
        { "fieldId": "field1", "value": "{{ b_table1['selectedRow']['name'] }}" },
        { "fieldId": "field2", "value": 42 }
      ]
    }
  },
  "id": "act_bulkSet"
}
```

**gating the follow-up properly — nested, not chained after**

```json
{
  "actionType": "controlBlockMethod",
  "payload": { "blockId": "b_form1", "methodName": "submitForm" },
  "onSuccessActions": [
    {
      "actionType": "controlBlockMethod",
      "payload": { "blockId": "b_stepper1", "methodName": "moveToNextStep" },
      "id": "act_next"
    }
  ],
  "id": "act_submit"
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
Whatever the method does. When the method returns a new block state it is written
back and the block's dependents are told, so every binding that reads that block
recomputes. A method that returns nothing writes no state, and a method that
returns the state it was handed unchanged still counts as a write — which is how
a "wrong parameter" often looks identical to a successful call.

The same methods are callable straight from an expression at the block's own
id — `{{ b_form1.submitForm() }}` — and that goes through this action. The
expression form is not awaited, so nothing after it can depend on the result;
use the action node for wiring and keep the expression form for scripts.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: DEPENDS.** This action can reject on some paths and not others, so an `onErrorActions` branch is live for some uses and dead config for others. Read the rest of this section before relying on either branch.

**It BLOCKS.** The node is awaited until the called method settles, so the next
chained action does not start early.

**Which failures reject and which resolve** — this is what decides whether an
`onErrorActions` branch on this node is live config or dead:

| what went wrong | the node |
|---|---|
| `blockId` absent, or a binding that resolves to nothing | REJECTS |
| `blockId` empty, or naming no block on this page | resolves — and hands the same action up to the page containing this one |
| the block is there but registers no method by that name | resolves; nothing ran |
| the method itself rejects — a Form `submitForm` over an invalid, disabled or read-only form | REJECTS |
| the method needs the block's live component and the block is not on screen (inside a closed Modal, say) | REJECTS |
| a method that reads `methodPayload` keys straight off an absent `methodPayload` | REJECTS |

**`onSuccessActions` fire after any resolution**, including every quiet row in
the table above. Success here means "the handler returned", not "the method did
something".
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.methodPayload`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.blockId`, `payload.methodName`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
`get_page_outlines` counts events by type and never shows a payload, so it
cannot confirm this action — `get_blocks` is the one that returns the stored
node.

Nothing else is evidence. The node reports success on every quiet failure, so an
`onSuccessActions` branch proves only that the handler returned.

Three things to check, in order: `blockId` is a block on this page;
`methodName` is in that block's own method list, for its componentType and its
current config; every `methodPayload` key is one that method reads.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A mis-wired node looks configured and runs green.** Most of the ways to get
this wrong end in the handler returning quietly, so the config reads as fine and
the step did nothing. Both ids have to be exactly right, and only `blockId` is
ever checked against the page.

**The two required keys read opposite ways.** `blockId` is resolved before the
lookup, so a binding works there. `methodName` is matched as the raw stored
string, so a binding there never matches anything. They sit next to each other in
the same payload and both are declared a plain string.

**The shortcut actions differ from this one in one way.** `submitForm`,
`controlModal` and `controlDrawer` run this exact path with the method id
filled in, but when their target id names nothing they swallow the miss where
this action hands the same action up to the containing page. Same payload
mistake, two different outcomes — so do not carry a conclusion from one of their
sheets across to this one.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.blockId` — Binding `blockId` to something that can be empty on the first run. A binding that resolves to nothing does not no-op here — it throws, so the node takes its error branch and any `onSuccessActions` never run.
- `payload.methodName` — Guessing the id from the builder label. "Move to next step" is `moveToNextStep`, and the previous-step id is `moveToPrevStep`, not `moveToPreviousStep`. Read the target block's sheet.
- `payload.methodPayload` — Omitting `methodPayload` on the assumption that a method missing its parameters quietly no-ops. Several read their keys straight off it and throw when it is absent, turning a forgotten parameter into a failed step.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Finding the method ids for a block.** There is no tool that answers "what can THIS block do". The route is two calls:
`get_page_outlines` for the block's componentType, then `get_app_builder_knowledge` for
that block's sheet, whose Methods table is the list. Read it every time — the
list is short, the ids are not guessable, and a wrong one is silent.

Two limits worth knowing before you rely on it. A block type with no sheet in
this corpus has no listed methods anywhere, and inventing one is worse than
asking.

And a sheet's Methods table is read off that block type in its DEFAULT
configuration, so a method the block only registers under some OTHER config can
be missing from the table with nothing to mark the absence — a ButtonGroup
registers `toggleButton` only while its `content.type` is `toggle`, and
registers nothing at all otherwise. So a missing method is not proof the block
does not have one: when the block's config gates its surface and the method you
expect is not listed, ask rather than concluding it is unavailable.

**Method ids people reach for most.** The full list for any block is in that block's own sheet. These are the ones wired
most often, and the shapes that trip people up.

| componentType | `methodName` | `methodPayload` |
|---|---|---|
| StepperV2 | `moveToNextStep`, `moveToPrevStep` | none |
| StepperV2 | `moveToStep` | `{ "stepId": "<step value>" }` — required; omitting it throws |
| Form | `submitForm`, `validateForm` | none |
| Form | `resetForm` | `{ "resetToDefault": boolean }` |
| Form | `setFieldValue` | `{ "fieldId": "<field key>", "value": … }` — required; omitting it throws |
| Form | `setFieldsValue` | `{ "fields": [{ "fieldId": …, "value": … }] }` |
| SingleSelect | `setValue` | `{ "value": "…" }` — required; omitting it throws |
| SingleSelect | `resetDropdown` | `{ "resetToDefault": boolean }` |

On a hand-built Form the `fieldId` values are opaque — `field1`, `field2`
and so on — and `list_form_fields` is what returns them, with each field's
label and type. Read that before writing any `fieldId`; `blocks/form.md` says
how the id is addressed on the other kinds of form, where it is a path rather
than a key.

The stepper block's componentType is `StepperV2`; plain `Stepper` cannot be created
and is hidden from the builder, so a page will not have one.

`submitForm` and `validateForm` look interchangeable and are not:
`submitForm` rejects on an invalid form, `validateForm` shows the errors and
resolves anyway. Only the first can gate anything.

**Calling a method on one row of a Repeatable.** Write the STATIC block id. When the event fires from inside a row and the target
is a block in that same row, it auto-resolves to that row's own instance, so you
never build a runtime id yourself. A row that has never been touched still has
state — it is filled in from the row template — so the method gets a real state
object rather than nothing.

Pass a runtime id explicitly and auto-resolution is skipped, hitting exactly the
instance you named. That is the only way to reach one specific row from an event
fired OUTSIDE the repeatable.

The case to avoid: a static id used from outside the repeatable, for a block that
only really exists per row. It is not refused and it does not throw — it lands on
the template's own state entry, which no rendered row is reading, so the config
looks right and the screen never changes.

**The three methods every block has, and where they vanish.** `exportBlock`, `scrollIntoView` and `copyBlock` are appended to every
block's method list, which is why they are in no single block's sheet and this is
their only home.

The list is appended on every app type except MOBILE, where it is empty — not
reduced, empty. All three disappear, so an action that works on a web app is
quietly dead on a mobile one. Check `appType` with `get_app_overview` first.

`scrollIntoView` is the only one that takes parameters:

| `methodPayload` key | value | default |
|---|---|---|
| `alignment` | `nearest`, `start`, `center` or `end` | `nearest` |
| `smooth` | boolean | `true` |

Both are optional, and when the target block is not on screen it resolves without
scrolling — so it counts as a success and the chain carries on.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/control-drawer.md`
- `actions/control-modal.md`
- `actions/submit-form.md`
- `ai-editing/action-nodes.md`
- `blocks/form.md`
- `blocks/repeatable.md`
<!-- /gen -->
