
---
title: 'IconButton — trigger an action when pressed, with an icon and no words'
type: reference
surface: block
generatedFrom: packages/blocks/src/IconButton/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: Button, Icon
---

# IconButton — trigger an action when pressed, with an icon and no words

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `IconButton` — builder label "Icon Button", category Button.
- **Kind:** parent.
- **Not to be confused with:**
  - `Button` — shows words. Use Button whenever there is room for a label, and IconButton only when the glyph has to stand alone — a Button with a `startDecorator` gives you an icon AND text, which is the safer default.
  - `Icon` — a glyph that is not pressable. It has no button chrome, no colour/variant/size vocabulary from the button family, and no press events. Reach for it for a status mark or a decorative symbol.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "IconButton"` gives you a brand,
solid, medium button showing a `Clock` — a placeholder, not a suggestion. Set
the real glyph on `content.icon`, resolving the name with `get_icon_options`
first.

Then do two more things before moving on. Wire the press with
`update_event_actions`; nothing is attached for you and there is no form-button
shortcut like Button's. And give it a tooltip at
`content.addOns.tooltip.content`, because with no text label that string is both
what a hovering user reads and what a screen reader announces.

Its one slot is config-driven and is never created by hand: set
`content.addOns.tooltip.type` to `"slot"` for a rich tooltip, then read the slot
back with `get_slot_options`.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/IconButton/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `tooltip`, and nothing else. IconButton has no other add-on. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; IconButton takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. A tooltip matters more here than on most blocks: with no text label, the tooltip is usually the only thing that names what the button does. Its `content` is ALSO the screen-reader label for the whole button, and it is the raw stored text that is used — never the slot, so a `slot` tooltip with no `content` leaves the button announced by its icon NAME ("DotsVertical"), and one whose icon is a URL is announced by the whole URL string. Set `content` even when the visible tooltip is a slot. Setting it to an EMPTY string is worse than leaving it out: an empty string counts as a label, so it wins over the icon-name fallback and the button ships announced by nothing at all. Some icon buttons store `{ content, tooltipPlacement }` instead; that `tooltipPlacement` is read and mapped to a manual placement, so leave it where you find it and write new placements as `placementBehavior` plus `placementPosition`. |
| `content.icon` | icon name +conditional |  | yes | the glyph the button shows; without it there is no block on the page. The entire face of the button — there is no text label anywhere on this block. Holds a NAME, never an object of its own and never a slot. A picture address ending `.png`, `.jpg`, `.jpeg`, `.gif` or `.webp` is drawn as an image, any other is fetched and inlined as SVG — and a `data:` URI has no file ending to match on, so a raster one takes the SVG path and draws nothing. Its `+conditional` grammar lets the glyph follow app state, and a `{{ }}` binding works too. Have a binding resolve to a WRONG name and you still get a button: correctly sized, still clickable, with nothing drawn inside it — the miss goes to the browser console and nowhere a maker will look. The key is required, but that only catches an UPDATE that CLEARS it, which is refused whole. Naming no icon when you CREATE the block is not caught: the new button inherits the placeholder `Clock`, so what ships is a working button wearing the wrong glyph and nothing says so — always set the real name in the same breath as the create. A block stored with an empty icon renders nothing at all, so the button is gone from the layout rather than sitting there blank. It doubles as the screen-reader label whenever the tooltip carries no text. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | text +conditional |  |  | The semantic role, not a palette token — `danger` is the destructive-action button, `brand` the primary one. Built in: brand, neutral, danger, success. Absent renders as `brand`. Its `+conditional` grammar lets the colour follow app state, and a `{{ }}` binding works too. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares does NOT fall back to `brand` — the button gets no background and no border, and its glyph drops to whatever text colour surrounds it. Colour and `variant` are styled as a pair, so an unrecognised value in either strips both. |
| `appearance.customStyles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the compiled output of the custom-CSS feature rather than a style key of its own. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Never write a new one; carry an existing value forward untouched. It is generated from the custom CSS on the block, so the way to reach it is `additional.customCSS` — or `appearance.styles`, which is themed and the better answer for anything a style key can express. |
| `appearance.disabled` | any |  |  | Whether the button is dead to presses. Write a condition object: `{ "type": "boolean", "payload": true }` to fix it, or `{ "type": "filter", "payload": <group> }` to derive it from the page. TRUE disables; absent leaves it live. A bare `true` and a `{{ }}` binding are ALSO read here — neither is ignored, and anything truthy disables, so a binding resolving to the STRING `"false"` disables too. What this key does NOT accept is the `{ conditionalValueFilters, defaultValue }` wrapper that `content.icon` and `appearance.color` take: it is never collapsed here, so it arrives as an object, and the button comes out dead on every branch. Prefer the condition object anyway: it is the only form the builder panel can show or edit. There is no `setDisabled` method on this block, unlike Button, so config is the only way to disable an IconButton. See `ai-editing/condition-objects.md`. |
| `appearance.loading` | any |  |  | Whether the button shows it is busy. Swaps the glyph for a spinner — here it REPLACES the icon rather than sitting over it — and blocks the press on its own, so there is no need to set `disabled` alongside it. Takes the same shapes `disabled` does: `{ "type": "boolean", "payload": true }`, `{ "type": "filter", "payload": <group> }`, or a bare `true`. It also collapses the `{ conditionalValueFilters, defaultValue }` wrapper, which `disabled` does not. TRUE means loading, absent means not. To follow a data source's loading flag, put that flag inside a `filter` condition — the panel has no other input for this key, so a binding written here is invisible to whoever opens the block next. |
| `appearance.size` | text |  |  | Sizes the button box AND the glyph inside it together — there is no separate icon-size key. Built in: xs, sm, md, lg, giving a 24, 28, 32 or 48px square. Absent renders as `md`. Write a plain NAME: unlike `color`, this key is never collapsed, so a `{ conditionalValueFilters, defaultValue }` wrapper written here reaches the styling as an object and matches no size. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares leaves the button with no box size at all, so it collapses onto its glyph — and the glyph loses its own size class with it, because the fallback to `md` catches an absent value and not an unrecognised one. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. The builder panel offers only layout, margin, visibility, position and rotation here, but nothing narrows what is STORED and the style processor handles every key generically — real pages carry `borderRadius: { "all": "rounded-full" }`, which is how a circular icon button is made. Resolve any key with `get_style_options` and carry forward whatever an existing block already holds. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | How much weight the button carries: `solid` is filled, `outline` bordered, `soft` tinted, `ghost` bare until hovered. `ghost` is the usual choice for an icon button sitting in a toolbar or a card header. Built in: solid, outline, soft, ghost. Absent renders as `solid`. Write a plain NAME here too: like `size`, this key is never collapsed, so a `{ conditionalValueFilters, defaultValue }` wrapper reaches the styling as an object and matches no variant. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares strips the button's chrome, exactly as an unrecognised `color` does. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. Nothing reads a visibility key under `appearance`: the builder shows a Visibility field in its appearance panel, and that field writes to the block root.
- Any appearance key outside `color`, `size`, `variant`, `styles`, `disabled` and `loading` whose value is a STRING is emitted onto the rendered element as `data-<key>`. That is how a theme's own variant dimensions reach CSS, and it is why creating the block spreads extra dimension defaults flat onto `appearance` for an app that declares them. Only strings travel: a number, a boolean or an object at such a key is skipped and reaches nothing.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Addressing:** One slot, `tooltip`, and it is never created by hand: set `content.addOns.tooltip.type` to `"slot"` and read the slot back with `get_slot_options`, which reports it as managed by that value.
- **Accepts:** A Stack, minted for you the moment the tooltip type becomes `slot` and already holding a title and a subtitle Typography. Build the tooltip body by EDITING that Stack and adding children to it: the slot arrives occupied, so a create call aimed at the slot itself is refused while the Stack is there. Nothing restricts which type may sit in the slot, but putting a different one there means deleting the minted Stack first.
- **How many:** One block, and the slot is full from the moment it exists. There is nowhere else inside an IconButton for a child to go.
- **Notes:** The button face itself is NOT a child — `content.icon` is a name, never a slot, so there is no way to place a block where the glyph goes. Switching the tooltip back off destroys the slot along with whatever is inside it, and the block announces itself by the tooltip `content` either way, so set that as well as the slot.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user presses the button. This is the one you almost always want. |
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
IconButton declares NO state schema, so it exposes no named binding keys of its own,
and it never writes to its own state after the first render. What a binding can
read is the snapshot every block carries: `id`, `componentType`, `content` and
`appearance`, plus the block's own `visibility` and `additional`. So
`{{ b_<id>['content']['icon'] }}` reads the configured icon name back, and
nothing reports whether the button has been pressed. If you need that, have the
click write it somewhere yourself.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "IconButton",
  "content": {
    "icon": "Clock"
  },
  "appearance": {
    "color": "brand",
    "size": "md",
    "variant": "solid"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A wrong icon name and a missing one fail in opposite directions.** A name the
registry does not hold is refused when you write it, but one a `{{ }}` binding
resolves to leaves a real button — right size, right colour, still clickable —
with nothing drawn in it, and the only trace is one line in the browser console.
Creating the block without naming an icon is not refused: it inherits the
placeholder `Clock`, so a button that looks finished ships wearing the wrong
glyph. The key is required, but that only catches an UPDATE that CLEARS it,
which is refused whole; and a block stored with an empty icon renders nothing
at all, so the button is gone from the layout rather than sitting there empty. Resolve every name with `get_icon_options`,
write the `id` verbatim, and set it in the same breath as the create.

**The tooltip is this block's label.** With no words on the button,
`content.addOns.tooltip.content` is what a hovering user reads AND what a screen
reader announces, so it is the difference between a named control and an
anonymous one — a user hearing "DotsVertical" is the failure. A slot tooltip does
not cover for it: the slot supplies what is DISPLAYED and never what is
announced, so set `content` in slot mode too. Give it real words rather than an
empty string, which counts as a label and leaves the button announced by nothing
at all.

**Write `disabled` and `loading` as condition objects.**
`{ "type": "boolean", "payload": true }` for a fixed state, or
`{ "type": "filter", "payload": <group> }` to derive it from the page. TRUE
disables, and TRUE means loading. A bare `true` and a `{{ }}` binding are read
here too and really do take effect — they are not ignored — but the builder panel
cannot display either, so they look like an empty setting to whoever opens the
block next.

**It declares no methods of its own.** A `controlBlockMethod` action can still
name an IconButton, because every block carries the common methods — Export
Block and Scroll Into View — but there is no `setDisabled` and nothing that
changes how the button looks or behaves. So its state comes from config alone,
which is why `appearance.disabled` and `appearance.loading` are worth binding
rather than driving from an action.

**`onLongPress` exists, on touch layouts only.** Alongside `onClick`, this block
offers a long-press event, and it is offered and attached ONLY on the mobile and
tablet layouts — on desktop the handler is never attached, so wiring it there is
inert. It is also attached only when the event is actually wired. When a long
press fires, the click that follows it is swallowed, so one touch fires one
event and never both.

**`color`, `size` and `variant` are not closed sets.** The built-in values are
listed on each key, but an app theme can declare its own dimension and replace
them, so a name outside the list may be valid on one app. Nothing is refused, and
what happens where nothing declares the name is worse than a fallback: colour and
variant are styled as a pair with no default pair, so the button gets no
background and no border and its glyph drops to the surrounding text colour, and
an unrecognised `size` leaves it with no box size and collapses it onto its
glyph. Nothing is reported either way.

**Putting one inside a clickable container changes what that container does.**
An IconButton marks every press as handled by a block, whether or not anything is
wired to it. Containers that read that mark — a Card's own click and its collapse
toggle, a Stack's click — therefore never fire from a press on an icon button
sitting inside them, and there is no setting on either side that restores it.
Wiring `onClick` does one thing more: it stops the click bubbling at all, which
is what keeps a Repeatable row from being selected, because a Repeatable's row
click reads no mark. So adding an action to an icon button inside a Repeatable
silently takes that row-selection away, and dropping any icon button into a Card
header takes the card's own click away before you wire anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.tooltip` — Shipping an icon button with no tooltip at all. Nothing breaks and nothing is reported, but the control has no visible or announced name — the icon is the whole interface.
- `content.icon` — Composing an icon name that looks plausible instead of resolving one. A name the registry does not hold is refused; one a binding resolves to leaves a button with an empty face — it does not fail, and it does not disappear, so nothing signals the mistake. Resolve every name through `get_icon_options` first, searching the OBJECT the glyph depicts rather than the action: the bin is found by "trash", never by "delete".
- `appearance.disabled` — Reading a stored `appearance.disabled: true` as a no-op and leaving it in place. It genuinely disables the button — the panel just cannot show it, so the setting is invisible everywhere except in the config itself.
- `appearance.disabled` — Carrying the `{ conditionalValueFilters, defaultValue }` wrapper across from `content.icon` or `appearance.color` to switch the button off by rule. It is not collapsed at this key, so what arrives is an object rather than a true or a false, and the button is dead on every branch including the default one. Derive the state with `{ "type": "filter", "payload": <group> }` instead.
- `appearance.loading` — Binding `loading` straight to a data source flag with `{{ }}`. It works, but the panel cannot show it, so the next person to open the block sees an empty Loading field. Put the flag inside a `filter` condition instead.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a round icon button.** `appearance.styles.borderRadius` is what does it, even though the builder panel for
this block does not offer that key:

```json
{ "borderRadius": { "all": "rounded-full" } }
```

Nothing narrows what `appearance.styles` may store, and the style processor
handles every key generically, so a value the panel cannot produce still renders.
Resolve any style key's exact stored shape with `get_style_options`.

**Changing the glyph with app state.** `content.icon` accepts a conditional value, so one button can show two glyphs — the
show/hide eye being the usual case:

```json
{
  "conditionalValueFilters": [
    {
      "propertyValue": "SvgEyeOff",
      "conditions": {
        "type": "filter",
        "payload": {
          "operator": "AND",
          "filters": [
            { "property": "{{ var_hidden['value'] }}", "filter": { "operator": "EQUAL", "value": true } }
          ]
        }
      }
    }
  ],
  "defaultValue": "SvgEye"
}
```

Every branch has to resolve to a real registry name, `defaultValue` included —
a branch that misses gives an empty button on that branch only, which is the
hardest version of this mistake to spot. A plain `{{ }}` binding works here too,
under the same requirement.

**Disabling it while something is in flight.** There is no method to call, so this has to come from config, and the condition object is
the form to write it in:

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

Put that on `appearance.disabled` to grey it out, or on `appearance.loading` to
swap the glyph for a spinner while it is blocked. `loading` is the better choice
while an action is running, because it says WHY the button is not responding.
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
