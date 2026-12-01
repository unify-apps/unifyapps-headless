
---
title: 'Tag — show one short coloured label — a status, a category, a count'
type: reference
surface: block
generatedFrom: packages/blocks/src/Tag/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md
instead: Typography, Button, Alert, Icon
---

# Tag — show one short coloured label — a status, a category, a count

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Tag` — builder label "Tag", category Basic.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Typography` — plain text with no pill around it. Reach for a Tag only when the text needs a coloured container carrying a status; a label that is just words is a Typography.
  - `Button` — a labelled control with hover, pressed, disabled and loading states, and its own methods. A Tag can carry an onClick, but it is a marker that happens to be clickable, not a control.
  - `Alert` — a full-width message banner with a title, a description and its own actions. A Tag is a word or two; anything that has to explain itself is an Alert.
  - `Icon` — one glyph with no text and no pill. If the marker is purely a symbol, that is an Icon — a Tag with an empty label is a blank chip, not a bare icon.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Tag"` gives you a solid brand
pill reading "Tag", size `sm`, fully rounded — one pill is the whole block, so
there are no children to plant and everything can be set on the create call.

The first update is `content.label`. After that the look is four independent
keys: `appearance.color` for the colour, `appearance.variant` for how that
colour is painted, `appearance.size` for the height and `appearance.shape`
for the corners. Read the shape note before writing it — the three stored words
do not mean what they look like.

No methods of its own, and nothing is pre-wired. `onClick` and `onDismiss` are the only
two events; add them with `update_event_actions`. Tag has no slots and no
`appearance.styles`, so there is nothing else to create.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Tag/ai/validate.ts -->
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
| `content.label` | text |  | yes | the text in the pill; a tag with no label renders as a bare coloured chip. The text in the pill, and it is translatable. It is the one key that changes which render path the block takes: with a label you get the normal pill, and with an EMPTY one — which is what a binding that resolves to nothing leaves behind — you get a bare coloured chip that keeps the status dot, the start icon and the dismiss button but silently loses `content.tooltip` and the end icon. So a tag whose label binding resolves to nothing does not disappear — it becomes a small blank chip. A non-string value is turned into text rather than refused: a number or a boolean prints as itself, and an object prints as `[object Object]`, so bind the exact string path rather than the record. The label is always clipped to a single line; cap its width with `appearance.maxWidth`. |
| `content.tooltip` | text |  |  | Hover text for the whole pill, and it is translatable. This is a plain string, NOT the shared tooltip add-on other blocks take, so there is no placement, no width and no slot — Tag cannot hold a custom block inside its tooltip. It is read only while `content.label` is non-empty: on an empty label the pill renders through a path that never wraps it, so the tooltip is stored and never shown. Absent or empty means no tooltip. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | any |  |  | The colour, in one of three stored forms. **A name** — built in: gray, brand, error, warning, success, blue, purple, fuchsia, cyan, lime, pink, violet, indigo, rose, yellow — which `appearance.variant` then paints as a fill, a tint or a border. Absent gives `gray`. **A fine-tuned object** `{ "baseColor": "<token id>", "backgroundColor": "<token id>", "borderColor": "<token id>", "textColor": "<token id>" }` for per-channel control; each id is a background colour token, which `get_style_options` serves under the key `backgroundColor`, and `textColor` also colours the status dot. `baseColor` is what MARKS the object as fine-tuned — leave it out and the whole object is ignored, the tag falls back to the plain grey look, and nothing is reported. A token id the palette does not hold leaves that one channel unpainted, silently. **A conditional value** so the colour follows the data: `{ "conditionalValueFilters": [{ "propertyValue": "<name or fine-tuned object>", "conditions": <condition object> }], "defaultValue": "<name or fine-tuned object>" }` — the FIRST branch whose condition evaluates true wins, and `defaultValue` is used when none does. Omit `defaultValue` and an unmatched tag comes out grey. A theme can replace the built-in names with its own. |
| `appearance.decorators` | object |  |  | Holds the four extras: `statusDot`, `startDecorator`, `endDecorator` and `dismissible`. This is where all four go. |
| `appearance.decorators.dismissible` | boolean |  |  | Puts an X button at the end of the pill. It does NOT remove the tag on its own — nothing is hidden and no block is deleted; pressing it only fires `onDismiss`, and what happens next is whatever you wire there. So the two halves are separate and each is useless alone: with no `onDismiss` wired the X renders and does nothing, and with an `onDismiss` wired but this off there is no X to press. A disabled tag renders the X greyed and fires nothing. |
| `appearance.decorators.endDecorator` | icon name +conditional |  |  | An icon after the label. Same rules as the start icon. It is dropped entirely when `content.label` is empty, because the no-label pill renders only the start side. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.decorators.startDecorator` | icon name +conditional |  |  | An icon before the label. A name a `{{ }}` binding resolves to that the registry does not hold renders NOTHING, with no error and no placeholder, so the tag simply comes out without its icon. It also takes a conditional value, and every branch has to resolve to a real name. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.decorators.statusDot` | boolean |  |  | A small dot before the label, taking the tag's text colour — or the fine-tuned `textColor` when the colour is written that way. Use it for a status marker beside a word ("Active", "Failed"). It sits alongside the start icon rather than replacing it. Absent means no dot. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object; Tag stores the two-key `{ type, payload }` form here, where `type` is `boolean` for a pinned value and `filter` for a condition group. Greys the tag out and makes it inert. Direction: when the condition evaluates TRUE the tag is DISABLED — it drops to half opacity, `onClick` and `onDismiss` both stop firing, and the pointer cursor goes even if a click is wired. False or absent leaves it fully interactive. It is NOT a bare boolean and NOT a `{{ }}` string: to pin it write `{ "type": "boolean", "payload": true }`, and to drive it from data write `{ "type": "filter", "payload": <condition group> }`. |
| `appearance.isDot` | boolean |  |  | Replaces the start icon with a coloured dot taking the tag's own colour. The properties panel has no control for this — `appearance.decorators.statusDot` is the one it offers, and that dot sits BEFORE the label without costing you the start icon. Reach for `statusDot` for a status marker; `isDot` is worth setting only when the dot is meant to be the sole decoration. Setting both leaves two dots. Absent means no dot. |
| `appearance.maxWidth` | number |  |  | A pixel number capping how wide the pill may grow before the label is cut off. Write the number alone — `120`, not `"120px"`. Absent means no cap of its own: the pill still shrinks to fit its text and still cannot exceed its parent, and the label is still clipped to one line, so this only matters when a long label would otherwise stretch the row. |
| `appearance.shape` | any |  |  | How round the corners are, and the three stored words do NOT mean what they look like. `rounded` is the FULLY ROUND pill — the shape a new tag is seeded with. `square` is the gently rounded one, about 6px. `sharp` is the boxy one, about 2px. Pick by the picture you want, not by the word: for square corners write `sharp`. Leaving the key out gives `square`, the 6px one, not the pill. A theme can replace this list with its own shapes. |
| `appearance.size` | any |  |  | How tall the pill is and how big its text is: xs, sm, md. Absent gives `sm`. The label size follows it — `md` reads at small-text size, `sm` at extra-small, `xs` smaller again — and `md` is also the only size that keeps its padding when the tag has no label. A theme can replace this list with its own sizes. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | any |  |  | Which look the colour is painted as. Built in: `soft` (tinted background with a matching border), `clear` (transparent with a plain border), `solid` (filled, white text), `subtle` (tinted background, no border), `ghost` (dashed border), `outlined` (solid border and coloured text, no fill). Leaving it out gives `clear` — the transparent one — NOT the filled look a new tag is seeded with, so a tag that loses this key changes appearance. A theme can declare its own variant dimension and replace this list, so a name outside it may be real on one app. Not every colour is painted under every variant; a pair the theme does not style falls back to the plain bordered look rather than being refused. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the tag permanently visible. `appearance.disabled` is a different key with a different job: it greys the tag out rather than removing it.
- Tag takes TWO events, `onClick` and `onDismiss`, stored at the block root as `block.events`. The Events section above lists only `onClick`, because `onDismiss` is offered once `appearance.decorators.dismissible` is on or a dismiss chain is already wired — that is the collector, not the block. Neither is pre-wired, and `onDismiss` can only fire once dismissal is on. Wire them with `update_event_actions`. Attaching an `onClick` is also what gives the pill a pointer cursor and a hover effect. There is no `onMouseEnter` and no `onLongPress`.
- Tag adds no methods of its own, so the only ones a `controlBlockMethod` can aim at it are the ones every block carries. To change what a tag shows at runtime, bind `content.label` or `appearance.color` to a variable and write the variable instead.
- Tag has NO `appearance.styles` object — it is one of the few blocks without one. Its box is sized by `appearance.size` and capped by `appearance.maxWidth`, and there is nowhere to set padding, margin, background or border radius directly; the radius comes from `appearance.shape` and the colours from `appearance.color`. To place a tag inside a layout, style the Stack around it.
- Any string key at the appearance root that Tag does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. So carry an unfamiliar appearance key forward rather than stripping it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the pill. Never pre-wired; attaching one is also what gives the tag a pointer cursor and a hover effect. It does not fire while the tag is disabled. |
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
Tag writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.label }}` and
`{{ <id>.appearance.color }}` read back what you set; a key holding a `{{ }}`
expression or a conditional-value object hands back that expression or object rather
than the label or colour the tag settled on.

Because the block writes nothing, the settled value is not on state anywhere — to
read what a data-driven tag ended up showing, read the thing the expression itself
reads.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Tag",
  "content": {
    "label": "Tag"
  },
  "appearance": {
    "color": "brand",
    "size": "sm",
    "variant": "solid",
    "shape": "rounded"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**An empty label is not an empty tag.** With no label the pill renders through a
different path: you get a small blank chip that still shows the status dot, the
start icon and the dismiss X — but `content.tooltip` and the end icon are both
gone, because neither exists on that path. So a label bound to a field that
comes back empty does not hide the tag, it produces a stray coloured blob with a
dead tooltip. Hide a tag with `block.visibility`, never by clearing its label.

**Dismissing does not dismiss anything.** The X button fires `onDismiss` and
stops there — the tag is not hidden, nothing is removed, and the next render
looks identical. Whatever should happen is an action you wire: set a page
variable and hang the tag's `block.visibility` off it, or write the removal
back through a data source. And the X only exists while
`appearance.decorators.dismissible` is on, so the flag and the event are two
halves that are each useless alone.

**Colour and variant are one decision, not two.** `appearance.color` names a
colour and `appearance.variant` decides whether that colour becomes a fill, a
tint or just a border. The same `error` reads as a red pill under `solid` and
as a thin red outline under `outlined`. Two different failures look similar here.
A colour the theme does not paint under the active variant leaves the plain
bordered look; a fine-tuned colour object written without its `baseColor` key
is not recognised as a colour at all and comes out grey. Neither is refused and
neither is reported.

**Tag has no `appearance.styles`.** Unlike most blocks there is no padding,
margin, width or background to set on it. Its size comes from
`appearance.size`, its corners from `appearance.shape`, its cap from
`appearance.maxWidth`, and anything else is styling on the Stack around it.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.label` — Clearing the label to hide the tag. An empty label renders a small blank chip, not nothing, and it takes the tooltip and the end icon with it. Use `block.visibility`.
- `content.label` — Binding a whole record and expecting one of its fields. The object is turned into text and the pill reads `[object Object]` — bind the exact string path.
- `appearance.color` — Writing a fine-tuned colour without `baseColor`. Without that key the object is not recognised as a colour at all: the tag renders plain grey and nothing is reported.
- `appearance.decorators.dismissible` — Wiring `onDismiss` and expecting the tag to disappear. Dismissing fires the event and nothing else — the tag stays until an action you wire hides it.
- `appearance.decorators.startDecorator` — Guessing an icon name because it sounds right. An unknown name is refused — confirm it with `get_icon_options`, and search the OBJECT the glyph depicts rather than the action, so the bin is found by "trash" and never by "delete".
- `appearance.disabled` — Writing `appearance.disabled: true`. A bare boolean is not the stored shape — write `{ "type": "boolean", "payload": true }`.
- `appearance.shape` — Writing `shape: "square"` for square corners. `square` is the gently rounded one — the boxy corner is `sharp`, and `rounded` is the full pill.
- `appearance.variant` — Leaving `variant` out and expecting the filled tag a new one starts as. Absent renders `clear` — transparent with a border.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Picking the shape you actually want.** The three stored shape words are each one step off the corner they produce, and this
is the mistake that gets written most often.

`rounded` is the FULL pill, fully round on both ends — and it is what a new tag
starts as. `square` is the gently rounded rectangle, about 6px. `sharp` is
the boxy one, about 2px.

So for square corners write `sharp`. Writing the word that matches your mental
picture gives you the wrong corner every time, and nothing warns you. Leaving the
key out gives `square`, the 6px one — not the pill.

**Making one tag change colour with the data.** `appearance.color` takes a conditional value, which is how a status pill recolours
itself — green while approved, red while rejected, grey otherwise:

```json
{
  "conditionalValueFilters": [
    { "propertyValue": "success", "conditions": { "type": "filter", "payload": "<condition group>" } },
    { "propertyValue": "error",   "conditions": { "type": "filter", "payload": "<condition group>" } }
  ],
  "defaultValue": "gray"
}
```

The FIRST branch whose condition evaluates true wins; when none does,
`defaultValue` is used. Leave `defaultValue` out and an unmatched tag comes
out grey, so write it even when you think every case is covered. Each
`propertyValue` can also be a fine-tuned colour object rather than a name.

The condition group is the shared shape in `ai-editing/condition-objects.md`.

**Colouring one channel at a time.** Beyond the named colours, `appearance.color` takes a fine-tuned object that sets the
background, border and text separately:

```json
{
  "baseColor": "bg-utility-blue-500",
  "backgroundColor": "bg-utility-blue-50",
  "borderColor": "bg-utility-blue-200",
  "textColor": "bg-utility-blue-700"
}
```

All four values are background colour tokens — `get_style_options` serves the
list under the key `backgroundColor`. `textColor` colours the label AND the
status dot.

Two ways this fails quietly. `baseColor` is what marks the object as
fine-tuned: without it the object is not recognised as a colour at all, and the
tag renders plain grey. And a token id the palette does not hold leaves that one
channel unpainted while the others work, so a tag can come out with the right
text on no background.

**Icons on a tag.** A tag takes one icon at each end, at
`appearance.decorators.startDecorator` and `appearance.decorators.endDecorator`.
Resolve each name with `get_icon_options` and write the `id` back verbatim —
an unknown name renders nothing at all, with no error, so the tag just comes out
without its icon. Search the OBJECT the glyph depicts rather than the action:
the bin is found by "trash" and never by "delete".

Some tags store these two at the appearance ROOT instead. Both positions still
render and the nested one wins, so leave an existing root value alone and write
new icons to `appearance.decorators.*`.

The end icon is dropped when the label is empty. The start icon survives, but
`appearance.isDot` replaces it with a dot.

**Two dots that are not the same dot.** `appearance.decorators.statusDot` puts a small dot BEFORE the label and keeps the
start icon. It takes the tag's text colour, so a fine-tuned `textColor` moves
it too. This is the one the properties panel offers and the one to reach for.

`appearance.isDot` is different: it REPLACES the start icon with a dot coloured
by the variant. It is live and still read, but the panel has no control for it,
so it mostly turns up where the root pair is already set. Setting both leaves two dots side by side.

**How to restyle a tag beyond its own keys.** Write `additional.customCSS` at the block root. On a web app that string is
served as real CSS, scoped to this block, and it is the only route in — Tag has
no `appearance.styles`, so the colour, variant, size and shape keys are all the
styling the block itself offers.

Do not reach for `appearance.customStyles`. Some blocks read that key; Tag does
not, on web or on mobile, so a value there is stored and then ignored. It can
still turn up on a tag inside a mobile app, because the builder fills it in from
`additional.customCSS` there — leave it alone if you find one.

`additional.htmlAttributes` is the other block-root escape hatch — its shape is
in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->

