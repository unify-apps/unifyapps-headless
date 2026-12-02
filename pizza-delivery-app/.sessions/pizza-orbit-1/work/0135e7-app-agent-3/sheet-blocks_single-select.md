
---
title: 'SingleSelect — pick ONE option from a dropdown'
type: reference
surface: block
generatedFrom: packages/blocks/src/SingleSelect/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md, concepts/dropdown-options.md
instead: blocks/form/fields/single-select-dropdown.md, ButtonGroup, Menu, Tabs
---

# SingleSelect — pick ONE option from a dropdown

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `SingleSelect` — builder label "Single Select", category Form.
- **Kind:** parent.
- **Not to be confused with:**
  - a Form's SINGLE_SELECT_DROPDOWN field — the same pick-one dropdown INSIDE a Form: it is submitted with the rest of `formData`, and its label, `required` and validation come from the field spec. This block stands alone, holds its value at `{{ b_<id>['value'] }}`, and nothing submits it.
  - `ButtonGroup` — a set of buttons drawn as a row, a dropdown menu or a segmented toggle, each firing its own action. Its toggle variant remembers which button is active, but it has no option list, no LOOKUP source and no placeholder; it is not an input.
  - `Menu` — a flat list of rows where each click fires an action and only the LAST clicked row is remembered. Reach for it to trigger things, not to hold a chosen value.
  - `Tabs` — a strip of tabs that switches which content block is shown. Picking a tab swaps a panel and reports it at `{{ b_<id>['activeTab']['value'] }}`; it is layout, not a form input with a placeholder and an option list.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "SingleSelect"` seeds the
builder's defaults — label "Single Select", placeholder "Select an option",
`optionsType: "STATIC"` and three sample options. Configure it with
`update_blocks`: replace `content.options` whole (arrays replace whole), set
the label and placeholder, and wire `onChange` with `update_event_actions`.

Replace the seeded `Option_1/2/3` before shipping. They are placeholders, not
defaults worth keeping.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/SingleSelect/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `content.options[].icon` → an icon in the platform's registry, drawn at the start of this option's row. Fetch with `get_icon_options`. Wrong value: refused when written. One a binding resolves to renders the label with no glyph and no gap left for one, and nothing is reported — so it is indistinguishable from an option that was never given an icon.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.defaultValue` | text |  |  | Matched against the option VALUES, not their labels. It is also read a second time uncomputed to decide a reset, so a binding here resolves for display while the raw string is what a reset restores. |
| `content.description` | text |  |  |  |
| `content.foreignKeyReference` | any |  | content.optionsType is "LOOKUP" | Shape defined in `concepts/dropdown-options.md` — the shared LOOKUP source, in both of its stored forms — the data-source object and the entity-type string. Live while `optionsType` is LOOKUP. Which of the two stored forms you write decides which dropdown you get: an OBJECT gives the data-source dropdown, a plain STRING gives the entity-lookup dropdown. Leaving it out under LOOKUP is worse than an empty list — NO CONTROL RENDERS AT ALL, just the label and help with a gap between them, and nothing is reported. An id that is well-formed but names nothing does render the control, and it comes up empty. |
| `content.help` | text |  |  |  |
| `content.label` | text |  |  |  |
| `content.lookupLabel` | text |  |  | Entity-lookup only: the entity FIELD to show as each option label. |
| `content.options` | list |  | content.optionsType is "STATIC" | Shape defined in `concepts/dropdown-options.md` — the shared option-list vocabulary, which owns the STATIC-versus-LOOKUP pair and one option's own keys. The inline list, live while `optionsType` is STATIC and read by nothing under LOOKUP. Options are stored FLAT — `{ "value": "…", "label": "…" }` — whatever nesting the option editor shows. Leaving it out under STATIC is not refused: the control still renders, with an empty list. |
| `content.options[].badgeColor` | any +conditional |  |  | The badge's colour, as a palette id — a plain name, not a design token and not a hex. The picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan, and the badge also renders indigo, rose, yellow, blueDark. The palette is semantic: red is `error` and green is `success`. Absent gives a gray badge; a name in neither list gives an uncoloured one, silently. It also takes a conditional value. Setting it does NOT draw a badge on its own — `badgeValue` is the switch, so a colour with no `badgeValue` renders nothing at all and the colour is simply never reached. |
| `content.options[].badgeValue` | text |  |  | Badge text, and the switch that actually draws the badge. `showBadge: true` with a colour but no `badgeValue` renders nothing at all, silently. |
| `content.options[].caption` | text |  |  | Secondary line under the label. |
| `content.options[].color` | text +conditional |  |  | The colour of the option's ICON in the open dropdown — NOT its text, which keeps the row's own colour. A palette id, not a design token and not a hex: the picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan and the renderer also honours indigo, rose, yellow, blueDark. The palette is semantic — red is `error`, green is `success`. Anything else paints nothing, silently. Setting it on an option with no `icon` does nothing at all. |
| `content.options[].const` | text |  |  | Builder-seeded leftover on SAMPLE options, alongside a duplicated `title` and a nested `content: { showBadge }`. None of the three is required — write the flat shape and never hand-copy these forward. |
| `content.options[].content` | object |  |  | Builder-seeded leftover on SAMPLE options that ship with an icon: a nested `{ "showBadge": false }`. Not required and not read — the live switch is the flat `showBadge` key above, and this nested one never reaches it. Never hand-copy it forward. |
| `content.options[].disabled` | any |  |  | Visible but not selectable, and it DISABLES when the condition is true. Store `{ "type": "boolean", "payload": true }` for a fixed one or `{ "type": "filter", "payload": <condition> }` for a conditional one; a bare `true` / `false` also works. Absent means selectable. |
| `content.options[].icon` | icon name +conditional |  |  | Not free text — fetch a legal value with `get_icon_options`. An id from a fixed registry of about a thousand icons, drawn at the start of the option row in the open dropdown (names and shape in `concepts/icon-names.md`). A name a `{{ }}` binding resolves to that is not in it renders NOTHING, with no error. Search the OBJECT the glyph depicts, not the action you want: the bin is found by "trash", never by "delete". Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options[].label` | text |  |  | The display text. An option with no label shows its value instead. |
| `content.options[].showBadge` | boolean |  |  | Turns the badge chip on. |
| `content.options[].title` | text |  |  | Builder-seeded leftover on SAMPLE options, duplicating `label` under the panel's own field name. Not required and not read — write `label` and never hand-copy `title` forward. |
| `content.options[].value` | text |  | yes | the stored identity; what defaultValue and bindings match on. Should be unique across the list — a duplicate makes selection ambiguous. An empty string counts as missing and is refused, so an "All" choice cannot be `{ "value": "", "label": "All" }`: give it a real value such as `"ALL"`, and have whatever reads the selection treat that value as no filter. |
| `content.options[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-option visibility condition. Whether the option appears at all. It SHOWS on true and REMOVES the option on false — hidden is gone from the list, not greyed; use `disabled` for greyed. Absent means visible. |
| `content.optionsAddOns` | object |  |  | The one add-on this vocabulary has. Present means a user may type a value outside the list; absent means only listed options are selectable. Store `{ "allowCustomValue": { "label": "Add a new team" } }` to rename the entry link, or `{ "allowCustomValue": {} }` to take the default wording. This is how free entry is switched on here — `content.enableFreeSolo` does nothing on this block. |
| `content.optionsType` | enum-closed: STATIC, LOOKUP |  | yes | where the options come from. The switch that decides which source is LIVE. The other source may still sit in the JSON — a LOOKUP host often keeps its seeded sample `options[]` — and that is harmless. |
| `content.placeholder` | text |  |  |  |
| `content.showOptionDivider` | boolean |  |  | Omitted means TRUE — the reader defaults it, so leaving it out shows dividers rather than hiding them. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | object |  |  | A flat object of camelCase style properties, merged over the styles from `appearance.styles` onto the outer field column — the label, the control and the help text together. Everything that styles the DROPDOWN goes one level down, under a `singleSelectField` key: `input`, `startDecoratorIcon`, `searchBar`, `optionLabel`, `optionCheckbox`, `selectedPill`, `dropdown`, `bottomSheet` and `groupedOptions`. Written flat at the top level those names do nothing. Of them, web reads only `input`, `listbox` and `startDecoratorIcon` (`variant: "fill"` draws the icon in a colour-token chip, otherwise `color` tints it — the same look as the phone); the rest are mobile-only. The nested half also needs `content.optionsType` to be `STATIC` — under `LOOKUP` or a data-source list it is ignored. On a WEB app, WRITE IT HERE: nothing fills this key in for a SingleSelect and nothing clears it, and `additional.customCSS` will not reach it, because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the next builder save regenerates it from `additional.customCSS` and deletes it when that string is gone — put the JSON in `additional.customCSS` at the block root and let this key follow. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. DISABLES the select on true: it cannot be opened or changed. A plain `true`/`false`, a `{{ }}` binding resolving to one, or a condition object. Absent means enabled. |
| `appearance.options` | object |  |  | A one-key wrapper holding `container`. Nothing to do with `content.options` — that is the list, this is where the open dropdown is mounted on a phone. |
| `appearance.options.container` | enum-closed: BOTTOM_SHEET, DROPDOWN |  |  |  |
| `appearance.size` | enum-closed: sm, md |  |  | Omitted means `md`. |
| `appearance.startDecorator` | icon name |  |  | An icon shown inside the closed control, from the same registry as an option's `icon` (names and shape in `concepts/icon-names.md`); an unknown id a `{{ }}` binding resolves to renders nothing. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. This block offers six keys — width, minWidth, maxWidth, backgroundColor, borderStroke and borderRadius — and reads them at TWO different targets. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Six keys, and WHICH ONE you set decides what it lands on. `backgroundColor` and `borderRadius` style the dropdown control itself — the box the user clicks. `width`, `minWidth` and `maxWidth` size the whole field GROUP, which is the label, the control and the help text in one column, so widening a SingleSelect widens all three together. A BORDER lands with the group rather than on the control: a stroke is stored as `borderWidth` / `borderStyle` / `borderColor`, none of which this block routes to the input, so it draws a box around the label and help text as well. There is no way to put a border on the control alone from this key. A new block is seeded a `maxWidth` of 50% on desktop and a full width on mobile, which is why setting `width` alone can appear to do nothing until the seeded `maxWidth` is cleared. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | Styles the closed control — `outlined` (default), `ghost` or `solid`, the same value list as TextInput. The variant control writes the bare string at this key; the control fills in `outlined` when it is absent, and a themed app can swap its own value list in at the same key. |

**Across keys.**

- `content.options` is required when `content.optionsType` is `"STATIC"`.
- `content.foreignKeyReference` is required when `content.optionsType` is `"LOOKUP"`.

**Also enforced, and not visible in the table above.**

- component.slots.footer holds the footer block. A SingleSelect stores its slot on the COMPONENT, not under content, so content.slots is not read by anything.
- appearance.options.container is mobile-only; on web the dropdown always renders as a popover regardless of what it holds.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.footer` | Stack | Optional footer pinned to the bottom of the open dropdown. Stored on the COMPONENT, not under content. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onChange` | On Change | the USER picks an option. The setValue / resetDropdown methods and a dynamic defaultValue change do NOT fire it. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `setValue` | Set Value | `{ value: string }` | Sets the selection programmatically. Does NOT fire onChange. `value` — An option's VALUE, not its label. A value matching no option clears the selection rather than erroring. |
| `resetDropdown` | Reset | `{ resetToDefault: boolean }` | Clears the selection, or restores defaultValue when resetToDefault is true. Does NOT fire onChange. `resetToDefault` — true restores content.defaultValue; false or omitted clears the selection entirely. Only send true on a block that HAS a content.defaultValue — without one it stores the string "undefined" as the value rather than clearing it, and nothing reports that. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['value'] }}` | string | The selected option's VALUE — a plain string, never its label and never an object. Unlike the config keys, this is a REAL value rather than the stored text: a bound `content.defaultValue` lands here already resolved. It takes that default on load whether or not it matches an option, so a default matching nothing leaves the control showing nothing selected while this still reads as FILLED. It is genuinely empty only before any default applies and before the user picks. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "SingleSelect",
  "content": {
    "placeholder": "Select an option",
    "label": "Single Select",
    "options": [
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "SvgLightbulb02",
        "const": "Option_1",
        "title": "Option 1",
        "value": "Option_1",
        "label": "Option 1"
      },
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "Announcement03",
        "const": "Option_2",
        "title": "Option 2",
        "value": "Option_2",
        "label": "Option 2"
      },
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "SvgCalendar",
        "const": "Option_3",
        "title": "Option 3",
        "value": "Option_3",
        "label": "Option 3"
      }
    ],
    "optionsType": "STATIC"
  },
  "appearance": {
    "styles": {
      "maxWidth": {
        "custom": "50%"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The option list is an array; a binding goes INSIDE it, never in place of it.**
`content.options` holds the options themselves — the panel's options editor
writes an array back on every edit. The bindable part is a single option's
FIELDS, because the editor mounts them on expression inputs, so
`{"value": "{{ pageVars.code }}", "label": "…"}` is a normal option. Two bound
values are not treated as duplicates, because neither is resolved yet.

A computed list of KNOWN length is still an array, one object per slot:

```json
"options": [
  { "value": "{{ func_Ab12X['value'][0]['value'] }}",
    "label": "{{ func_Ab12X['value'][0]['label'] }}" },
  { "value": "{{ func_Ab12X['value'][1]['value'] }}",
    "label": "{{ func_Ab12X['value'][1]['label'] }}" }
]
```

When the LENGTH is dynamic too, the list is no longer authored — switch the
SOURCE to `optionsType: "LOOKUP"`, which is the key built for it. Both LOOKUP
shapes are in `concepts/dropdown-options.md`.

**`defaultValue` matching nothing is legal.** A default matching no option
value stores fine and renders as nothing selected. Nothing refuses it, so check
it after editing options. A dynamic `defaultValue` also RE-APPLIES whenever its
bound value changes, which can overwrite what the user picked.

**Duplicate option values are a real bug that nothing refuses.** Selection
becomes ambiguous. Check it yourself.

**Reading the picked value inside an `onChange` handler:** use the block's id,
`{{ b_<id>['value'] }}`, or bare `{{ value }}`, which the event sends with the
picked value. Not `{{ self['value'] }}`, `{{ this.value }}` or
`{{ actionContext.value }}` — none is in scope, each resolves to `undefined`,
and each silently clears whatever you write.

**No implicit events.** This block has no `use…PreConfiguredEvents` hook, so
nothing is wired behind your back. `onChange` is wired by you or by nobody.

**Not under `component`.** The "Custom CSS" and "HTML attributes" panel fields
store at the BLOCK ROOT under `additional.customCSS` (raw CSS, scoped by the
builder with `[data-block-id='<id>']` selectors) and
`additional.htmlAttributes`. Rarely needed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.options` — Option objects with made-up keys (`name` / `text` / `id`). They are `label` and `value`. A seeded option's nested `content: { showBadge }` and its `const` / `title` are not required either — write the flat shape.
- `content.options` — Replacing the whole array with one binding. The bindings go on an option's FIELDS, or the source becomes `optionsType: "LOOKUP"`.
- `content.options[].badgeColor` — Writing a design token like `--utility-blue-50`. That is the swatch the picker PAINTS with, not what it stores; the stored value is the plain id `blue`, and a token here leaves the badge uncoloured.
- `content.options[].disabled` — A half-written wrapper like `{ "type": "boolean", "payload": "yes" }`. It is not recognised, so it is left in place as an object — and every object is truthy, which disables the option permanently. `payload` on a `boolean` must be a real boolean.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The componentType.** It is `SingleSelect`. There is no bare `Select` or `Dropdown` block to reach for.

**Method ids.** The reset method is `resetDropdown`. `reset` is not an id this block answers to.

**The value is a string.** `{{ b_<id>['value'] }}` is the picked option's value STRING, never an object — `id.value.value` resolves to nothing.

**Resetting to a default that is not there.** `resetDropdown` has two behaviours and only one of them is safe on a block with no
`content.defaultValue`.

`{ "resetToDefault": false }`, or no payload at all, CLEARS the selection —
`{{ b_<id>['value'] }}` goes empty. That is the one to wire when you just want the
field blank again.

`{ "resetToDefault": true }` on a block that has no `content.defaultValue` does not
clear it and does not leave it alone: it stores the four-character string
`"undefined"` as the value. Nothing is reported, the control shows nothing selected
because no option matches, and any condition testing the field for empty reads it as
FILLED. So only send `resetToDefault: true` on a block that actually has a
`content.defaultValue`; otherwise send `false`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/dropdown-options.md`
- `concepts/icon-names.md`
<!-- /gen -->
