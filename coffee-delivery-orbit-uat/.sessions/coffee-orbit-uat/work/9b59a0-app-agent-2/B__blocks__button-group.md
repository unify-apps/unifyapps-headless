
---
title: 'ButtonGroup — show a set of related buttons as a row, a dropdown menu, or a segmented toggle'
type: reference
surface: block
generatedFrom: packages/blocks/src/ButtonGroup/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md, ai-editing/condition-objects.md
instead: Button, Menu, SingleSelect
---

# ButtonGroup — show a set of related buttons as a row, a dropdown menu, or a segmented toggle

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `ButtonGroup` — builder label "Button Group", category Button.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Button` — one button. Reach for a Button when there is a single action; a Button Group is for a set that belongs together and shares a colour, size and variant.
  - `Menu` — a flat list of clickable rows in a panel. A `dropdown` Button Group looks similar but is a trigger plus a short action menu with no groups, no captions and no per-row confirmation.
  - `SingleSelect` — a dropdown that holds a chosen value as FORM input, submitted with the form. A toggle Button Group remembers a selection too, but it is not a form control and nothing collects it.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**One block, three shapes, and the shape is `content.type`.** `create_block`
with `componentType: "ButtonGroup"` gives you a MANUAL, `default` group with three
example buttons — "Button 1", "Button 2", "Button 3", ids `button1`/`button2`/
`button3` — coloured `brand`, size `md`, variant `solid`, width `w-fit`. So the
first edit is replacing `content.options.data`, not adding to it.

Set `content.type` to `toggle` for a segmented control that remembers a choice, or
to `dropdown` for a single trigger button that opens a menu — and for a dropdown
also set `content.text`, which is the only place the trigger's own words come from.

**Then decide the mode, because it changes what the option keys MEAN.**
`content.mode: "manual"` hand-writes each button as an object in
`content.options.data`. `content.mode: "mapped"` binds `content.options.data` to
records and makes `content.options.id` and `content.options.label` FIELD NAMES read
off each row. Mapped mode also gives up per-button event targeting, so choose
manual whenever the buttons are a known, short list.

A Button Group takes no child blocks. Its buttons are config, and the only slots it
ever has are the per-button tooltip slots it mints for itself — ask
`get_slot_options` rather than naming one.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/ButtonGroup/ai/validate.ts -->
The options this block supports under `content` and `appearance` that have a
rule written for them. A key not listed here is undescribed rather than
disallowed. Breaking a rule that IS listed refuses the write whole — nothing
lands.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `content.options.data[].permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — the same shape as `block.permissions`, checked separately, and scoped to this ONE button. Fetch with `get_permission_group_options`. Wrong value: the button disappears for everyone in the deployed app, and if it was the last one the whole group disappears with it. Nothing is reported, and the builder and preview always show it.
- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.initialSelectedItemId` | text +conditional |  |  | Toggle groups only: which segment is on when the page loads, by an option `id`. It is read only in MANUAL mode — a mapped toggle group reads `content.initialSelectedItemIdForMapped` instead, and the two are not interchangeable, so a value in the wrong one of the pair is stored and never applied. An id matching no option selects nothing and is not reported. It also accepts a conditional value object. |
| `content.initialSelectedItemIdForMapped` | text +conditional |  |  | The mapped-mode twin of `content.initialSelectedItemId`, and read only while `content.mode` is `mapped`. The value has to be an id out of the DATA — the value the row's `options.id` field holds — not the field name. |
| `content.mode` | enum-closed: manual, mapped |  |  | Where the buttons come from. `manual` is a hand-written list in `content.options.data`, and is what a new Button Group is seeded as. `mapped` binds `content.options.data` to records and turns `content.options.id` and `content.options.label` into FIELD NAMES read off each row. The mode also decides which key holds a toggle group's starting selection, and whether per-button event wiring works at all — see the notes on `content.initialSelectedItemId` and on the block. |
| `content.options.data` | any when `undefined` is `mapped` |  |  | Where the buttons come from, and it means two different things by mode. In MANUAL mode it is the array of option objects. In MAPPED mode it is a `{{ }}` binding to the records, one button per row. Either way the list lives under `options.data` rather than at `options` itself. `mapped`: Mapped mode: `{ "data": <binding to the records>, "id": "<field name>", "label": "<field name>" }`. `id` and `label` are FIELD NAMES resolved against each row — write the field whose value you want, either as a plain string or as `{ "path": "<field>" }` — so typing the words you want on the buttons produces a group where every button reads that field, finds nothing, and renders blank. `id` is the gate for the whole block: with no `options.id` nothing is mapped and the group renders NOTHING, whatever the data holds. |
| `content.options.data` | list when `content.mode` is `manual` |  |  | Manual mode: the buttons, as `{ "data": [ … ] }` — the list is nested under `data`, not stored directly at `options`. An empty list, or one whose every entry is removed by its own `permissions` or `visibility`, renders the block as NOTHING at all rather than as an empty row. |
| `content.options.data[].__id` | text |  |  | An anchor the builder puts on each seeded button to keep track of it across edits. It is minted fresh per block so two groups never share one. Carry it through untouched when you rewrite an option, and do not invent one for a button you are adding. |
| `content.options.data[].addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on, attached to ONE button. Setting its `type` to `slot` mints a slot on the GROUP — buttons are config rather than blocks, so the group owns the slot on their behalf. A tooltip on this one button. It is the shared add-on shape, and its slot form is unusual here: the slot is minted on the GROUP block and keyed to this option, because a button is not a block of its own. Read the slot back with `get_slot_options` rather than naming it yourself. |
| `content.options.data[].appearance.disabled` | boolean |  |  | Greys this one button out and stops it acting. A plain boolean — write `true` or `false`. To disable by rule, bind it to a `{{ }}` expression that resolves to a boolean rather than writing a condition object. |
| `content.options.data[].appearance.endDecorator` | icon name |  |  | The same, drawn after the label on this one button. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options.data[].appearance.loading` | boolean |  |  | Puts a spinner on this one button and stops it acting while it is on. A plain boolean, the same as `disabled`; bind it to an expression to follow a data source that is still loading. |
| `content.options.data[].appearance.startDecorator` | icon name |  |  | An icon before the label on THIS button. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action. An unknown id a `{{ }}` binding resolves to renders no icon and nothing is reported. This is a plain string here, unlike the group-level `appearance.startDecorator`, which also takes a conditional value object. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options.data[].appearance.variant` | any |  |  | Overrides the group-wide `appearance.variant` for this one button. Same values as the group key, and the same reason nothing refuses them: a theme can add its own. |
| `content.options.data[].id` | text |  | yes | the option has no identity without it — nothing can report what was clicked and no event can be aimed at it. This button's identity, and what `{{ b_<id>['selectedOption']['id'] }}` reports after a click. It is also the target a per-button event action is aimed at, and the `buttonId` the `toggleButton` method takes. Keep it stable and unique within the group; the seeded ones are `button1`, `button2`, `button3`. |
| `content.options.data[].label` | text |  |  | The words on the button, and what `{{ b_<id>['selectedOption']['label'] }}` reports after a USER clicks it. Note that the `toggleButton` method fills that same key with the button's id instead, so a selection made programmatically reports an id where a click reports the label. |
| `content.options.data[].permissions` | object |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see THIS button in the running app. A button the signed-in user cannot access is removed from the row rather than greyed out, and removing every button leaves the whole group rendering nothing. |
| `content.options.data[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — a condition object, hiding this ONE button rather than the block. It SHOWS the button when the condition is true. Hides this one button. It is a condition object, exactly like `block.visibility`, not a raw `{{ }}` boolean — and a hidden button is removed from the row, so hiding every button leaves the group rendering nothing at all. |
| `content.options.id` | any | no |  | A binding here is dead config — the mapped branch takes the accessor off `blockState.content.options`, the STORED config, so an expression here is used as a field NAME and matches nothing on any row. Mapped mode only: the FIELD NAME on each row to use as that button's id. Write the field, as a plain string or as `{ "path": "<field>" }` — not the words you want shown. This key is the gate for the whole block: without it nothing is mapped and the group renders NOTHING, whatever the data holds. |
| `content.options.label` | any | no |  | A binding here is dead config — read off the stored config exactly as `options.id` is, so an expression here names no field on any row and every button draws blank. Mapped mode only: the FIELD NAME on each row to use as that button's words. Same two forms as `options.id`. Missing, every button is drawn with no label rather than falling back to the id. |
| `content.text` | text |  |  | The words on the button that opens the menu. Read only while `content.type` is `dropdown`; the other two types draw one button per option and ignore it. Absent on a dropdown leaves the trigger with no text — and because an unrecognised `content.type` also falls through to the dropdown, a group that has lost its type shows a single blank button instead of its options. |
| `content.type` | enum-closed: default, dropdown, toggle |  |  | Which shape the group takes. `default` is a plain row of buttons. `toggle` is a segmented control that remembers which segment is on. `dropdown` is a single button that opens a menu, and it is the only one that reads `content.text`. The reader tests for `default` and then for `toggle`, and sends EVERYTHING else — including an absent or misspelled value — to the DROPDOWN, which with no `content.text` renders a button with no label on it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | any |  |  | The colour of every button in the group. The built-ins are `brand`, `neutral`, `danger` and `success` — note `danger`, not `error` — and `brand` is the seeded value. A themed app can add its own, so a value outside the four is not necessarily wrong: nothing refuses it, and on an app whose theme does not define it the buttons fall back to the shared component default. |
| `appearance.customStyles` | any |  |  | Style keys put on the toggle group as its own inline style. Only a `toggle` group whose `appearance.variant` is not `outline` reads it — the `default` and `dropdown` types, and an outline toggle, ignore it completely. Top-level keys style the group container; a nested `activeButton` object styles the selected segment and `inactiveButton` the rest. WHERE to write it depends on the app. On a WEB app write it here: nothing fills this key in for a Button Group, so a value here is one somebody wrote and nothing overwrites it, and `additional.customCSS` on web is real CSS text that goes to the page stylesheet instead of here. On a MOBILE app do not write it here — write the same object as a JSON string at `additional.customCSS` at the block root, because a mobile save regenerates this key from that string every time and deletes it when the string is empty. |
| `appearance.endDecorator` | icon name +conditional |  |  | An icon after the DROPDOWN trigger's text — normally the chevron. Read only while `content.type` is `dropdown`. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.popup` | object |  |  | How the DROPDOWN's menu panel is sized, as `{ "styles": { … } }` — a nested styles object, not style keys directly. It takes width, minWidth, maxWidth, height, minHeight and maxHeight plus overflow, and it is read only while `content.type` is `dropdown`. This sizes the open MENU; `appearance.styles` sizes the trigger. |
| `appearance.size` | any |  |  | How big every button is. The built-ins are `xs`, `sm`, `md` and `lg` — there is no `xl` here, unlike the icon-only button — and `md` is the seeded value. Theme-extensible, so nothing refuses a value outside the four. |
| `appearance.startDecorator` | icon name +conditional |  |  | An icon on the DROPDOWN's trigger button, before its text. Read only while `content.type` is `dropdown` — on a default or toggle group it is stored and does nothing, and the per-button `appearance.startDecorator` inside each option is what those types use instead. It also takes a conditional value object, unlike the per-button one. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object, handed to the shared style processor whole. This block's own style panel offers width with a min and max, height with a min and max, and flex layout. Read a key's legal values with `get_style_options`. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. How big the group is and how it sits in its row — sizing only. There is no colour, border or corner-radius surface here: those come from `appearance.color` and `appearance.variant`, so a background written into this object has nothing to set. A new group is seeded `width: "w-fit"`, which is why it hugs its buttons rather than filling the row. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | any |  |  | How the buttons are drawn. The built-ins are `solid`, `outline`, `soft` and `ghost`, and `solid` is the seeded value; a theme can add more, so nothing refuses. One branch does not honour the full set: a `toggle` group renders `outline` as outline and EVERYTHING else as solid, so `soft` or `ghost` on a toggle group draws a plain solid segmented control. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility for the whole group lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. The `visibility` on a single option hides that button only, and a raw `{{ }}` boolean string is not a condition object in either place.
- A Button Group with nothing to show renders NOTHING — not an empty row. That covers an empty option list, a mapped group with no `content.options.id`, a mapped binding that has not resolved, and a list whose every button was removed by its own `permissions` or `visibility`.
- Per-button event wiring works in MANUAL mode only. A click emits `onClick` carrying the clicked option's id as its target, so an action can be aimed at one button — but in MAPPED mode the target is omitted entirely and the block offers no target ids at all, so every wired action responds to every button. Read which option was clicked from `{{ b_<id>['selectedOption']['id'] }}` instead. See `concepts/event-target-ids.md`.
- `toggleButton` is the only method this block has, and it exists ONLY while `content.type` is `toggle` — on a `default` or `dropdown` group the block offers no methods of its own at all. It also does nothing when handed the id that is already selected, so it selects rather than toggles.
- Every click writes the selection, in all three types. A plain row of action buttons still reports `{{ b_<id>['selectedOption'] }}` after a click, which is often the easiest way to tell which button was pressed — it is not a toggle-only feature.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** none. You cannot place a block inside this one.
- **Notes:** A Button Group holds no child blocks — its buttons are config, not blocks, so there is no `insertPos` that puts anything inside one. It does own slots, but it mints them for itself: setting an option's `addOns.tooltip.type` to `slot` creates a tooltip slot on the GROUP, keyed to that option, because a button has no block of its own to hang one off. Set the add-on and read the slot back with `get_slot_options` rather than naming or creating it yourself.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | any button in the group is clicked, in all three types. In MANUAL mode it carries the clicked option's `id` as its target, and only a target fires: wire it once per option with `targetId` set to that option's `id` (an `onClick` with no `targetId` is refused). In MAPPED mode it carries NO target — the block offers no target ids at all — so every action wired to this event runs for every button. Either way the clicked option is readable from `{{ b_<id>['selectedOption'] }}`, which is the reliable way to tell them apart on a mapped group. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `toggleButton` | Toggle Button | `{ buttonId: string }` | Selects one segment of a TOGGLE group by its option id. It exists only while `content.type` is `toggle` — a default or dropdown group offers no methods of its own. It selects rather than toggles: handed the id that is already selected it does nothing, so it cannot be used to switch a segment off. In manual mode an id matching no option is ignored and the selection is left alone; in MAPPED mode there is no such check, so any string becomes the selection. It also does NOT fire `onClick`, and it fills `selectedOption.label` with the buttonId rather than the option's label. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['item'] }}` | string | Declared and never written — nothing sets it on click and the initial state does not seed it, so an expression reading it gets nothing. A mapped group ALSO offers `{{ b_<id>['context']['item'] }}` in the binding picker, shaped like one of your records, and that one is empty too: this block provides no per-row runtime context, because its buttons are config rather than blocks. So there is no way to read the row behind a button — not from the group, and not from a per-button tooltip block either. Bind `selectedOption` after a click instead. |
| `{{ b_<id>['selectedOptionId'] }}` | string | The clicked option's id, and the SECOND of the two selection keys — `selectedOption.id` holds the same value. Both are written on every click, so either works; prefer `selectedOption` on anything new. |
| `{{ b_<id>['selectedOption'] }}` | object | The clicked option, as `{ id, label }`, written on every click in all three types — a plain row of action buttons reports it too, not just a toggle. It is empty until the first click. One catch: after a `toggleButton` call, `label` holds the button's ID rather than its label, because the method has no access to the option list in mapped mode and does not look it up in manual either. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
The selection is the whole readable surface, and it is live in every type — a plain
row of action buttons reports what was clicked exactly as a toggle does.

`{{ b_<id>['selectedOption'] }}`        `{ id, label }` — the one to bind
`{{ b_<id>['selectedOption']['id'] }}`  the clicked option's `id`
`{{ b_<id>['selectedOptionId'] }}`      the same id, under the second key

All of them are empty until the first click; there is no "nothing selected yet"
value to test against other than absence. A toggle group's STARTING segment comes
from `content.initialSelectedItemId` (or its mapped twin) and is applied to the
rendered control rather than written into this state, so a toggle group reports
nothing here until someone actually presses a segment.

`isOpen` tracks whether a DROPDOWN's menu is showing. It is written by the block
and is not in the declared table.

Everything else on this block's state mirrors its STORED config, as written rather
than as rendered — so in mapped mode `{{ b_<id>['content']['options']['data'] }}`
hands back the binding TEXT, not the rows.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "ButtonGroup",
  "content": {
    "mode": "manual",
    "type": "default",
    "options": {
      "data": [
        {
          "__id": "item_<minted>",
          "label": "Button 1",
          "id": "button1"
        },
        {
          "__id": "item_<minted>",
          "label": "Button 2",
          "id": "button2"
        },
        {
          "__id": "item_<minted>",
          "label": "Button 3",
          "id": "button3"
        }
      ]
    }
  },
  "appearance": {
    "color": "brand",
    "size": "md",
    "variant": "solid",
    "styles": {
      "width": "w-fit"
    },
    "popup": {
      "styles": {
        "overflow": {
          "y": "overflow-y-auto"
        },
        "maxHeight": "max-h-[400px]"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Anything that is not `default` or `toggle` renders a DROPDOWN.** There is no
guard on `content.type`: the reader checks those two and falls through to the
dropdown for everything else, including an absent key. A group that loses its type
therefore stops showing its buttons and shows one trigger button instead — labelled
from `content.text`, which a group that never was a dropdown does not have, so it
reads as a single blank button.

**In mapped mode the option keys are field names, not text.**
`content.options.id` and `content.options.label` are resolved against each row, so
typing the words you want on the buttons gives you a group with the right number of
buttons and no labels on any of them. And `options.id` gates everything: with no
`id` the block maps nothing and renders NOTHING at all, whatever the data holds.

**Per-button actions only work on a hand-built group.** A click emits `onClick`
carrying the clicked option's id as its target in MANUAL mode, so each action is wired
per option, with `targetId` set to the option's `id`; one with no `targetId` is refused. In MAPPED mode no target is carried and the block
offers no target ids, so every action wired to the event runs for every button.
On a mapped group, wire ONE action and branch inside it on
`{{ b_<id>['selectedOption']['id'] }}`.

**`toggleButton` is not a toggle.** Handed the id that is already selected it
returns the state untouched, so it cannot switch a segment off — it only ever
selects. It also skips the exists-check entirely in mapped mode, so a wrong id
becomes the selection there while being ignored in manual mode. And it does not fire
`onClick`, so anything that should follow a programmatic selection has to run from
the same automation.

**A toggle group has two looks, not four.** `appearance.variant` is passed through
as `outline` or, for every other value, `solid` — so setting `ghost` on a toggle
group is stored, refused by nothing, and draws a solid control.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.initialSelectedItemId` — Setting `content.initialSelectedItemId` on a MAPPED toggle group. The mapped branch reads `content.initialSelectedItemIdForMapped` instead, so the value is stored, never applied, and nothing is reported.
- `content.options.id` — Writing display text into `content.options.label`, or an id into `content.options.id`. Both are field names read off each row; literal text there resolves to nothing and every button renders blank — and with no `options.id` at all the block renders nothing whatsoever.
- `content.type` — Leaving `content.type` out, or misspelling it. Anything that is not `default` or `toggle` renders the DROPDOWN — one button, labelled from `content.text`, which a group that never had a `text` shows blank.
- `appearance.startDecorator` — Setting `appearance.startDecorator` to put icons on the buttons of a default or toggle group. Only the dropdown trigger reads it — the per-button icon is `content.options.data[].appearance.startDecorator`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Which key starts a toggle group off.** There are two keys for the one idea and the mode picks which is read:

`content.initialSelectedItemId`           read while `content.mode` is `manual`
`content.initialSelectedItemIdForMapped`  read while `content.mode` is `mapped`

They are not interchangeable and neither is a fallback for the other, so a value in
the wrong one of the pair is stored, never applied, and reported by nothing. Both
take an option `id` — in mapped mode that means a value out of the DATA, not the
field name written into `content.options.id` — and both accept a conditional value
object.

An id matching no option starts the group with nothing selected, which looks the
same as not setting the key at all.

**Icons on the buttons.** There are two decorator surfaces on this block and they serve different types.

`appearance.startDecorator` and `appearance.endDecorator` are read ONLY by the
`dropdown` type, where they decorate the single trigger button. On a `default` or
`toggle` group they are stored and do nothing.

The per-button icons live inside each option, at
`content.options.data[].appearance.startDecorator` and `.endDecorator`, and they are
plain icon-id strings — the group-level pair also takes a conditional value object,
the per-button one does not.

Resolve every id with `get_icon_options`, searching for the OBJECT the glyph
depicts rather than the action, and write the id back verbatim. An unknown id draws
no icon and reports nothing.

There is no per-button icon surface in MAPPED mode at all: a mapped option is built
from `id` and `label` alone, so a mapped group cannot give its buttons different
icons.

**Sizing the dropdown menu.** `appearance.styles` sizes the trigger. `appearance.popup.styles` sizes the MENU
that opens — a nested object, so it is `appearance.popup.styles.width` rather than
style keys directly under `popup`.

The popup takes width, minWidth, maxWidth, height, minHeight, maxHeight and
overflow. Both are read only on a `dropdown` group.

The trigger's own style surface is deliberately small: padding, margin and width
only. Colour, border and radius come from `appearance.color` and
`appearance.variant`, so reaching for a background in `appearance.styles` finds
nothing to set.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/event-target-ids.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
