
---
title: 'Dropdown options — the shared option-list vocabulary'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/dropdownOptions.ts
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md
---

# Dropdown options

Stored by: `SingleSelect`, `MultiSelect`, `Radio`, `Checkbox`, `KeyValueTags`, `TableTags`, `CurrencyInput`, `FilterSelect`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**Flat on the host's `content`, not nested.** A SingleSelect stores
`content.optionsType` and `content.searchBy` directly beside `content.label`.
There is no `content.options.type` wrapper — the vocabulary's keys sit as
siblings of the host's own keys, which is why one host's contract table lists
both without distinction.

The one exception is `appearance`, a nested object this vocabulary declares and
several hosts ignore.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.appearance` | object |  |  | Options-panel appearance — `showOptionDivider` and `optionsDropdownStyles`. NOT every host reads it: SingleSelect stores `showOptionDivider` flat on content instead. |
| `content.enableFreeSolo` | boolean |  |  | Lets a user enter a value outside the list. Multi-pick and tag variants only — a single-pick host allows free entry through `optionsAddOns.allowCustomValue` instead. |
| `content.enableSelectAll` | boolean |  |  | Offers a "select all" control. Declared only for the multi-pick and tag variants. |
| `content.foreignKeyReference` | any |  |  | The LOOKUP source, in one of two shapes: an OBJECT bound to a data source (`dataSource` is a binding to the result ARRAY, `lookupOptions` maps record fields onto the option shape), or a plain STRING naming an entity type. An invented id binds to nothing and renders an empty dropdown silently. |
| `content.lookupLabel` | text |  |  | Entity-lookup only: the entity FIELD to show as each option label. |
| `content.multiple` | boolean |  |  | Whether more than one option may be picked. Defaults true and is READ-ONLY on MULTI_SELECT_DROPDOWN; single-pick hosts hard-code it false and ignore this key. |
| `content.options` | list |  |  | The inline list, live when `optionsType` is STATIC. It holds the options THEMSELVES: a binding goes inside an option field, never in place of the array. |
| `content.optionsAddOns` | object |  |  | Shared add-ons. `allowCustomValue: { label? }` present means a user may enter a value outside the list; absent means only listed options are selectable. |
| `content.optionsType` | enum-closed: STATIC, LOOKUP |  | yes | where the options come from. The switch that decides which source is LIVE. The other source may still sit in the JSON — a LOOKUP host often keeps its seeded sample `options[]` — and that is harmless. |
| `content.optionsValueType` | enum-closed: string, number |  |  | Declares how a host should interpret an option value. The option values themselves are untouched: `value` is a string either way. A host that DOES read it uses it to TYPE what the field stores — the Form field types re-type the field, or a multi-pick field's items, from it, and their own sheets say how. |
| `content.searchBy` | enum-closed: LABEL, LABEL_AND_VALUE |  |  | Which option field the search matches on. Default LABEL. |
| `content.searchPlaceholder` | text |  |  | Placeholder inside the search input. |
| `content.searchType` | enum-closed: ICONTAINS, STARTS_WITH |  |  | The match strategy. Default ICONTAINS. |
<!-- /gen -->

## content.options[]

<!-- gen:contract-element source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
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
<!-- /gen -->

## Where the options come from

<!-- gen:authored-where-the-options-come-from source=knowledge.prose.ts -->
`optionsType` is the switch, and it decides which source is LIVE. The other may
still sit in the JSON — a LOOKUP host often keeps its seeded sample
`options[]` — and that is harmless.

**Shape A — bound to a data source.** `foreignKeyReference` is an OBJECT:

```json
"foreignKeyReference": {
  "dataSource": "{{ e_<dataSourceId>['data']['res'] }}",
  "lookupOptions": {
    "mappedLabel": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" },
    "mappedValue": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" }
  }
}
```

`dataSource` is a binding to the source's result ARRAY — a LIST of records, not
a single record; match the binding's top-level type or the dropdown renders
empty (`concepts/data-source-output-schema.md`). Each `lookupOptions` entry is a
`MappedProperty`: four strings, `{ path, key, originalPath, originalKey }`,
usually the same field name repeated. `mappedLabel` and `mappedValue` are the
two that matter; `mappedColor`, `mappedIcon`, `mappedDisabled` and
`mappedVisible` are optional cosmetics.

**Shape B — bound to an entity.** `foreignKeyReference` is a plain STRING (the
entity type), paired with `lookupLabel` naming the field to display.

**Never author a LOOKUP without confirming the real data-source id and field
names.** An invented id binds to nothing and renders an empty dropdown SILENTLY
— no error, no empty state, just a control with nothing in it.

Wiring a data-source LOOKUP also maintains the block-level dependency arrays
(`dataSourceIds`, `dpOn`, `dP`). The tools compute those from the binding; never
hand-write them (`concepts/dependency-bookkeeping.md`).
<!-- /gen -->

## Stored but dead

<!-- gen:authored-stored-but-dead source=knowledge.prose.ts -->
One panel serves eight variants, so a host stores keys it never reads. A key is
in one of three states on any given host:

1. **live** — the host reads it.
2. **inert** — the host stores it and never reads it. Writing it LANDS and
   returns a warning, not a refusal: refusing would break pages that already
   store it, and silence would let you believe the knob worked.
3. **absent** — that variant's panel never offers it.

Verified on SingleSelect: it hands its dropdown the option list, the
placeholder, the size, the mobile container, the leading decorator and the
footer slot — and nothing about search, so `searchType`, `searchBy` and
`searchPlaceholder` never leave storage and the widget searches on its own
defaults. It also hard-codes single-pick, so `multiple`, `enableSelectAll` and
`enableFreeSolo` are inert there too; free entry on that host is
`optionsAddOns.allowCustomValue`.

Read the host's own **Config rules** table rather than assuming a key here is
live everywhere.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**The list is an array; a binding goes INSIDE it.** Replacing the whole
`options` array with a single binding is the most common mistake in this
vocabulary. The bindable part is a single option's FIELDS. When the list's
LENGTH is dynamic, the answer is `optionsType: "LOOKUP"`, not a bound array.

**`color` and `badgeColor` store a plain palette ID, not a design token.**
"Blue" stores `blue`. `--utility-blue-50` is the swatch the picker paints
ITSELF with and is never what lands in your config — write it and the colour
matches no palette entry and paints nothing. The palette is also SEMANTIC: there
is no `red` (it is `error`) and no `green` (it is `success`).

**`color` colours the option's ICON, not its text.** The label keeps the row's
own colour whatever you set here, so `color` on an option with no `icon`
changes nothing you can see.

**The badge renders, and `badgeValue` is what switches it on.** Followed end to
end on SingleSelect: an option's extra keys ride along beside its value and
label, and the row renderer draws the pill only when `showBadge` AND
`badgeValue` are both set. So `showBadge: true` with a colour and no
`badgeValue` renders NOTHING, silently. It draws at the end of the open dropdown
row, never on the closed control.

Proven for SingleSelect only. A host that routes options through a different
widget needs its own check before relying on this.

**Seeded options carry junk.** A builder-seeded sample option has a DUPLICATED
nested `content: { showBadge }` beside the flat `showBadge`, plus leftover
`const` / `title`. None is required — write the minimal flat shape and never
hand-copy those forward.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/icon-names.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.options[].badgeColor` — Writing a design token like `--utility-blue-50`. That is the swatch the picker PAINTS with, not what it stores; the stored value is the plain id `blue`, and a token here leaves the badge uncoloured.
- `content.options[].disabled` — A half-written wrapper like `{ "type": "boolean", "payload": "yes" }`. It is not recognised, so it is left in place as an object — and every object is truthy, which disables the option permanently. `payload` on a `boolean` must be a real boolean.
<!-- /gen -->
