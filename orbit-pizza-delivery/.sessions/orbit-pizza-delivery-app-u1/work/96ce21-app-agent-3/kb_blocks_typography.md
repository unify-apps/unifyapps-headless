
---
title: 'Typography — render text in one of four modes'
type: reference
surface: block
generatedFrom: packages/blocks/src/Typography/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: TextInput, TextArea, RichText, CopilotTypography
---

# Typography — render text in one of four modes

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Typography` — builder label "Text", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `TextInput` — a single-line form input the user types into.
  - `TextArea` — a multi-line form input the user types into.
  - `RichText` — a separate rich-text display block. For rich markup on a new page set Typography's content.type instead — "HTML" for the restyling path, "PLAIN_HTML" for raw markup.
  - `CopilotTypography` — renders copilot-authored content with citation parsing. Not a general text block.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Typography"` seeds a sample
greeting, not a blank: `content.value` comes out as
`"Hello  {{ userContext.name || 'world' }}!"`. Replace it. Set the text with
`update_blocks` on `content.value`, and the render mode on `content.type`.

`add_blocks` seeds nothing at all, so set `content.type`, `content.value` and
whichever of `variant` / `weight` / `color` you actually want.

No events and no methods of its own. It declares no state schema either, but its runtime
state mirrors its config, so its text IS readable from elsewhere — see Exposed
state. It has three slots, none of them in the slot menu: one appears on its own
when you set a config value and two you have to plant. The Notes say which.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Typography/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content` | object — only: addOns, permissions, type, value |  | yes | Typography stores its text in content.value and its mode in content.type. |
| `content.addOns` | object |  |  | Holds `truncation` and `tooltip`. Truncation only does anything while content.type is PLAIN_TEXT or MARKDOWN. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; setting its `type` is what mints the `tooltip` slot. |
| `content.addOns.truncation` | inert-if when `content.type` is `HTML` or `PLAIN_HTML` |  |  | Stored but ignored: nothing under truncation applies when content.type is HTML or PLAIN_HTML. It works on PLAIN_TEXT and MARKDOWN. |
| `content.addOns.truncation.enableTruncation` | boolean |  |  | The switch. With it false or absent, every other truncation key is dead config. |
| `content.addOns.truncation.maxNumberOfLines` | number |  |  | Lines before truncation, 1 or more. Truncation does nothing without it. Exactly 1 is the one case that also turns newline preservation off. |
| `content.addOns.truncation.showTooltipOnTextOverflow` | boolean |  |  | Read only on the ellipsis path; label truncation has its own affordance. |
| `content.addOns.truncation.tooltipPlacement` | enum-closed: top, top-start, top-end, bottom, bottom-start, bottom-end, left, left-start, left-end, right, right-start, right-end |  |  | Defaults to top. Placement of the overflow tooltip above. |
| `content.addOns.truncation.truncateWith` | enum-closed: ellipsis, label |  |  | Defaults to ellipsis. "label" renders the expand/collapse links out of the collapsedTypography and expandedTypography slots, which you have to plant yourself and which nothing lists — with them empty the text is clipped and there is no link at all, so read the Notes before choosing this. It is also WEB-ONLY: native ignores it and simply clips. |
| `content.permissions` | any |  |  | Accepted here, read by nothing: DO NOT SET IT. The Permissions control the builder shows in this block's Content section writes `block.permissions` at the block ROOT, and that is the only address the access check looks at — a map written here gates nobody and nothing refuses it. `concepts/permissions.md` has the real key, its shape, and the tool that resolves the group ids. The key is tolerated in this position only so config that already carries it is not refused. |
| `content.type` | enum-closed: PLAIN_TEXT, MARKDOWN, HTML, PLAIN_HTML |  | yes | the render mode; it decides how content.value is interpreted. |
| `content.value` | text |  |  | THE text, and it is translatable. Binding a non-string does not error: an object or array is pretty-printed as JSON and rendered, on every mode. Absent is not the same as empty — null or undefined is substituted with a non-breaking space and renders one blank line, while an empty string renders nothing at all. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.align` | enum-closed: left, center, right, justify |  |  |  |
| `appearance.color` | any +conditional |  |  | An unknown token is refused, and the refusal names the correction. A `text-*` design token, or `{ "custom": "<colour>" }` — Typography is one of the few blocks that takes a custom colour. The colour is a hex (#RGB, #RRGGBB or #RRGGBBAA) or a theme variable, `var(--name)` with or without a fallback. A theme variable here paints only on a WEB app: a MOBILE app draws the text in its default colour. For a colour that follows the theme, use a `text-*` token, which does on both; for a theme variable no token covers, put `color: var(--name)` in the block's custom CSS (`additional.customCSS`; on a MOBILE app it is JSON, see `ai-editing/native-custom-styles.md`), where both resolve it. Search the vocabulary with `get_color_tokens` rather than guessing. The everyday ones are text-primary, text-secondary, text-tertiary, text-white, and for status text-error-primary, text-success-primary and text-warning-primary. The brand family is NAMED, not numbered: text-brand-primary exists and text-brand-600 does not. |
| `appearance.customStyles` | any |  |  | A flat object of camelCase CSS properties, read on every render mode and merged into the text element's inline style, over `appearance.styles` and the colour. What to do with it depends on the app type. On a WEB app nothing fills it in for a Typography a maker placed on the page, so a value written here survives — though ordinary custom CSS still belongs at `additional.customCSS`, which a web page emits as a real stylesheet. On a MOBILE app do NOT write it: every builder save regenerates it from `additional.customCSS`, and a save without that string deletes it, so put the CSS there instead. Finding the key already present does not mean the text was styled: a Kanban seeds its card-title Typography with an empty `{}`. Properties here beat `fontFamily`, `fontStyle`, `textDecoration` and `textTransform` set at the appearance root, and lose to `lineHeight` and `letterSpacing`. |
| `appearance.fontFamily` | enum-closed: font-[family-name:var(--font-inter)], font-mono, font-[family-name:var(--font-source-serif-4)], font-[family-name:var(--font-spectral)] |  |  | The font, as one of the ids the font picker writes: `font-[family-name:var(--font-inter)]` (Inter), `font-mono` (Mono), `font-[family-name:var(--font-source-serif-4)]` (Source Serif 4), `font-[family-name:var(--font-spectral)]` (Spectral). Each id is a class name, not a font name, so a CSS font stack written here — `"Newsreader, Georgia, serif"` — sets no font and is refused. For any other font on a web app, put the stack in `appearance.customStyles.fontFamily`, which lands as an inline style and wins over this key, or change the font of the whole app (`concepts/interface-record/custom-code.md`). Set a picker font HERE, at the appearance root: one written at appearance.styles.fontFamily is discarded, so it renders until someone next edits the block and then disappears. |
| `appearance.fontStyle` | text |  |  | A CSS font-style, e.g. italic or normal. |
| `appearance.letterSpacing` | any |  |  | Letter spacing, always as `{ "custom": "0.5px" }` — px, rem or em, and a negative length is legal for tightening. Same UNIT escape as `lineHeight`, not a conditional value, and a bare string does nothing here either. |
| `appearance.lineHeight` | any |  |  | Line height, always as `{ "custom": "24px" }` — px, rem or em. There is no token form: a bare string is emitted as a CSS class name, matches nothing, and the line height silently stays at whatever `appearance.variant` gives. That `custom` object is a UNIT escape, not the conditional-value shape — only `color` takes a conditional here. It reaches every render mode, including markdown. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Typography's own style panel offers width, minWidth, maxWidth, height, minHeight, maxHeight, padding, margin, layout, overflow, backgroundColor, borderRadius, rotation and visibility. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.textDecoration` | text |  |  | A CSS text-decoration, e.g. underline, line-through or none. |
| `appearance.textTransform` | text |  |  | uppercase, lowercase, capitalize, or normal-case for "none". The reader maps normal-case to CSS text-transform: none so it can reset a transform inherited from a template. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | The text SIZE, despite the key being called variant. Resolve one with `get_typography_size_options`, which serves this same vocabulary for every typography-size key on the platform and returns the rung a maker reads ("Body 3") beside each id. The built-in ids are display-2xl, display-xl, display-lg, display-md, display-sm, display-xs, text-xl, text-lg, text-md, text-sm, text-xsm, text-xs, text-xxs, text-xxxs, text-code-xs, text-code-xxs, text-code-xxxs, para-md, para-xmd, para-sm, para-xs — the three `text-code-*` ones render inside a `<code>` element. A theme can add its own ids on top, so one outside this list may be real on a themed app. An id nothing recognises is not refused and does not fall back to a default: it emits no size class, so the text silently keeps whatever size it inherited. Markdown honours it only for text-md, text-xs and the four para-* sizes; every other id leaves the paragraph text at small, while headings inside the markdown keep their own scale. Five sizes — text-xl, text-lg, text-sm, text-xsm and text-xs — set `font-size` and `line-height` with `!important` in the platform stylesheet, so on those five a `font-size` or `line-height` in `additional.customCSS` stores cleanly and changes nothing unless it carries `!important` too, and an inline style loses the same way. For a size no id gives, write it as `[data-block-id='<id>'] { font-size: 15px !important; }`. |
| `appearance.weight` | text |  |  | How heavy the text is. The picker offers light, regular, medium, semi-bold, bold, and the text element also paints thin, extra-light, extra-bold, black. Anything outside those nine is not refused: it emits no weight class, so the text keeps whatever weight it inherited. `font-normal` sits in a few stored blocks and is one of those — it is a raw CSS class name that leaked into storage and does nothing, so replace it with `regular`, which is the id that paints the same thing. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, and takes a condition object — see `ai-editing/condition-objects.md`. The runtime reads only `block.visibility?.value`, so the `component.*` addresses the appearance panel suggests are silently ignored; `concepts/blocks.md` lists them.
- Unknown keys are refused on content but NOT on appearance. A theme that declares custom variant dimensions stores them as extra string keys at the appearance root, and the reader turns every unrecognised string key there into a `data-<key>` attribute — an appearance key-set check would refuse them.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.collapsedTypography` | — | The "...more" link, and you plant it: write the truncation config first, then create a small Typography here. `get_slot_options` does not list this slot. Leave it empty and the text is clipped with no way to expand it. |
| `component.slots.expandedTypography` | — | The "...less" link, planted and lost under the same rule. |
| `component.slots.tooltip` | — | The shared tooltip add-on slot, switched on by `content.addOns.tooltip.type`. See `concepts/add-on-slots.md`. |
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
Typography writes nothing into its own state, ever, so every path on it is a
CONFIG path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.type }}` and
`{{ <id>.appearance.variant }}` read back the words you set.

`content.value` is the key this bites on, because a Typography's text is so often
an expression. Read it back and you get the expression's TEXT,
`"Hello {{ userContext.name }}!"`, not the greeting on screen. To get the rendered
words, read the thing the expression itself reads. So reading another block's
Typography text is a normal thing to do, but only when that text is a literal.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Typography",
  "content": {
    "type": "PLAIN_TEXT",
    "value": "Hello  {{ userContext.name || 'world' }}!"
  },
  "appearance": {
    "weight": "regular",
    "variant": "text-md",
    "color": "text-primary",
    "align": "left"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Appearance keys are stored FLAT.** `weight`, `variant`, `color` and
`align` sit directly on `appearance`. There is no `appearance.typography`
object to nest them in.

**Unknown keys are refused under `content` but allowed under `appearance`.**
A theme may add its own variant dimensions as extra string keys at the appearance
root, and each becomes a `data-<key>` attribute on the rendered element. So
carry an unfamiliar appearance key forward rather than stripping it.

**`component.slots.tooltip` is driven by config, not created by you.** It comes
into existence when `content.addOns.tooltip.type` is set to `slot` and goes
away with it. Set the VALUE and read the slot back with `get_slot_options`,
which marks it `autoManaged` and names the value that drives it in
`drivenBy`.

**The other two are NOT.** `component.slots.collapsedTypography` and
`.expandedTypography` behave differently and the difference costs you the
feature: `get_slot_options` does not list them, nothing reports them as
`autoManaged`, and writing the truncation config does not bring them into
existence. Left empty they are not a missing decoration — label truncation with
nothing in them clips the text and draws no "...more", no "...less" and not even
an ellipsis, so there is no way to expand it and nothing says why.

So plant them yourself, in this order. Write all four of
`content.addOns.truncation.enableTruncation` true, `truncateWith: "label"`,
a `maxNumberOfLines`, and `content.type` of `PLAIN_TEXT` or `MARKDOWN`
FIRST. Then create a small Typography inside each, at the slot names
`collapsedTypography` and `expandedTypography` — conventionally reading
`"...more"` and `"...less"`. Written the other way round they do not survive:
whenever those four are not ALL true, the next person to open this block in the
builder deletes both, and whatever is inside them. The whole label path is
WEB-ONLY; native ignores it and clips the text instead.

**Prefer ellipsis.** Asked for "show more", set `truncateWith: "ellipsis"` with
a `maxNumberOfLines`. It needs no slots at all, nothing can delete it, and it
works on web and native.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.type` — Asked to render raw HTML, use PLAIN_HTML. "HTML" runs your markup through a rich-text pipeline that restyles it; "PLAIN_HTML" renders it as written.
- `content.type` — Omitting it and expecting markdown to render. With no type the block renders PLAIN TEXT, and the contract refuses the write without it.
- `content.value` — Binding an object and expecting one of its fields. The whole object is pretty-printed as JSON and rendered — bind the exact string path.
- `content.value` — Clearing it to hide the block. Removing the key renders one blank line rather than nothing, because the reader substitutes a non-breaking space. Use `block.visibility`.
- `content.value` — Shipping the seeded "Hello  {{ userContext.name || 'world' }}!" because it looked like a placeholder for empty text. It renders.
- `appearance.fontFamily` — Writing a font name or a CSS font stack here. It is emitted as class names and the text keeps the theme font — use `appearance.customStyles.fontFamily` for a font the picker does not offer.
- `appearance.lineHeight` — Writing a bare length like `"1.5rem"` and expecting it to apply. Only `{ "custom": "1.5rem" }` is read.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Truncating long text.** Each step needs the one above it.

1. `content.addOns.truncation.enableTruncation: true`
2. `maxNumberOfLines: <n>` — nothing truncates without it
3. `truncateWith: "ellipsis"` (the default) or `"label"`
4. ellipsis only: `showTooltipOnTextOverflow: true`, then `tooltipPlacement`

Write `"ellipsis"` unless the expand/collapse links are the point: `"label"`
needs two slot blocks you have to plant yourself, in the order the Notes give.
Nothing under `addOns` does anything unless `content.type` is
`PLAIN_TEXT` or `MARKDOWN`.

**Block-root escape hatches.** `additional.customCSS` and `additional.htmlAttributes` both sit at the
block root, outside `component`. Their shapes are in `concepts/blocks.md`.

**No events of its own.** There is no `onClick` to wire. For clickable text use a `Link` — clickable text
that goes to `content.url` and also fires an `onClick` — or a ghost Button, or wrap
the block in a pressable container.

**Text that ends in a link.** Pick the shape by what the link does.

- **It only opens a web address.** Keep one block: `content.type: "MARKDOWN"` with the
  link written into the sentence, `"Read the [terms](https://example.com/terms) first."`
  It flows and wraps with the words around it. A markdown link always opens in a NEW
  tab.
- **It runs an action, or must stay in this tab.** A `row` Stack holding this
  Typography and then a `Link` — its `content.label` the link words, its `onClick` or
  `content.url` the action — with `appearance.alignItems: "baseline"` and
  `appearance.wrapContent: true` on the Stack. Give the Link the same
  `appearance.variant` as the text so the two match.

A Stack sets blocks side by side; it never puts one inside another's line of text. So
the Link follows the last word only while the sentence and the Link fit on one line.
A longer sentence moves the Link onto its own line below the text with
`wrapContent: true`, or squeezes the text into a narrower column with the Link level
with its first line without it. Keep that sentence short, or use the markdown form.

**Native reads a smaller surface.** `fontFamily`, `fontStyle`, `textDecoration`, `textTransform`, `lineHeight` and
`letterSpacing` are web-only and do nothing on native. Markdown label truncation is web-only too. Plain-text label
truncation works on both.

**Markdown does not honour every size.** With `content.type: "MARKDOWN"`, `appearance.variant` reaches the paragraph text
only for `text-md`, `text-xs`, `para-md`, `para-xmd`, `para-sm` and `para-xs`.
Every other variant leaves the paragraph text at small. Headings written inside the
markdown keep their own scale either way.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/native-custom-styles.md`
- `blocks/link.md`
- `blocks/stack.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/interface-record/custom-code.md`
- `concepts/permissions.md`
<!-- /gen -->
