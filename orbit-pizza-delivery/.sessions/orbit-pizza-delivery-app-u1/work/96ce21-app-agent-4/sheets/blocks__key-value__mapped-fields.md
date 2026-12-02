
---
title: 'KeyValue mapped fields — one pair built per row of bound data instead of written by hand, set with `content.fieldsType: "mapped"`'
type: reference
surface: concept
generatedFrom: packages/blocks/src/KeyValue/ai/validate.ts
partOf: blocks/key-value
ownsPaths: content.mappedFields
---

# KeyValue mapped fields

Stored by: `KeyValue`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**Building the pairs from data instead of writing them.** Set
`content.fieldsType: "mapped"` and the block builds one pair per row of bound data, which
is what to reach for when the LIST of fields is itself dynamic — a record whose attributes
differ per customer, a schema-driven detail panel.

`content.mappedFields.data` binds to the ARRAY of rows.
`content.mappedFields.field` then says which part of a row becomes which part of
a pair, and `field.type` is the one that cannot be left out: without it the block
builds nothing for every row and renders empty, even though the data resolved.

Two things change in this mode. `content.fields` becomes OUTPUT — the block
overwrites it with what it built, so anything stored there is lost. And per-field
events disappear, because there are no field ids until the data arrives.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/KeyValue/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.mappedFields` | object |  |  | Mapped mode only. `{ data, field }`: `data` is the list of rows, `field` says which part of a row becomes which part of a pair. |
| `content.mappedFields.data` | list |  |  | A binding to the LIST of rows, one row per pair — `{{ ds_<id>['data']['res'] }}`. Confirm the binding's top-level type is an array with `get_data_source_output_schemas` (concepts/data-source-output-schema.md) before writing it. |
| `content.mappedFields.field` | object |  |  | The accessors. `type` is mandatory; the rest are optional and an omitted one simply leaves that part of the pair empty. |
| `content.mappedFields.field.additionalFields` | object |  |  | The per-type extras, keyed by the field type: `{ "CURRENCY": { "currencyCode": <accessor> }, "DATE": { "dateFormat": <accessor> } }`. Each leaf is the same four-key object read as `originalPath`. `AVATAR` is the one that changes the value's shape — its `value.description` accessor is what supplies the second line, because a mapped AVATAR builds its `{ title, description }` from two separate columns. |
| `content.mappedFields.field.caption` | object |  |  | Which part of each row becomes the caption under the value — it lands on the field's `description`, not on a key called `caption`. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
| `content.mappedFields.field.fallbackValue` | object |  |  | Which part of each row becomes what to show when that row has no value. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
| `content.mappedFields.field.id` | object |  |  | Which part of each row becomes the field's id, which the exposed values are keyed by. A row with no id still renders. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
| `content.mappedFields.field.label` | object |  |  | Which part of each row becomes the label text. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
| `content.mappedFields.field.type` | object |  |  | Which part of each row becomes the value type for this row, as one of the field-type strings. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
| `content.mappedFields.field.value` | object |  |  | Which part of each row becomes the value itself. Stored as `{ key, path, originalPath, originalKey }`, and only `originalPath` is read here — a dotted accessor into one row, so `"customer.name"` reaches a nested field. Get the row's real field names from `get_data_source_output_schemas` (concepts/data-source-output-schema.md); an accessor naming nothing yields an empty value rather than an error. |
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Mapped mode reads exactly one member of each accessor.** Every
`mappedFields.field.*` entry is `{ key, path, originalPath, originalKey }` and
only `originalPath` is read — a dotted path into one row of `data`. A TAGS
field's own `mappedValue` and `mappedLabel` are the same shape and are read as
`path` instead. Filling the wrong member gives blank values with no error in
either direction.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.mappedFields.data` — Binding this to a single record, or to the data source's whole response envelope. It has to resolve to an ARRAY of rows. Anything else builds zero fields, and the block renders empty with no message on the running page.
- `content.mappedFields.field` — Leaving out `field.type`. It is the one accessor that is not optional: with no type the builder returns nothing for EVERY row, so the block renders empty even though `data` resolved perfectly.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/key-value.md`
- `concepts/data-source-output-schema.md`
<!-- /gen -->
