
---
title: 'Icon — show one glyph from the icon library'
type: reference
surface: block
generatedFrom: packages/blocks/src/Icon/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: IconButton, Image, Avatar, Button
---

# Icon — show one glyph from the icon library

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Icon` — builder label "Icon", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `IconButton` — a pressable icon control with button styling, disabled and loading states, and its own methods. Reach for it whenever the icon is a CONTROL rather than decoration — and always on mobile, where an Icon's onClick does not fire.
  - `Image` — renders a picture from a URL. Icon renders a glyph from a fixed registry; pasting an image URL into `content.icon` happens to work for a few prefixes, but Image is the block for it.
  - `Avatar` — a person or entity marker — a photo, initials, a status ring. Not a general-purpose glyph.
  - `Button` — a labelled button that can carry an icon before or after its text. If the icon needs a label beside it, that is a Button, not an Icon plus a Typography.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Icon"` gives you a plus sign at
size `md` on the transparent variant — one glyph is the whole block, so there
are no children to plant and everything can be set on the create call.

The first update is almost always `content.icon`. Resolve the name with
`get_icon_options` and write its `id` back verbatim; a name that is not in the
registry makes the block disappear rather than fall back. Then pick the look:
`appearance.variant` of `transparent` for a bare tinted glyph, `featured` for
a filled shape, and set the colour key that matches — `transparent.color` or
`featured.color`. There is no flat `appearance.color`.

No methods of its own, and nothing is pre-wired. `onClick` is the only event Icon takes;
add it with `update_event_actions`. Its one slot holds a custom tooltip and you
never create it yourself — see the Notes.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Icon/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `tooltip` and `badge`, each independent of the other. BOTH are web-only: a native app drops the whole `addOns` object, so an icon carrying a tooltip and a badge renders as a bare glyph there. |
| `content.addOns.badge.color` | any |  |  | Which status colour the badge takes. The complete built-in set is error, success, warning, info, and `error` when absent. Watch `info`: it renders GRAY, not blue — the pill underneath has no blue, so `info` is mapped onto the neutral one. A theme can declare its own badge-colour dimension and replace this list. A name outside it is not refused and not dropped: the badge still draws, falls back to the pill's own gray, and carries the name you wrote as a `data-badgeColor` attribute, which is how theme CSS colours a custom one. |
| `content.addOns.badge.size` | enum-closed: sm, md, lg |  |  | How big the badge is: sm, md or lg, and `sm` when absent. It sizes the pill only — the icon under it keeps `appearance.size`. |
| `content.addOns.badge.text` | text |  |  | The label inside a `text` badge, and it is translatable. Empty or absent renders NOTHING AT ALL — not an empty pill, no badge — which is exactly what the builder seeds when someone switches the badge on, so a badge that was turned on and never filled in looks like the feature did not work. Ignored on a `dot` badge. |
| `content.addOns.badge.type` | enum-closed: text, dot |  |  | What the badge IS. `text` (the default when absent) shows a small pill carrying `text`; `dot` shows a coloured dot and ignores `text` entirely. Reach for `dot` when the badge only has to signal "something here" — it needs no text and so cannot come out blank. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; Icon takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. This is where a NEW tooltip goes. Icon also recognises a flat shape of its own: `{ text, placement, width }`. On read the text becomes the tooltip content, the placement carries over, `top` fills in for a missing placement, and `width` is dropped because nothing reads it. Never write the flat shape and never remove one that is already there; write new tooltips in the shape above. |
| `content.icon` | icon name +conditional |  | yes | the glyph; with no icon the block renders nothing at all. The glyph, and the whole payload of this block. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action you want it to perform: the bin is found by "trash" and never by "delete". A name a `{{ }}` binding resolves to that the registry does not hold renders NOTHING — the whole block disappears, silently, with only a console line. It also takes a conditional value, so the glyph can follow app state; every branch has to be a real name, because a branch that misses makes the block vanish rather than fall back. A picture address ending .png .jpg .jpeg .gif .webp renders through an `<img>`, where the colour keys no longer reach it. `http://` is not a picture address. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase CSS properties that lands on the glyph as an inline style, over anything `appearance.styles` set. On a MOBILE app leave it alone: every builder save re-derives it from `additional.customCSS` at the block root and DELETES it when that string is gone — put the styles in `additional.customCSS` as a JSON object instead. On a WEB app nothing writes it and nothing clears it, and `additional.customCSS` there is plain CSS text that never becomes this key — so writing this key by hand is a real way to style the glyph, alongside plain CSS in `additional.customCSS`. |
| `appearance.featured` | object |  |  | One key, `color`. Read on the `featured` variant. |
| `appearance.featured.color` | text +conditional |  |  | The background scheme on the `featured` variant, not a palette token — it names a whole treatment, so `error` gives the error-tinted disc rather than an error-coloured glyph. The picker offers brand, gray, error, success, warning, white, clear, blue-light, blue, indigo, purple, fuchsia, cyan, lime, and the filled shape also styles violet, pink, orange, transparent — all eighteen render. Absent gives `white`, which is also what a new Icon is seeded. A theme can declare its own colour dimension and replace the picker's list, so a name outside it may be real on one app. A name that is in NEITHER list renders a bordered box with no fill and no tint — nothing is reported. It also takes a conditional value. It is read only while `appearance.variant` is `featured`; on `transparent` it is stored and ignored. |
| `appearance.size` | any |  |  | How big the glyph is: xs, sm, md, lg, xl, seeded `md`. A theme can replace this list with its own sizes, so a value outside it may be real on one app and leave the icon at its natural size on another. On the `transparent` variant the five built-in steps draw the glyph at 12, 16, 20, 24 and 32px (the `size-lg` to `size-4xl` classes). On the `featured` variant it also sizes the surrounding shape — a 24, 32, 40, 48 or 56px chip — and it doubles as the badge's positioning scale — changing the size moves the badge with it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Icon's own panel offers layout, padding, margin, borderRadius, visibility and rotation; the block hands the whole object to the shared style processor, so a key outside that list is applied too rather than dropped. Note that the GLYPH is sized by `appearance.size` — a `height` or `width` written here sizes the box around it, not the icon. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.transparent` | object |  |  | One key, `color`. Read on the `transparent` variant. |
| `appearance.transparent.color` | any +conditional |  |  | Only the two stored forms are accepted: a plain string, or `{ "custom": "<css colour>" }`. The glyph tint on the `transparent` variant. A `text-*` design token is the normal value — search them with `get_color_tokens`, and the everyday ones are text-primary (the seeded value), text-secondary, text-tertiary, text-white, text-brand-primary and the status trio text-error-primary, text-warning-primary, text-success-primary. A theme can replace that list with its own, so a token outside it may be real on one app. Raw CSS also reaches the glyph: a hex, an `rgb()`, a named colour or a `var(--token)` is applied as an inline style, and `{ "custom": "#RRGGBB" }` is applied the same way. Anything else is treated as a CSS class name — so a token that does not exist paints nothing and reports nothing. It is read UNCONDITIONALLY, not only on the transparent variant: under `featured` the token form is dropped but a raw-CSS value here still tints the glyph over the featured background, which is the usual reason a featured icon comes out the wrong colour. |
| `appearance.variant` | enum-closed: transparent, featured |  |  | Which of the two looks you get, and which colour key is read. `transparent` is the bare glyph tinted by `appearance.transparent.color`; `featured` wraps it in a filled shape whose scheme comes from `appearance.featured.color`. Only the exact value `transparent` gives the bare glyph. Anything else, INCLUDING leaving the key out, renders the filled featured shape — so an Icon with no variant is a filled badge, not a plain icon. The builder shows this control in the Content section and labels the two "Default" and "Fill", but it is stored on `appearance`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the icon permanently visible, and the `visibility` inside `content.addOns.tooltip.appearance` is a different key that gates only the tooltip.
- Icon takes exactly one event, `onClick`, stored at the block root as `block.events`. It is never pre-wired — nothing fires until you add it — and attaching one is also what gives the icon a pointer cursor. There is no `onMouseEnter` and no `onLongPress`. Wire it with `update_event_actions`. If the Events section above is empty, that is the collector, not the block: the event menu only exists on an Icon that already carries an event.
- Icon declares no methods of its own. To change what an icon shows at runtime, bind `content.icon` to a variable and write the variable instead.
- A native app renders the glyph and nothing around it. The tooltip and the badge are both dropped, and `onClick` never fires there — the native renderer emits no events at all, so an action wired to an Icon works on web and is dead on mobile. `appearance.styles`, both colour keys and `additional.customCSS` all apply on native. `appearance.size` applies too, EXCEPT on a `transparent` icon that also carries an onClick: there the size is dropped and the glyph comes out at its natural size, so a mobile page that needs both is better off on the `featured` variant, where the size applies either way.
- Any string key at the appearance root that Icon does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. So carry an unfamiliar appearance key forward rather than stripping it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.tooltip` | — | Holds a custom block shown inside the tooltip. Switched on by setting `content.addOns.tooltip.type` to `slot`; a `text` tooltip needs no slot. Created and destroyed by that value, never by you. See `concepts/add-on-slots.md`. |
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
Icon writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.icon }}` and
`{{ <id>.appearance.variant }}` read back what you set; a key holding a `{{ }}`
expression or a conditional-value object hands back that expression or object rather
than the glyph it settled on.

Because the block writes nothing, the settled glyph is not on state anywhere — to
know which one it picked, read the thing the expression itself reads. An Icon holds
no user data of its own.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Icon",
  "content": {
    "icon": "Plus"
  },
  "appearance": {
    "variant": "transparent",
    "featured": {
      "color": "white"
    },
    "transparent": {
      "color": "text-primary"
    },
    "size": "md"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The colour key you set depends on the variant, and the two are not cleanly
separated.** `appearance.transparent.color` is read on EVERY render, whichever
variant is active. On `featured` its token form is dropped, but a raw CSS value
left there — a hex, an `rgb()`, a named colour — still paints the glyph on top
of the featured background. So a featured icon coming out the wrong colour is
usually a stale hex in `transparent.color`, not a problem with
`featured.color`.

**A colour that is not a real token fails as silence.** The reader treats a
token-shaped string as a CSS class name and hands anything else to the browser as
a raw colour. A misspelt token is therefore a class that does not exist: no
colour, no warning, no fallback. Search the real ones with `get_color_tokens`.

**Its one slot is driven by config, not created by you.**
`component.slots.tooltip` comes into existence when
`content.addOns.tooltip.type` is set to `slot`, and goes away with it, taking
whatever is inside it. Set the VALUE and read the slot back with
`get_slot_options`, which marks it `autoManaged` and names the value that
drives it in `drivenBy`. A plain text tooltip needs no slot at all.

**Three of Icon's features do nothing in a native app**: the tooltip, the badge
and `onClick`. The native renderer drops the whole `addOns` object and emits no
events, so an action wired to an Icon is web-only. If a mobile app needs a
pressable glyph, use an IconButton.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.badge.text` — Switching the badge on and leaving `text` empty. A `text` badge with no text renders nothing; give it text or set `type: "dot"`.
- `content.addOns.tooltip` — Writing a tooltip as `{ text, placement, width }`. That shape still renders, but `width` does nothing and the current keys are different.
- `content.icon` — Guessing an icon name because it sounds right. An unknown name is refused — confirm the name with `get_icon_options` first, which returns it as `exactMatch` if it is real.
- `content.icon` — Searching the registry for the ACTION instead of the object. "delete" matches nothing; the bin glyph is found by "trash".
- `appearance.customStyles` — Setting `color` in this object on web while `appearance.transparent.color` holds a plain CSS colour such as `fuchsia`. A colour like that becomes an inline style that is merged AFTER this object, so it wins and the `color` written here does nothing. A theme token id does not do this — it becomes a class instead. This applies on the `featured` variant too, because the colour is read from `appearance.transparent.color` either way.
- `appearance.transparent.color` — Reaching for a flat `appearance.color`. Icon has no such key — the colour lives under `appearance.transparent.color` or `appearance.featured.color`, and you set the one matching the active variant.
- `appearance.variant` — Leaving `appearance.variant` out and expecting the plain glyph. Absent renders through the FEATURED path — the filled shape — not the transparent one.
- `appearance.variant` — Storing `variant` under `content` because the builder shows it in the Content section. It is stored at `appearance.variant`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Getting a real icon name.** `get_icon_options` takes several search terms in one call, so ask for every icon you
are about to set at once. Search the OBJECT the glyph depicts rather than the
action you want it to perform — the bin is found by "trash" and never by
"delete", the exit door by "logout", the pencil by "edit" or "pen". Passing a
full name you already have is how you confirm it exists: it comes back under
`exactMatch`, or the term lands in `notFound`. A term that matches nothing
returns no approximate icon, so recover by searching a different word for the
same object, or browse by `category` alone.

Write the `id` back exactly as returned. The full rule, shared with every
icon-taking key on the platform, is `concepts/icon-names.md`.

**Making one icon change with the data.** `content.icon` takes a conditional value, so the glyph can follow app state — an
open/closed eye, a tick that becomes a cross. A plain `{{ }}` binding works too.

Whatever it resolves to has to be a real registry name on EVERY branch, including
the default. A branch that resolves to nothing does not fall back to the default
glyph: the block renders nothing at all until the state changes back. Confirm
each branch's name with `get_icon_options` before writing the condition.

**The corner badge.** `content.addOns.badge` puts a small pill or dot at the top corner of the glyph —
a notification count, an unread mark. Two things catch people out.

A `text` badge with no text renders NOTHING, and empty text is exactly what the
builder seeds when someone switches the badge on, so a badge can look broken when
it is simply blank. Give it text, or use `type: "dot"`, which needs none.

Badge colour `info` renders GRAY. There is no blue in the underlying pill, so
`info` is mapped onto the neutral colour. Use `error`, `success` or
`warning` when the colour has to carry meaning.

The badge is web-only.

**Making an icon clickable.** Add an `onClick` with `update_event_actions`; nothing is pre-wired and there is
no other event. The icon picks up a pointer cursor once an event exists, which is
the only affordance it gets — no hover fill, no pressed state, no disabled or
loading state.

If the icon is a real control, use an IconButton instead. It has the states, it
exposes methods, and its click works in a native app — an Icon's does not.

**Custom CSS on an icon.** `appearance.customStyles` is a flat object of camelCase CSS properties, and Icon
reads it into the glyph's inline style — over anything `appearance.styles` set.

Where you write depends on the app. On a MOBILE app write `additional.customCSS`
at the block root and leave `appearance.customStyles` alone: every save re-derives
it from that string, and DELETES it when the string is gone. On a WEB app nothing
derives it, so what you write stays put — and `additional.customCSS` on web is
plain CSS text that never turns into this key. Both routes work on web.

`additional.htmlAttributes` is the other block-root key you set by hand — its
shape is in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
