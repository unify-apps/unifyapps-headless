
---
title: 'Page events — declaring the custom signals a page emits upward and accepts from whoever holds it'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageEvents/ai/validate.ts
instead: concepts/pages/page-lifecycle.md, actions/emit-page-event.md, concepts/pages/page-parameters.md
---

# Page events — declaring the custom signals a page emits upward and accepts from whoever holds it

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page events.
- **What it is:** declaring the custom signals a page emits upward and accepts from whoever holds it.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `concepts/pages/page-lifecycle.md`, `actions/emit-page-event.md`, `concepts/pages/page-parameters.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
Two plain ORDERED ARRAYS on the page, `properties.events` and
`properties.inboundEvents`. Not a map — there is no id key, and a definition carries no `id` of
its own. `eventType` is the handle everything matches on, and it has to be unique within a list
because that is the only way anything tells two definitions apart.

**Reading them back gives you a converted shape, not the stored one.** Both
`get_page_outlines` (under `declares`) and the option tools for another page
(`get_module_options`, `get_template_component_options`) hand each entry back as
`{ eventType, label, hasPayload }`: the `payload` SCHEMA is replaced by a boolean and
`description` is dropped entirely. So a read-back tells you whether a signal carries data and
never what fields that data has — for the field names, read the parent side's own payload form, or
the stored entity.

`get_page_outlines` with `view: "settings"` also serves the complete stored `events` and
`inboundEvents` lists, including payload schemas and descriptions. Read those before replacing
either list. The `interactions` key there holds HANDLERS, a different type.

Creating one in the builder bumps `metadata._pageEventCounter`, which is what numbers the next
`New Event <n>` label. Never write that counter.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**Declaring the signals.** `create_modules` accepts both lists when a module is
created. For an existing page or module, use `update_page_contracts` with `set.events` and/or
`set.inboundEvents`. Each supplied list is a COMPLETE replacement: omit a list to preserve it and
pass `[]` to clear it. An entry is `{ eventType, label?, description?, hasPayload?, payload? }`.
`label` defaults to `eventType`; `hasPayload: true` stores `payload: {}`. Supply a JSON
Schema in `payload` when the parent needs a form for the payload. An `eventType` repeated inside
one list is refused.

This tool changes declarations only. It does not create handlers in `interactions` or wire a
parent block. Read the current page outline before replacing a list, because old handlers and host
wiring are not renamed or removed for you.

**Reading them.** `get_page_outlines` for the page you are editing; `get_module_options` or
`get_template_component_options` for a page you are about to embed. On a MODULE or
TEMPLATE_COMPONENT page `declares` is always present even when every list is empty, so "declares
nothing" and "not read" do not look alike.

**Firing an outbound one.** An action on the page emits it — see `actions/emit-page-event.md`.
The block that shows the page listens for it: a Module or TemplateComponent block, or a Modal,
Drawer or ContextualDialog in its page form (not in a mobile app, where a Modal or Drawer never
loads its page). Wire it with `update_event_actions`, a block target and the event's
`eventType`. `get_interaction_options` lists these on that block, tagged `embedded_page`.

**Firing an inbound one.** The PARENT does it, by calling the host block's `emitInboundEvent`
method through a control-block-method action. The only values that method accepts are the child
page's own `inboundEvents` keys, and only one whose `hasPayload` is true takes an
`eventPayload` beside it.

**Wiring an action to a signal, and where the tools stop.** `update_event_actions` with a page
target writes handlers into `interactions.events` and nowhere else. A maker's own Events panel
offers six triggers for that same list — `onPageLoad`, `onPageFocus`, `onPageBack`,
`onReceiveMQTTEvent`, `onWalkthroughPreStart`, `onWalkthroughPreEnd` — plus every custom
definition on this page, inbound and outbound. **The verb accepts the six triggers and this page's
own declared INBOUND eventTypes** and refuses every other name, suggesting the nearest match. A
handler for an inbound event is stored in `interactions.inboundEvents`, apart from the triggers,
exactly as the builder stores it. `get_interaction_options` with a page target returns the six
triggers and a count of the handlers already stored per trigger; it does not list this page's custom
definitions, which `get_page_outlines` reads under `declares`.

`onPageBack` is the device back press, Android hardware back today and nothing at all on web.
Handling it means the page OWNS back: the press is swallowed and the stack only moves if one of
the handler's own actions navigates. Leave it off a page that should just pop.

So two things a maker can do here have no verb: a handler in `interactions.events` on a custom
OUTBOUND `p_evt_…` key, and anything in `interactions.keyboardShortcuts`. Name the boundary and
stop rather than hand-writing the keys.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageEvents/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `events` | list |  |  | The signals this page EMITS upward, to whoever is holding it. A page fires one with the emit-page-event action; the host — a Module block, a TemplateComponent block, a Drawer, a contextual dialog — receives it as an event on ITSELF and matches it by `eventType`, so this list is exactly the set of triggers that host can wire an action to. Declaring one changes nothing on this page: it costs a listener on the other side before anything happens. |
| `events[].description` | text |  |  | Prose about the signal. The builder has no field for it and the read-back drops it, so it survives only in the stored JSON — treat it as a comment for whoever opens the entity, not as anything a maker or a reader will see. |
| `events[].eventType` | text | no | yes | A binding here is dead config — the runtime matches this by string equality against the stored list, so an expression here would be compared as its own literal text and match nothing. The stable signal key, and the ONLY thing anything matches on. The builder mints it as `p_evt_` plus a random suffix; `create_modules` writes whatever you pass, so a module built through the verb can hold a readable key like `reset`. Both work. What matters is that the key an emitter sends and the key a listener stores are the same string — renaming the `label` never changes it, which is why a rename is safe. |
| `events[].label` | text |  | yes | The human name, auto-numbered `New Event <n>` in the builder. It is mostly display — except on one path: a notification CTA names a page event by its LABEL, so two definitions sharing a label make that CTA ambiguous and renaming one breaks it while every handler stays wired. `create_modules` fills it with the `eventType` when you omit it, so a definition is never stored without one. |
| `events[].payload` | object |  |  | A JSON SCHEMA describing the data the signal carries — `{ "type": "object", "properties": { … } }` — not an example payload and not the data itself. Its PRESENCE is what everything downstream reads: an event with any `payload` at all, even `{}`, is reported as carrying data and is the only kind that accepts an `eventPayload` beside it when a parent fires it. Leave it out and the signal is a bare ping. |
| `inboundEvents` | list |  |  | The signals this page will ACCEPT from whoever is holding it, and a hard allowlist: the dispatcher looks the incoming key up in this list and returns silently when it is not there. It is also the whole legal value set for the host block's `emitInboundEvent` method, so nothing outside it can even be selected upstream. Only MODULE, TEMPLATE_COMPONENT and PAGE pages listen at all — the same declaration on a WALKTHROUGH, FORM or FIELD page is stored and never delivered. |
| `inboundEvents[]` | object |  |  | Each entry takes exactly the keys of `events[]`, with the same rules and the same mistakes to avoid. Read the rows under that path and write them here. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Only `payload` is converted, and it is converted twice for two different
audiences.

| what is stored | what it becomes |
|---|---|
| a `payload` schema, anything at all including `{}` | `hasPayload: true` on every read-back |
| no `payload` key | `hasPayload: false`, and the parent's fire-this-event form offers no payload field |
| the `payload` schema on an INBOUND event | the fields of the `eventPayload` sub-form a parent fills in when it fires that event at this page |
| `hasPayload: true` passed to `create_modules` | the stored value `payload: {}` — a schema with no fields |

`eventType`, `label` and `description` are read exactly as stored.

**The data that travels at run time is converted on one path and not the other.** A signal arriving
from a parent hands its payload to the handler's action untouched, keyed by the definition's
`eventType`. A signal fired by a notification CTA arrives as a STRING, is JSON-parsed, falls back
to `{}` when it is missing or unparseable, and is keyed by the definition's `label` instead. Same
feature, opposite key, and only one side parses.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
**Declaring an outbound event mostly changes something on the OTHER side.** It
appears as a new trigger on whatever block embeds the page — a Module block, a TemplateComponent
block, a Drawer, a contextual dialog — so the person wiring that block gains something to attach an
action to. Until an action on this page emits it and the host wires it, nothing happens. The one
exception is on this page: a notification CTA can fire a definition by its label, and a handler in
`interactions.events` keyed on that definition's `eventType` runs here.

**Declaring an inbound event opens a door.** It becomes a legal value of the host block's
`emitInboundEvent` method, and it joins the allowlist the dispatcher checks. Both halves are
needed: the parent can now name the signal, and the page will now accept it — but nothing runs
until a handler exists in `interactions.inboundEvents`: write it with `update_event_actions`, a page
target and the inbound `eventType` as the event.

**Only three kinds of page listen at all.** MODULE, TEMPLATE_COMPONENT and PAGE. On a WALKTHROUGH,
FORM or FIELD page an `inboundEvents` declaration is stored and read back exactly like any other,
and is never delivered.

**Removing a definition leaves everything pointing at it exactly where it was.** A handler keyed on
that `eventType` stays in `interactions` and simply never fires again; a host block wired to it
keeps its wiring and receives nothing. Nobody is told, on either side.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
No key here points at another entity, so there is no id to fetch first.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**Both lists, as they sit on a module page**

```
"events": [
  {
    "eventType": "p_evt_7Kq2xa",
    "label": "Order saved",
    "payload": {
      "type": "object",
      "properties": { "orderId": { "type": "string" } }
    }
  }
],
"inboundEvents": [
  { "eventType": "p_evt_Bd41mn", "label": "Reset form" }
]
```

**Declaring the whole contract at create time**

```
create_modules({
  modules: [{
    name: "Order editor",
    inputs:  [{ name: "orderId", type: "string", required: true }],
    outputs: [{ name: "status",  type: "string" }],
    events:        [{ eventType: "orderSaved", label: "Order saved", hasPayload: true }],
    inboundEvents: [{ eventType: "reset",      label: "Reset form" }]
  }]
})
```

**The read-back is a DIFFERENT shape — the payload schema is gone, replaced by a flag**

```
"declares": {
  "events":        [{ "eventType": "p_evt_7Kq2xa", "label": "Order saved", "hasPayload": true }],
  "inboundEvents": [{ "eventType": "p_evt_Bd41mn", "label": "Reset form", "hasPayload": false }]
}
```

**A HANDLER, for contrast — a different type under a different key**

```
"interactions": {
  "events": [
    {
      "id": "evt_pL0ad1",
      "eventType": "onPageLoad",
      "action": { "id": "act_pL0ad1", "actionType": "controlBlockMethod", "payload": { … } }
    }
  ]
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**The word "events" names two different things on a page, and mixing them up is silent.**
`properties.events` / `properties.inboundEvents` are DEFINITIONS — a label on a signal.
`properties.interactions.{events, keyboardShortcuts, inboundEvents}` are HANDLERS — "when this
happens, run this action". Two ways to tell an element apart, and either one settles it:

1. **The path.** Nested under `interactions`? A handler. At the page's top level? A definition.
2. **The element.** Has an `evt_…` `id` and an `action`? A handler. Has a `label` and no
   `action`? A definition.

**`eventType` does NOT tell them apart.** A `p_evt_…` key appears on both sides — as a
definition's own key, and as the trigger of a handler that listens for it. Judge by path or by
element shape, never by the string. Every handler's `action` is an ordinary action node; see
`ai-editing/action-nodes.md` for its anatomy and the per-action sheets for each payload.

**Any page can hold definitions, not only a module.** They are most useful on a MODULE or
TEMPLATE_COMPONENT page, where they are the signal half of the contract an embedder binds to, but
an ordinary PAGE can hold them too — as its custom-signal registry for notification CTAs, and as
the inbound allowlist for anything hosting it.

**An inbound signal the page has not declared is dropped in silence.** The dispatcher looks the
incoming key up in `inboundEvents` and returns when it is not found: no error, no warning, no
console line, and the parent's call reports success. A key that is one character off behaves
exactly like a page that is not listening.

**The inbound list at run time can be longer than the one in the JSON.** An app with the Ozonetel
integration enabled has that integration's callback events appended in memory, deduped by key. So a
handler wired to a key that appears nowhere in `inboundEvents` is not necessarily broken, and the
stored list is not the complete answer to "what can this page receive".

**A notification CTA finds a page event by its LABEL.** That is the one path where an outbound
definition triggers a handler on the SAME page rather than on a host. It means two definitions
sharing a label make the CTA ambiguous, and renaming a label breaks the CTA while every handler
keyed on the unchanged `eventType` stays wired and looks fine.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `events` — Expecting a declaration here to make the signal fire. This is a contract, not a trigger. Nothing emits until an action on this page emits it — see `actions/emit-page-event.md`.
- `events[].eventType` — Putting a lifecycle name here. `onPageLoad`, `onPageFocus`, `onKeyboardShortcut` are HANDLER trigger names, and a definition holding one declares a custom signal that happens to be spelled like a lifecycle event — it will never fire, because nothing emits a page definition by that name.
- `events[].eventType` — Inventing an inbound key on the emitting side. A parent may only pass an `eventType` the child page already declares in `inboundEvents`; the runtime looks the incoming key up in that list and returns silently when it is absent. Read the legal set from `get_module_options` or `get_template_component_options` — never guess it.
- `events[].payload` — Writing a sample value here instead of a schema. `{ "orderId": "12345" }` is stored happily and then handed to the payload sub-form as if it were a schema, so the form built from it describes nothing a caller can fill. Write the schema shape.
- `inboundEvents` — Reading this list as the complete set of signals the page can receive at run time. An app with the Ozonetel integration turned on has extra inbound events appended in memory, deduped by key, that appear nowhere in the page JSON — so a handler can legitimately be wired to a key this list does not contain.
- `Page events` — Writing a handler into `events`, or a definition into `interactions.events`. They are different types under different keys, and the wrong shape in the wrong slot is stored happily and is completely dead — no error at write time and nothing at run time.
- `Page events` — Hand-writing `evt_`/`act_` ids or `metadata._pageEventCounter`. The event tool mints handler ids and the builder bumps the counter; a hand-written counter makes the next generated label collide with an existing one.
- `Page events` — Expecting `update_event_actions` to wire `onSubmit` or `onClick` on a page. Those are BLOCK events. A page accepts only the six page triggers above, and everything else is refused by name.
- `Page events` — Wiring `onPageBack` and leaving `navigateBack` out of its chain on a page the person should be able to leave. The Android back button then does nothing there.
- `Page events` — Wiring `onPageBack` on a module. The module builder does not offer it; put it on the page that holds the module.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**These two lists are half of a contract, not a feature on their own.** The other
half is `inputSchema` / `outputSchema` / `output` — values in and values out, where these are
signals in and signals out. `concepts/modules.md` carries the whole contract and how a parent
Module block binds to it; `concepts/pages/page-parameters.md` carries the value half for an
ordinary page.

**What a handler's action can read.** An inbound handler's action runs with the arriving payload
available under the definition's own `eventType`, alongside the definition's `label` as a name.
A notification-CTA handler's action gets the same pair under the definition's LABEL instead. If you
are composing an expression over the payload, check which of the two paths fired it first — the key
is different and nothing reports a miss.

**Checking your work.** Read the page back with `get_page_outlines` and look at `declares`.
Remember it is lossy: `hasPayload` tells you a schema exists and not what is in it, and
`description` is not returned at all, so a read-back that looks thinner than what you wrote is
the read-back's shape rather than a lost write.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `actions/emit-page-event.md`
- `ai-editing/action-nodes.md`
- `blocks/module.md`
- `blocks/template-component.md`
- `concepts/modules.md`
- `concepts/pages/page-lifecycle.md`
- `concepts/pages/page-parameters.md`
- `concepts/pages/page-settings.md`
- `concepts/template-components.md`
<!-- /gen -->
