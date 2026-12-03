
---
title: 'Loader — show that something is loading'
type: reference
surface: block
generatedFrom: packages/blocks/src/Loader/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Typography, Stack, Image
---

# Loader — show that something is loading

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Loader` — builder label "Loader", category Basic.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Typography` — a Loader has no text. If the wait needs a message beside it, that is a Typography next to the Loader, usually both inside one Stack with the same visibility condition.
  - `Stack` — what you put a Loader and the real content into so they can swap. The Loader is only the indicator; the swap is two visibility conditions on two siblings.
  - `Image` — if what you want is a static placeholder graphic rather than an animated one. A CONTENT loader always shimmers.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Loader"` gives you a spinning
arc at `md`, sized to fit its own content. No children, no slots, so everything
can be set on the create call.

Two decisions, in this order. `appearance.type` picks the indicator —
`DEFAULT` for the arc, `AI` for the animated mark, `CONTENT` for a skeleton
placeholder. Then `block.visibility` decides when it shows, and that is the only
thing that ever starts or stops it.

A `CONTENT` loader needs a real `appearance.styles.height` in the same call or
it draws nothing. `DEFAULT` and `AI` are fine as they come.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Loader/ai/validate.ts -->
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
| `content` | object |  |  | Loader stores nothing here, and a new one is seeded `{}`. There is no content panel at all — every setting is on `appearance`, and the block-level `visibility` is what turns the loader on and off. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.contentStyle` | enum-closed: dashed, solid |  |  | Which skeleton you get, read only while `appearance.type` is `CONTENT`. Only the exact value `solid` gives the single filled block; `dashed` and an absent key both give the rows of shimmer bars, and so would a third value, which is why one is refused here rather than left to render as bars under a name that promised something else. The two differ in what else they read: the solid one takes `appearance.styles.borderRadius` and rounds itself to `rounded-md` when you set none, while the bars keep a fixed rounding and ignore the radius. Both take `appearance.styles.backgroundColor`. On a `DEFAULT` or `AI` loader this key is stored and ignored. |
| `appearance.size` | any |  |  | How big the spinning arc is: xxs, xs, sm, md, lg, xl, giving diameters of 16, 20, 32, 48, 56 and 64 pixels. Read ONLY while `appearance.type` is `DEFAULT`; the AI mark and the skeleton ignore it entirely, and there is no way to resize the AI mark at all. Absent is not the same as the seeded value: a new loader is seeded `md` (48px), but a loader with the key removed falls back to `sm` (32px). A theme can replace this list with its own sizes, so a value outside it may be real on one app and leave the spinner at its natural size on another — which is why a name the stylesheet does not know is not refused. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object, and the only place a CONTENT loader can get the height it cannot render without. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The box around the indicator: `width`, `height`, `layout`, `margin`, `overflow`, `rotation` and `visibility` apply on every type, and `minHeight` is stored here too even though the builder does not offer it. Two keys are special and only reach the skeleton. `backgroundColor` is the shimmer colour and does nothing on `DEFAULT` or `AI` — it never paints the box either, so setting it on a spinner produces no colour anywhere. On a `CONTENT` loader always set it: left out, the skeleton takes the skeleton colour the theme sets, which in the default theme is a near-white grey that does not show on a white surface, so the loading state reads as a blank gap. A background token such as `bg-quaternary`, or `{ "custom": "#E9E9E9FF" }`, shows. `borderRadius` rounds the `solid` skeleton, is dropped by the `dashed` one and by `AI`, and lands on the spinner where a round arc has nothing to round. Resolve the value shapes with `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.type` | enum-closed: DEFAULT, AI, CONTENT |  |  | Which indicator you get, and it decides which of the other keys are read at all. `DEFAULT` is a spinning arc sized by `appearance.size`. `AI` is a fixed 24x24 animated mark that reads NOTHING else — not the size, not the skeleton colour, not the corner radius. `CONTENT` is a shimmering skeleton placeholder shaped by `appearance.contentStyle`. Absent gives `DEFAULT`. A fourth value is refused here, and the reason is that it would not LOOK wrong if it landed: anything the platform does not recognise renders as the spinner, so a loader meant to be a skeleton would quietly be a spinner instead. Switching an existing loader between `CONTENT` and the other two also changes what sizing it needs — see `appearance.styles`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` and takes a condition object — see `ai-editing/condition-objects.md`. On a Loader it is the whole runtime story: the block has no link to any loading flag and never hides itself, so it animates for as long as it is visible. Bind the condition to whatever is actually loading, and give the content it stands in for the opposite condition so the two swap. **`isLoading` EQUAL `true` on its own is not that condition, and it is the shape that goes dark in exactly the window this block exists for.** A data source has no `isLoading` at all until its request is queued, so before that the leaf is false and the Loader is invisible while the page has nothing to show. Cover the unasked window too — `OR` the loading leaf with a MISSING test on the response. The worked pair is in `ai-editing/condition-objects.md`; do not write the one-leaf version. A condition written at `appearance.visibility` does nothing; `appearance.styles.visibility` is a plain style toggle, not the gate.
- Loader takes no events and declares no methods of its own, so nothing can be wired to it. Neither half of its panel declares an event menu. The only thing readable off a Loader is its own STORED config, as written rather than as rendered — there is no `isLoading` on it, because that flag belongs to whatever is loading.
- Any string key at the appearance root that Loader does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. Only the `DEFAULT` spinner does this — the AI mark and both skeletons drop them — so carry an unfamiliar appearance key forward rather than stripping it.
- On native the skeleton reads `appearance.styles.backgroundColor` and `appearance.styles.borderRadius` too, with its own rules for which values it takes, given in `native/blocks/loader`. The type, the spinner size and the box styles apply there as well.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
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
A Loader writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.appearance.type }}` reads back
the word you set; a key holding a `{{ }}` expression hands back that expression's
TEXT rather than its value, and to get the value you read the thing the expression
itself reads.

There is no `isLoading` on a Loader to read. The loading flag you want belongs to
whatever is loading, not to the indicator showing it.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Loader",
  "content": {},
  "appearance": {
    "type": "DEFAULT",
    "size": "md",
    "styles": {
      "width": "w-fit"
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**`appearance.type` decides which other keys mean anything, and the ones it
switches off are switched off silently.** Check this table before setting a key
you have used on a different type of loader.

| | `DEFAULT` | `AI` | `CONTENT` |
|---|---|---|---|
| `appearance.size` | sizes the arc | ignored | ignored |
| `appearance.contentStyle` | ignored | ignored | picks bars or block |
| `styles.backgroundColor` | paints nothing at all | paints nothing at all | the shimmer colour |
| `styles.borderRadius` | nothing an arc can show | ignored | rounds the `solid` one only |
| the other `styles` keys | size the box | size the box | size the box AND the skeleton |

The `AI` mark reads none of them — it is a fixed 24x24 and no setting changes
it.

**Changing the type of a loader that already exists means rewriting its size in
the same call.** The two shapes want opposite boxes: `CONTENT` wants
`styles.width: "w-full"` with `styles.height: { "custom": "68px" }` and
`styles.minHeight: { "custom": "12px" }`, while `DEFAULT` and `AI` want
`styles.width: "w-fit"` and no height. Leave the old sizing behind and you get
either a skeleton with nothing in it or a spinner floating in a 68px box.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content` — Writing anything under `content` — a message, a label, an `isLoading` flag. Loader has no content keys; the settings are on `appearance` and the on/off switch is `block.visibility`.
- `appearance.styles` — Setting `appearance.type: "CONTENT"` and leaving the sizing alone. A skeleton draws itself to the height the block actually occupies, and a loader seeded `width: "w-fit"` has none — so it renders NOTHING, silently. Give it `styles.width: "w-full"` and a real `styles.height` in the same call; the builder uses `{ "custom": "68px" }` with `minHeight` `{ "custom": "12px" }`.
- `appearance.styles` — Setting `styles.backgroundColor` on a `DEFAULT` or `AI` loader to give it a coloured panel. It paints nothing — not the indicator and not the box. Only the CONTENT skeleton reads it.
- `appearance.type` — Setting `appearance.size` on an `AI` or `CONTENT` loader. Only the `DEFAULT` spinner reads it — the AI mark is a fixed 24x24 and cannot be resized, and a skeleton takes its size from `appearance.styles`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a loader appear only while something loads.** Build it as a PAIR of siblings: the Loader and the real content, each with the
opposite `block.visibility` condition, so one replaces the other. A Loader is
not a wrapper — nothing renders in its place, and there is nothing to put inside
it.

Visibility SHOWS on true, so the Loader's condition describes the LOADING state
and the content's describes the loaded one. Both are ordinary condition objects;
the shape, the operator list and the traps are in
`ai-editing/condition-objects.md`.

Get the direction backwards and the page looks finished while it is still
fetching, then blanks when the data lands — which reads as a data problem rather
than a condition problem, so check the direction first.

**Choosing between the three types.** `DEFAULT` — the spinning arc. Use it for an action in progress: a button that
is submitting, a panel refreshing. Sized by `appearance.size` from 16px to 64px.

`CONTENT` — a skeleton the shape of what is coming. Use it when the layout is
known ahead of the data, so the page does not jump when it lands. `dashed` gives
rows of bars for text, `solid` gives one filled block for an image or a card.
Both need a real height on the block.

`AI` — the animated mark, for generation and assistant work. Fixed at 24x24 and
takes no settings at all.

**Sizing a skeleton to what it is standing in for.** The skeleton fills the block's box, so the box is the whole design. Set
`styles.width` and `styles.height` to the size of the content it replaces —
`{ "custom": "<px>" }` for an exact match, `"w-full"` where it should stretch.

`dashed` fits as many 12px bars as the height allows, with 16px between them,
and shortens the last one to about 70% width when there is more than one. So a
height under about 28px gives a single full-width bar, and a height that measures
zero gives none at all.

`solid` fills the whole box as one shape and rounds itself to `rounded-md`
unless `styles.borderRadius` says otherwise.

**Keys the platform writes and you do not.** `appearance.customStyles` is regenerated from `additional.customCSS` at the
block root every time the page loads, and Loader itself reads nothing from it.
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
