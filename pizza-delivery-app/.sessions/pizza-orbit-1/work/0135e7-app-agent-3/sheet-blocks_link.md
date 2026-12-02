
---
title: 'Link — send someone somewhere, as text or as a whole clickable area'
type: reference
surface: block
generatedFrom: packages/blocks/src/Link/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md
instead: Button, Typography, Card
---

# Link — send someone somewhere, as text or as a whole clickable area

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Link` — builder label "Link", category Basic.
- **Kind:** composite.
- **Not to be confused with:**
  - `Button` — the block for an ACTION — submitting, saving, opening a modal — with its own variants and loading state. A Link is for going somewhere. When the thing being clicked changes data rather than location, it is a Button.
  - `Typography` — plain text. A Link is Typography that navigates; if there is no destination and no click behaviour, it should be a Typography.
  - `Card` — a framed container. A `block`-type Link and a Card both wrap content, but the Link makes the whole area navigate — put a Card INSIDE a block-type Link when you want both.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Two blocks in one, chosen by `content.type`.**

`inline` — the default, and what an absent key behaves as — is a piece of clickable
text. `create_block` with `componentType: "Link"` gives you one already saying
"Click here", underlined on hover and coloured brand. Set `content.url` and
`content.label` and it is finished.

`block` turns the whole link into a clickable AREA. Setting that value creates a
`body` slot for you, already holding a Stack with a text block inside it, and the
link then renders that slot instead of its label. This is how a whole card becomes
one link. Set the value and read the slot back with `get_slot_options` — never
author the slot yourself.

A Link needs no `content.url` to be useful: with an `onClick` wired and no url it
is a text button that navigates nowhere.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Link/ai/validate.ts -->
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
| `content.label` | text |  |  | The words the user reads. Absent, the link falls back to showing the raw `content.url`, so a link with neither renders as nothing clickable at all. In `block` mode this is only a FALLBACK: it is used when the body slot is empty and ignored the moment the slot holds something. |
| `content.openInNewTab` | object |  |  | Whether the link opens in a new tab, and the one key on this block that is never written as a bare value. It is always an OBJECT: `{ "value": true }` to open a new tab, `{ "value": false }` for the seeded off state, or `{ "value": "conditions", "conditions": <condition object> }` to let the data decide. A bare `true` is not a shorter spelling of the first — it makes the whole block fail to render, so the link disappears rather than opening in the wrong place. A `{{ }}` binding fails the same way for the same reason: it has to resolve to one of the three OBJECTS, and one resolving to a plain boolean takes the block down, so make this follow the data with the `conditions` form rather than with a binding. An empty `{}` is worse than useless: it matches none of the three and opens a new tab anyway. Absent is the safe way to say no. Turning it on also adds `rel="noopener noreferrer"`, so the new tab cannot reach back into the app. |
| `content.type` | enum-closed: inline, block |  |  | Which of the two shapes this link takes. `inline` is a piece of clickable text and is what an absent key behaves as. `block` turns the whole link into a container and renders whatever is in its `body` slot instead of the label — a card, a row, an image, anything. Setting `block` CREATES that slot for you, already holding a Stack with a "Click here" text inside it, so read the slot back with `get_slot_options` rather than authoring it. Setting it back to `inline` DELETES the body slot and everything inside it, with no warning and no way back — move anything worth keeping out first. |
| `content.url` | text |  |  | Where the link goes. Absent, the link still renders and still fires its `onClick`, it just navigates nowhere — so a Link used purely to trigger an action is a legitimate thing with no `url` at all. An in-app path and an outside address both work here. Note that this is a plain address, not an action: to decide the destination at runtime, bind it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | any |  |  | The link colour. The built-ins are `brand`, `neutral` and `error`, and `brand` is both the seeded value and what an absent key behaves as. A themed app can add its own colours to this key, so a value outside the three is not necessarily wrong and nothing refuses one. The value is not a colour the block paints — it is handed to the theme as a styling hook, so a value the app's theme does not define paints nothing of its own and the link is left showing whatever `appearance.styles.color` gives it, which on a new Link is the seeded brand token. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. Greys the link out and stops it navigating. A plain `true`/`false`, a `{{ }}` binding resolving to one, or a condition object (`{ "type": "boolean", "payload": true }`). It is NOT the `{ "value": … }` wrapper `content.openInNewTab` takes: an object of that shape is no condition, stays truthy, and disables the link for good. |
| `appearance.endDecorator` | icon name +conditional |  |  | An icon beside the text. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action. An unknown id a `{{ }}` binding resolves to renders no icon and the link is otherwise unaffected. This key also takes a conditional value object, so the icon can follow the data. Drawn at the END of the text instead of before it. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.startDecorator` | icon name +conditional |  |  | An icon beside the text. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action. An unknown id a `{{ }}` binding resolves to renders no icon and the link is otherwise unaffected. This key also takes a conditional value object, so the icon can follow the data. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Link's own panel offers layout, visibility and rotation, and the block additionally reads the four text-colour keys its seed writes — `color`, `hoverColor`, `activeColor` and `fontWeight`. Read a key's legal values with `get_style_options`. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. A new Link is seeded with three of these already set — `color: "text-brand-tertiary"`, `hoverColor` and `activeColor` — which is what gives it its link colouring. Changing `appearance.color` does NOT clear them, so a link that still looks brand-coloured after a colour change is one whose seeded style keys are still in place; clear them too. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.underline` | enum-closed: none, hover, always |  |  | When the underline shows: `none`, `hover` or `always`. Seeded `hover`. It is the only thing that marks the text as clickable when the colour is the same as the surrounding text, so `none` on a neutral-coloured link leaves nothing to tell a reader it is a link. |
| `appearance.variant` | any |  |  | The text size and style, from the shared typography scale — the same values a Typography block takes, `text-sm` being the seeded one. It is applied as a class alongside the link's own, so it sets the size and the line height together. |
| `appearance.weight` | any |  |  | The font weight, from the shared typography scale, `regular` being the seeded one. Set it with `variant` rather than reaching for `appearance.styles.fontWeight`, which is a second way to say the same thing. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A raw `{{ }}` boolean string is not a condition object and does nothing there.
- An appearance key this block does not know is not ignored — it is passed through as a theme VARIANT DIMENSION. `Link.tsx` collects every appearance key outside its own known set and turns each into a `data-` attribute the theme styles against. So a misspelled appearance key does not error and does not warn; it becomes a styling hook nobody defined, and the setting it was meant to be simply never happens.
- The body slot exists only while `content.type` is `block`. Placing a block into it on an `inline` link stores the slot and renders none of it, and the next switch of `content.type` deletes it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Composite:** flagged composite, but no scaffold is registered here — see **Notes** for what a fresh block actually contains (a composite flag alone does not mean children are planted at create).
- **Addressing:** One slot, `body`, and it exists only while `content.type` is `block`. Do not create it — set `content.type: "block"` and read the slot back with `get_slot_options`, which returns it as `autoManaged` with `content.type` named as what drives it.
- **Accepts:** any block, at any depth — the slot arrives holding a Stack, so place into that.
- **How many:** exactly one block in the slot, which is why the scaffold puts a Stack there.
- **Notes:** Switching `content.type` back to `inline` DELETES the slot and its whole subtree. Nothing warns and nothing is recoverable, so move anything worth keeping out of the slot first.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.body` | Stack | Panel label "Body". |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the link, on both shapes. It fires alongside the navigation rather than instead of it, so a link with a `content.url` AND an `onClick` does both — leave the url out when the click should only run the action. |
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
Link declares no state schema, but its runtime state mirrors its STORED config, so
`{{ <id>.content.url }}` and `{{ <id>.appearance.disabled }}` both read back. What
comes back is what is stored, NOT what the block rendered: a key holding a `{{ }}`
expression hands that expression's text back rather than its value. A Link holds no
user data either — nobody types into it and it remembers nothing about being
clicked — so there is no "was this clicked" value to read. Count clicks by wiring
`onClick` to something that stores a value.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Link",
  "content": {
    "type": "inline",
    "label": "Click here",
    "openInNewTab": {
      "value": false
    }
  },
  "appearance": {
    "variant": "text-sm",
    "weight": "regular",
    "color": "brand",
    "underline": "hover",
    "disabled": false,
    "styles": {
      "color": "text-brand-tertiary",
      "hoverColor": "hover:text-brand-secondary",
      "activeColor": "active:text-brand-secondary"
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**`appearance.disabled` and `content.openInNewTab` take OPPOSITE shapes, and they sit
two lines apart.** `openInNewTab` is always a `{ "value": … }` wrapper and never a bare
boolean; `disabled` is a bare boolean, a `{{ }}` binding or a condition object
(`{ "type": "boolean" | "filter", "payload": … }`, the shape its panel writes), and
never a `{ "value": … }` wrapper. Swap them and both fail, in different ways. A
`{ "value": false }` wrapper at `disabled` is no condition, an object is truthy,
and the link is disabled forever. A bare boolean at `openInNewTab` is worse: the
block does not render at all, so the link disappears off the page.

**Going back to `inline` destroys the body.** The switch to `block` builds a slot
and the switch back deletes it, along with every block anyone put inside. There is no
warning and no undo through the tools, so treat a type change on an existing
block-type link as a delete.

**A misspelled appearance key does not fail loudly — it becomes a theme hook.** This
block collects every appearance key it does not recognise and turns each into a
styling attribute for the theme. So `appearance.colour`, `appearance.textColor` or
`appearance.underlineStyle` are all accepted, all silent, and all do nothing. If a
setting is not taking effect, check the key against the contract table before
checking the value.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.openInNewTab` — Writing `content.openInNewTab: true`. It is not a shorter form of `{ "value": true }` — a bare boolean takes the whole block down, so the link vanishes instead of opening in the wrong place.
- `content.type` — Creating the `body` slot by hand. It is driven by `content.type` — set the value and read the slot back with `get_slot_options`, which returns it as `autoManaged`.
- `content.type` — Switching back to `inline` to "simplify" a block-type link. That DELETES the body slot and every block inside it.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The label is a fallback chain, not a required key.** What renders is `content.label`, and failing that `content.url`. So a link with a url
and no label shows the raw address as its text, which is rarely what anyone wants and
is easy to miss when the address is short.

A link with NEITHER renders nothing at all — an empty clickable region with no text
in it. That is the state to check for when a link "disappeared".

In `block` mode the label is the fallback for the SLOT: it shows while the body slot
is empty and is ignored the moment anything is in there. So a block-type link that
still shows "Click here" has an empty body.

**A new tab, safely.** `content.openInNewTab` is ALWAYS wrapped. There are exactly three shapes:

```json
{ "value": true }
{ "value": false }
{ "value": "conditions", "conditions": { … a condition object … } }
```

A bare `true` is not a shorthand for the first: it makes the block fail to render
outright, so the link disappears rather than opening in the wrong place. An empty
`{}` matches none of the three and opens a new tab anyway, which is the opposite of
what an empty object looks like it means. Leave the key out when you want the same
tab.

Turning it on also sets `rel="noopener noreferrer"`, so the page you open cannot
reach back into the app. That is automatic and there is no key that turns it off,
which is the right default and worth knowing when someone asks why a popup cannot
talk to its opener.

**The seeded colour lives in two places.** A new Link carries `appearance.color: "brand"` AND three style keys that also colour
it — `styles.color`, `styles.hoverColor` and `styles.activeColor`, all pointing at
brand tokens.

So changing `appearance.color` alone often looks like it did nothing: the seeded
style keys are still there and still painting. Clear them, or set them to the new
colour, when you change the link's colour.

`appearance.color` itself is theme-extensible — `brand`, `neutral` and `error` are
the built-ins, and a themed app may define more — so a value outside the three is not
automatically a mistake.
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
