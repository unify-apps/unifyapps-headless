
---
title: 'Stack — lay children out in a row or a column'
type: reference
surface: block
generatedFrom: packages/blocks/src/Stack/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Container, Card, Repeatable
---

# Stack — lay children out in a row or a column

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Stack` — builder label "Stack", category Layout.
- **Kind:** parent.
- **Not to be confused with:**
  - `Container` — the page-level layout box with its own responsive grid. Stack is the everyday flexbox; reach for Container when you need the grid.
  - `Card` — a Stack with framing — border, background, shadow, and an optional header/footer. If you are adding a border and a background to a Stack, you probably want a Card.
  - `Repeatable` — renders one template block once per row of data. A Stack holds a fixed, hand-placed list of children; a Repeatable generates them.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Container, and the most-used block on the platform.** `create_block` with
`componentType: "Stack"` gives you a column with `gap-md` between children and
no framing of its own — no border, no background, no shadow. Reach for Card
instead when you want the framing.

A Stack-like container takes MANY children in one `create_block` call through
`children[]`, each child node carrying its own `tempId`. That is the cheap way
to build a layout; creating the parent and then adding children one call at a time
costs a round trip each.

To put a block into a Stack that already exists, pass
`placement.insertPos` as an index string — `"0"` for first, `"2"` for third,
omitted to append. Reordering later is the same gesture: move the block to a new
index rather than rewriting `content.blockIds`, which is refused.

No slots, no methods of its own, and every event is wired by hand — nothing is
pre-attached.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Stack/ai/validate.ts -->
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
| `content.blockIds` | list |  |  | The ordered children, and the one key here. It is parent-child WIRING rather than a value: `create_block` and `update_blocks` refuse a write to it, so children are added, moved and removed through placement instead. The list always ends with the sentinel `"__PLACEHOLDER__"`, which is the builder's trailing drop target and not a child — a Stack holding nothing stores exactly `["__PLACEHOLDER__"]`, and an appended child lands just before it. Order in this array IS render order. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.alignItems` | enum-closed: flex-start, flex-end, center, baseline, stretch |  |  | Alignment across the axis children are NOT laid along: on a `column` Stack it positions them horizontally, on a `row` Stack vertically. Flipping `direction` therefore swaps what this controls without changing the stored word. Seeded `stretch` on web, so children fill the cross axis unless you say otherwise, and `flex-start` on mobile. The panel offers flex-start, center, flex-end and stretch; `baseline` is stored-legal and passes through to CSS. |
| `appearance.customStyles` | any |  |  | A flat object of camelCase style properties, merged over the styles from `appearance.styles` — a property set here wins over the same one set there — and under `appearance.effects`, which wins over both. On a WEB app, WRITE IT HERE: nothing else fills this key in and nothing clears it, so a hand-written value is the only value it will ever have, and `additional.customCSS` will not reach it because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the key is a mirror of `additional.customCSS`, whoever put that string there — the next builder save regenerates it from that string and deletes it when the string is gone. So a Stack that arrives with this key already filled got it from its own `additional.customCSS`, and the way to change it is to edit that string at the block root, not this key. `linearGradient` and `blurConfig` in here are not style properties: they paint a gradient layer and a blur layer. `keyboardConfig` and `backgroundImagePosition` do something on mobile only — on a web app they are not stripped out, so they ride into the inline style as unknown CSS properties: no effect, but a stray property a reader may find there and not recognise. |
| `appearance.direction` | enum-closed: row, row-reverse, column, column-reverse |  |  | The main axis. `row` lays children left-to-right, `column` top-to-bottom; absent behaves as `column` at the CSS level, and every new Stack is seeded `column`. The two `-reverse` values are stored-legal and render on their own, but they are NOT how the builder expresses reversal — it stores a plain axis and flips `reverseOrder`. Prefer that, because the two settings do not compose: see the note on `reverseOrder`. |
| `appearance.effects` | list |  |  | Layered shadows and blurs, applied in array order. Each entry is `{ id, type, visible?, … }` where `type` is exactly one of `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`. The two shadows carry `x`, `y`, `blur`, `spread` and `color`; the two blurs carry `blur` alone. A stored drop shadow looks like `{ "id": "e1", "type": "drop-shadow", "x": 0, "y": 4, "blur": 4, "spread": 0, "color": { "custom": "#00000040" } }` — that object form is what the picker writes, and a bare hex string works too. `visible: false` keeps the row and stops it painting. A `layer-blur` or `background-blur` radius is HALVED before it reaches CSS, so write double what you want; a shadow's `blur` is used as written. A colour outside hex and the background palette silently becomes opaque black, and a number that does not resolve silently becomes 0. An empty array is the same as no key: the block renders down a separate effect-free path until at least one entry exists. The builder only shows this control on MOBILE app types, but nothing gates it at runtime — effects written into the JSON of a web page DO render. |
| `appearance.justifyContent` | enum-closed: flex-start, flex-end, center, space-between, space-around, space-evenly |  |  | Distribution along the axis children ARE laid along, so it too swaps meaning with `direction`. Seeded `flex-start`. The panel offers flex-start, center, flex-end and space-between; space-around and space-evenly are stored-legal and reach CSS unchanged. Spacing children evenly needs real free space on the main axis — inside a Stack sized to its content every value here looks identical. |
| `appearance.reverseOrder` | boolean |  |  | Reverses the child order along the current axis. Only a `direction` of exactly `row` stays horizontal when this is on — with `row-reverse`, or with no `direction` at all, you get a COLUMN in reverse. So pair it with a plain `row` or `column` and never with a `-reverse` value. Absent behaves as false. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Stack's own style panel offers padding, margin, gap, width, minWidth, maxWidth, height, minHeight, maxHeight, position, overflow, layout, borderRadius, borderColor, borderWidth, borderStyle, borderStroke, backgroundColor, backgroundImage, backgroundSize, backgroundRepeat, boxShadow, flexWrap and breakAfter. Read a key's legal values with `get_style_options` — each key decides its own shape, and a wrong token renders nothing without reporting anything. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.wrapContent` | boolean |  |  | True lets children flow onto another line when they overrun the main axis; false or absent keeps them on one line, where they shrink or overflow instead. It is applied as a class rather than through `styles`, so it wins over a `flexWrap` written into `appearance.styles`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A raw `{{ }}` boolean string is not a condition object and does nothing there.
- Events are stored at the block root as `block.events`, never under appearance. The builder renders its event editor inside the appearance panel and strips the `interactions` key back out on save, so an `appearance.interactions` written by hand is dropped. Wire events with `update_event_actions` and read the legal set with `get_interaction_options`.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** an ordered list. Children live at `content.blockIds`.
- **Addressing:** `placement.insertPos` is an index STRING — `"0"` puts the block first, `"2"` third, and omitting it appends. It is an index into the child list, not a slot name.
- **Accepts:** any block, at any depth.
- **How many:** unlimited.
- **Notes:** The list always carries a trailing `"__PLACEHOLDER__"` sentinel, which is the builder's drop target rather than a child, so an empty Stack still stores one entry. Appended children land just before it. Move a block to reorder; `content.blockIds` itself is refused.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks anywhere in the Stack, except on a Button, IconButton, Link, Checkbox, RadioButton or Toggle inside it: those mark their own click as handled and this event skips it, so a control inside a clickable Stack never also fires it. A nested Stack with its own `onClick` does not mark the click, so a click on it fires BOTH Stacks' `onClick`. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the Stack. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Stack writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.appearance.direction }}` reads
back the word you set; a key holding a `{{ }}` expression hands back that
expression's TEXT rather than its value, and to get the value you read the thing the
expression itself reads.

There is no user data in a Stack, so this is worth knowing mainly to avoid hunting
for a value it never holds — a Stack is a box, and what you want to read is almost
always on the block inside it.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Stack",
  "content": {
    "blockIds": [
      "__PLACEHOLDER__"
    ]
  },
  "appearance": {
    "direction": "column",
    "alignItems": "stretch",
    "justifyContent": "flex-start",
    "reverseOrder": false,
    "styles": {
      "gap": {
        "all": "gap-md"
      },
      "backgroundColor": "bg-transparent",
      "padding": {
        "all": "p-0"
      }
    },
    "wrapContent": false,
    "theme": "inherit"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Which axis a setting acts on is decided by `direction`, and the stored word does
not change.** On a `column` Stack, `alignItems` is horizontal and
`justifyContent` is vertical. On a `row` Stack it is the other way round. So
flipping `direction` silently re-points both of them, and a layout that was
centred horizontally is now centred vertically. Re-read both whenever you change
the axis.

**Reversal is a flag, not a direction.** Store `direction: "row"` with
`reverseOrder: true`. Storing `direction: "row-reverse"` AND
`reverseOrder: true` gives you a COLUMN, because the reader only treats the exact
string `row` as horizontal and sends everything else down the column branch.

**`justifyContent` needs free space to do anything.** A Stack sized to its
content has none, so `space-between` looks identical to `flex-start`. Give the
Stack a width or height through `appearance.styles` first — that is usually the
real fix when a distribution setting appears to be ignored.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.blockIds` — Writing or reordering `content.blockIds` directly. It is refused — reorder by moving a block with `placement.insertPos`, which takes an index string like `"0"`.
- `content.blockIds` — Counting `"__PLACEHOLDER__"` as a child, or binding to it. An empty Stack has one entry and no children.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Spacing children.** Gap between children is `appearance.styles.gap`, not a margin on each child. A new
Stack is seeded `{ "gap": { "all": "gap-md" } }`.

`gap` is a DIRECTIONAL style, so its value sits under a direction key rather than
at the key itself — `{ "all": "gap-md" }` applies to both axes. Call
`get_style_options(["gap"])` for the token list and a copy-ready example; the
same call answers `padding` and `margin`, which are directional too.

**Making a Stack scroll.** It needs `appearance.styles.overflow` set to scroll or auto AND a height it
cannot grow past. That height comes from the Stack's own `appearance.styles.height`
or `maxHeight`, or from its parent: inside a `column` Stack whose own height is
fixed, a scrolling child with no height of its own shrinks to the room its siblings
leave and scrolls the rest. A Stack with `overflow` whose parent grows with its
content has nothing to overflow and never scrolls, which is the usual reason a
scroll setting looks ignored.

**A full-height root that clips scrolls nothing.** A page root set to `height:
h-full` with `overflow` clip or hidden is exactly one screen tall and cuts off
whatever is below it. Content past the fold is then reachable only when a column
inside it scrolls: give that column `overflow: { "y": "overflow-y-auto" }`. Nothing
reports the clipped content, so check this on any long page built on such a root.

**Effects render on web, whatever the panel shows.** The builder only exposes the effects control on MOBILE app types, so a web Stack has
no UI for it. The runtime has no such gate — it routes any Stack with at least one
entry in `appearance.effects` down the effects render path regardless of app
type. Effects written into the JSON of a web page DO render.

An EMPTY array is not the same as a configured one: with no entries the block
takes a separate effect-free path, so `effects: []` costs nothing and shows
nothing.

**Events are all yours.** Nothing is pre-wired on a Stack, so every event on one is an event you added.

Making a whole section clickable is a normal use of `onClick` here, and the block
picks up a pointer cursor and a hover treatment once an `onClick` exists.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
