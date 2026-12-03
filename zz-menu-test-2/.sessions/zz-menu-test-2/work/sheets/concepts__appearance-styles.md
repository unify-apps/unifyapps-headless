
---
title: "Appearance styles — the style-key universe and how it stores"
type: reference
surface: concept
---

# Appearance styles — the style-key universe and how it stores

Code paths below are relative to
 unless
noted otherwise.

## What `appearance.styles` is, and how to use this sheet

A block's visual styling lives at `appearance.styles`: a flat map of
style KEY → value (`{ "padding": {...}, "backgroundColor": "bg-workspace",...
}`).

You are blind to the valid VALUES. This sheet gives you two things: the
KEY UNIVERSE (which keys exist, and what KIND of value each one takes)
and the CAVEATS (the shapes and traps). It does NOT list the valid
values themselves.

- Pick the KEY(S) you need from this sheet.
- Call `get_style_options(keys[], applicationType?)` for the actual valid
  values of those keys.
- A value that is on the key's option list is applied as that Tailwind
  class. Any other value is written straight into CSS as that property's
  value. So a real CSS value such as `"18px"` lands exactly as typed,
  while a class id that is not on the list becomes an invalid declaration
  and the browser drops it — silently, with no error.
- The preset list is therefore a shortlist, not the whole grammar. When
  the size you need is not on it, reach for the CSS value, never for a
  class id of your own construction. `get_style_options` returns
  `acceptsCustomValue` per key, which says whether the panel offers that
  free-text value beside its presets.

The key list and value-KINDS are in this sheet. The value LIST comes from
the tool. See the Fetch map at the bottom.

## The KEY UNIVERSE

Every key below comes from `getStyleItemConfig` (the authoritative panel
map). Each key is tagged with its
value-KIND (defined in the next section). Fixture column is what real
stored values look like.

**Spacing**
- `padding` — directional (all, x, y, t, r, b, l)
- `margin` — directional (all, x, y, t, r, b, l)
- `gap` — directional (all, x, y)
- `gapSecondary` — directional (all, x, y). Marked "TODO: Remove" in
  code; prefer `gap`.
- `legendsPadding` — directional (Chart-specific; uses the padding config)
- `tableCellPadding` — directional (all, t, r, b, l); its preset ids are
  themselves raw px strings (Table-specific)

**Border** — `borderWidth`, `borderStyle` and `borderColor` are edited
through one `borderStroke` control, which wraps each in a direction (see
Caveats). `borderRadius` has its own control.
- `borderWidth` — directional (all, t, r, b, l); values are CSS lengths
- `borderStyle` — static-enum (per-side custom also allowed)
- `borderColor` — color-token (per-side custom t, r, b, l also allowed)
- `borderRadius` — directional (all, tl, tr, bl, br)
- `borderStroke` — SPLITTER, never stored as-is (see Caveats)

**Outline**
- `outlineWidth` — enum+custom-unit (px)
- `outlineStyle` — static-enum
- `outlineColor` — color-token
- `outlineOffset` — enum+custom-unit (px)

**Sizing**
- `width`, `height` — enum+custom-unit (px, %)
- `minWidth`, `minHeight`, `maxWidth`, `maxHeight` — enum+custom-unit (px, %)
- `dividerWidth`, `dividerHeight` — enum+custom-unit (px, %) (Divider-specific)

**Color**
- `backgroundColor` — color-token
- `color` — color-token (CSS `color`; e.g. icon/text foreground)
- `chartHoverColor`, `chartActiveColor` — color-token (Chart-specific)

**Layout / flex**
- `layout` — static-enum
- `flexWrap`, `flexDirection`, `justifyContent`, `alignItems` — static-enum
- `display` — static-enum
- `overflow` — directional (`all`, `x`, `y`; no per-side custom)
- `breakAfter` — static-enum

**Background**
- `backgroundImage` — image URL (custom object; see Caveats)
- `backgroundSize`, `backgroundRepeat` — static-enum
- `boxShadow` — static-enum (distinct from `effects`, see Caveats)

**Position**
- `position` — static-enum
- `top`, `left` — enum+custom-unit (px, %)
- `offsetX`, `offsetY` — enum+custom-unit (px, %)

**Typography-ish**
- `fontFamily` — static-enum
- `textDecoration` — static-enum
- `lineHeight`, `letterSpacing` — enum+custom-unit (rem, px, em)

**Misc**
- `visibility` — static-enum (`visible` / `invisible`)
- `rotation` — input string, stored `{custom: "0deg"}`
- `opacity` — input number 0–100 (stored as the number string; renderer
  divides by 100)

## WHERE a value sits vs WHAT a value is — two separate questions

Every key answers both, and the answers are independent. Read WHERE off
`isDirectional`, which `get_style_options` returns for every key.

- **Directional** (`padding`, `margin`, `gap`, `gapSecondary`,
  `borderWidth`, `borderRadius`, `overflow`, `legendsPadding`,
  `tableCellPadding`) — the value sits under a direction key.
  `{ all: <value> }` puts one value on every side;
  `{ custom: { t: <value>, r: <value> } }` sets sides separately, keyed by
  `customDirectionKeys`. `borderStyle` and `borderColor` join them when
  written through the stroke control (see Caveats).
- **Every other key** — the value sits DIRECTLY at
  `appearance.styles.<key>`, with no wrapper. That is 41 of the 51 keys:
  every colour key, every sizing key, every flex key.

```
"padding": { "all": "p-xl" } directional → under a direction
"backgroundColor": { "custom": "#FF0000FF" } otherwise → at the key
"backgroundColor": "bg-workspace" a listed token, same place
```

One style object commonly holds both shapes, because the shape follows the
key rather than the block. `isDirectional` is the whole rule, and
`get_style_options` also returns `storedExample` — a copy-ready stored
value for that key, built from its own option list.

The `all` / `x` / `y` names inside `get_style_options`' `options` group the
PRESET LIST by which side a preset applies to. They describe that list, not
the stored value.

**A direction slot resolves as a border colour when it holds an object.**
The renderer walks a style value's direction keys, and any slot holding an
object is passed to the border-colour resolver, which emits `borderColor` /
`border<Side>Color` without reading the style key.

On a colour key that is the intended result, so `borderColor` legitimately
stores `{ all: { custom: "var(--border-tertiary)" } }` — a colour on every
side. On every other key it is not: a `{ custom: … }` leaf there belongs at
the value root (`{ custom: <value> }`) or under a per-side `custom` map
(`{ custom: { t: <value> } }`). The write tools refuse the shapes this
misroutes, and the refusal carries the correct one.

## Value-kind contracts (the stored shapes)

**static-enum** — a single Tailwind class id STRING.
```
"backgroundSize": "bg-contain"
"boxShadow": "shadow-none"
"visibility": "visible"
```
The valid id list per key comes from `get_style_options`.

**enum+custom-unit** — a preset id STRING, OR a custom object
`{ "custom": "150px" }`. The custom string is a number plus one of the
key's own units: `^\d+(\.\d+)?(px|%)$`, or rem/px/em for lineHeight &
letterSpacing.
```
"height": { "custom": "56px" }
"minHeight": "min-h-[200px]"
"maxWidth": { "custom": "440px" }
```
Several preset ids are themselves square-bracket Tailwind classes, like
the `min-h-[200px]` above. They work because they are ON the list; the
`{ custom }` object is how a size the list does not carry is expressed.

**color-token** — a token id STRING, a hex string, an rgba string, or a
`{ custom }` object. Color fields are DELIBERATELY unconstrained in the
schema — any of these shapes validates. All non-directional, so no `all` wrapper.

A CUSTOM colour is always stored 8-digit uppercase — `{ custom:
"#FF0000FF" }`, the trailing `FF` being full opacity. That is what the
builder's own picker commits, and the picker's label reads the alpha out
of digits 7-9, so a 6-digit value shows as `NaN%` in the panel. The write
tools normalize a 6-digit, lowercase, or named colour to this form for
you.
```
"backgroundColor": "bg-workspace"
"color": "text-primary"
"borderColor": "border-tertiary"
```
Still fetch the token ids from `get_style_options` — an unknown token id
resolves to nothing even though the schema won't reject it.

**directional** — a plain STRING (applies to `all`), a per-axis object
`{ "all"|"x"|"y"|"t"|"r"|"b"|"l": id }`, or a custom object
`{ "custom": { <axis>: id,... } }`. The axis keys differ per key:
- `gap`, `gapSecondary` → `x`, `y`
- `padding`, `margin`, `legendsPadding` → `t`, `r`, `b`, `l` (plus `x`, `y`)
- `borderWidth`, `borderColor`, `borderStyle` → `t`, `r`, `b`, `l`
- `borderRadius` → `tl`, `tr`, `bl`, `br`
- `overflow` → `all`, `x` or `y`, one per value, and no custom object.
  An axis takes only the ids listed under it: `{ "x": "overflow-x-auto" }`
  scrolls sideways on web. An id from the `all` list under `x`
  (`{ "x": "overflow-auto" }`) is written out as CSS and does nothing.
```
"borderRadius": { "all": "rounded-none" }
"borderWidth": { "t": "border-t" }
"margin": { "custom": { "t": "mt-0", "r": "me-4xl", "b": "mb-0", "l": "ms-0" } }
```

A directional key also takes a CSS value the preset list does not carry,
and it holds that value BARE in the same slot an id would occupy — there
is no `custom` wrapper around it. `{ all: "5px" }` puts a 5px border on
every side; `{ custom: { t: "5px", b: "2px" } }` sets sides separately.
The directional keys that accept this are `padding`, `margin`, `gap`,
`gapSecondary`, `legendsPadding`, `tableCellPadding`, `borderWidth` and
`borderRadius`; `overflow` takes listed ids only. Two non-directional
keys accept one too, in their own `{ custom }` wrapper: `borderStyle` and
`boxShadow`. `get_style_options` answers this per key as
`acceptsCustomValue`, and hands back a `typed` example beside the listed
one.
```
"borderWidth": { "all": "5px" }
"padding": { "custom": { "t": "18px", "b": "18px" } }
```

**input** — `rotation` and `opacity` use a free input, not an id list.
`rotation` stores `{ "custom": "0deg" }`; `opacity` stores a bare number
0–100.

## CAVEATS (the traps)

**A fixed `height` inside a column Stack can shrink.** A Stack's children are
flex items that may shrink, and the page body `root_id` is a column with
`height: h-full`. Once its children are taller than the screen, a child's
`height` is only a starting size: a Chart or Loader written at 320px can draw
at 70px while `get_blocks` still reads 320px. Write `minHeight` with the same
value beside it, or `layout: "flex-shrink-0"`, whenever the block must keep its
height.

**`borderStroke` splits into three stored keys.** The panel's combined
border control is `borderStroke`, but writing it produces `borderWidth` +
`borderStyle` + `borderColor`. No `borderStroke` key is ever stored. Set
those three keys directly.

That control is also the ONLY editor those three keys have, and it wraps
each of them in a direction — including `borderStyle` and `borderColor`,
whose own entries are not directional. One stroke edit stores:
```
"borderWidth": { "all": "1px" }
"borderStyle": { "all": "border-solid" }
"borderColor": { "all": { "custom": "var(--border-secondary)" } }
```
A plain value is accepted on these keys either flat or wrapped, and the
wrapped one is what an existing page holds — so match it when you edit a
border rather than flattening it. A CONDITION goes inside the direction,
because that is where the value it replaces sits. Width is a CSS length:
`{ all: "5px" }` is a 5px
border on every side. A palette colour is stored as its CSS variable, so
`border-tertiary` becomes `{ custom: "var(--border-tertiary)" }`; call
`get_style_options(['borderStroke'])` for the token list and the exact
stored shape of each of the three.

**Device variants — a value may be a device ARRAY.** Instead of a single
value, a key may hold `[base, tablet, mobile]`, where each slot is the
SAME value-kind and `0` marks "no override at this breakpoint". Index 0
is the base (desktop) value. This is extremely common in real pages.
```
"minHeight": ["min-h-[200px]", 0, 0]
"padding": [{ "all": "p-0" }, 0, 0]
"backgroundColor": ["bg-transparent", "bg-secondary"]
```
Read the existing value's shape before writing: if it is an array, keep
the array form; a scalar write onto an array key drops the breakpoint
overrides.

**Conditional styles — a condition stands in for a VALUE, so it sits where
the value sits.** A condition object is
`{ conditionalValueFilters: [ { propertyValue, conditions }, … ], defaultValue?: <value> }`,
and it replaces the value in that value's own slot. Which slot that is comes
from `storedContainer` in `get_style_options`:

- `at-key` — the value sits at the key, so the condition does too.
  ```json
  "backgroundColor": {
    "conditionalValueFilters": [ { "propertyValue": "bg-error-solid", "conditions": { … } } ],
    "defaultValue": "bg-primary"
  }
  ```
- `direction-map` — the value sits under a direction, so the condition goes
  inside the direction.
  ```json
  "borderColor": {
    "all": {
      "conditionalValueFilters": [ { "propertyValue": { "custom": "var(--border-error)" }, "conditions": { … } } ],
      "defaultValue": { "custom": "var(--border-secondary)" }
    }
  }
  ```

`propertyValue` and `defaultValue` carry the SAME shape as the value they
stand in for. Under a stroke-written `borderColor` that is
`{ "custom": "var(--border-…)" }`; on a key that holds a bare token id it is
that id. Condition bookkeeping paths (`cP` / `dP`) name the slot too, so on a
`direction-map` key they carry the `.all.` segment.

Whether the property panel can EDIT a condition on a key is a separate fact,
served as `conditional.editable`. The panel mounts a condition editor on the
colour keys; on every other key it offers a plain value. A condition written
where there is no editor resolves and paints correctly, and afterwards no
control in the builder can open or change it — so it is reachable only from
here. Prefer a plain value unless the condition is the point.

Do not overwrite a conditional value with a flat value unless you mean to drop
the conditions.

**`effects` is a SEPARATE array from `boxShadow`.** `appearance.effects`
sits beside `appearance.styles`, NOT inside it, and is Stack-only.
 It is
a Figma-style layer list; each entry is:
- drop-shadow / inner-shadow → `{ id, type, visible?, x, y, blur, spread, color }`
- layer-blur / background-blur → `{ id, type, visible?, blur }`

 The four `type`
values are `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`.
Numeric axes are px numbers. `color` is a hex object `{ custom: "#00000040" }`
or a BACKGROUND color token id — NOT a Tailwind border id (a bare class id
poisons the CSS declaration).
Rendering works on web and native Stack; the builder exposes the effects
EDITOR on the mobile Stack panel only.

**`applicationType` (web/mobile) changes some option lists — pass it.**
Mobile drops `position: fixed` and `position: sticky`, and adds
safe-area inset options (`p-safe`, `px-safe`, …) to padding/margin;
width/height/overflow lists also differ. So
pass `applicationType` to `get_style_options` when you know the surface.

**On a mobile interface `overflow` scrolls a Stack and nothing else.** React
Native has no `overflow: auto` and no `overflow: scroll`, so the phone turns
the token into scrolling on one block only. A **Stack** whose `overflow` is
`overflow-y-scroll`, `overflow-y-auto`, `overflow-scroll` or `overflow-auto`
puts its children in a vertical scroll view, and one whose `overflow` is
`overflow-x-scroll` or `overflow-x-auto` in a horizontal one. On any other
block, and with any other token, a box clips what runs past its edge. The page
body itself is a plain bounded View, so content taller than the screen is CUT
OFF rather than scrolled unless something inside it scrolls: such a Stack, a
**Scrollable** block, or a **Repeatable** with `content.scrollable` (a
Repeatable's own `overflow` never scrolls it). The same `overflow` value
scrolls ANY block on web, so a page that scrolls fine in the web builder can
still render a clipped screen on mobile when the block carrying it is not a
Stack. See `native/blocks/stack` for the scrolling Stack's own rules.

**Panels show a subset; JSON writes are NOT block-gated.** A block's
appearance panel only surfaces the keys that make sense for it, but the
JSON accepts ANY style key on ANY block. Some keys are only meaningful on
one block, though: `dividerWidth`/`dividerHeight` → Divider,
`chartHoverColor`/`chartActiveColor`/`legendsPadding` → Chart,
`tableCellPadding` → Table.

**Stored keys outside the panel map.** Real JSONs also carry
`hoverColor` and `activeColor` (state-variant color, stored as a
state-prefixed Tailwind class like `"hover:text-brand-secondary"`); these
are not in `getStyleItemConfig`. The schema also lists a `textColor`
color-field alongside `color`. Treat them as color-token when you
meet them; don't add them speculatively.

## `appearance.customStyles` — not a style key, and the write rule is PER APP TYPE

`appearance.customStyles` is absent from `getStyleItemConfig` and from
`STYLE_SCHEMA_PROPS` — it is not panel-editable, and this sheet's style
vocabulary above does not cover it. Whether you may write it depends on the
app type, not on this sheet:

- **On a WEB app, each block's own sheet says whether to write `appearance.customStyles`.**
  Nothing else fills this key in or clears it there, so a value written here
  is the only value it will ever have — `additional.customCSS` does not reach
  it, because on web that string is served as a real stylesheet instead.
  Several blocks read a hand-written value (Stack, Card, Icon, Typography and
  others), some say never to write a new one (Button, Drawer, Modal), and a
  few declare it `inert` (RichText has no custom-styles hook wired in).
- **On a MOBILE app, write `additional.customCSS` instead of `appearance.customStyles`: the platform rebuilds `appearance.customStyles` from it.**
  Every builder save re-parses `additional.customCSS` into this key, and a
  save with no `additional.customCSS` DELETES it — so a hand-written value
  does not survive a reload. Write the JSON object into
  `additional.customCSS` as text, and let this key follow.

Block sheets document the shape and point back here rather than re-explaining
the vocabulary; read the block's own sheet for whether it is `inert` on this
key before relying on either branch above.

## Custom CSS and HTML attributes — writable (T12, shipped 2026-07-20)

`additional.htmlAttributes` and `additional.customCSS` are real stored
fields, writable through `create_block`'s `props` and `update_blocks`'
`ops[].path` (`'additional.htmlAttributes'` / `'additional.customCSS'`).
Everything
else under `additional` (`isRootBlock`, `isSlotRoot`, `slotName`,
`isCustomCSSValid`) stays platform-managed and refused.

**`additional.htmlAttributes`** — an array of `{key, value}` pairs
(NOT a flat map). Set the
WHOLE array on every write, same as the real builder's own field —
there's no per-key upsert. Diffs per device exactly like content/
appearance (pass `device` on the edit to target a variant). Values
containing `{{binding}}` expressions ARE evaluated at render time and
DO feed the dependency graph on write — this is real platform behavior,
though it's an
emergent property of a generic scanner, not a documented/tested
feature — treat it as real but unofficial.

**`additional.customCSS`** — a raw CSS string. **No per-device
variant exists on this platform** — the real builder's own CSS field
always writes one shared value across all devices; a `device` on the
edit is silently ignored for this one path (matches the platform's
own lack of a per-device affordance here, not a tool limitation).
**No dynamic bindings** — `{{...}}` inside `customCSS` is never
evaluated (confirmed: the write path skips dependency recompute for
it, and the render path reads the raw block data straight into a
`<style>` tag, never the evaluated state). Write only literal, static
CSS.

**A theme colour in custom CSS is its CSS variable.** Write the same
`var(--…)` string a colour style key stores — the `value` of each colour
`get_style_options` returns for that key, such as
`var(--border-secondary)` for a border or `var(--palette-brand-600)` — not a
hex. The variable follows the app theme; a hex freezes one shade.

**The selector convention (web) — this is the part an agent must get
right for the CSS to do anything:** there is no auto-scoping. Every
top-level rule must carry `[data-block-id='<this block's own id>']`
as its selector, exactly like the platform's own "add custom CSS"
button seeds:
```css
[data-block-id='b_Abc123'] {
  /* rules here */
}
```
A wrong or missing selector doesn't error — it silently targets the
wrong block or nothing. The tool WARNS (doesn't refuse) on this and on
invalid CSS syntax, and auto-computes `isCustomCSSValid` for you —
read the warning and fix the CSS text, don't ignore it.

**The stored text is always pretty-printed, not whatever you sent
verbatim** — minified/single-line CSS you write
comes back 2-space-indented, one declaration per line, one blank line
between rules. Cosmetic only, the rules themselves aren't rewritten.
Read the write's response back rather than assuming your original
formatting survived. **One exception:** the platform's pretty-printer
strips the quotes off an attribute selector when it re-serializes the
stored text — `[data-block-id='b_Abc123']` comes back as
`[data-block-id=b_Abc123]`. Functionally identical (both match the same
element), but don't diff the read-back text against what you sent
character-for-character and treat a quote difference as a real change.

**Mobile apps are a different feature entirely.** On `applicationType:
MOBILE`, "Custom CSS" is relabeled "Custom Styles" in the builder and
is JSON (a React Native inline style object), not CSS — no selector,
no `data-block-id`. Check the app's `appType` (via `get_app_overview`)
before writing `additional.customCSS` — CSS syntax is a web-only
convention.

**No built-in transition/animation exists.** There is no declarative
transition/animation key anywhere in the style panel system [checked
 for `transition`/`animation` — zero hits] — custom
CSS is the only route to any kind of animation on this platform.

## Fetch map

Options for ANY key on this sheet come from one tool:
`get_style_options(keys[], applicationType?)`. This sheet is the KEY list
and the value-KINDS; the tool is the value list.

