=== ai-editing/value-formatting ===
---
title: 'Typed values and formatting — the shared value-type and formatting vocabulary'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/valueFormatting.ts
---

# Typed values and formatting

Stored by: `KeyValue`, `StatCard`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**Flat on whatever object holds the value, never nested under a wrapper.** A stat stores
`content.type` and `content.currencyCode` directly beside `content.label`. A
KeyValue field stores the same keys on that field's own `content`, beside its
`label`. There is no `formatting` object anywhere.

`type` is the switch, and it is the only key here that is always read. Every
other key belongs to one or two types, and a key stored against the wrong type is
not refused and not reported — it is simply never looked at. So a CURRENCY field
carrying a leftover `precision` is harmless, and a NUMBER field carrying
`currencyCode` renders no symbol however right the code is.

Each host's own sheet lists which `type` values it accepts. They differ, and
neither list is a subset of some master list: a stat takes five, a KeyValue field
takes more than twice that.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/valueFormatting.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.currencyCode` | text |  |  | CURRENCY. The picker lists INR, AED, USD, EUR, GBP, JPY, RUB and accepts any other ISO 4217 code typed in, so the list is a shortcut and not the limit. Leave it out and the amount formats as a PLAIN DECIMAL with no symbol at all — the most common reason a money field renders as a bare number. |
| `content.decimalPlaces` | number |  |  | NUMBER, CURRENCY and PERCENT. A MAXIMUM, not a fixed width: `2` renders `1.5` as `1.5`, not `1.50`. Set `padDecimalPlaces` as well to get the fixed width. Omitted, the locale decides — which is 3 places for a plain number and the currency's own convention for money. |
| `content.fallbackValue` | text |  |  | Shown instead of the value when the value is absent, empty, or not a number on a numeric type. Leave it out and a literal `-` is shown — never a blank space, so a row cannot silently collapse. |
| `content.maxSignificantUnits` | number |  |  | TIME. How many units to show, counting from the largest non-zero one — `2` turns `1h 5m 3s` into `1h 5m`. Clamped to between 1 and 6, so a larger number is not an error and simply shows everything `precision` allows. |
| `content.notation` | enum-closed: standard, scientific, engineering, compact, text, comfortable |  |  | Which set is live depends on the sibling `type`. NUMBER takes `standard`, `compact`, `scientific`, `engineering` and `text` — the panel offers standard, compact, scientific, and the other two work equally well. CURRENCY takes `standard` and `compact` only. TIME takes `compact` and `comfortable`, and defaults to `compact`. `text` is the one worth knowing: it prints the digits with NO thousands separators at all, which is what to reach for when the number is an id or a year rather than a quantity. A notation from another type's set is not refused — it fails inside the formatter and the raw number is printed. |
| `content.padDecimalPlaces` | boolean |  |  | NUMBER only. Pads the fraction out to `decimalPlaces` with zeros, so `1.5` renders as `1.50`. Does nothing on its own — with no `decimalPlaces` there is no width to pad to. |
| `content.precision` | enum-closed: years, months, days, hours, minutes, seconds, milliseconds |  |  | TIME. The smallest unit shown; everything below it is dropped. Omitted means `milliseconds`, so an unconfigured duration shows every unit down to the millisecond. Units above the largest non-zero one are never shown, so a two-minute duration reads `2m 0s` and not `0y 0mo 0d 0h 2m 0s`. |
| `content.transform` | enum-closed: uppercase, lowercase, capitalize |  |  | STRING only. `capitalize` upper-cases the first letter and LOWER-cases everything after it, so `"NASA report"` becomes `"Nasa report"`. |
| `content.unit` | text |  |  | NUMBER only. A unit identifier the browser knows — `kilometer-per-hour`, `byte`, `megabyte`, `percent`, `day`. Setting it appends the unit to the formatted number. A name the browser does not recognise is not refused: formatting fails and the bare number is printed, so confirm the identifier rather than inventing one. |
| `content.value` | any |  |  | The value to show, stored as a string (or a binding that resolves to one). For NUMBER, CURRENCY, PERCENT and TIME it is converted to a number before formatting, so a value that is not numeric shows `fallbackValue` instead. What the number MEANS differs per type, and two of them are routinely written at the wrong scale — a PERCENT holds the percentage itself (`9.9` for 9.9%) and a TIME holds a duration in MILLISECONDS. |
<!-- /gen -->

## What the value must be

<!-- gen:authored-what-the-value-must-be source=knowledge.prose.ts -->
The five types below are the ones every host shares, and two of them are written at
the wrong scale often enough to be worth stating first.

| `type` | what `value` holds | `"1500"` renders as |
| --- | --- | --- |
| `STRING` | the text itself | `1500` |
| `NUMBER` | a number, or a string that parses as one | `1,500` |
| `CURRENCY` | the amount in MAJOR units — rupees, not paise | `₹1,500.00` |
| `PERCENT` | the percentage ITSELF, not a fraction | `1,500%` |
| `TIME` | a duration in MILLISECONDS | `1s 500ms` |

**PERCENT takes the number you want to see.** Store `9.9` to render `9.9%`.
Storing `0.099` renders `0.099%`, which looks close enough to right in a builder
preview to survive review.

**TIME is a duration, not a moment.** It is milliseconds, so a value in seconds
renders a thousand times short — `90` reads as `90ms` rather than a minute and a
half. It is also not a clock time; a host that wants a date or a time of day
offers separate types for those.

A numeric type whose value does not parse as a number falls straight to
`fallbackValue`, so a CURRENCY bound to a field that turns out to hold
`"₹1,500"` shows the fallback rather than the money.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**`decimalPlaces` is a ceiling, not a width.** `decimalPlaces: 2` shows `1.5`
as `1.5`. Pair it with `padDecimalPlaces: true` when the column has to line up.

**A missing `currencyCode` is silent.** The amount still renders — as a plain
decimal, with no symbol — so a money value that looks slightly wrong is more
likely a missing code than a wrong binding.

**`transform` rewrites the words, not just the letters.** It splits the string
and rejoins it with single spaces, dropping the punctuation between. Anything
where the exact characters matter — an id, a code, a URL — should have no
`transform` at all.

**Formatting never refuses.** A unit the browser does not know, a notation that
belongs to another type, a currency code that is not real: each one fails inside
the formatter, is caught, and the raw value is printed. Nothing is logged and no
state changes, so the only evidence is a value that renders unformatted.

**The keys are read per type, so a type change leaves debris.** Switching a field
from CURRENCY to NUMBER leaves `currencyCode` sitting in the JSON where nothing
reads it. Harmless, and worth removing anyway — the next person to read the
config will believe it.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.transform` — Treating `transform` as a pure case change. It also SPLITS the text into words and rejoins them with single spaces, dropping punctuation on the way — `"UPI-transaction_failure"` becomes `"UPI TRANSACTION FAILURE"`, not `"UPI-TRANSACTION_FAILURE"`. Leave it out when the exact characters matter.
<!-- /gen -->

