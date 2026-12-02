
---
title: 'Card — frame content in a bordered, collapsible panel'
type: reference
surface: block
generatedFrom: packages/blocks/src/Card/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: Stack, Modal, Drawer
---

# Card — frame content in a bordered, collapsible panel

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Card` — builder label "Card", category Rich.
- **Kind:** composite.
- **Not to be confused with:**
  - `Stack` — the same job without framing — no border, background or shadow, and an ordered child list instead of named slots. If you are stripping a Card back to nothing, you want a Stack.
  - `Modal` — a framed panel that sits above the page and takes focus. A Card is part of the page flow.
  - `Drawer` — a framed panel that slides in from an edge. Also above the flow, unlike a Card.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** Create it name-only — `create_block` with
`componentType: "Card"` and no props or children — and the scaffold arrives with
it: a header Stack already holding a "Card Title" Typography, and an empty body
Stack. Set props afterwards with `update_blocks`.

A Card dropped in as a `children[]` subtree node instead gets registry defaults
and NO scaffold, so it comes bare. Create it on its own if you want the scaffold.

Content goes INTO a slot, never into the Card itself, and each slot holds exactly
one block. The scaffold already fills `header` and `body` with a Stack, so put
content inside those Stacks — the Children section names them. `footer` starts
empty: place one block there with `placement.insertPos: "footer"`, a Stack when it
needs several things. A placement with no `insertPos` is refused, because a Card
has no default slot.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Card/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `tooltip` and `draggable`, each independent of the other. |
| `content.addOns.draggable.data` | any |  |  | Makes the card draggable onto a **Calendar** block, and carries the payload that arrives with it. Its PRESENCE is the switch — there is no separate enable flag, and `{}` is enough to turn dragging on. Store an OBJECT: on drop it is spread into the calendar event, so a plain string arrives as its characters keyed by index, silently. A string `title` inside it becomes the dropped event's title; without one the event is titled "New Event". The Calendar adds the card's block id itself, so you do not need to write one, but put whatever else the drop handler has to act on — a record id, a status — in here. `draggable` with no `data` under it is NOT draggable. WEB only; on a mobile app this add-on does not exist. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; setting its `type` to `slot` is what mints the `tooltip` slot. |
| `content.collapsible` | any |  |  | Holds `enabled` and `isInitiallyExpanded`, both booleans. Seeded `{ "enabled": false, "isInitiallyExpanded": true }` on a new card. Leave it out, write `{}`, or write something that is not an object, and you get the same card either way: not collapsible, starting open, with no complaint. Setting `enabled` is what turns the feature on; `isInitiallyExpanded` on its own does nothing. |
| `content.collapsible.enabled` | boolean |  |  | Whether the card can be collapsed at all. False or absent means no toggle affordance and the three collapse events never fire, so wiring `onCollapse`, `onExpand` or `onToggle` while this is off leaves dead config. Turning it on makes the HEADER the toggle — which is why a collapsible card with an empty header cannot be collapsed by a user at all, only by a method. |
| `content.collapsible.isInitiallyExpanded` | boolean |  |  | The STARTING state, read once to seed the runtime `isCollapsed` as `!(isInitiallyExpanded ?? true)` — so absent means the card starts open. Only read while `collapsible.enabled` is true. It is not a live switch: changing it later does not move a card that is already on screen, and the runtime never writes back to it. To collapse a card at runtime, call the `collapse` method rather than editing this. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase style properties, set on the card as inline style over the ones computed from `appearance.styles` — a property set here wins over the same one set there. On a WEB app, WRITE IT HERE: nothing else fills this key in and nothing clears it, so a hand-written value is the only value it will ever have, and `additional.customCSS` will not reach it because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the next builder save regenerates it from `additional.customCSS`, and deletes it when that string is gone — put the JSON in `additional.customCSS` at the block root and let this key follow. A `linearGradient` or `blurConfig` written in here paints nothing on a Card. On mobile, `hideDefaultIcon: true` in here hides the collapsible card's built-in chevron and stops the header responding to taps. |
| `appearance.showDivider` | any |  |  | Draws the rules that separate header, body and footer. A new card is seeded `true`, but the key is not defaulted on read — leave it out and the card has NO dividers. At most two are drawn: one below the header, one above the footer, and each only where that slot holds a block, so a card with an empty footer shows no line above it however this is set. There is never a rule around the body on its own, and none at all while the card is collapsed. Store a BOOLEAN: the value is read as a plain truth test, so any non-empty string turns dividers ON. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Card's own style panel offers gap, padding, margin, width, minWidth, maxWidth, height, minHeight, maxHeight, overflow, layout, borderColor, borderWidth, borderStyle, borderRadius, backgroundColor, backgroundImage, backgroundSize, backgroundRepeat, boxShadow and visibility. This is where the framing lives, and a new card is seeded a full set — background, border, radius, shadow and a 360px minimum width. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, never under `component` — see `concepts/blocks.md`.
- A Card has NO ordered child list. Content goes in a named slot — `header`, `body` or `footer` — and each slot holds exactly ONE block, conventionally a Stack whose own `content.blockIds` carries the real content. Writing `content.blockIds` on a Card does nothing.
- The runtime `isCollapsed` state is derived, not stored: it is seeded from `content.collapsible.isInitiallyExpanded` and then moves on its own. There is no `isCollapsed` key to write in block config.
- On a WEB app a collapsed card removes its body and footer from the tree rather than hiding them; the header stays. So anything living only in the rendered view — a scroll position, an open menu — is lost when it reopens, and a Form inside clears its data unless that Form sets `content.resetFormWhenHidden` to false. On a mobile app nothing unmounts: the card animates its height and everything inside stays put.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Scaffolds at create:** `cardHeaderContainer` (a Stack, seeded with `width: w-full`, in slot `header`), `cardHeaderText` (a Typography, seeded with `width: w-full`), `cardBody` (a Stack, seeded with `width: w-full`, `minHeight: min-h-[200px]`, in slot `body`).
- **Slots the scaffold fills:** `header`, `body`. A slot holds one block, so a block placed straight into one of these is refused while the scaffold's block is there. Put content inside that block instead, or delete it first and then fill the slot. In the same `apply_page_edits` call name it by the composite's tempId and its key — `<tempId>.cardHeaderContainer`, `<tempId>.cardBody` — in `placement.parentBlockId` or `delete_blocks`; after that call, its id is under the same key in the reply's `blockIdsByKey`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | The top band, and the toggle target when the card is collapsible. It stays in the tree while the card is collapsed, which is what makes it the thing you can click to reopen. |
| `component.slots.body` | Stack | The main content. A new card already holds a Stack here, so content goes inside that Stack. On a web app it leaves the tree while the card is collapsed. |
| `component.slots.footer` | Stack | The bottom band, usually actions. On a web app it leaves the tree while the card is collapsed, like the body. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the card body, outside any control that handles the click itself. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the card. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `toggleCollapse` | Toggle Collapse State | — | Flip the card between collapsed and expanded. Works while the card is off screen, and fires onToggle plus whichever of onCollapse/onExpand matches the new state. |
| `collapse` | Collapse Card | — | Collapse the card, or do nothing if it is already collapsed — the events only fire on a real change. |
| `expand` | Expand Card | — | Expand the card, or do nothing if it is already expanded. |
| `generatePreview` | Generate Preview | — | Snapshot the card into its `preview` state, which is empty until this runs. Use it when you need an image of what the card currently shows. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['preview'] }}` | string | A snapshot image of the card, empty until something calls the generatePreview method. |
| `{{ b_<id>['isCollapsed'] }}` | boolean | Whether the card is currently collapsed. Seeded from content.collapsible.isInitiallyExpanded and then moved by the user or by a method — it is never written back to config. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
`{{ <id>.isCollapsed }}` is the live open/closed flag — derived at runtime from
`content.collapsible.isInitiallyExpanded`, never stored back. `{{ <id>.preview }}`
holds a snapshot image of the card, and is empty until something calls the
`generatePreview` method. `appearance.isCollapsed` mirrors the
first one; always read the top-level key.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Card",
  "content": {
    "collapsible": {
      "enabled": false,
      "isInitiallyExpanded": true
    }
  },
  "appearance": {
    "showDivider": true,
    "styles": {
      "backgroundColor": "bg-primary",
      "margin": {
        "all": "m-0"
      },
      "borderColor": "border-tertiary",
      "borderRadius": {
        "all": "rounded-3xl"
      },
      "borderWidth": {
        "all": "border"
      },
      "width": "w-full",
      "minWidth": {
        "custom": "360px"
      },
      "boxShadow": "shadow-overflow-bottom"
    },
    "theme": "inherit"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A Card has no ordered children.** There is no `content.blockIds` — everything
lives in a named slot, and each slot holds exactly ONE block. That is why the
scaffold puts a Stack in each one: the Stack is what gives you a list.

**On WEB, collapsing unmounts — it does not hide.** While a card is collapsed the
body and footer are gone from the tree; the header stays, which is what you click
to reopen it. A scroll position or an open menu inside them is therefore lost, and
a Form inside clears its data on the way out unless that Form sets
`content.resetFormWhenHidden` to false. A value a block keeps in its own state —
a TextInput's text, say — survives and comes back as it was.

**On a MOBILE app nothing unmounts.** The card animates its own height and the body
and footer stay in the tree the whole time, so none of the above applies there.

**A collapsible card with an empty header cannot be opened by a user.** The header
IS the toggle. If you make a card collapsible, put something in the header — or
accept that only the `toggleCollapse` / `expand` methods can move it.

**The starting state is config, the current state is not.** Set
`content.collapsible.isInitiallyExpanded` to choose how it first renders. After
that `isCollapsed` is runtime state; to change it live, call a method rather than
writing config.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.draggable.data` — Writing a plain string here because the panel field looks like a text box. It is spread as an object on drop, so `"order-42"` arrives as `{"0":"o","1":"r",…}` and the calendar event is titled "New Event". Write `{ "id": "order-42" }`.
- `appearance.showDivider` — Writing `showDivider: "false"` as a string to turn dividers off. Any non-empty string is truthy, so that turns them on. Write the boolean `false`, or leave the key out.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a card collapsible, in order.** 1. `content.collapsible.enabled: true` — without this the affordance and all three
   collapse events do not exist.
2. Put something in the `header` slot. It is the toggle; an empty header leaves
   the card stuck.
3. `content.collapsible.isInitiallyExpanded` — omit or `true` to start open,
   `false` to start closed.
4. Wire `onCollapse` / `onExpand`, or `onToggle` for both. Not both kinds —
   `onToggle` fires alongside the other two, so a handler on each runs twice.

**Moving a card from an event.** `toggleCollapse`, `collapse` and `expand` all work through
`controlBlockMethod` and take no payload. They work even while the card is off
screen, which is the way to reset a set of cards before showing them.

None of them writes back to `content.collapsible.isInitiallyExpanded` — that key
only ever describes the first render.

**Dragging a card onto a calendar.** Set `content.addOns.draggable.data` to an object and the card becomes draggable;
leave it absent and it does not. There is no separate enable flag — the presence
of the data IS the switch, and even `{}` turns dragging on.

The drop target is a **Calendar** block, and the object becomes the calendar
event that lands there. A string `title` inside it is what the new event is
called; without one it is called "New Event". Put whatever the drop handler needs
alongside it — the Calendar adds the card's own block id for you:

```json
{ "title": "{{ b_row['context']['item']['name'] }}", "id": "{{ b_row['context']['item']['id'] }}" }
```

Wire the receiving side on the Calendar's `onDropBlock`, not on the card. WEB
only — a mobile app does not offer this add-on at all.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/stack.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
