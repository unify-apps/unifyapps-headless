=== blocks/table/columns/currency ===
---
title: 'Currency column (CURRENCY) — money, and what a missing locale or currency does'
type: reference
surface: column
generatedFrom: packages/blocks/src/common/ai/tableColumns/types/currency.ts
partOf: Table
requiresParent: false
requires: blocks/table/columns/common.md
---

# Currency column (CURRENCY)

Stored by: `Table`, `GroupTable`, `NestedTable`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a table's `columns` array, with `type` set to `CURRENCY`. It draws an
amount of money with its symbol and the decimal convention that currency uses — a price, a balance,
an invoice total. For a plain number use `blocks/table/columns/number.md`.

A complete column, with the keys every column shares alongside the ones only this type reads:

```json
{
  "id": "_p9v3t",
  "label": "Invoice total",
  "type": "CURRENCY",
  "fieldKey": { "path": "invoice.total", "key": "total" },
  "addOns": {
    "currencyCode": "USD",
    "maximumFractionDigits": 2,
    "notation": "standard",
    "fallbackValue": "—"
  },
  "columnComponentProps": {
    "appearance": {
      "width": 140,
      "align": "right",
      "variant": "text-sm",
      "weight": "medium"
    }
  }
}
```

`id`, `label`, `type`, `fieldKey`, `value`, `visibility`, `editable`, `permissions`
and the sizing and header keys are the shared wrapper and are documented in
`blocks/table/columns/common.md`. Only `addOns` and the `appearance` typography below are this type's own.
The whole table is in `blocks/table.md`.

The currency code is the one key that matters and the one the stored type gets wrong. Write it at
`addOns.currencyCode`. Three other names sit on the stored type for this column — `currency`,
`locale` and `endDecorator` — and none of them is read by anything.

Which locale the amount is formatted for is not a column setting at all: it comes from the signed-in
user and applies to every column in the table, falling back to `en-US`. So the currency code
decides the SYMBOL and the number of decimals, while the locale decides where the symbol sits and
which separators are used.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/tableColumns/types/currency.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.columns[].addOns` | object |  |  | Where this column`s money formatting lives. It holds three live keys and nothing else reads across from it. |
| `content.columns[].addOns.currencyCode` | text |  |  | The ISO 4217 code that picks the symbol and the decimal convention — `USD` renders `$1,234.50`, `JPY` renders `¥1,235` because yen has no minor unit, `INR` renders `₹1,234.50`. Leave it out and the column still renders, as a bare `1,234.5` with no symbol and three decimals, which is the single most common silent failure on this type. A code the browser does not recognise but which is still three letters, like `XYZ`, prints the code itself in place of a symbol: `XYZ 1,234.50`. Anything that is not three ASCII letters — `US$`, `DOLLAR`, an empty string — prints the raw number with no grouping and no decimals at all: `1234.5`. The builder`s list is `INR`, `AED`, `USD`, `EUR`, `GBP`, `JPY`, `RUB`, but any code may be stored and any real one works. |
| `content.columns[].addOns.fallbackValue` | text |  |  | What the cell shows when the row has NO value here — `null` or `undefined` only. An empty string, a `0` and a `false` are all values, so they render as themselves and never reach this. Omitted, the cell is simply blank. It prints as plain text, with none of the formatting the column type would have given a real value — no pill, no symbol, no date format. A fallback SLOT on the column wins over this string when it holds any blocks. |
| `content.columns[].addOns.maximumFractionDigits` | any |  |  | How many decimal places to keep, rounding the rest — `0` turns `1234.5` into `$1,235`. Unset, the currency decides: two for dollars, euros and rupees, none for yen, and three when no `currencyCode` is set at all. Raising it past the currency`s own number of decimals changes nothing, because the minimum comes from the currency. Legal values run from 0 to 100; outside that the amount is not formatted at all and the raw number is printed. |
| `content.columns[].addOns.notation` | enum-closed: standard, compact, scientific, engineering |  |  | How the digits are laid out, on `1234567` in dollars: `standard` gives `$1,234,567`, `compact` gives `$1.2M`, `scientific` gives `$1.235E6`, `engineering` the same at a power of three. Unset behaves as `standard`. The builder offers only `standard` and `compact`; the other two work but can only be written as config. Those four are the whole accepted set here and anything else is refused, `text` included — it is a NUMBER-only value, and on a currency column it would drop the formatting and print the bare number as though it were not money. |
| `content.columns[].columnComponentProps` | object |  |  | The look of the amount, under `appearance`: `color`, `variant`, `weight` and `fontFamily`. Resolve a colour with `get_color_tokens` and write the value back as returned; `color` also accepts a conditional value object, so a negative balance can go red. `weight` is one of `thin`, `extra-light`, `light`, `regular`, `medium`, `semi-bold`, `bold`, `extra-bold`, `black` and `variant` is a typography size id such as `text-sm`. Unset, the amount is `text-sm` `regular` in the default text colour. Right-alignment is `appearance.align`, not one of these. |
<!-- /gen -->

## What the cell renders

<!-- gen:authored-what-the-cell-renders source=knowledge.prose.ts -->
Every row below is a real result for a US reader. A reader in another
locale sees the same amount with that locale's separators and symbol placement.

| stored value | `addOns` | the cell shows |
| --- | --- | --- |
| `1234.5` | `{ "currencyCode": "USD" }` | `$1,234.50` |
| `1234.5` | `{ "currencyCode": "INR" }` | `₹1,234.50` |
| `1234.5` | `{ "currencyCode": "JPY" }` | `¥1,235` — yen has no minor unit |
| `1234.5` | `{}` | `1,234.5` — no code, so no symbol and three decimals |
| `1234.5` | `{ "currencyCode": "XYZ" }` | `XYZ 1,234.50` — unknown but well-formed, so the code stands in for the symbol |
| `1234.5` | `{ "currencyCode": "US$" }` | `1234.5` — malformed, so nothing is formatted |
| `1234.5` | `{ "currencyCode": "USD", "maximumFractionDigits": 0 }` | `$1,235` |
| `1234.5` | `{ "currencyCode": "USD", "maximumFractionDigits": 4 }` | `$1,234.50` — the currency's own minimum still applies |
| `1234.5` | `{ "currencyCode": "USD", "maximumFractionDigits": 101 }` | `1234.5` — out of range, so nothing is formatted |
| `1234567` | `{ "currencyCode": "USD", "notation": "compact" }` | `$1.2M` |
| `1234567` | `{ "currencyCode": "USD", "notation": "text" }` | refused before it is stored — `text` belongs to a NUMBER column |
| `null` | `{ "currencyCode": "USD", "fallbackValue": "—" }` | `—` |
| `null` | `{ "currencyCode": "USD" }` | nothing at all |
| `"12.5"` | `{ "currencyCode": "USD" }` | `$12.50` — numeric text is fine |
| `""` | `{ "currencyCode": "USD" }` | `$0.00` |
| `"abc"` | `{ "currencyCode": "USD" }` | `$NaN` |
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Leaving `currencyCode` out does not fail — it renders a number that is not money.**
With no code the cell formats as a plain decimal: `1234.5` becomes `1,234.5`, no symbol, three
decimal places instead of two. It looks like a working column and passes every review that does not
check the symbol. There is no runtime default; the `INR` you may have seen is a form default that
only lands when a person opens the column panel in the builder, so config written any other way gets
nothing.

**Following the stored type produces exactly that failure.** The type asks for `addOns.currency`.
Nothing reads it. Writing it and nothing else is the same as writing no code at all.

**A code that is not three plain letters loses the formatting entirely, not just the symbol.**
`US$`, `DOLLAR` and an empty string all render `1234.5` — no symbol, no grouping, no decimals.
A three-letter code that is not a real currency behaves differently again: `XYZ` renders
`XYZ 1,234.50`, printing the code where the symbol belongs. So a typo in a real code is loud and a
made-up separator is quiet, and neither is reported.

**Raising `maximumFractionDigits` does not add decimals.** Only the maximum is set, so the
currency's own minimum still applies — on dollars a value of `4` still renders `$1,234.50`.
Lowering it works: `0` renders `$1,235`.

**A non-numeric value renders `$NaN`.** `fallbackValue` covers a missing value only. Text that
is not a number, or an object, formats to the symbol followed by `NaN` in front of the user. An
empty string is the odd one out and renders `$0.00`.

**`endDecorator` on the add-ons object is not the decorator you want.** Nothing reads it here. A
symbol or badge beside the amount goes in the column's `endDecorator` SLOT, which holds a block.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/columns/common.md`
- `blocks/table/columns/number.md`
- `concepts/config-key-grammar.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.columns[].addOns.currencyCode` — Writing `addOns.currency` or `addOns.locale`, which is what the stored type asks for. Neither is read. `currency` leaves the column with no symbol and three decimals — a plausible-looking number that is not money — and the locale is taken from the signed-in user for the whole table, not per column. The live key is `addOns.currencyCode`.
<!-- /gen -->
=== concepts/data-binding/binding-context ===
---
title: 'What a binding can reach — the index of every bare name in scope'
type: reference
surface: concept
---

# Context entities — the index of every bare name a binding reaches

Outside an event's actions, everything a `{{ … }}` can see is one of two kinds. An **entity** is reached by
its id (`var_…`, `func_…`, `b_…`, `e_…`). A **context entity** is reached by a
bare name, and the set of those names is fixed by the platform.

This sheet is the index of the second kind. It lists every bare name and points
at that name's own sheet. The sheet is where the name's contents live: which
members it has, when each one is filled, and what a read gives back when it is
not. None of that is repeated here. Find the name in the table, then read its
sheet.

The grammar itself lives in `concepts/data-binding.md`. That sheet covers how
the braces evaluate, why an entity is reached by id, and what happens to a
value's type. Read that one for the syntax and this one to find the name you
want.

## The list is fixed, and the platform owns it

The names come from one fixed list the platform owns, and they are assembled
into the single object a `{{ … }}` is evaluated against. A name outside this
list and outside the entity ids is not in scope, and reading it gives back
nothing, silently.

Being on the list means the name is known and reserved. It does not promise
that the context you are binding in carries a value for it. Which contexts fill
a name, and what a read gives back before it is filled, are on that name's own
sheet.

| Name                  | What it holds                                                                                        | Its sheet                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `pageInputs`          | The values a page was opened with, under the names that page itself declares                           | `concepts/data-binding/page-inputs.md`       |
| `pageParams`          | The named segments of the page's own address, as text                                                  | `concepts/data-binding/page-params.md`       |
| `userContext`         | The signed-in user's record, plus a second view of the device state                                    | `concepts/data-binding/user-context.md`      |
| `deviceContext`       | The machine the page is running on, with a different member set on a mobile app than on the web        | `concepts/data-binding/device-context.md`    |
| `interfaceRecord`     | The app the page belongs to, as a small fixed projection of its record                                 | `concepts/data-binding/interface-record.md`  |
| `location`            | The URL of the page being viewed, split into its parts                                                 | `concepts/data-binding/location.md`          |
| `localStorage`        | Values that survive a reload, scoped to this app and shared by every tab of it                         | `concepts/data-binding/local-storage.md`     |
| `sessionStorage`      | Values that last the session and no longer, scoped to this app and private to one tab of it            | `concepts/data-binding/session-storage.md`   |
| `envVariables`        | The environment's own configuration, as text, under names the environment declares                     | `concepts/data-binding/env-variables.md`     |
| `utils`               | The helper functions a binding can call, and nothing else                                              | `concepts/data-binding/utils.md`             |
| `mediaUploads`        | The files taken on this page, filed under the block that took them                                     | `concepts/data-binding/media-uploads.md`     |
| `dataSourcesMeta`     | What the platform learned about a data source, keyed by that source's id, never its result             | `concepts/data-binding/data-sources-meta.md` |
| `runtimeBlocks`       | The state of the per-row block copies a repeated list has generated, keyed by row instance id          | `concepts/data-binding/runtime-blocks.md`    |
| `theme`               | The active appearance, as three members and nothing else                                               | `concepts/data-binding/theme.md`             |
| `walkthrough`         | Where a running product tour has got to, and nothing at all when no tour is running                    | `concepts/data-binding/walkthrough.md`       |
| `queryMeta`           | The backend origin this app calls and the URL prefix it is served under                                | `concepts/data-binding/query-meta.md`        |
| `appsAndIntegrations` | What the two integration flows handed back, and nothing else                                           | `concepts/data-binding/apps-and-integrations.md` |
| `actions`             | Five platform actions an expression can fire as it runs, present only where the binding may act        | `concepts/data-binding/actions.md`           |
| `serverUtils`         | A reserved name no context carries. The helpers it hints at are served under `utils`                   | `concepts/data-binding/server-utils.md`      |

Three more names sit on the same list and are wrapper aliases. They have no
sheet of their own, and they are below.

## The three wrapper aliases

Three names are namespace wrappers around entities that are also reachable at the
root. `__PAGE_VARS__` wraps the page-variable map,
`__PAGE_FUNCTIONS__` wraps the page-function map, and `__SESSION_STORAGE__`
wraps session storage. All three are still assembled into the context, so a page
that carries one keeps working.

They are the three names the expression editor hides from autocomplete, and each
has a root form that reads the same value, which is the one to write.

| Alias                                            | The current form                |
| ------------------------------------------------ | ------------------------------- |
| `{{ __PAGE_VARS__['var_<id>']['value'] }}`       | `{{ var_<id>['value'] }}`       |
| `{{ __PAGE_FUNCTIONS__['func_<id>']['value'] }}` | `{{ func_<id>['value'] }}`      |
| `{{ __SESSION_STORAGE__['data']['<key>'] }}`     | `{{ sessionStorage['<key>'] }}` |

The current forms work because every page variable, page function and data
source is spread at the root of the context under its own id. New work is
written in the id form. The aliases are read only when an existing page already
carries one.

## Every one of these names is reserved for entity naming

The platform refuses an entity name that collides with a context entity, matched
case-insensitively. So no variable, function or block can be named
`userContext`, `location`, `theme`, `actions` or any other name in the set, and
the same list also reserves the per-entity state members `value`, `instances`,
`context` and `item`. A read of a bare name is therefore never ambiguous. It is
always the context entity, except inside an event's actions: there the values
the event sent, such as `value` or `formData`, are bare names too (see
`concepts/data-binding.md`).

## See also

- `concepts/data-binding.md` carries the `{{ … }}` grammar, and why every other
  entity is reached by its id.
- `concepts/pages/page-variables.md` and `concepts/functions.md` carry the two
  entities the map aliases wrap.
</content>
=== blocks/table/columns/number ===
---
title: 'Number column (NUMBER) — a formatted number, and every option the formatter really accepts'
type: reference
surface: column
generatedFrom: packages/blocks/src/common/ai/tableColumns/types/number.ts
partOf: Table
requiresParent: false
requires: blocks/table/columns/common.md
---

# Number column (NUMBER)

Stored by: `Table`, `GroupTable`, `NestedTable`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a table's `columns` array, with `type` set to `NUMBER`. It draws a plain
number, grouped and rounded for the reader's locale — a count, a quantity, a score, an id that
happens to be numeric. For money use `blocks/table/columns/currency.md` and for a rate out of a hundred
use `blocks/table/columns/percent.md`; both format differently and neither is reachable from here.

A complete column, with the keys every column shares alongside the ones only this type reads:

```json
{
  "id": "_k4m2p",
  "label": "Units sold",
  "type": "NUMBER",
  "fieldKey": { "path": "units_sold", "key": "units_sold" },
  "addOns": {
    "maximumFractionDigits": 0,
    "notation": "compact",
    "fallbackValue": "—"
  },
  "columnComponentProps": {
    "appearance": {
      "width": 120,
      "align": "right",
      "variant": "text-sm",
      "weight": "medium"
    }
  }
}
```

`id`, `label`, `type`, `fieldKey`, `value`, `visibility`, `editable`, `permissions`
and the sizing and header keys are the shared wrapper and are documented in
`blocks/table/columns/common.md`. Only `addOns` and the `appearance` typography below are this type's own.
The whole table is in `blocks/table.md`.

This is the one numeric type whose add-ons object is passed WHOLE to the formatter rather than read
key by key, so it accepts more than the builder offers: `maximumSignificantDigits`, `unit`,
`unitDisplay` and a per-column `locale` all work from here. Every one of them is listed above with
what it does.

`INTEGER` is a second spelling of this type and draws through the same cell. It differs in three
ways worth knowing before you pick it: it does NOT round to whole numbers, so it keeps three decimals
exactly like `NUMBER`; the builder cannot select it, so its whole add-ons panel is blank for anyone
who opens the column; and inline editing is ignored on it. Write `NUMBER` unless you are matching
config that already exists.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/tableColumns/types/number.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.columns[].addOns` | object |  |  | Where this column`s number formatting lives. Absent, the number still renders — grouped by the table locale and cut to 3 decimal places, so `102312.1323131` shows as `102,312.132`. |
| `content.columns[].addOns.compactDisplay` | enum-closed: short, long |  |  | Whether a compacted number is abbreviated or spelled out — `1.2M` against `1.2 million`. Unset, `short`. It only applies while `notation` is `compact`; on any other notation it is read and then ignored. The builder never writes this key, so a column that has one was written as config. |
| `content.columns[].addOns.fallbackValue` | text |  |  | What the cell shows when the row has NO value here — `null` or `undefined` only. An empty string, a `0` and a `false` are all values, so they render as themselves and never reach this. Omitted, the cell is simply blank. It prints as plain text, with none of the formatting the column type would have given a real value — no pill, no symbol, no date format. A fallback SLOT on the column wins over this string when it holds any blocks. |
| `content.columns[].addOns.locale` | any |  |  | Formats this ONE column in a different locale from the rest of the table — `de-DE` for `1.234,5`. Unset, the column follows the table, which follows the signed-in user and falls back to `en-US`. It must be a well-formed language tag with hyphens: `en_US` with an underscore, an empty string or a bare number formats nothing and the raw digits are printed. |
| `content.columns[].addOns.maximumFractionDigits` | any |  |  | How many decimal places to keep, rounding the rest — `2` turns `1234.5678` into `1,234.57`. Unset, 3. Legal values run from 0 to 100; a negative number or anything above 100 formats nothing at all and the raw number is printed instead, ungrouped. |
| `content.columns[].addOns.maximumSignificantDigits` | any |  |  | Rounds to a total number of meaningful digits rather than to decimal places — `3` turns `1234.5678` into `1,230`. It OVERRIDES `maximumFractionDigits` whenever both are set, which is the usual way this key surprises someone. Same 0-to-100 bounds, and the same unformatted fallback outside them. |
| `content.columns[].addOns.notation` | enum-closed: standard, compact, scientific, engineering, text |  |  | How the digits are laid out, on `1234567`: `standard` gives `1,234,567`, `compact` gives `1.2M`, `scientific` gives `1.235E6`, `engineering` gives the same but always at a power of three so `12345` becomes `12.345E3`, and `text` gives `1234567` with no separators at all. Unset behaves as `standard`. The builder offers only the first three; `engineering` and `text` work exactly as described but can only be written as config. |
| `content.columns[].addOns.padDecimalPlaces` | boolean |  |  | Pads short numbers out to a fixed number of decimals, so a price column reads `1,234.50` rather than `1,234.5`. It pads UP TO `maximumFractionDigits`, which means it does nothing at all on its own: set both, or the key is ignored in silence. |
| `content.columns[].addOns.unit` | any |  |  | Appends a measurement unit to the number — `kilometer-per-hour` renders `45.5 km/h`. It takes a CLDR unit name (`byte`, `percent`, `liter`, `megabyte`, `kilometer-per-hour`), not free text and not a symbol: a name the browser does not know prints the bare number with no unit and nothing is reported. Unset, the number is plain. This key is not in the builder. |
| `content.columns[].addOns.unitDisplay` | enum-closed: short, narrow, long |  |  | How wordy the unit is — `45.5 km/h`, `45.5km/h` and `45.5 kilometers per hour`. Unset, `short`. Dead unless `unit` is also set. |
| `content.columns[].columnComponentProps` | object |  |  | The look of the number, under `appearance`: `color`, `variant`, `weight` and `fontFamily`. Resolve a colour with `get_color_tokens` and write the value back as returned; `color` also accepts a conditional value object, so the figure can go red below a threshold. `weight` is one of `thin`, `extra-light`, `light`, `regular`, `medium`, `semi-bold`, `bold`, `extra-bold`, `black` and `variant` is a typography size id such as `text-sm`. Unset, the number is `text-sm` `regular` in the default text colour. Numbers usually read better right-aligned, which is `appearance.align`, not one of these. |
<!-- /gen -->

## What the cell renders

<!-- gen:authored-what-the-cell-renders source=knowledge.prose.ts -->
Every row below is a real result for a UK or US reader. A reader in
another locale sees the same digits with that locale's separators.

| stored value | `addOns` | the cell shows |
| --- | --- | --- |
| `1234.5678` | none | `1,234.568` |
| `1234.5678` | `{ "maximumFractionDigits": 2 }` | `1,234.57` |
| `1234.5` | `{ "maximumFractionDigits": 2, "padDecimalPlaces": true }` | `1,234.50` |
| `1234567` | `{ "notation": "compact" }` | `1.2M` |
| `1234567` | `{ "notation": "compact", "compactDisplay": "long" }` | `1.2 million` |
| `1234567` | `{ "notation": "scientific" }` | `1.235E6` |
| `1234.5678` | `{ "notation": "text", "maximumFractionDigits": 0 }` | `1234.568` — the digit setting is discarded |
| `1234.5678` | `{ "maximumFractionDigits": 2, "maximumSignificantDigits": 3 }` | `1,230` — significant digits win |
| `45.5` | `{ "unit": "kilometer-per-hour" }` | `45.5 km/h` |
| `1234.5` | `{ "locale": "de-DE" }` | `1.234,5` |
| `1234.5` | `{ "maximumFractionDigits": 101 }` | `1234.5` — out of range, so nothing is formatted |
| `1234.5678` | `{ "notation": "percent" }` | `1234.5678` — not an accepted notation, so nothing is formatted |
| `null` | `{ "fallbackValue": "—" }` | `—` |
| `null` | none | nothing at all |
| `"12.5"` | none | `12.5` — numeric text is fine |
| `""` | none | `0` |
| `"abc"` | none | `NaN` |
| `true` | none | `1` |
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A non-numeric value renders the word `NaN` in front of the user.** `fallbackValue`
only covers a missing value — `null` or `undefined`. A text value that is not a number, an empty
object, anything else the row happens to hold, all format to a literal `NaN` in the cell. Point the
column at a field you know is numeric, or compute a safe value at `value` rather than hoping the
fallback catches it. An empty string is the odd one out and renders `0`.

**A bad formatting option is never reported — the column just stops formatting.** Every one of the
failures below produces the raw digits with no grouping and no rounding: a `maximumFractionDigits`
above 100 or below 0, a `notation` this type does not accept, an unknown `unit`, a malformed
`locale` such as `en_US` with an underscore. The result reads as a column someone forgot to
configure rather than as an error, so it survives review. Nothing appears in any log a maker sees.

**A locale on the add-ons object silently overrides the whole table's.** It is not in the panel and
not in the stored type, but it works, and it applies to this column alone — leaving one column
reading `1.234,5` while every other column in the same row reads `1,234.5`. Only set it when a
single column genuinely belongs to a different locale.

**`notation: "text"` throws away every other option you set.** It returns before the rest are
read, so a column carrying `maximumFractionDigits`, `padDecimalPlaces` and `unit` alongside it
honours none of them and only drops the thousands separators.

**`padDecimalPlaces` on its own does nothing.** It pads up to `maximumFractionDigits`, so
without that key set there is nothing to pad to and the value renders unpadded. This is the usual
reason a price-like column shows `1,234.5` when `1,234.50` was wanted.

**`addOns.currencyDisplay` does nothing on this type.** The formatter here only asks for plain
or unit numbers, never money, so no currency symbol can appear. A money column is `CURRENCY`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/columns/common.md`
- `blocks/table/columns/currency.md`
- `blocks/table/columns/percent.md`
- `concepts/config-key-grammar.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.columns[].addOns` — Putting `locale` on this object to format one column differently. It works, and that is the problem: it silently overrides the locale every other column in the table uses, so one column reads `1.234,5` while its neighbours read `1,234.5`.
- `content.columns[].addOns.notation` — Combining `text` with any other formatting key. `text` returns before the rest are read, so `maximumFractionDigits`, `padDecimalPlaces`, `unit` and the significant-digit keys are all discarded — set it and `1234.5678` renders `1234.568`, unchanged by whatever else is on the object.
<!-- /gen -->
=== blocks/table/columns/common ===
---
title: 'Common column wrapper — one column of a table, and the keys every column carries'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/tableColumns/columnSpec.ts
partOf: Table
requiresParent: false
defines: ai-editing/condition-objects.md, concepts/dropdown-options.md, concepts/permissions.md
---

# Common column wrapper

Stored by: `Table`, `GroupTable`, `NestedTable`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**A flat array of objects, one per column, discriminated by `type`.** Every entry is one
column of the grid, and its `type` decides both what the cell renders and which `addOns` keys
mean anything. Columns draw in array order.

Three blocks store this array, all at `content.columns`: `Table`, `GroupTable` and
`NestedTable`. The entries are the same shape in all three. Where a host genuinely differs, that
type's own page says so — a plain `Table` drops a `NESTED_TABLE` column outright, and column
groups belong to `GroupTable`.

**The paths in the table below are rooted at one ENTRY of the array**, so a row reading
`addOns.fallbackValue` is stored at `content.columns[2].addOns.fallbackValue`.

**This page is the shared half only: the keys every column carries whatever its type.** The keys a
type adds, its full stored example and the traps that are its own live on that type's own page,
listed under **Choosing a column type**. Write a column by taking the wrapper keys from here and
everything else from there.

**Two different add-on objects sit on a column and nothing reads across between them.** The per-type
`addOns` holds that type's own settings — a date's `format`, a tag's `colorMapping`. The
separate `columnAddOns` holds exactly two things, a per-cell `tooltip` and a footer `summary`.
Putting either of those under `addOns` stores the key and turns nothing on.

**A column's whole configuration is one object; the cell is not a separate thing.** There is no
per-cell config anywhere — anything that should vary row by row is either a `{{ }}` expression or a
condition object at the column level, resolved against each row as it draws.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/tableColumns/columnSpec.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.columns[].bodyComponentProps` | object |  |  | Raw body-cell props, `{ "className": "text-right", "align": "left" \| "right" \| "center" }`. Its `align` applies only while `columnComponentProps.appearance.align` is unset, since that key overrides both halves. A `className` here does NOT add to the cell`s classes — it replaces them, and the cell background and text colour that `columnComponentProps.appearance.cellAppearance` produced go with them. |
| `content.columns[].columnActions` | list |  |  | Menu items on this column`s header. Each is `{ "id": "…", "label": "…" }` and may nest `items` to make a submenu. Like the column itself, an entry is PRESENTATION only — what a click does lives in the block`s events, keyed on the entry`s `id` as `targetId`. Changing an entry`s `id` deletes its handler on the next edit to the block. |
| `content.columns[].columnActionsType` | enum-closed: manual, mapped |  |  | Whether this column`s header menu items are hand-written in `columnActions` or derived at runtime from `mappedColumnActions`. Omitted counts as `manual`. |
| `content.columns[].columnAddOns` | object |  |  | A SECOND add-ons object on the column, holding exactly two things and nothing else. `summary` puts a footer figure under the column — `{ "type": "NUMBER", "addOns": { "maximumFractionDigits": 2 } }` — and draws only while the table's own summary row is switched on. `tooltip` is either `{ "type": "overflow" }`, which shows the full text when it is cut off, or `{ "type": "custom", "content": "…" }`, whose content may be a binding read per row. Overflow tooltips are only offered on `TEXT`, `TAG`, `AVATAR`, `DATE`, `DATE_ONLY`, `TIME_ONLY`, `LINK`, `NUMBER`, `CURRENCY`, `PERCENT`, `TIME`, `TEXT_DESCRIPTION`; on any other type use `custom`. |
| `content.columns[].columnComponentProps.appearance.align` | enum-closed: left, right, center |  |  | Aligns BOTH the header and the cells. It is the last alignment applied, so it overrides the `align` inside `headerComponentProps` and `bodyComponentProps`. Unset, content sits left. Numbers and currency usually read better as `right`. |
| `content.columns[].columnComponentProps.appearance.cellAppearance` | object |  |  | This column's own cell background and text colour, one level in under `styles`: `{ "styles": { "backgroundColor": "var(--palette-alpha-white-100)", "color": "text-primary" } }`. Those two keys are the whole surface — no borders and no padding, and padding is `cellStyles`. The two colours take different values. `backgroundColor` is a chart palette id, `var(--palette-<family>-<step>)` such as `var(--palette-error-50)`, or `transparent` — get the list from `get_style_options` for the key `chartHoverColor` and write an entry's `id`. `color` is a text-colour token such as `text-primary`, from `get_color_tokens`. A hex code, a `{ "custom": "#…" }` object or any other form is stored and paints nothing, and nobody is told. A conditional-value object's `propertyValue` and `defaultValue` follow the same rule. Either colour may instead hold a conditional-value object so it varies per row; the table-level `appearance.cellAppearance` in `blocks/table/appearance.md` has a worked example, and the same object works here. Setting this REPLACES the table's own cell appearance for this column rather than adding to it; leaving it out lets the table's through. |
| `content.columns[].columnComponentProps.appearance.cellStyles` | object |  |  | Padding inside this column`s body cells, and nothing else: `{ "tableCellPadding": { "x": "12px", "y": "6px" } }`. The members are `x`, `y`, `t`, `b`, `l`, `r`, `all`, plus a `custom` object holding its own `t`, `b`, `l`, `r`. The most specific one wins per side — `t` beats `y`, which beats `custom.t`, which beats `all`. Omitted, the column follows the table`s own cell padding. |
| `content.columns[].columnComponentProps.appearance.grow` | any |  |  | Lets the column soak up leftover horizontal space. `true` shares the slack in proportion to each growing column`s own width, so a wider column grows faster; a number is used as a raw weight. Unset, the column keeps its width and the slack goes unused — except on a phone, where every column grows by default. |
| `content.columns[].columnComponentProps.appearance.header` | object |  |  | The header`s own look — typography, `backgroundColor`, `fontFamily`, and a `startDecorator` icon id. Resolve an icon with `get_icon_options` and write the id back verbatim. Do not set `headerComponentProps` on the same column: it is applied afterwards and wipes everything computed here. |
| `content.columns[].columnComponentProps.appearance.headerStyles` | object |  |  | Padding inside this column`s header cell, in the same shape as `cellStyles` — `{ "tableCellPadding": { "l": "16px" } }`. Same members and same precedence per side. Omitted, the header follows the table`s own header padding. |
| `content.columns[].columnComponentProps.appearance.maxWidth` | any |  |  | How far the column may be stretched, in pixels — `600` or `"600px"`. This is the copy the builder writes and the one that wins when the base-level `maxWidth` is also set. Unset, 1000px. Percentages are discarded silently here too. |
| `content.columns[].columnComponentProps.appearance.minWidth` | any |  |  | How far the column may be squeezed, in pixels — `40` or `"40px"`. This is the copy the builder writes and the one that wins when the base-level `minWidth` is also set. Unset, 40px. Percentages are NOT understood: `"20%"` is discarded silently and the floor stays at 40px. Worth setting on any column a user can resize, because 40px is narrow enough to hide the header text. |
| `content.columns[].columnComponentProps.appearance.pinned` | enum-closed: left, right, none |  |  | Freezes the column against one edge so it stays put while the table scrolls sideways. Unset behaves as `none`. |
| `content.columns[].columnComponentProps.appearance.width` | any |  |  | The column`s width in pixels — `140` or `"140px"`. This is the copy the builder writes and the one that wins when the base-level `width` is also set. Unset, a column is 180px wide, or 60px on a phone. Percentages are NOT understood: `"20%"` is discarded silently and the column stays at its default. |
| `content.columns[].editable` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when a user may edit this column`s cells. Lets a user change this column's cells in place. **Direction: TRUE means editable.** Three forms: `true`, `{ "value": true }` (what the builder writes), or `{ "value": "conditions", "conditions": … }` to decide per row. Omitted means read-only. It does nothing at all unless the column also has a `fieldKey` and its `type` is one of `TEXT`, `NUMBER`, `PERCENT`, `CURRENCY`, `TAG`, `TOGGLE`, `DATE`, `DATE_ONLY`, `TIME_ONLY`, `MAPPED` — on any other type the key is stored and no editor ever appears. |
| `content.columns[].editCellComponentProps` | any |  |  | Shape defined in `concepts/dropdown-options.md` — the option list a TAG editor picks from. How the editor behaves once it opens. Which keys apply follows the column`s `type`: a TAG column`s editor takes an option list — static, a lookup, or bound to a data source — while DATE and TIME_ONLY columns take their own editor props. `validationRules` here is what refuses a bad value BEFORE it reaches the changeset; a value that fails is not committed and the cell stays in edit mode. |
| `content.columns[].enableHiding` | boolean |  |  | Set `false` to stop a user hiding this column. The toggle still appears in the show/hide menu but is locked — which is the difference from `visibleInShowHideMenu: false`, where no toggle appears at all. Omitted, the user may hide it. |
| `content.columns[].enableResizing` | boolean |  |  | Set `false` to stop a user resizing this ONE column while the rest of the table stays resizable. Only `false` does anything — `true` and an omitted key are the same, because a resize handle needs the whole table switched on at `content.addOns.columnResizing.enabled` first, and this key can only take the handle away. Useful on a narrow fixed column such as an icon or action column, where a user dragging it wider is never what you want. |
| `content.columns[].fieldKey` | object |  |  | Which field of the row this column shows: `{ "path": "user.email", "key": "email" }`. `path` is the only part the runtime reads for the value — dots walk into nested objects — and a bare string is accepted in its place. Set `key` to the LAST segment of `path`; the validation-rules panel builds its binding from `key`, so a mismatch binds the rules to the wrong field. A row a Storage (object) data source fetches keeps the fields of the object one level down, under `properties`, so a column over one reads `{ "path": "properties.status", "key": "status" }` — a bare `status` renders every row blank with nothing reported. Read the row shape with `get_data_source_output_schemas` before writing the path. Omitting `fieldKey` is legal only when `value` supplies the cell instead, and even then you lose sorting, filtering and inline editing on this column, because all three key off `fieldKey`. |
| `content.columns[].headerComponentProps` | object |  |  | Raw header-cell props, `{ "className": "…", "align": "left" \| "right" \| "center" }`. Setting this at all WIPES whatever header styling `columnComponentProps.appearance.header` produced, silently and with no merge, so treat the two as alternatives. Style headers through the appearance key and leave this alone. |
| `content.columns[].id` | text |  | yes | the handle this column`s events, slots and hide-list entries are all keyed on. Minted as an underscore plus five random characters — nothing to derive, so read the stored array to learn one. One string is five different handles at once: the `targetId` of every event on this column, the prefix of every slot it owns, its name in the initially-hidden list, and the id reported back on a cell edit. Keep it STABLE. Changing it deletes every event wired to the column the next time the block is edited, strands the slot blocks it owned, and quietly stops any hide-list entry naming it from doing anything — none of which is reported. |
| `content.columns[].info` | object |  |  | An explanatory header with an info marker: `{ "label": "Billed monthly, excluding tax" }`. It needs `label` set to render at all. It REPLACES a custom header slot or a header decorator on the same column rather than sitting beside one, so use one or the other. |
| `content.columns[].isDataEmpty` | boolean |  |  | Set `false` to stop this column`s own `emptyState` slot from taking the column over. It only matters on a column that HAS an empty-state slot with a block in it, and what that slot does is not what the name suggests: the block covers the WHOLE column and every cell under it is blanked, whether or not any row has a value here. It is drawn while the table has rows and hides when the table has none — the reverse of the table-level empty state. Use it for a column that is a standing message or a call to action rather than data; set this key `false` to switch that off without deleting the slot. |
| `content.columns[].label` | text |  |  | The column header text. Write it on every column that shows data. For a column with no header text — an accent strip, a column of row buttons — write `""`: the header cell renders empty, and the column is left out of the show/hide columns menu, so a user cannot hide it from a blank, unnamed row. Do not fake an empty header with a zero-width character: the header looks the same, but the column then gets exactly that blank row in the menu. `info` renders only while this is non-empty. It is not a handle — events and slots key on `id` — and it need not be unique. |
| `content.columns[].mappedColumnActions` | object |  |  | Header menu items derived from data rather than listed out. `data` binds to an array; `label` and `children` are field keys INTO one entry of it — `{ "path": "name", "key": "name" }`, or a bare string path. Live only while `columnActionsType` is `mapped`, and only while `data` genuinely resolves to an array. With `label` unset the items are titled `Action 1`, `Action 2` and so on; with `label` naming a field an entry does not have, that entry shows its generated id instead. `appearance` holds `menuItemVariant`, `startIcon`, `endIcon`, `disabled` and `visibility`, each resolved against the entry, so they can differ item by item — resolve an icon with `get_icon_options` and write the id back verbatim. One handler covers the lot: it is wired on the single target `<columnId>.mappedColumnActions` rather than per item, and the clicked entry`s own data arrives with the event. |
| `content.columns[].maxWidth` | any |  |  | How far the column may be stretched, in pixels. Unset, it is 1000px. |
| `content.columns[].minWidth` | any |  |  | How far the column may be squeezed, in pixels. Unset, it is 40px. Worth setting on any column a user can resize, because 40px is narrow enough to hide the header text. |
| `content.columns[].originalData` | object |  |  | A free-form object this column publishes to its own cells as `currentColumn`. Any `{{ }}` expression evaluated for this column — the column`s `value`, a conditional colour, a binding inside a custom cell — can read it as `{{ b_<tableId>['context']['currentColumn']["…"] }}`, alongside `currentRow` and `currentRowIndex` in that same `['context']`. It also rides along with the event a header menu item raises, so a shared handler can tell which column it came from. Leave it out and `currentColumn` is undefined for this column: it does NOT fall back to the column`s own config, so an expression reading `currentColumn["label"]` gets nothing. A `mapped` table fills this in for you with the source row each generated column was built from. |
| `content.columns[].permissions` | any |  |  | Shape defined in `concepts/permissions.md` — who may see this column. Who may see this column. A viewer who fails it does not get a greyed-out or empty column — the column is not there at all, and it is missing from the show/hide menu too. Omitted, anyone who can see the table can see the column. Two edges are easy to get backwards: naming a group with an EMPTY permission list grants access, while naming a group the viewer does not have at all denies it. |
| `content.columns[].reorderable` | boolean |  |  | Set `false` to lock this one column in place while the rest of the table can still be rearranged by dragging. It does two things at once: the column loses its own drag handle, AND no other column can be dropped into its position. `true` and an omitted key are the same thing — a column is only draggable when the whole table has reordering on at `content.addOns.columnOrdering.enabled`, so this key narrows that permission and never grants it. Reordering is switched off on the builder canvas, so the effect only shows in the published app. |
| `content.columns[].type` | enum-closed: ATTACHMENT, AVATAR, CURRENCY, CUSTOM, DATE, DATE_ONLY, HTML, ICON, ICON_BUTTON, INTEGER, LINK, MAPPED, NUMBER, PERCENT, PROGRESS, STATUS, STRING, TAG, TEXT, TEXT_DESCRIPTION, TIME, TIME_ONLY, TOGGLE, GROUPED, NESTED_TABLE |  |  | What the cell renders as, and it decides which `addOns` keys mean anything. Omitting it is not a neutral default: a column with no type installs no cell renderer at all, so it shows nothing. The builder writes `TEXT` when a maker adds a column. A type outside the list above renders an EMPTY cell — the header still appears, every row is blank, and the only trace is a browser console line nobody sees. `STRING` is a second spelling of `TEXT` and `INTEGER` a second spelling of `NUMBER`; both work and neither is what the builder writes. Each type's own keys are on its own page, listed under **Choosing a column type**. |
| `content.columns[].value` | text |  |  | A `{{ }}` expression computing the cell from the whole row, for a value no single field holds — `{{ b_<tableId>['context']['currentRow']["firstName"] + " " + b_<tableId>['context']['currentRow']["lastName"] }}`. It is evaluated per row, and the three things it can read — `currentRow`, `currentRowIndex` and `currentColumn` — all hang under the TABLE block`s own `[<id>]['context']`, never at the top of the expression. An expression that reaches for one of them at the top of the path resolves to nothing and reports nothing. It WINS over `fieldKey` whenever both are set, with no fallback between them: if the expression resolves to nothing the cell shows its fallback, never the field. Keep `fieldKey` set alongside it anyway — sorting, filtering and editing all read `fieldKey`, not this. |
| `content.columns[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — whether this column exists at all. Whether this column is in the table at all. **Direction: it SHOWS on true.** Write the condition for when the column should be VISIBLE, not when it should be hidden. Omitted means visible. A column hidden this way is not merely off-screen — it is not built, so it is absent from the show/hide menu and a user cannot bring it back. Note that a column set to `value: "conditions"` renders as hidden on the BUILDER canvas whatever the condition says, while behaving normally at runtime; that is a quirk of the canvas, not a broken condition. |
| `content.columns[].visibleInShowHideMenu` | boolean |  |  | Set `false` to keep the column out of the columns show/hide menu. The column still renders normally — this is only about the menu. It also drops the column from a toolbar export, which is rarely what someone intends by it. Omitted, the column is listed. |
| `content.columns[].width` | any |  |  | The column`s width, as a bare number of pixels (`140`) or a `px` string (`"140px"`). Left unset a column is 180px wide, or 60px on a phone. `columnComponentProps.appearance.width` is the same setting one level down and WINS over this one; the builder writes only that copy, so prefer it and do not set both. |
<!-- /gen -->

## Choosing a column type

<!-- gen:authored-choosing-a-column-type source=knowledge.prose.ts -->
The request usually names a type without naming it. 25
values, grouped by what someone is actually asking for. **Read the page in the third column before
writing the entry** — it holds that type's own keys, its stored example and the traps that are its
own, none of which are on this page.

| They want | `type` | Its page |
|---|---|---|
| words, a name, a description | `TEXT` (`STRING` is the same cell) | `blocks/table/columns/text.md` |
| a headline with smaller text under it | `TEXT_DESCRIPTION` | `blocks/table/columns/text-description.md` |
| rich text they already hold as markup | `HTML` | `blocks/table/columns/html.md` |
| a plain number, a count | `NUMBER` (`INTEGER` is the same cell) | `blocks/table/columns/number.md` |
| money | `CURRENCY` | `blocks/table/columns/currency.md` |
| a percentage | `PERCENT` | `blocks/table/columns/percent.md` |
| a bar showing how far along something is | `PROGRESS` | `blocks/table/columns/progress.md` |
| a date, or a date and time | `DATE`, or `DATE_ONLY` for no time | `blocks/table/columns/date.md` |
| how long something took, or how long ago | `TIME` | `blocks/table/columns/time.md` |
| a clock time with no date | `TIME_ONLY` | `blocks/table/columns/time-only.md` |
| a coloured pill per value — a status, a priority | `TAG`, or `STATUS` for a dotted pill no maker can pick from the builder | `blocks/table/columns/tag.md`, `blocks/table/columns/status.md` |
| something clickable that goes somewhere | `LINK` | `blocks/table/columns/link.md` |
| a symbol per row | `ICON` | `blocks/table/columns/icon.md` |
| a button per row that DOES something | `ICON_BUTTON` | `blocks/table/columns/icon-button.md` |
| a person, with their picture | `AVATAR` | `blocks/table/columns/avatar.md` |
| files on the row | `ATTACHMENT` | `blocks/table/columns/attachment.md` |
| a yes/no they can flip | `TOGGLE` | `blocks/table/columns/toggle.md` |
| anything else — your own blocks in the cell | `CUSTOM` | `blocks/table/columns/custom.md` |
| several columns under one heading | `GROUPED` | `blocks/table/columns/grouped.md` |
| a whole table inside a row | `NESTED_TABLE` | `blocks/table/columns/nested-table.md` |
| columns decided by the data, not listed | `MAPPED` | `blocks/table/columns/mapped.md` |

A page path is never assembled from a `type` value: `DATE_ONLY`, `INTEGER` and `STRING` have
no page of their own and are covered on the date, number and text pages above.

"Show whether it's active" is `TOGGLE` if they can change it and `STATUS` if they cannot. "Show
the owner" is `AVATAR` with a name, `TEXT` without a picture. "Let them open the record" is
`LINK` if it navigates and `ICON_BUTTON` if it runs an action.

**Omitting `type` is not a neutral default.** A column with no type installs no cell renderer at
all, so every row is blank while the header still shows. The builder writes `TEXT` when a maker
adds a column; do the same.

**A type outside this list fails the same silent way** — the header appears, every cell is empty,
and the only trace is a line in the browser console nobody reads. Take the value from the table
above rather than composing something plausible: `BOOLEAN`, `EMAIL` and `IMAGE` all look
reasonable and none of them exists.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A column id is four wires at once, and re-minting one cuts all four.** It is the
`targetId` of every event on the column, the prefix of every slot the column owns, its name in the
initially-hidden list, and the id reported back when a cell is edited. Change it and the events are
deleted the next time the block is edited, the slot blocks are stranded, and the hide-list entry
stops matching — none of it reported. Edit a column in place; never give it a new id.

**Three keys look like they hide a column and only one removes it.** `visibility` decides whether
the column EXISTS — and a column hidden that way is not built at all, so it is absent from the
show/hide menu and a user cannot bring it back. `enableHiding: false` means the user may not hide
it. `visibleInShowHideMenu: false` keeps it out of that menu (and out of exports).

**`value` beats `fieldKey` and there is no fallback between them.** Set both and `fieldKey` is
never read for display — but keep it set anyway, because sorting, filtering and inline editing all
key on `fieldKey` rather than on `value`. An expression that resolves to nothing renders the
fallback, never the field.

**Widths are pixels only.** A bare number or a `px` string works; `"20%"` is discarded silently
and the column falls back to its default width. Our own schema description claims percentages work
and it is wrong.

**Styling a header two ways discards one of them.** `headerComponentProps` is applied after the
computed header style and replaces it outright, with no merge and no warning. Style headers through
`columnComponentProps.appearance.header` and leave the other key alone.

**Permissions never bite while you are building.** A permission-gated column always shows on the
canvas and only disappears in the published app, so it cannot be checked where it is configured.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/appearance.md`
- `blocks/table/columns/attachment.md`
- `blocks/table/columns/avatar.md`
- `blocks/table/columns/currency.md`
- `blocks/table/columns/custom.md`
- `blocks/table/columns/date.md`
- `blocks/table/columns/grouped.md`
- `blocks/table/columns/html.md`
- `blocks/table/columns/icon-button.md`
- `blocks/table/columns/icon.md`
- `blocks/table/columns/link.md`
- `blocks/table/columns/mapped.md`
- `blocks/table/columns/nested-table.md`
- `blocks/table/columns/number.md`
- `blocks/table/columns/percent.md`
- `blocks/table/columns/progress.md`
- `blocks/table/columns/status.md`
- `blocks/table/columns/tag.md`
- `blocks/table/columns/text-description.md`
- `blocks/table/columns/text.md`
- `blocks/table/columns/time-only.md`
- `blocks/table/columns/time.md`
- `blocks/table/columns/toggle.md`
- `concepts/config-key-grammar.md`
- `concepts/dropdown-options.md`
- `concepts/permissions.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.columns[].bodyComponentProps` — Adding a `className` through `bodyComponentProps` to nudge one column while `cellAppearance` colours its cells. The computed cell classes are discarded wholesale and the colours vanish with them, silently. Style cells through `columnComponentProps.appearance.cellAppearance` and leave this alone.
- `content.columns[].columnAddOns` — Writing `columnAddOns` as the ONLY object on the column. It is copied onto the column only when `columnComponentProps` or the per-type `addOns` is also present, so a column carrying nothing else loses its overflow tooltip with no message. Give the column a `columnComponentProps` object as well — even an empty appearance — whenever you set `columnAddOns`.
- `content.columns[].columnAddOns` — Putting `tooltip` or `summary` under the per-type `addOns`. They are read from `columnAddOns`, and nothing reads across between the two objects.
- `content.columns[].columnComponentProps.appearance.cellAppearance` — Setting `columnComponentProps.appearance.color` and `cellAppearance` on the same TEXT, HTML, NUMBER, CURRENCY, PERCENT, DATE, TIME, AVATAR or TEXT_DESCRIPTION column. On those types they are the same setting: the first time a maker touches the cell colours in the builder `appearance.color` is folded into `cellAppearance.styles` and then DELETED. Write one of the two.
- `content.columns[].editable` — Setting `editable` and expecting edits to be SAVED. They are not. An edit only lands in the table`s changeset in memory; nothing writes it back to the data source. To persist, the table needs `content.addOns.saveAction` AND an `onSave` handler wired to it that performs the update itself. Without both, every edit is lost on reload and nobody is warned.
- `content.columns[].editable` — Making a column editable on a table with no `content.identifier`. The edit is discarded the instant it is committed — no changeset entry, no event, no message. The table needs a row identifier before any column can be edited.
- `content.columns[].editable` — Making a column editable when its value comes from `value` rather than `fieldKey`. There is nothing to write back to, so the editor never mounts however the key is set.
- `content.columns[].headerComponentProps` — Adding `headerComponentProps` to nudge one header while `columnComponentProps.appearance.header` styles the column. The whole computed header style is discarded and nothing reports it.
- `content.columns[].id` — Re-minting an `id` when editing a column in place. Every event whose `targetId` was the old id is dropped on the next edit to the block, the column`s custom header and cell slots stop rendering, and nothing says so.
- `content.columns[].id` — Hand-writing an id that is a PREFIX of a sibling's — `col` beside `col_2`. Slots resolve by prefix scan, so the shorter column swallows the longer one's slot entries. Keep to the minted shape.
- `content.columns[].id` — Reusing one of the table's own pseudo-column ids — `mrt-row-spacer`, `mrt-row-select`, `mrt-row-expand`, `mrt-row-drag`, `mrt-row-actions`, `row-actions`. Those name the selection, expansion, drag and row-action columns the table mints for itself.
- `content.columns[].isDataEmpty` — Reading this key as a "there is no data" flag to bind from a data source. Nothing evaluates the rows against it. It only ever turns a column`s empty-state slot off, and the table`s own empty state is the block-level `content.isDataEmpty` with the block-level `emptyState` slot.
- `content.columns[].isDataEmpty` — Putting a block in a column`s `emptyState` slot to show a placeholder in the rows that have no value. It covers every row in the column instead, including the ones with data, and blanks them all. A per-row placeholder is `addOns.fallbackValue`, or the column`s `fallback` slot.
- `content.columns[].mappedColumnActions` — Switching `columnActionsType` to `mapped` and leaving `data` unbound, or binding it to something that is not an array. The column`s header menu goes empty — the hand-written `columnActions` are dropped on that branch too, rather than used as a fallback — and nothing reports it.
- `content.columns[].maxWidth` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
- `content.columns[].minWidth` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
- `content.columns[].permissions` — Checking a permission-gated column in the builder. Permissions are not enforced while building — the column always shows on the canvas and only disappears in the published app.
- `content.columns[].type` — Inventing a type name — `BOOLEAN`, `EMAIL`, `IMAGE`. Nothing refuses it. The column renders every row blank and only a console line says why.
- `content.columns[].value` — Setting `value` and expecting `fieldKey` to cover the rows where the expression yields nothing. It never does; an empty result renders the fallback.
- `content.columns[].visibility` — Writing the condition for when the column should be HIDDEN. This key shows on true, so the inverted version is shape-perfect and hides the column exactly when it should appear.
- `content.columns[].width` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
<!-- /gen -->
=== ai-editing/condition-objects ===
---
title: 'Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression'
type: reference
surface: concept
---

# Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression

The platform never stores show/hide or run/skip logic as a raw
`{{ a && b }}` expression. It stores a CONDITION OBJECT and evaluates
it with a fixed menu of operators. This sheet is the operator menu and
— more importantly — what each operator ACTUALLY returns for the edge
values (empty array, empty string, 0, false, null).

## The two shapes

```typescript
type ConditionEvaluationObject =
  | { type: 'boolean'; payload: boolean }
  | { type: 'filter'; payload: UIFilter };
```

Only `filter` is evaluated — its payload is walked for `{{ }}`, which is also
what registers the dependency. `boolean` is returned verbatim, so its payload
must already BE the answer: the literal `true` or `false`. An expression there
stays the string it is, and a non-empty string reads as satisfied everywhere.
Anything depending on page state is `filter`, with the expression as a leaf's
`property`; `boolean` is for a constant.

A `UIFilter` payload is either a GROUP or a LEAF — and groups nest
RECURSIVELY (OR inside AND inside OR is legal):

```json
{ "operator": "AND", "filters": [ <group or leaf>, … ] }

{ "property": "{{ e_…['data'] }}",
  "filter": { "operator": "MISSING" } } ← leaf; "value" added for
                                                  operators that need one
```

The parser accepts a bare leaf as the whole payload,
but EVERY stored real-app example
wraps leaves in a group — always write
`{"operator": "AND", "filters": [<leaf>]}` even for one condition,
so your JSON matches the builder's stored shape.

Block visibility wraps it one level deeper:

```json
"visibility": { "value": "conditions", "conditions": { "type": "filter", "payload": { … } } }
```

Consumers: block visibility, action `runCondition`,
`appearance.disabled` / `appearance.loading`, data-source disabled.condition-objects.md

One more consumer nests the same object one level down. A key whose
grammar carries `+conditional` may hold a conditional-value object, where
each entry pairs a `propertyValue` with a `conditions` key holding exactly
the `type: 'filter'` shape above. The full wrapper and its `defaultValue`
fallback are in `concepts/config-key-grammar.md`.

A style key under `appearance.styles` is that consumer too, with one extra
rule: a conditional-value object stands in for the key's VALUE, so it goes in
the slot that value occupies. On a key whose value sits under a direction the
object goes inside the direction (`"borderColor": { "all": { … } }`); on a key
whose value sits at the key it goes at the key. `get_style_options` reports the
slot per key as `conditional.slot`, and `concepts/appearance-styles.md` carries the
worked examples.

## The leaf's three keys

| key               | Grammar       | holds                                                     |
| ----------------- | ------------- | --------------------------------------------------------- |
| `property`        | `text`        | what you are testing — almost always a `{{ … }}` binding. |
| `filter.operator` | `enum-closed` | exactly one name from the table below.                    |
| `filter.value`    | `text`        | what you are testing it against.                          |

Grammar labels are defined in `concepts/config-key-grammar.md`. `value` being `text`
is the fact the whole table follows from: the property panel mounts ONE
variable text input on it for **every** operator, so the stored operand is a
string whatever the operator wants, and anything not naturally a string is
written as a `{{ … }}` binding that evaluates to it.

Groups take `AND` or `OR`. Everything else is a leaf operator:

<!-- gen:condition-operators source=carbon/no-code/validation/conditionObjects.ts -->

| Operator                     | Builder label                         | Right-hand side          | Coerced as | Offered on                                                                                                                | Notes                                                                                                                          |
| ---------------------------- | ------------------------------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `CONTAINS`                   | Contains                              | one scalar               | string     | block conditions · any field                                                                                              | Substring, case-sensitive. Not array membership — that is `IN`.                                                                |
| `DATE_IS_AFTER`              | Is after                              | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_BEFORE`             | Is before                             | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_AFTER`        | Is on or after                        | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_BEFORE`       | Is on or before                       | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `ENDS_WITH`                  | Ends with                             | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `EQUAL`                      | Equals to                             | one scalar               | as-is      | block conditions · any field                                                                                              | Strict `===` after coercion. An empty string coerced as a number is NaN, which equals nothing — not even another empty string. |
| `EXISTS`                     | Is present                            | — omit `value`           | as-is      | block conditions · any field                                                                                              | Anything that is not null/undefined, including `[]`, `""`, `0` and `false`.                                                    |
| `GT`                         | Greater than                          | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `GTE`                        | Greater than or equal to              | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `IN`                         | In                                    | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | Membership of a LIST. Both sides are stringified, so `1` matches `"1"`; case is not normalised. An empty list is always false. |
| `IREGEX`                     | Matches regex case insensitive        | one scalar               | string     | block conditions                                                                                                          | The only case-insensitive text test there is — `ICONTAINS` is not a real operator.                                             |
| `LT`                         | Less than                             | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `LTE`                        | Less than or equal to                 | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `MAX_LENGTH`                 | Maximum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY, as `MIN_LENGTH`.                                                                                                  |
| `MIN_LENGTH`                 | Minimum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY. A non-string — an array included — is false, so `MAX_LENGTH 0` does not detect an empty list.                     |
| `MISSING`                    | Is not present                        | — omit `value`           | as-is      | block conditions · any field                                                                                              | Literally null or undefined. An EMPTY ARRAY IS NOT MISSING, and neither is `""`, `0` or `false`.                               |
| `NOT_CONTAINS`               | Does not contain                      | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_ENDS_WITH`              | Does not end with                     | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `NOT_EQUAL`                  | Does not equal                        | one scalar               | as-is      | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_IN`                     | Not in                                | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | The inverse of `IN`. An empty list — including a binding that failed to resolve — is always TRUE.                              |
| `NOT_IREGEX`                 | Does not match regex case insensitive | one scalar               | string     | block conditions                                                                                                          |                                                                                                                                |
| `NOT_REGEX`                  | Does not match regex                  | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_STARTS_WITH`            | Does not start with                   | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `REGEX`                      | Matches regex                         | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `STARTS_WITH`                | Starts with                           | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `TIME_IS_AFTER`              | Is after                              | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_BEFORE`             | Is before                             | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_EQUAL_TO`           | Is equal to                           | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_AFTER`  | Is equal to or after                  | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_BEFORE` | Is equal to or before                 | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |

<!-- /gen:condition-operators -->

Reading the table:

- **Right-hand side** is what `filter.value` holds. `— omit \`value\``means
the key is not read at all;`a list, as {{ [ … ] }}` means a raw JSON array
  is the wrong form even though it evaluates (see below).
- **Coerced as** is what BOTH sides are converted to before comparing, taken
  from the operator's own runtime declaration. It explains most surprises:
  `string` is why `MIN_LENGTH` returns false for an array, and `number` is why
  an empty string never equals anything (it coerces to NaN). `as-is` means the
  type is inferred from the property rather than forced.
- **Offered on** is which picker a MAKER can choose it from. An operator
  offered on neither is still writable and still evaluates — it just cannot be
  chosen or re-edited in the builder, so a human cannot maintain it. Field-type
  names list the form-field types whose validation menu carries it.

**An operator outside this table is not a degraded condition — it is a dead
one.** The parser looks the name up in a fixed map and THROWS on a miss; the
throw is caught one level up, where the whole condition object — every sibling
leaf and group in the same tree — resolves to `undefined` and reads false.
`ICONTAINS` and `NOT_ICONTAINS` are the pair to know about: they read like
members of the family and appear in old stored configs, and they are not in
the map. Case-insensitive matching is `IREGEX` / `NOT_IREGEX`.

**A value the block never holds is refused.** A leaf whose `property` is a
STATIC StepperV2's `{{ b_<id>['activeStepId'] }}` compares to one of its
steps' `value`s. A manual Tabs' `{{ b_<id>['activeTab']['value'] }}` compares
to one of its tabs' `value`s. Any other literal there, on `EQUAL`,
`NOT_EQUAL`, `IN` or `NOT_IN`, never changes the leaf's answer, so the write
refuses it and names the values the block has. Add the step or tab first, in
the same batch or before it.

## Writing a list for `IN` / `NOT_IN`

Write the list as a `{{ }}` expression, not as raw JSON:

```json
{
  "property": "{{ b_row['context']['item']['fileType'] }}",
  "filter": { "operator": "IN", "value": "{{ ['png','jpg','jpeg','gif','webp','svg'] }}" }
}
```

Every dynamic path in a condition is resolved before the filter runs —
`value` included — and the resolved value keeps its type, so this arrives
at the evaluator as a real array. Binding a list you already have is better
than retyping one: `"value": "{{ e_ds_types['data']['allowed'] }}"`.

A raw JSON array (`"value": ["png","jpg"]`) also evaluates correctly, and
that is what makes it worth naming: it passes every runtime test. What it
does not survive is the builder. The condition panel renders `value` with a
single variable text input — there is no multi-value or chip widget for
`IN` on any surface — and that input shows a blank box for anything whose
`typeof` is `object`, which an array is. So a maker who opens that condition
sees an EMPTY value, and the moment they touch it and press Set, the blank
is saved over the list. Nothing warns. The binding form is a string, so it
renders as its own text, reads clearly, and is written back unchanged.

Two more facts about the list:

- **Both sides are stringified before comparison**, so `1` matches `'1'`.
  Case is not normalised: `'PNG'` does not match `'png'`. If the data's
  casing varies, lower-case the property side.
- **An empty list makes `IN` always false and `NOT_IN` always true** —
  nothing is a member of nothing. A binding that fails to resolve lands
  here, so a mistyped binding silently turns `NOT_IN` into always-true.

## What the operators ACTUALLY return (the trap table)

| Property value → | `null`/`undefined` | `[]`                      | `''`           | `0`      | `false`  | `{}`     |
| ---------------- | ------------------ | ------------------------- | -------------- | -------- | -------- | -------- |
| `MISSING`        | **true**           | false                     | false          | false    | false    | false    |
| `EXISTS`         | false              | **true**                  | **true**       | **true** | **true** | **true** |
| `MIN_LENGTH n`   | true iff n ≤ 0     | **false (not a string!)** | true iff n ≤ 0 | false    | false    | false    |
| `MAX_LENGTH n`   | true iff n ≥ 0     | **false (not a string!)** | true iff n ≥ 0 | false    | false    | false    |

- `MISSING` is literally `value === null || undefined`.
  An EMPTY ARRAY IS NOT MISSING. An empty string is not missing. 0 and
  false are not missing.
- `MIN_LENGTH`/`MAX_LENGTH` are STRING-ONLY — a non-string (including
  an array) returns false via `typeof this.value !== 'string'`.
  `MAX_LENGTH 0` does
  NOT detect an empty array.
- `CONTAINS` is string-only too: both sides go through `.toString()`
  then `String.includes`, and it is case-sensitive — `IREGEX` is the
  case-insensitive substring test. It does not test array
  membership — that's `IN`/`NOT_IN`.
- `EQUAL` compares with strict `===` after per-dataType coercion
  (numbers via `Number()`, empty string → NaN → never equal; objects
  via lodash `isEqual`; mismatched dataTypes are simply not equal).
- A `property` binding that fails to resolve is treated as `undefined`
  → `MISSING` fires, `EXISTS` doesn't.

## RECIPE — "data source returned empty"

Two different reads look identical and mean opposite things, and this
is the recipe's whole job to separate:

| the source | `isLoading` | `data` | the row list inside it |
|---|---|---|---|
| never mounted — manual before its first trigger | missing | missing | — |
| fetching | `true` | missing | — |
| mounted but shut by its own `disabled` condition | `false` | missing | — |
| failed | `false` | missing | — |
| came back with nothing | `false` | present | `[]` |

So **count the rows; never read missing data as empty data.** Only
"came back with nothing" is an empty result; the other four are a
source that has no answer for you yet.

**"Not asked yet" is longer than one frame, and how long depends on the
source's own run settings.** One with `runQueryOnPageLoad` on is queued
before any block mounts, so it is only unasked for the first render.
With the flag off — the default — it is queued by the block that reads
it, on that block's own mount, so the page draws at least once with the
block present and the source untouched. That is the window an empty
state must not fire in, and it is wide enough to see.

**The row count does not live at `data['length']`, and this is the
mistake that makes an empty state unreachable.** `data` is the whole
adapted response, an object, and the row list sits INSIDE it at a path
that particular source decides — `['data']['objects']` for a
fetch-records source, `['data']['content']` for others. `['length']` on
the envelope is `undefined` forever, so an `EQUAL "0"` leaf written
against it never fires and the empty state never shows.

So the count leaf is **whatever expression you bound the rows to, plus
`['length']`** — the same path, never a shorter one. Resolve it with
`get_data_source_output_schemas` rather than guessing. `MAX_LENGTH 0`
does not work on arrays either, so the length has to be read directly:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "false" }
    },
    { "property": "{{ e_<dsId>['error'] }}", "filter": { "operator": "MISSING" } },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } },
    {
      "property": "{{ e_<dsId>['data']['objects']['length'] }}",
      "filter": { "operator": "EQUAL", "value": "0" }
    }
  ]
}
```

`['objects']` there is the example source's path, not a constant.
Replace it with the one your rows are bound to.

Why it holds: the response arrived with an empty list → `data` exists,
the count is 0 → both leaves fire. A non-empty list → the count leaf is
false. No response at all → the `EXISTS` leaf is false, whatever
`isLoading` says, so nothing fires while a source is waiting, gated or
broken.

**`isLoading` is not `true` before a source is asked — it is missing.**
The flag only exists once the request is queued, so until then there is
no flag and no data. `EQUAL false` reads false against a missing value,
so the first leaf happens to block the empty state there. Do not lean
on that alone.

**`EXISTS` is the leaf that covers a source nobody has asked to run**,
and it is the only leaf that covers both halves of that case. The two
halves read differently, which is why `isLoading` alone cannot do the
job: a manual source before its first trigger has no store entry at
all, so `isLoading` is MISSING; one that mounted and is held shut by its
own `disabled` condition has an entry and reads `false`. Neither has
data, and in both the empty state would show permanently rather than
for a frame.

Do NOT reach for `data MISSING` here. It fires on four of the five rows
above and the reader cannot tell which, so an empty state written that
way announces "nothing found" before anything has been asked for.

## RECIPE — "still waiting"

The mirror of the one above, for a `Loader` or a skeleton. `isLoading`
alone is not enough, and the unasked window is why: there is no flag
yet, so `EQUAL true` is false and the loader is DARK in exactly the
stretch it exists for. That stretch is the first render for a source
with `runQueryOnPageLoad` on, the first render plus its block's mount
for one with the flag off, and open-ended for a manual or gated source.
Cover both with an OR:

```json
{
  "operator": "OR",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "MISSING" } }
  ]
}
```

This is the one place `data MISSING` is the right leaf: "no data yet"
is exactly what a loading state is for, and it is the only one of the
two that is true before the source has been asked. On a manual source, decide which
you want in the untriggered window — a loader, or a prompt to run it —
because this shape chooses the loader, and holds it for as long as
nobody triggers the source.

## RECIPE — the opposite condition, written out

Every loader instruction in the corpus says to give the real content
"the opposite condition", and this is what that looks like. **There is
no `NOT` group and no negation wrapper** — groups take only `AND` and
`OR` — so an inverse is built by hand, swapping the group operator and
each leaf for its opposite. Getting this wrong shows the loader and the
content at the same time.

The two leaf inverses you need here:

| leaf | its opposite | against a MISSING value |
|---|---|---|
| `EQUAL` `"true"` | `NOT_EQUAL` `"true"` | `EQUAL` is false, so `NOT_EQUAL` is TRUE |
| `MISSING` | `EXISTS` | `MISSING` is true, `EXISTS` is false |

So the mirror of the OR above is an AND, not another OR:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "NOT_EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } }
  ]
}
```

**A failed source spins the loader forever**, because `data` is missing
on an error too and the OR cannot tell a failure from a wait. With
three siblings — loader, error, content — gate the first and last on the
error as well, and the three become mutually exclusive:

| sibling | `visibility` condition |
|---|---|
| loader | `AND(` `error` MISSING `,` `OR(` `isLoading` EQUAL `"true"` `,` `data` MISSING `))` |
| error | `error` EXISTS |
| content | `AND(` `error` MISSING `,` `isLoading` NOT_EQUAL `"true"` `,` `data` EXISTS `)` |

Groups nest, so the loader's `OR` goes inside its `AND` as one entry of
`filters` — the same `{operator, filters}` shape, one level down.

Error state stays simple: `{{ e_<dsId>['error'] }}` `EXISTS`.

## Edge cases

- `{type:'boolean', payload:true|false}` — returned as-is; this is
  what a plain checkbox toggle stores.
- Empty `filters: []` array — evaluates by group operator: empty AND
  → TRUE (MatchAll), empty OR → FALSE (MatchNone); and a group with NO
  `filters` key at all evaluates FALSE (the builder path bails before
  the operator is consulted).
  Still never WRITE an empty
  group (give every group at least one leaf) — but when READING old
  configs, know an empty-AND group is an always-true condition, not a
  broken one.
- Which props accept `{type:'boolean'|'filter', payload}` condition
  objects — the enumerable set: `disabled` (near-universal on
  interactive blocks, but not on a web SingleSelect: its
  `appearance.disabled` takes only `true`/`false` or a `{{ }}` binding,
  and a condition object there is refused), `loading` (Button, ButtonGroup options,
  IconButton, TextInput, TemplateComponent, Table save/toolbar
  actions), `readOnly` (Form + form fields), `error` (Tabs, per-tab),
  and Table custom-cell conditional formatting's `conditions`. The
  runtime recognizes the shape only under these keys.
  `visibility` is the OTHER
  grammar — `{value: true|false|'conditions', conditions}` — common to
  all blocks; never conflate the two shapes.
=== concepts/dropdown-options ===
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
=== concepts/permissions ===
---
title: 'Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source'
type: reference
surface: concept
---

# Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source

Access on a block or a data source is stored as a PERMISSION-GROUP MAP.
It is not a role name, not a boolean, and not a condition object. This
sheet is the shape of that map, how you resolve what goes in it, how you
set it, and — most importantly — how it decides who gets in, because the
rule cuts the opposite way from how it reads.

## The stored shape

The same shape lives in two places:

- a block, at `block.permissions` (a block-root key, a sibling of
  `component` and `visibility` — never under `content` or `appearance`)
- a data source, at `advancedOptions.permissions`

```json
{
  "<permission group id>": ["<permission name>", "<permission name>"],
  "<permission group id>": ["<permission name>"]
}
```

The KEY is a permission group's id. The VALUE is a list of permission
NAMES from that same group. Both are exact platform identifiers, and
neither is forgiving. The check asks whether the signed-in user holds
this group and every name listed under it, so an id or a name that does
not exist is a requirement nobody can meet: the block is hidden from
everyone, and nothing is reported.

## The names are per-group — there is no VIEW/EDIT vocabulary

The permission names are NOT a fixed global set. Each group defines its
own list. One group might grant `VIEW` and `EDIT`; another might grant
`READ`, `WRITE`, `APPROVE`; another something else entirely. So you can
never write a name from memory — `["VIEW"]` is a guess unless you have
seen that this group defines `VIEW`.

Resolve both the id and the names with **`get_permission_group_options`**.
It returns every group in this app as `{ id, name, standard, permissions:
[{ name, displayName }] }`. Match the user's words to a group by its
`name`; `displayName` is the label a person sees for each permission.
Write the group's `id` and the permission `name`s back verbatim.

## How to set it

Blocks — through `update_blocks`, path `permissions`, a whole-object
write:

```json
{ "blockId": "b_report", "ops": [
  { "op": "set", "path": "permissions",
    "value": { "pg_managers": ["VIEW"] } } ] }
```

Data sources — through `update_data_sources`, `set.settings.permissions`,
the same map shape:

```json
{ "id": "e_orders", "set": { "settings": { "permissions": {
  "pg_managers": ["VIEW"] } } } }
```

To remove all restriction, `unset` the block's `permissions` path (or
write an empty `{}` on either surface). Both mean the same thing — see
below.

## What absent and empty mean

- **No `permissions` key at all, or `{}`** → EVERYONE can access. This is
  the default, and removing access means getting back to it.
- **`{ "pg_x": [] }`** (a group with an empty name list) → that group
  requires NOTHING. It is present but imposes no restriction. This is not
  the same as leaving the group out, but the access result is the same:
  no gate from it.
- Only a **non-empty name list under a group** actually restricts.

## The rule reads backwards from how you set it

This is the part that gets configured wrong. The map is a set of
requirements that must ALL be met:

- **Across groups:** every group listed must be satisfied. Two groups in
  the map means the user must be in BOTH.
- **Within a group:** every name listed must be held. `["VIEW", "EDIT"]`
  means the user needs VIEW *and* EDIT, not either.

So adding a group NARROWS access — it never widens it. "Let managers and
admins see this" is a trap: writing `{ "pg_managers": ["VIEW"],
"pg_admins": ["VIEW"] }` requires someone to be in BOTH groups, which is
almost never what was meant and often locks everyone out. If the intent
is "managers OR admins", that is a single group that contains both, or a
choice the user has to make — not two entries.

## Confirm before you write

The user will usually under-specify. "Only admins", "restrict this to the
finance team", "make it internal" name a GROUP by rough description, not
by id, and never name the permission within it. Do not guess your way
from those words to a map.

1. Call `get_permission_group_options` and read the real group names.
2. Match the user's words to a group. If one clearly fits, use it. If
   several could fit, or none does, **ask the user which group** — show
   them the names you found. A wrong group here is invisible until the
   wrong person is let in or the right person is locked out.
3. Before writing, echo back the exact effect in plain words: "this will
   let only people in *Finance Managers* with *View* see the block;
   everyone else will not see it." Confirm, then write.
4. If you are writing more than one group, say so explicitly — the user
   needs to know it means AND, because it usually reads as OR.

## How a permission group reaches a real user

A group alone decides nothing — nobody "holds" a group directly. The chain is:

**Permission Group** (this sheet) → granted on a **Role**, as that Role's own permission-group
map → that **Role** given to a **User or Team**, via a **RoleMapping**.

So "only finance managers should see this" needs all three links written, in order, not just the
block's `permissions` map:

1. Create or reuse the group here (`get_permission_group_options`,
   `apply_permission_edits`).
2. Grant that group on the Role finance managers hold, with `apply_role_permission_edits`.
   Resolve the Role first with `get_role_options`. This writes the SAME shape as a block's
   `permissions` — `{ <group id>: [<permission name>, ...] }` — but onto the Role's own map, not
   onto a block or data source.
3. Give that Role to the actual people, with `apply_role_mapping_edits`, naming a user (by email,
   id, or exact name) or a team, plus the Role. This REPLACES the set of Roles that person or
   team holds in the scope you write to — a Role they already hold and leave out is removed.
4. Only now does setting the group on a block (`permissions`) or a data source
   (`advancedOptions.permissions`) actually gate anyone: the group has to be reachable through a
   Role a real person holds, or it restricts access to nobody.

A Role's own permission-group map can hold groups from several different apps at once — one set
per app whose "Roles > Application" tab someone has used — so `apply_role_permission_edits`
always takes an `appId` and only ever touches that app's groups on the Role; groups from other
apps are left exactly as they were.

`apply_role_mapping_edits` can scope the grant two ways: omit `appId` for a TENANT-WIDE Role
assignment (what Settings > Users saves), or pass it to scope the same person's Role to one app
only, mirroring the Roles > Application tab's own per-app grant.

**Creating a group here does nothing on its own.** It has no effect on who can access anything
until some Role grants it and some RoleMapping gives that Role to a person. A block set to require
a brand-new group with no Role granting it yet is set to be invisible to everyone, including its
own maker testing it live.

## Hiding a block is not protecting its data

A block's permissions and a data source's permissions are enforced in
different places, and this catches people out:

- **A block's `permissions` only HIDE the block in the running app.** The
  block renders as nothing for a user who is not permitted. It does NOT
  stop the block's data source from loading — the data is still fetched,
  just not shown. And it has no effect in the builder preview at all: a
  maker always sees the block while editing, so you cannot test a block
  permission by previewing it.
- **A data source's `advancedOptions.permissions` are enforced by the
  backend.** This is the real gate on the DATA.

So "only finance should see these numbers" usually means setting BOTH:
the block, so the UI hides, and the data source behind it, so the numbers
never leave the server for anyone else. Setting only the block leaves the
data reachable; ask the user whether they mean to protect the view or the
data, and set the data source too when it is the data.

## Traps

- **A bare array is the silent-killer shape.** `permissions` is a MAP of
  group id → names. Writing `["VIEW"]` (a name list with no group) is
  refused now, but the deeper trap is writing a plausible map with a
  group id or name that does not exist: it is accepted, and it locks
  EVERYONE out. `hasAccess` fails on any group the user does not hold,
  and nobody holds a group that is not real. Nothing is reported.
  Resolve ids and names first.
- **Absent means open, not closed.** Leaving `permissions` off does not
  make a block private — it makes it visible to everyone. Restricting
  requires writing a real entry.
- **You cannot verify a block permission in the builder.** It only
  applies in the deployed app, and only in the running (not preview)
  view.

## See also

- `concepts/blocks.md`
- `ai-editing/condition-objects.md`
- `concepts/data-source-settings.md`
- `concepts/data-binding/user-context.md` — who the visitor is at runtime, which
  is what a permission condition on the page side is usually written against.
=== concepts/icon-names ===
---
title: "Icon names — how to get a name that renders, for any key that takes one"
type: reference
surface: concept
---

# Icon names — how to get a name that renders, for any key that takes one

Many keys across many blocks hold an ICON NAME: an Icon block's
`content.icon`, a Button's `startDecorator`, a Tag's decorators, a
navigation item's `startDecorator`, a text field's `prefixIcon.name`, a
Rating's `ratingIcon`. They all draw from ONE generated registry, and they
all fail the same way. This sheet is the rule for every one of them; the
block and field sheets name their own key and point here.

## The value space

The registry holds roughly a thousand entries, each with an id, a human
label and one of 21 categories. Ids are PascalCase and
often `Svg`-prefixed — `SvgCheck`, `Trash01`, `Mail01`, `LinkExternal01`,
`AlertCircle`. The prefix is not predictable from the concept: `Home01` and
`SvgFileCheck02` are both real, and neither pattern generalises.

That is a SEARCH, not an enum. No sheet can list it, and it is not
something to recall from memory.

## Getting a name

`get_icon_options` serves it. Give it the terms for every icon you are
about to set, in one call; it returns matching ids with their labels and
categories, best first.

**Search the OBJECT the glyph depicts, not the action you want it to
perform.** Matching is a substring test over each icon's id and its label,
so a word that never appears in either finds nothing however well it
describes the intent. The bin is `trash`; `delete` matches nothing at all.
The exit door is `logout`. The pencil is `edit` or `pen`.

A term that matches nothing comes back in `notFound` naming NO icon,
because a word absent from every id and label does not indicate which icon
was meant. Recover by searching another word for the same object, or by
passing `category` alone to browse a category and choose from its labels.

## Confirming a name you already have

Pass the full name as the query. It comes back as `exactMatch` if it is
real, or lands in `notFound` if it is not. Do this for any name that came
from somewhere other than this tool — copied from another block, supplied
by the user, or carried in from an older config.

## Why it matters more than it looks

An unresolved icon name renders NOTHING — no placeholder, no error, no
console message the agent can see. The block still exists, still occupies layout,
still reports as created. That is why a name is resolved before it is written
rather than corrected afterwards.

Where a name genuinely cannot be confirmed, say so and ask. A plausible
name is a guess, and this is the failure mode that guessing produces.

## A write checks the name

A key whose Grammar cell reads `icon name`, and a nav item's `icon` and
`activeIcon` in `apply_navigation_edits`, refuse text the block cannot
draw. What it can draw is:

- an id the registry holds, exactly as `get_icon_options` returns it;
- a picture address — `/…`, `https://…` or `data:…`. An icon uploaded to
  the app or its theme is stored this way, as its file address, so it is
  accepted with no lookup. `http://…` is not a picture address;
- raw `<svg …>` markup, on the few keys whose note says so.

The refusal names the registry ids that contain the text you sent, so
`File03` comes back with nothing and `PLACEHOLDER` with `Placeholder`.

Two things are still not checked. A `{{ }}` binding is accepted as written,
because its value is known only when the page runs, so a binding that
resolves to an unknown name still draws nothing. And a key whose cell does
not read `icon name` stores any text; its own note says what an unknown
name does there.

## Some icons keep their own colours

A hit that `get_icon_options` marks `colored: true` is a multi-colour glyph.
It draws with its own fills and ignores the colour a block gives its icon,
so beside line icons that take the tint it comes out as a solid coloured
shape. When the icon should follow the block's colour, pick a hit without
the flag — the same object usually has a line version (`SvgFolder02`
rather than the colored `SvgFolder`).

## A conditional icon resolves per branch

Where a key accepts a conditional value, EVERY branch resolves
independently — each `propertyValue` and the `defaultValue` are separate
lookups, and one bad branch renders nothing only when its condition is the
one that fires. Confirm each name, not just the default.
`concepts/config-key-grammar.md` has the stored shape.

## Not every icon key is a bare name

Some keys wrap the name in an object or accept a URL instead. The wrapper
belongs to the key, so its own sheet states it — `blocks/text-input.md`'s
`{ name, visibility }`, `blocks/menu.md`'s `{ type, icon, imageUrl }`,
`blocks/icon.md`'s URL forms. The NAME inside any of them is resolved the
same way.

## See also

- `blocks/icon.md` — the Icon block, whose whole payload is one of these.
- `concepts/config-key-grammar.md` — what a key may hold, including the
  conditional form.

