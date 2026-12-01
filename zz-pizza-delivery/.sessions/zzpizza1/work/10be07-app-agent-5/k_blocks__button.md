
---
title: 'Button — trigger an action when clicked'
type: reference
surface: block
generatedFrom: packages/blocks/src/Button/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: IconButton, Link, ButtonGroup
---

# Button — trigger an action when clicked

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Button` — builder label "Button", category Button.
- **Kind:** composite.
- **Not to be confused with:**
  - `IconButton` — a button whose whole face is an icon, with no text label. Reach for it when there is no room for words; a Button with a `startDecorator` still shows its label.
  - `Link` — navigates and renders as text. Use it for "go somewhere", and a Button for "do something" — a ghost Button is the usual middle ground.
  - `ButtonGroup` — a set of related buttons sharing one selection. Not a container you drop Buttons into.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
`create_block` with `componentType: "Button"` gives you a brand, solid,
medium button labelled "Button", sized `w-fit` so it hugs its text, and nothing
inside it. Set the real label on `content.value`.

Wire the click with `update_event_actions` — nothing is attached for you UNLESS
you are building a form button, where `content.type` plus `content.formBlockId`
does the wiring itself. Read the legal event list with `get_interaction_options`.

Its two slots are both config-driven: neither is created by hand. Set
`content.contentMode: "custom"` for a custom label, or
`content.addOns.tooltip.type: "slot"` for a rich tooltip, then read the slot back
with `get_slot_options`.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Button/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `reCaptcha` and `tooltip`, each independent of the other. |
| `content.addOns.reCaptcha.reCaptchaSiteKey` | text |  |  | The Google reCAPTCHA site key. Its PRESENCE is the switch: with a key set, the click is verified before onClick fires — only onClick is gated, onMouseEnter and long-press are not — and the block starts exposing `reCaptchaToken`. Remove the key and both the verification and that state go away. |
| `content.addOns.reCaptcha.reCaptchaVersion` | enum-closed: reCaptchaV3, reCaptchaV2 |  |  | `reCaptchaV3` scores the user invisibly; `reCaptchaV2` can interrupt them with a challenge. Read only when a site key is set. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; Button takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. This is where a NEW tooltip goes. |
| `content.contentMode` | enum-closed: text, custom |  |  | Where the label comes from. `text` (the default when absent) renders `content.value`. `custom` renders the `content` SLOT instead and `content.value` stops being displayed — so switching to `custom` without filling that slot gives you a button with nothing in it. Read the slot back with `get_slot_options` after setting this. |
| `content.formBlockId` | text |  |  | The id of the Form this button submits or resets. It is read ONLY while `content.type` is `submit` or `reset`; on a `default` button it is stored and ignored. A wrong id is silent — the runtime still attaches its click handler, the method call finds no block, and nothing happens. Find the real id with `get_blocks` before writing it. Anything that should run once the form has actually submitted goes on the FORM's own `onSubmit` event, not on this button: the button emits `onClick`, `onMouseEnter` and `onLongPress` and nothing else, so an `onSubmit` stored on it never fires. |
| `content.type` | enum-closed: default, submit, reset |  |  | What the button does, not how it looks. `default` is an ordinary button you wire yourself. `submit` and `reset` are the form pair: set one of them TOGETHER with `content.formBlockId` and the runtime attaches its own onClick that calls `submitForm` or `resetForm` on that form — nothing is written into `block.events`, so you will not see it there. Set either half alone and nothing happens at all. Absent behaves as `default`. |
| `content.value` | text |  | yes | the button label. The visible label, and it is translatable. The builder calls this field "Text", so a request naming a button by what it SAYS is asking about this key rather than the display name. A non-string binding is stringified rather than refused, by plain string interpolation — a number or a boolean reads fine, an object comes out as `[object Object]`. A button whose label is missing altogether, or null, still renders — as a non-breaking space — keeping its full shape while showing no words. That is not a state worth leaving behind, which is why the label is demanded up front rather than caught later. It is not rendered at all while `content.contentMode` is `custom`. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.className` | text |  |  | Raw class names appended to the button. Prefer `appearance.styles`, which is themed and survives a design-system change; reach for this only when a class already exists that you must attach. |
| `appearance.color` | text |  |  | The semantic role, not a palette token — `danger` is the destructive-action button, `brand` the primary one. Built in: brand, neutral, danger, success. Absent renders as `brand`. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares does NOT fall back to `brand` — the button loses its background, border and text colours outright. Colour and `variant` are styled as a pair, so an unrecognised value in either strips both. |
| `appearance.customStyles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the compiled output of the custom-CSS feature rather than a style key of its own. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Never write a new one; carry an existing value forward untouched. Reach for `appearance.styles` instead — it is themed and read on every platform. `additional.customCSS` is NOT the route to it on a web app: there it holds raw CSS text on a separate pipeline and nothing turns it into this key, so a JSON style object written there is not CSS and applies nothing. |
| `appearance.disabled` | any |  |  | Whether the button is dead to clicks. Write a condition object: `{ "type": "filter", "payload": <group> }` derives it from the page, `{ "type": "boolean", "payload": true }` pins it. TRUE disables; absent leaves the button live. A bare `true` and a `{{ }}` binding are ALSO read here — neither is ignored, and anything truthy disables, so a binding resolving to the STRING `"false"` disables too. Prefer the object anyway: it is the only form the builder panel can show or edit, so the other two read as an empty setting to whoever opens the block next. `appearance.loading` disables the button as well, so a dead button may be loading rather than disabled. See `ai-editing/condition-objects.md`. |
| `appearance.endDecorator` | icon name +conditional |  |  | An icon after the label, taking exactly the values `startDecorator` takes and failing the same ways. Use it for a chevron or an external-link mark; use `startDecorator` for the action glyph. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.loading` | any |  |  | Whether the button shows it is busy. Takes the same shapes `disabled` does — `{ "type": "filter", "payload": <group> }`, `{ "type": "boolean", "payload": true }`, or a bare `true` — even though its declared type says plain boolean; the builder writes the object and so should you. TRUE means loading, absent means not. While it is on, a spinner is drawn ON TOP of the label, which stays visible, and the button stops taking clicks — so there is no need to set `disabled` alongside it. The start and end decorators keep their places. |
| `appearance.size` | text |  |  | How big the button is. One name sets the padding, the corner radius, the font size, the gap between label and decorators, and the decorator glyph size together — there is no separate icon-size key. Built in: xs, sm, md, lg. Absent renders as `md`. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares takes all of those away at once: the button loses its padding and its rounded corners, and its text falls back to whatever size it inherits, which reads as a broken control rather than a wrongly-sized one. It also sets the HEIGHT. On a `solid`, `outline` or `soft` button each built-in size caps it — 24px at xs, 28px at sm, 32px at md, 48px at lg; `ghost` has no cap. A height written in `appearance.styles` or in `additional.customCSS` is cut back to that cap with nothing reported, because the cap is a max-height and a taller height does not lift it. For a taller button pick a bigger `size`. For a square control that shows only an icon, use the IconButton block. |
| `appearance.startDecorator` | icon name +conditional |  |  | An icon before the label, held as the registry NAME — not an object, not a slot. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action (the bin is found by "trash", never by "delete"). A name a `{{ }}` binding resolves to that the registry does not hold keeps the decorator in its place in the layout drawing nothing, so the button comes out subtly wrong rather than obviously broken. Leave the key out and no decorator element is rendered at all. A picture address ending `.png`, `.jpg`, `.jpeg`, `.gif` or `.webp` is drawn as an image, any other is fetched and inlined as SVG. Its `+conditional` grammar lets the glyph follow app state; every branch, `defaultValue` included, has to be a name that resolves. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object, read the same way for every block. Button's own style panel offers width with a min and max, flex layout, margin, border radius, visibility and rotation. `layout` is the flex-layout control: it decides how the button sizes and aligns ITSELF inside its parent's flex container — `flex-shrink-0` is Hug, `flex-shrink` Contain, `flex-grow` Fill, and the `self-*` values set its cross-axis alignment. That is the opposite of a Stack's `direction`, `justifyContent` and `alignItems`, which position a parent's children. Separately, a new Button is seeded `width: "w-fit"`, which sizes the box to its label. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | How much weight the button carries: `solid` is filled, `outline` bordered, `soft` tinted, `ghost` bare until hovered. Built in: solid, outline, soft, ghost. Absent renders as `solid`. `ghost` is also the one built-in variant given no minimum width, so it hugs its label however wide `size` would otherwise hold it. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares strips the button's colours, exactly as an unrecognised `color` does. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. `appearance.visibility` is a declared key that nothing reads, so a condition written there leaves the button permanently visible.
- The form pair is the one cascade on this block: `content.type` of `submit` or `reset` PLUS `content.formBlockId` makes the runtime attach its own onClick calling `submitForm` or `resetForm`. That event is synthetic — it is prepended at render and never written to `block.events`, so reading the block back will not show it.
- `setDisabled` is the only method this block answers to. It writes `appearance.disabled` as `{ "type": "boolean", "payload": <value> }`, replacing whatever condition that key held until something sets it again — so a button whose disabled state is meant to follow a filter should not also be a `setDisabled` target.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Composite:** flagged composite, but no scaffold is registered here — see **Notes** for what a fresh block actually contains (a composite flag alone does not mean children are planted at create).
- **Notes:** nothing is planted at create. A slot is what brings children into a Button, and each of its two is switched on by a config value rather than by placing a block — so a fresh Button holds none and stays that way until `content.contentMode` or the tooltip add-on says otherwise.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.content` | — | The custom label. Read only while `content.contentMode` is `custom`, and it REPLACES `content.value` rather than sitting beside it. The builder fills it with a Stack holding a Typography seeded from the current label. |
| `component.slots.tooltip` | — | The hover tooltip body, switched on by setting `content.addOns.tooltip.type` to `slot`. See `concepts/add-on-slots.md`. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the button. This is the one you almost always want. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the button. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `setDisabled` | Set Disabled | `{ disabled: boolean }` | Turn the button on or off from an event. It writes appearance.disabled as a boolean condition object, so it overrides whatever condition that key already held until something sets it again. `disabled` — True disables the button, false re-enables it. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['content'] }}` | object | The button's own config, read back as STORED — as written, not as rendered. A key holding a {{ }} expression hands back the expression's text rather than its value. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
`{{ <id>.content.value }}` reads the label back as STORED — as written, not as
rendered — so a label bound to a `{{ }}` expression hands back that expression's
TEXT and not the words on the button. To get the words, read the thing the
expression itself reads. The same holds for every other `content` and
`appearance` key on this block.

`reCaptchaToken` is the exception, and the one key here that is a real runtime
value: the block writes it itself once the user passes verification. It only exists
once `content.addOns.reCaptcha.reCaptchaSiteKey` is set — the state schema is
built per block, so the key is absent until the site key is, and it holds null
until verification has actually passed.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Button",
  "content": {
    "value": "Button",
    "type": "default"
  },
  "appearance": {
    "color": "brand",
    "size": "md",
    "variant": "solid",
    "styles": {
      "width": "w-fit"
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Write `disabled` and `loading` as condition objects.**
`{ "type": "boolean", "payload": true }` for a fixed state, or
`{ "type": "filter", "payload": <group> }` to derive it from the page. A bare
`true` and a `{{ }}` binding are read here too and really do disable the button
— they are not ignored — but the builder panel cannot display either, so they
look like an empty setting to whoever opens the block next. `loading`'s declared
type says boolean; the builder writes the object and so should you.

**`color`, `size` and `variant` are not closed sets.** The built-in values are
listed on each key, but an app theme can declare its own dimension and replace
the list, so a name outside it may be valid on one app. Nothing is refused. What
happens where nothing declares the name is worse than a fallback: colour and
variant are styled as a pair with no default pair, so the button loses its
background, border and text colours outright, and an unrecognised `size` strips
its padding, corner radius and font size. Nothing is reported either way.

**A form button wires itself.** Set `content.type` to `"submit"` or `"reset"`
AND `content.formBlockId` to the Form's id, then stop. The runtime attaches the
`controlBlockMethod` click for you. It never appears in `block.events`, so
reading the block back looks like nothing is wired. Do not add your own: a write
that gives one button a second submit of the same form is refused.

The Form's own Submit Button is wired the other way. Its stored `onClick`
already runs the form's `submitForm`, so it needs neither key, and setting the
pair on it is refused for the same reason.

Setting only one of the two does nothing at all, in silence.

Anything that should run once the form has SUBMITTED belongs on the Form's own
`onSubmit` event. The button fires `onClick`, `onMouseEnter` and
`onLongPress` and nothing else, so an `onSubmit` stored on the button never
runs — and a click event on the button fires the moment it is pressed, whether
or not the form went through.

**Custom CSS targets the button itself.** On a web app the block's
`data-block-id` sits on the `<button>` element, so write
`[data-block-id='<id>'] { … }`. A rule for `[data-block-id='<id>'] button`
looks for a button inside the button, matches nothing, and is still stored as
valid CSS.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.type` — Hand-wiring a submitForm action on a button that already has `type: "submit"` and a `formBlockId`, or setting that pair on a button whose stored `onClick` already submits the form, as the Form's own Submit Button does. One click would submit the form twice, so the write is refused. Keep one of the two.
- `content.value` — Searching for a button by its display name ("button11") when the request names the label ("Download"). The label lives here.
- `appearance.disabled` — Reading a stored `appearance.disabled: true` as a no-op and leaving it in place. It genuinely disables the button — the panel just cannot show it, so the setting is invisible everywhere except in the config itself.
- `appearance.size` — Setting a height to make a button taller or square. The size caps the height of a solid, outline or soft button, so the height is cut back — choose a bigger `size`, or IconButton for a square icon control.
- `appearance.startDecorator` — Composing an icon name that looks plausible instead of resolving one. The decorator then occupies its place and draws nothing, which reads as a spacing bug rather than a wrong name.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Disabling a button from app state.** `appearance.disabled` takes a condition object, so it can read anything on the page:

```json
{
  "type": "filter",
  "payload": {
    "operator": "AND",
    "filters": [
      { "property": "{{ e_ds1['isLoading'] }}", "filter": { "operator": "EQUAL", "value": true } }
    ]
  }
}
```

For a fixed state use `{ "type": "boolean", "payload": true }`. TRUE disables.
The `setDisabled` method writes exactly that boolean form and replaces whatever
was there, so a button driven by a filter should not also be a `setDisabled`
target — the last writer wins and the filter never comes back.

**reCAPTCHA changes when the click fires.** Setting `content.addOns.reCaptcha.reCaptchaSiteKey` puts verification in front of the
button's CLICK, and only the click. The first click is swallowed — it starts the
challenge instead of firing — and `onClick` runs on its own once a token comes
back. `onMouseEnter` and `onLongPress` are untouched and fire straight away,
verified or not, so neither is a place to put the guarded work.

The hold happens once, not on every click. The token lives in the block's state,
and while it is there each later click fires `onClick` immediately with no
challenge. The key's PRESENCE is the switch; there is no separate enable flag.

It also adds `reCaptchaToken` to what the block exposes, which is what you send
to your backend to verify server-side. It is null until verification succeeds.

**A button with an icon and no words.** Use the IconButton block rather than a Button with an empty `content.value` and a
`startDecorator`. An empty label on a Button still reserves space and still
renders as a text button, so the result is a lopsided control rather than a
square one.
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
