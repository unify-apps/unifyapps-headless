
---
title: 'Divider — draw a separator line, optionally with one block sitting in it'
type: reference
surface: block
generatedFrom: packages/blocks/src/Divider/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Stack, Card, Typography
---

# Divider — draw a separator line, optionally with one block sitting in it

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Divider` — builder label "Divider", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `Stack` — a container with its own border and gap settings. When you only want space or a rule between two children of a Stack, its gap and border usually beat inserting a Divider between them.
  - `Card` — draws the rules between its header, body and footer itself, from `appearance.showDivider`. Do not put Dividers inside a Card to separate its slots.
  - `Typography` — the block that carries the "OR" text. It goes INSIDE a Divider's `body` slot; a Divider has no text of its own.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf with one optional slot.** `create_block` with
`componentType: "Divider"` gives you a 1px solid grey horizontal line. Nothing
is composed under it, so everything can be set on the create call.

Set `appearance.orientation` on every divider you make, even when you want the
horizontal one you already have. It is the key that decides which other key holds
the thickness, and leaving it out sends the thickness to `appearance.width`
while the line still draws horizontally.

Everything else is `appearance` too — the pattern at `appearance.dividerStyle`,
the colour at `appearance.styles.borderColor`, the length in
`appearance.styles`. `content` stays `{}` on a Divider.

To get the "— OR —" look, put a block in the `body` slot: `create_block` the
child with the divider as its parent and `insertPos: "body"`. Confirm the name
with `get_slot_options` first.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Divider/ai/validate.ts -->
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
| `content` | object |  |  | Divider stores nothing here, and a new one is seeded `{}`. Every setting lives on `appearance` — including the four the builder shows under a heading called Content: orientation, the thickness key, and the line pattern. Only `appearance` is rendered. Some dividers ALSO carry those four under `content`, and that copy is not harmless: the next time anyone opens the block in the builder the stale content value is promoted onto `appearance` and overwrites what you wrote. Delete a content copy when you find one. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.dividerStyle` | enum-closed: dotted, dashed, solid |  |  | The line pattern: `solid` (the seeded value, and what an absent key gives), `dashed` or `dotted`. Nothing else works — an unrecognised pattern makes the line VANISH rather than falling back to solid, which is why it is refused here. On `dashed` and `dotted` the thickness has to be in one of the two forms the thickness key names; written any other way the dashes come out at the browser default of about 3px. |
| `appearance.height` | any |  |  | How THICK a horizontal line is, never how long. Two forms are read: the seeded arbitrary-value class `h-[1px]` with any pixel count, or `{ "custom": "3px" }`. Absent leaves the line at 1px. It is read only while `appearance.orientation` is exactly `horizontal`; on `vertical`, on an unrecognised orientation and on an absent one it is stored and ignored, and `appearance.width` is read instead. On a horizontal line it also REPLACES `appearance.styles.height`, set or not — which is why `styles.height` can never give a horizontal divider a length. |
| `appearance.orientation` | enum-closed: horizontal, vertical |  |  | Which way the line runs, and which key holds its thickness — and the two do not split at the same place. `vertical` is the only value that turns the line on its side; `horizontal`, an unrecognised value and LEAVING THE KEY OUT all draw a horizontal line. The thickness splits the other way: only the exact value `horizontal` reads `appearance.height`, while `vertical`, an unrecognised value and an absent key all read `appearance.width`. So a divider with no orientation is a horizontal line taking its thickness from `width`, and any `height` you set is ignored. Always write this key. It also decides which keys give the line its LENGTH — see `appearance.styles`. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Divider passes the whole of it through to the line, so margin, layout, visibility, borderColor, borderRadius and the size keys all apply. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The line COLOUR lives in here, at `borderColor` — Divider has no colour key of its own and no fill, so a `backgroundColor` written here paints nothing at all. Use a `border-*` token; `border-tertiary` is the seeded one and `get_style_options` serves the rest. A token the divider does not recognise leaves the line at that same default grey rather than hiding it. A raw custom colour is the one to avoid: it reaches a `dashed` or `dotted` line but leaves a `solid` one grey, so write a token. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.width` | any |  |  | How THICK a vertical line is, never how tall. Same two forms: `w-[1px]` with any pixel count, or `{ "custom": "3px" }`. Absent leaves the line at 1px. It is what gets read on `vertical` AND on an absent or unrecognised orientation; only the exact value `horizontal` sends the thickness to `appearance.height` instead. On those same branches it REPLACES `appearance.styles.width`, so `styles.width` cannot give a vertical divider a length. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` and takes a condition object — see `ai-editing/condition-objects.md` and `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the divider permanently visible; `appearance.styles.visibility` is a different key, a plain style toggle rather than a condition.
- Divider takes NO events. Neither half of its panel declares an event menu, so there is nothing for `update_event_actions` to wire and no `onClick` to add — a divider cannot be made clickable. If a separator has to respond to a click, put it inside a Pressable.
- Divider declares no methods of its own, and it holds no data of its own — the only thing readable off one is its own STORED config, as written rather than as rendered. To change a line at runtime, bind the appearance key you want to move to a variable.
- The `body` slot renders on native as well as web, centred on the line the same way, and orientation, thickness, pattern and `borderColor` all apply there.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.body` | Stack | One block sitting in the middle of the line, which is how the "— OR —" separator is built. Fill it and the line splits around whatever is inside; leave it empty and the line runs unbroken. Place a child with `insertPos: "body"`; filling it from the builder seeds a padded Stack. It holds exactly one block, so use a Stack when you want several things in there. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
— none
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
Divider writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.appearance.orientation }}` and
`{{ <id>.appearance.dividerStyle }}` read back the words you set; a key holding a
`{{ }}` expression hands back that expression's TEXT rather than its value, and to
get the value you read the thing the expression itself reads. A Divider holds no
data of its own beyond that.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Divider",
  "content": {},
  "appearance": {
    "orientation": "horizontal",
    "height": "h-[1px]",
    "width": "w-[1px]",
    "dividerStyle": "solid",
    "styles": {
      "borderColor": "border-tertiary"
    },
    "theme": "inherit"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Thickness and length are different keys, and they swap axes with the
orientation.** This is the one thing to get straight before writing a Divider,
because every key involved exists on both orientations and only one of each pair
is read.

| | horizontal | vertical |
|---|---|---|
| thickness (how fat) | `appearance.height` | `appearance.width` |
| length (how far it runs) | `appearance.styles.width`, `minWidth`, `maxWidth` | `appearance.styles.height`, `minHeight`, `maxHeight` |

The thickness key takes over its own axis inside `styles`, so on a horizontal
divider `styles.height` is discarded rather than merged, and on a vertical one
`styles.width` is.

**A divider with no length on its cross axis is invisible.** Nothing in the
block gives it one: a horizontal line stretches only as far as its container
lets it, and a vertical line inside a column layout has no height at all. That
is the usual reason a divider that looks correctly configured does not appear —
give it the length key from the table above, or put it somewhere that stretches
it.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content` — Writing `content.orientation`, `content.height`, `content.width` or `content.dividerStyle` because the builder shows those four under Content. They are stored on `appearance`; a copy under `content` draws nothing.
- `appearance.orientation` — Leaving `appearance.orientation` out and setting `appearance.height` for the thickness. With no orientation the thickness comes from `appearance.width`, so the height does nothing — write the orientation explicitly on every divider.
- `appearance.styles` — Reaching for a background or a fill to colour the line. Divider has neither — the colour is `appearance.styles.borderColor`, which the builder labels Stroke.
- `appearance.styles` — Using `appearance.styles.height` to make a horizontal divider thicker, or `styles.width` to make it longer. On a horizontal line `styles.height` is replaced by the thickness key and `styles.width` is the LENGTH; on a vertical line it is the other way round.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a vertical divider.** Three keys, and two of them change meaning from the horizontal case.

1. `appearance.orientation: "vertical"`.
2. `appearance.width` for the THICKNESS — `"w-[1px]"` or `{ "custom": "2px" }`.
   `appearance.height` is ignored on a vertical divider.
3. `appearance.styles.height` for how TALL it is, or a `minHeight`. Without
   one it has no height and nothing shows.

**The "— OR —" separator.** A Divider with something in its `body` slot draws the line as two segments with
the child centred between them.

Create the divider, then `create_block` the child against it with
`insertPos: "body"`. One block fits; for a row of things put a Stack there and
fill the Stack. An empty slot, or one still holding the empty-socket placeholder,
draws an unbroken line rather than a gap.

The child is a normal block — give the Typography inside it the padding you want
around the text, because the line closes right up to whatever the child measures.

**Dashed and dotted lines need the thickness written a particular way.** `appearance.dividerStyle` of `dashed` or `dotted` reads the thickness back out
of the two forms the thickness key names — the arbitrary-value class
(`"h-[2px]"`, `"w-[2px]"`) or `{ "custom": "2px" }`. Write it any other way and
the line still renders, but at the browser's default dash weight of about 3px
rather than the size you asked for.

An unrecognised `dividerStyle` is worse: the line disappears completely. It is
refused for that reason, so the three legal values are the whole set.

**Keys the platform writes and you do not.** `appearance.customStyles` is regenerated from `additional.customCSS` at the
block root every time the page loads, and Divider itself reads nothing from it.
Edit `additional.customCSS`; carry `customStyles` forward untouched.

`additional.htmlAttributes` is the other block-root escape hatch — its shape is
in `concepts/blocks.md`.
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
