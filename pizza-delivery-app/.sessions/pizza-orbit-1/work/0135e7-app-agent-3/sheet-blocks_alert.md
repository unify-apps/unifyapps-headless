
---
title: 'Alert — announce a status in a coloured banner'
type: reference
surface: block
generatedFrom: packages/blocks/src/Alert/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md
instead: Tag, Typography, Card
---

# Alert — announce a status in a coloured banner

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Alert` — builder label "Alert", category Rich.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Tag` — a small inline status pill that sits beside other content. Alert is a full-width banner that owns its row — reach for Tag when you are labelling something rather than announcing something.
  - `Typography` — plain text with no framing. If you do not want the border, the background and the icon, an Alert is a Typography with extra steps.
  - `Card` — a framed container you put arbitrary blocks inside. An Alert has a fixed shape — icon, title, description, one link button — and takes no children at all.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**A leaf, and display-only.** `create_block` with `componentType: "Alert"` gives
you a neutral banner already carrying a title, a description and an
`InfoCircle` icon, so a new Alert is never blank. It takes no children and has
no slots, so one call mints the whole block and its props go in that same call.

The first edit a maker almost always needs is `appearance.variant`, which is the
only key that colours the banner, and `content.title` / `content.description`,
which arrive holding placeholder text rather than nothing — an Alert left alone
ships the words "Alert" and "This is an alert message."

An Alert ANNOUNCES. It has no click behaviour of its own and no way to be
dismissed; the one interactive thing in it is the link button, which exists only
while `content.linkUrl` is set.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Alert/ai/validate.ts -->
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
| `content.description` | text |  |  | The supporting line under the title. Absent, no description line is rendered. It is NOT line-capped in this block, so it wraps as far as it needs to. Read as literal text unless `content.descriptionType` is `MARKDOWN`. |
| `content.descriptionType` | enum-closed: PLAIN_TEXT, MARKDOWN |  |  | Whether `content.description` is read as plain text or as Markdown. It does NOTHING on its own — the Markdown branch is only taken when `description` is also set — and anything other than the exact string `MARKDOWN` renders the description as literal text. So Markdown written into `description` with this key absent ships the asterisks and hashes to the screen. Seeded `PLAIN_TEXT`. |
| `content.linkText` | text |  |  | The button's label. Absent, the button shows the raw `content.linkUrl` instead, so a long address ends up as the label. It has no effect of its own: with no `content.linkUrl` there is no button to label. |
| `content.linkUrl` | text |  |  | The address the banner's one button opens, and the key that decides whether that button exists at all. With no `linkUrl` there is no button, whatever `content.linkText` says. The button ALWAYS opens in a new tab — it is rendered as an anchor with `target="_blank"` and nothing configures that — so do not use it for in-app navigation you want to happen in place; wire an `onClick` action on another block for that. |
| `content.title` | text |  |  | The bold first line. Absent, no title line is rendered at all and the description moves up — it does not leave a blank row. It is capped at ONE line and the overflow is ellipsised, on every size and every layout, so a title long enough to wrap is a title the reader never sees the end of. Put the detail in `content.description`, which is not capped here. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.startDecorator` | icon name +conditional |  |  | The icon shown at the start of the banner, seeded `InfoCircle`. Search `get_icon_options` for the OBJECT the glyph depicts, never the action, so the bin is found by "trash" and never by "delete". A `{{ }}` binding that resolves to an unknown id renders NO icon and leaves the rest of the banner unaffected, with nothing on screen to say so. This key also accepts a conditional value object, so the icon can change with the data. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Alert's own panel offers width, minWidth, maxWidth, layout, visibility, borderStroke, borderRadius, backgroundColor and rotation — and `borderStroke` is never stored under that name, it splits into `borderWidth`, `borderStyle` and `borderColor`. Read a key's legal values and its stored shape with `get_style_options`; a wrong token renders nothing and reports nothing. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Framing and sizing for the banner box. A new Alert is seeded `{ "borderWidth": { "all": "border" } }` — `borderWidth` is a DIRECTIONAL key, so its value sits under a direction rather than at the key itself. Colour the banner with `appearance.variant`, which is what sets its background, border and text together; reach for `backgroundColor` here only when you want a colour the five statuses do not offer, and write it as `{ "custom": "#RRGGBBAA" }` — a bare CSS colour string at a style key is appended as a CLASS NAME and paints nothing. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | enum-closed: brand, default, error, warning, success |  |  | Which status the banner announces, and the only key that colours it: `brand`, `default`, `error`, `warning` or `success`. It sets the background, the border colour, the text colour and the icon tint together. Absent behaves as `default` — the block substitutes it — so leaving it out is safe. A value OUTSIDE the five is not: it is not refused at runtime and it paints nothing, leaving a bordered box in the page background colour with default text, while the icon keeps a colour of its own. Every new Alert is seeded `default`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A raw `{{ }}` boolean string is not a condition object and does nothing there.
- Alert is display-only. The block never hands the shared component an `onClose`, so there is no dismiss control and no event behind one — an alert that has to go away is one whose `block.visibility` condition stops being true.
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
Alert declares no state schema, but its runtime state mirrors its STORED config, so
`{{ <id>.content.title }}`, `{{ <id>.content.description }}` and
`{{ <id>.appearance.variant }}` all read back. What comes back is what is stored,
NOT what the block rendered: a key holding a `{{ }}` expression hands that
expression's text back rather than its value, so an Alert is no way to pass a
computed value on to something else. There is no user data in one either — nobody
types into it and nobody dismisses it — so this is worth knowing mainly to avoid
hunting for a value it never holds.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Alert",
  "content": {
    "title": "Alert",
    "descriptionType": "PLAIN_TEXT",
    "description": "This is an alert message."
  },
  "appearance": {
    "variant": "default",
    "startDecorator": "InfoCircle",
    "styles": {
      "borderWidth": {
        "all": "border"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Only a MISSING `appearance.variant` falls back.** The block coalesces `null` and
`undefined` to `default`, and nothing else. An EMPTY STRING is not nullish, so it
passes through both that fallback and the component's own default parameter,
reaches the colour map, matches nothing, and paints an uncoloured box. So clearing
the variant is not the same as removing it, and neither is reported.

**The banner cannot be closed, and there is no key that makes it closable.** The
shared component behind it does render a close button when it is given an
`onClose`, and the block never gives it one — so `dismissible`, `closable` and
`onClose` are all keys that store cleanly and do nothing. An alert that has to go
away is one whose `block.visibility` condition stops being true.

**The title is capped at one line and the description is not.** The cap is on the
block's own layout and no key lifts it, so a title long enough to wrap is a title
whose end nobody reads. When the message is longer than a few words, the title
carries the status and `content.description` carries the message.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.linkUrl` — Setting `content.linkText` on its own and expecting a button. Without `content.linkUrl` beside it no button is built, nothing is refused, and the label is simply dropped.
- `appearance.startDecorator` — Guessing an icon name because it sounds right. An unknown name is refused — confirm it with `get_icon_options` first, which returns it as `exactMatch` when it is real.
- `appearance.variant` — Writing a colour word (`info`, `danger`, `red`, `neutral`) instead of one of the five. It stores cleanly, is never refused, and paints an uncoloured box — which reads as a styling bug rather than a wrong value.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making the banner say something conditional.** The banner has no branching of its own, and two different keys look like they might.

`block.visibility` decides whether the Alert is on the page at all, and it SHOWS on
true. `appearance.startDecorator` accepts a conditional value object, so the ICON
can change with the data while the rest of the banner stays put.

Nothing makes `appearance.variant` conditional through a stored condition object —
it takes a plain string or a `{{ }}` binding that resolves to one of the five. If
the colour has to change with the data, bind it and make sure every branch of that
expression resolves to one of `brand`, `default`, `error`, `warning` or
`success`; a branch that resolves to anything else paints an uncoloured box.

**The link button always leaves the page.** `content.linkUrl` renders an anchor with `target="_blank"` hardcoded, so the
address always opens in a new tab and no key changes that.

That makes it right for a help article or an external reference and wrong for
"go to the next step in this app". For in-app navigation put a Button block beside
the Alert and wire a navigate action on it, where the destination and the
in-place/new-tab choice are both yours.

**Markdown needs both keys.** `content.descriptionType: "MARKDOWN"` only does anything while `content.description`
also holds something — the block tests both before taking the Markdown branch.

The failure runs the other way too, and it is the common one: Markdown written into
`content.description` while `descriptionType` is absent or `PLAIN_TEXT` renders the
asterisks and hashes literally on screen. Set both keys together, always.

Only the description is parsed. `content.title` is plain text on every path.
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
