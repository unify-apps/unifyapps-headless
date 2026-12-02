
---
title: 'SINGLE_SELECT_DROPDOWN field — the pick-one dropdown, and where its options come from'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/single-select-dropdown.ts
partOf: Form
requires: blocks/form/fields/common.md
defines: concepts/dropdown-options.md
---

# SINGLE_SELECT_DROPDOWN field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a Form block's `fields` list, with `type` set to
`SINGLE_SELECT_DROPDOWN`. It draws a closed control that opens a list, and exactly one option can
be picked.

A complete field with a written list, alongside the keys every field shares:

```json
{
  "type": "SINGLE_SELECT_DROPDOWN",
  "key": "priority",
  "label": "Priority",
  "required": true,
  "placeholder": "Choose a priority",
  "default": "high",
  "optionsType": "STATIC",
  "options": [
    { "value": "low", "label": "Low" },
    { "value": "medium", "label": "Medium" },
    { "value": "high", "label": "High", "showBadge": true, "badgeValue": "SLA", "badgeColor": "error" }
  ],
  "optionsValueType": "string",
  "searchBy": "LABEL",
  "searchType": "ICONTAINS",
  "searchPlaceholder": "Search priorities",
  "showOptionDivider": false,
  "optionsDropdownStyles": { "width": "320px" },
  "optionsAddOns": { "allowCustomValue": { "label": "Enter your own" } },
  "width": "50%"
}
```

And the same field reading its list from a platform entity — `options` goes away entirely:

```json
{
  "type": "SINGLE_SELECT_DROPDOWN",
  "key": "owner",
  "label": "Owner",
  "optionsType": "LOOKUP",
  "foreignKeyReference": "ENTITY_ID:user",
  "lookupLabel": "email"
}
```

**Resolve that pair with `get_form_field_lookup_options`, in one call.** It returns each
`foreignKeyReference` together with the `labelFields` that entity offers, because the label list
is per-entity and cannot be asked about until the entity is settled. Write the
`foreignKeyReference` back verbatim, `ENTITY_ID:` prefix included, and take `lookupLabel` from
that same entity's `labelFields` — a label field borrowed from another entity names nothing, and
both keys fail silently, leaving a control that opens with nothing in it.

The other LOOKUP shape reads the list from a data source instead, and there the label is named by
`foreignKeyReference.lookupOptions.mappedLabel` rather than by `lookupLabel`. Both shapes are
written out in `concepts/dropdown-options.md`; resolve the source with `get_data_sources` and the fields its
records carry with `get_data_source_output_schemas`.

`type`, `key`, `label`, `required`, `placeholder`, `default`, `options`, `width`,
`help`, `description`, `tooltip`, `disabled`, `readOnly`, `visibility` and
`validationRules` are the shared wrapper and are documented in `blocks/form/fields/common.md`. Operands for
`validationRules` come from `get_form_field_validation_options`, whose operator menu is per field
type — a name borrowed from a block's visibility condition throws and switches every rule on the
field off at once. Only the keys below are this type's own.

For the same choice laid out on the page rather than in a drop-down, use `blocks/form/fields/radio.md`;
for picking several, `blocks/form/fields/multi-select-dropdown.md`.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/single-select-dropdown.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].foreignKeyReference` | any |  | fields[].optionsType is "LOOKUP" | Shape defined in `concepts/dropdown-options.md` — where a LOOKUP list comes from. Where a LOOKUP list comes from, in one of two shapes. **A data source** — an OBJECT: `{ "dataSource": "{{ e_<dataSourceId>['data']['res'] }}", "lookupOptions": { "mappedValue": …, "mappedLabel": … } }`. `dataSource` binds to the source's result ARRAY — a LIST of records, not one record — and each `lookupOptions` entry is either `{ "key": "id", "path": "id", "originalKey": "id", "originalPath": "id" }` naming a field on a record, or a plain string, which is treated as a constant or expression evaluated once per option instead of a path. `mappedValue` and `mappedLabel` are the two that must be there; the rest are optional decoration. **A platform entity** — a plain STRING naming the entity type, whose records become the options. Absent while `optionsType` is `LOOKUP`, pointing at a data source that does not exist, or naming an entity type that does not exist all end the same way: the control renders with NO options, no empty state and no error. For the data-source shape, resolve the source with `get_data_sources` and the field paths its records carry with `get_data_source_output_schemas`. For the entity shape, resolve the entity with `get_form_field_lookup_options` and write the `foreignKeyReference` it returns back VERBATIM, `ENTITY_ID:` prefix included — the prefix is part of the stored value. That same call returns the entity's usable label fields, so it settles `lookupLabel` in the same breath; the label list is per-entity and cannot be asked for until the entity is chosen. |
| `fields[].lookupLabel` | text |  |  | The entity FIELD to show as each option's label. Read only while `foreignKeyReference` is a plain entity string — a data-source lookup names its label through `lookupOptions.mappedLabel` instead, and this key does nothing there. Omitted, each option is labelled by its record's own `name`, or by its id when it has none. A field the entity does not have is not refused: every label resolves to nothing and the list draws blank rows. Take the legal values from `get_form_field_lookup_options`, which returns each entity's `labelFields` beside its id — and take them from the entry for the entity you actually named, because a label field from a different entity names nothing. That list is only the fields the entity can be FILTERED on, which is what the builder offers too: a field missing from it is not usable here however real it looks. |
| `fields[].optionsAddOns` | object |  |  | Stored as `{ "allowCustomValue": { "label": "Enter your own" } }`. Its presence is the switch: someone may then enter a value that is not in the list. `label` is only the wording on the row that offers it — leave it out and the platform supplies its own. Absent means only listed options are selectable. It does nothing on a multi-pick field, which uses `enableFreeSolo`. |
| `fields[].optionsDropdownStyles` | object |  |  | Sizes the open list rather than the control. Takes `width`, `minWidth` and `maxWidth`, each written as `"320px"` or as `{ "custom": "320px" }`; nothing else in the object is read. **Only pixel values survive** — `"50%"`, `"20rem"` and `"auto"` are thrown away on the way to the control with nothing reported, so they are the same as writing nothing. Omitted, the open list is exactly as wide as the control it drops from; giving a `width` here is also what stops it matching. |
| `fields[].optionsType` | enum-closed: STATIC, LOOKUP |  |  | Which source the list comes from. Omitted, the field is STATIC — and a field created without `options` is not empty: it arrives carrying three sample options, `Option_1`, `Option_2` and `Option_3`. Set `LOOKUP` to read the list from a data source or a platform entity instead, and write `foreignKeyReference` in the same call; `LOOKUP` on its own renders a control with nothing in it and says nothing. Switching to `LOOKUP` removes the stored `oneOf` the old `options` built — not just stops reading it — so there is no stale list left to unset, and switching back to `STATIC` later has nothing to fall back on: `options` has to be supplied again in that call. |
| `fields[].optionsValueType` | enum-closed: string, number |  |  | Whether this field submits text or a number. Omitted means `string`, EXCEPT on a data-source LOOKUP, where the form-field tools derive it from the mapped value: a mapped value declared as a number makes the tools WRITE this key as `number`, which stores the field as `number`, while a mapped value that is text, an entity-shaped `foreignKeyReference`, and a source whose shape cannot be read all leave it as it was. Setting `number` re-types the FIELD, so every option's `value` has to be written as a real JSON number too (`5`, not `"5"`) — nothing converts them, so a number field over text values submits a value its own type rejects. A `default` behaves differently from the options: a numeric-looking string there is turned into a real number before the field is drawn, so `"5"` does match the option whose value is `5`, while any other text is thrown away and the field starts empty. |
| `fields[].searchBy` | enum-closed: LABEL, LABEL_AND_VALUE |  |  | Which option field the search matches on. Default LABEL. |
| `fields[].searchPlaceholder` | text |  |  | Placeholder inside the search input. |
| `fields[].searchType` | enum-closed: ICONTAINS, STARTS_WITH |  |  | The match strategy. Default ICONTAINS. |
| `fields[].showOptionDivider` | boolean |  |  | Hairlines between the rows of the open list. Omitted means TRUE — the dividers are already drawn — so the only reason to write this key is `false`, to take them away. |

**Across keys.**

- `fields[].foreignKeyReference` is required when `fields[].optionsType` is `"LOOKUP"`.
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
A single option `value`, read back at `{{ b_<formId>['data']['<key>'] }}`.
`blocks/form.md` covers reading the form as a whole.

```json
{ "priority": "high" }
```

It is a STRING unless `optionsValueType` is `number`, in which case it is a real number and every
option's `value` has to be written as one too.

An untouched field contributes NOTHING — the key is absent from the form data entirely, not present
and empty. The multi-select beside it starts as an empty list instead, so the same presence test
does not work on both.

What lands is the option's `value`, never its `label`, so a `default`, a `validationRules`
operand and anything comparing against this field all have to use the value.

With `optionsAddOns.allowCustomValue` set, choosing that row swaps the control for a plain text box
and stores exactly what is typed. So this field can hold a value that is in no option list at all,
and any consumer that maps the value back to a label has to cope with a miss.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A `default` written as a list is thrown away.** This field takes `"high"`; the
multi-select beside it takes `["high"]`. The wrong shape is dropped before the control is drawn, so
the field starts on nothing and no message explains it — it looks exactly like having written no
default at all. A value of the right type that matches no option is NOT dropped, though: it sits in
the form data with the control showing nothing picked, so the field looks untouched while already
carrying a value that will submit.

**A LOOKUP that resolves to nothing looks identical to one that has no records.** An
absent `foreignKeyReference`, an entity that does not exist, a data source id that does not exist:
all three open a control with nothing in it, no empty state and no error. Resolve the entity with
`get_form_field_lookup_options` and the data source with `get_data_sources` before writing either.

**A data-source `dataSource` must bind to the LIST of records, not to one of them.**
`{{ e_x['data']['res'][0] }}` is legal, reports nothing, and yields no options.
`{{ e_x['data']['res'] }}` is the binding you want.

**`showOptionDivider` omitted means TRUE.** The hairlines between rows are already drawn, so the
only reason to write this key at all is `false`, to take them away.

**`optionsDropdownStyles` only honours pixel values.** `"50%"`, `"20rem"` and `"auto"` are
thrown away on the way to the control with nothing reported, which looks exactly like the key having
been ignored. Write `"320px"`.

**A new field is not empty.** Creating one without `options` ships it with three sample options —
`Option_1`, `Option_2`, `Option_3` — that read as real ones in the running app. Write the real
list in the same call, or set `optionsType: "LOOKUP"` with a `foreignKeyReference`.

**An option whose `value` is `0` or an empty string loses it.** A falsy value is replaced by the
option's LABEL when the list is built, so `{ "value": 0, "label": "None" }` ends up stored with the
value `"None"` — which on a `number`-typed field is text nothing will match. Give such an option
a non-zero value.

**A required field cannot be cleared.** Marking it `required` also takes the clear button off the
control, so once someone picks an option there is no way back to empty. If "no answer" is a real
answer, leave the field optional and give it an explicit option for it.

**`enableFreeSolo` and `enableSelectAll` are not this type's keys.** Free entry here is
`optionsAddOns.allowCustomValue`, which swaps the control for one built to accept a typed value;
`enableFreeSolo` belongs to the multi-select, and a "select all" control needs a multi-pick field to
mean anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `fields[].foreignKeyReference` — Binding `dataSource` to one record instead of the list of them — `{{ e_x['data']['res'][0] }}` rather than `{{ e_x['data']['res'] }}`. The shape is legal, nothing is reported, and the control opens with nothing in it.
- `fields[].optionsDropdownStyles` — Writing a percentage or a rem. It is silently discarded and the list keeps its default width, which looks identical to the key having been ignored — because it was.
- `fields[].optionsType` — Creating an options field and leaving `options` out because the list will be set later. The field is not blank — it ships with three sample options that read as real ones in the running app.
- `fields[].optionsValueType` — An option whose `value` is `0` or an empty string. A falsy value is replaced by the option's LABEL when the list is built, so `{ "value": 0, "label": "None" }` is stored with the value `"None"` — on a `number` field that is a text value nothing will match. Give such an option a non-zero value.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
- `blocks/form/fields/multi-select-dropdown.md`
- `blocks/form/fields/radio.md`
- `concepts/dropdown-options.md`
<!-- /gen -->
