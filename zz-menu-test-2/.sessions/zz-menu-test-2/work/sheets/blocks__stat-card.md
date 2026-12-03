
---
title: 'StatCard — show one number as a headline metric, formatted for its type, with an optional trend'
type: reference
surface: block
generatedFrom: packages/blocks/src/StatCard/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, ai-editing/value-formatting.md
instead: MultiStatsCard, KeyValue, Chart, Typography
---

# StatCard — show one number as a headline metric, formatted for its type, with an optional trend

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `StatCard` — builder label "Stat Card", category Rich.
- **Kind:** leaf.
- **Not to be confused with:**
  - `MultiStatsCard` — the same card holding several metrics — it stores this exact content shape plus a `secondaryStats` list of more of them. Reach for it whenever a card needs more than one number; putting several StatCards in a Stack gets you separate boxes and separate borders.
  - `KeyValue` — many labelled values as rows of one record, at reading size rather than headline size. A StatCard is one number made large; a KeyValue is a detail panel.
  - `Chart` — a metric over time or across categories. A StatCard shows the single current number, and its trend pill is a second number, not a series.
  - `Typography` — plain text with no value type and no formatting. Reach for StatCard when the number needs a currency symbol, a duration, a percentage or a fallback; reach for Typography when it is already the exact string you want.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "StatCard"` seeds a working card
rather than a blank one — a NUMBER stat labelled "Metric" reading 1,234 to two
decimal places, already carrying a percent trend pill. Everything below is a
replacement, not an addition.

One `update_blocks` sets the stat, and it is two keys together:

```
content.type  = "CURRENCY"
content.value = "{{ ds_orders['data']['revenue'] }}"
```

`content.type` decides how `value` is read, so changing one without the other is
the usual way to end up with a fallback dash. The formatting keys that type
switches on — `currencyCode`, `decimalPlaces`, `precision` — are the same
vocabulary every typed value on the platform uses
(`ai-editing/value-formatting.md`).

Then `content.label` for the caption, `content.addOns.trend` for the pill, and
`appearance.styles` for the box. No slots, no methods of its own, and one event.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/StatCard/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds up to three extras — `trend`, `prefixText`, `suffixText` — each independent of the others. An empty object is the same as no object. |
| `content.addOns.prefixText` | object |  |  | `{ value, appearance }` — a short literal shown immediately before the number, on the same line. Use it for a symbol the formatter cannot supply. It is NOT rendered while the stat is showing its fallback, so a card with no data shows a bare `-` rather than a stranded prefix. |
| `content.addOns.prefixText.appearance` | object |  |  | `{ variant, weight, color }`. Omitted, the prefix inherits nothing and renders at the platform default rather than matching the number — set it explicitly to keep the two in step. |
| `content.addOns.prefixText.value` | text |  |  | The text itself. A prefix object without it renders nothing at all. |
| `content.addOns.suffixText` | object |  |  | The same shape as `prefixText`, shown after the number. For a unit the formatter has no identifier for; a NUMBER type with a real `unit` is the better answer where one exists. |
| `content.addOns.suffixText.appearance` | object |  |  | `{ variant, weight, color }`, on the same terms as the prefix. |
| `content.addOns.suffixText.value` | text |  |  | The text itself. A suffix object without it renders nothing at all. |
| `content.addOns.trend` | object |  |  | A trend that exists must carry both `content.type` and `content.value`. Either one missing renders no pill, silently. A small coloured pill beside the number, showing a second value — usually the change since last period. Two parts: `content` holds what to show, `appearance` how. Absent means no pill. |
| `content.addOns.trend.appearance.label` | object |  |  | `{ variant, weight }` for the pill text. Omitted renders extra-small medium text. A colour set here has no effect — the pill colour is decided by `enableTrendColor` and the threshold. |
| `content.addOns.trend.appearance.signDisplay` | enum-closed: NEGATIVE_ONLY, POSITIVE_AND_NEGATIVE, ARROWS |  |  | Which mark sits before the number, and it also decides whether the number keeps its own sign. Set to any of the three and the number is shown UNSIGNED, with the direction carried by the mark: `ARROWS` an up or down arrow, `POSITIVE_AND_NEGATIVE` a plus or a minus, `NEGATIVE_ONLY` a minus below the threshold and nothing above it. Leave it out and an arrow is still drawn — but the number keeps its own minus, so a fall reads as a down arrow next to a negative number. Set it to `ARROWS` explicitly to get the clean version. |
| `content.addOns.trend.appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; the pill reads padding from it. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Padding inside the pill. Nothing else in the style vocabulary is read here. |
| `content.addOns.trend.content.decimalPlaces` | number |  |  | NUMBER, CURRENCY and PERCENT. A MAXIMUM, not a fixed width: `2` renders `1.5` as `1.5`, not `1.50`. Set `padDecimalPlaces` as well to get the fixed width. Omitted, the locale decides — which is 3 places for a plain number and the currency's own convention for money. |
| `content.addOns.trend.content.enableTrendColor` | boolean |  |  | Colours the pill green above the threshold and red below it. Omitted means off, and the pill is grey — which is the right choice for a trend that is informational rather than good or bad. |
| `content.addOns.trend.content.invertTrend` | boolean |  |  | Swaps which side is green. Set it where a smaller number is the good news — response time, cost, error count. It does nothing while `enableTrendColor` is off. |
| `content.addOns.trend.content.thresholdValue` | any |  |  | The number the trend value is compared against. Omitted means `0`, which is what a rise-or-fall trend usually wants. A trend exactly ON the threshold counts as ABOVE it. |
| `content.addOns.trend.content.type` | enum-closed: NUMBER, CURRENCY, PERCENT |  |  | Shape defined in `ai-editing/value-formatting.md` — what the pill `value` must hold for each of these. Independent of the stat's own `type` — a currency stat with a percent trend is the usual pairing. There is no STRING or TIME trend: a pill can only show a number. |
| `content.addOns.trend.content.value` | any |  |  | The number in the pill, on the same scale rules as the stat's own value: a PERCENT trend of 9.9% is stored as `9.9`. |
| `content.currencyCode` | text |  |  | CURRENCY. The picker lists INR, AED, USD, EUR, GBP, JPY, RUB and accepts any other ISO 4217 code typed in, so the list is a shortcut and not the limit. Leave it out and the amount formats as a PLAIN DECIMAL with no symbol at all — the most common reason a money field renders as a bare number. |
| `content.decimalPlaces` | number |  |  | NUMBER, CURRENCY and PERCENT. A MAXIMUM, not a fixed width: `2` renders `1.5` as `1.5`, not `1.50`. Set `padDecimalPlaces` as well to get the fixed width. Omitted, the locale decides — which is 3 places for a plain number and the currency's own convention for money. |
| `content.description` | text |  |  | A quieter line under the value. Absent means no line at all, not an empty one. |
| `content.enableTrendColor` | boolean |  |  | Turns the number green above the threshold and red below it, and while it is on `appearance.value.color` is ignored entirely. Omitted means off, and the number takes its colour from appearance as usual. |
| `content.fallbackValue` | text |  |  | Shown instead of the value when the value is absent, empty, or not a number on a numeric type. Leave it out and a literal `-` is shown — never a blank space, so a row cannot silently collapse. |
| `content.invertTrend` | boolean |  |  | Swaps which side is green. Set it where a smaller number is the good news — response time, cost, error count. It does nothing while `enableTrendColor` is off. |
| `content.label` | text |  |  | The caption above the number. Omit it, or store an empty string, and the label line is not rendered — the card is just the value. A BINDING always renders the line, even when it resolves to nothing, because the decision is made on the stored string rather than the resolved one; so use omission, not an expression that evaluates to empty, to hide the label. |
| `content.maxSignificantUnits` | number |  |  | TIME. How many units to show, counting from the largest non-zero one — `2` turns `1h 5m 3s` into `1h 5m`. Clamped to between 1 and 6, so a larger number is not an error and simply shows everything `precision` allows. |
| `content.notation` | enum-closed: standard, scientific, engineering, compact, text, comfortable |  |  | Which set is live depends on the sibling `type`. NUMBER takes `standard`, `compact`, `scientific`, `engineering` and `text` — the panel offers standard, compact, scientific, and the other two work equally well. CURRENCY takes `standard` and `compact` only. TIME takes `compact` and `comfortable`, and defaults to `compact`. `text` is the one worth knowing: it prints the digits with NO thousands separators at all, which is what to reach for when the number is an id or a year rather than a quantity. A notation from another type's set is not refused — it fails inside the formatter and the raw number is printed. |
| `content.padDecimalPlaces` | boolean |  |  | NUMBER only, and offered only once `decimalPlaces` is at least 1. Pads the fraction out with zeros so `1.5` renders as `1.50`. Without `decimalPlaces` there is no width to pad to and it does nothing. |
| `content.precision` | enum-closed: years, months, days, hours, minutes, seconds, milliseconds |  |  | TIME. The smallest unit shown; everything below it is dropped. Omitted means `milliseconds`, so an unconfigured duration shows every unit down to the millisecond. Units above the largest non-zero one are never shown, so a two-minute duration reads `2m 0s` and not `0y 0mo 0d 0h 2m 0s`. |
| `content.thresholdValue` | any |  | content.enableTrendColor is true | The number the value is compared against. **Write it whenever `enableTrendColor` is on**: with no threshold stored the comparison can never succeed, so the number is stuck on ONE colour whatever it does — red normally, and green instead when `invertTrend` is on. A value sitting exactly ON the threshold counts as below it here — the trend pill treats the same tie as above, so the two can disagree by design of neither. |
| `content.transform` | enum-closed: uppercase, lowercase, capitalize |  |  | STRING only. `capitalize` upper-cases the first letter and LOWER-cases everything after it, so `"NASA report"` becomes `"Nasa report"`. |
| `content.type` | enum-closed: CURRENCY, NUMBER, PERCENT, STRING, TIME |  | yes | which kind of value this is, and therefore how it is formatted. Shape defined in `ai-editing/value-formatting.md` — what `value` must hold for each of these. The switch. It decides how `value` is read and which formatting keys below are live; keys belonging to another type are stored and never looked at. `TIME` here means a DURATION, not a clock time — a StatCard has no date or time-of-day type at all. |
| `content.unit` | text |  |  | NUMBER only. A unit identifier the browser knows — `kilometer-per-hour`, `byte`, `megabyte`, `percent`, `day`. Setting it appends the unit to the formatted number. A name the browser does not recognise is not refused: formatting fails and the bare number is printed, so confirm the identifier rather than inventing one. |
| `content.value` | any |  |  | The value to show, stored as a string (or a binding that resolves to one). For NUMBER, CURRENCY, PERCENT and TIME it is converted to a number before formatting, so a value that is not numeric shows `fallbackValue` instead. What the number MEANS differs per type, and two of them are routinely written at the wrong scale — a PERCENT holds the percentage itself (`9.9` for 9.9%) and a TIME holds a duration in MILLISECONDS. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | object |  |  | Written by the theme layer, not by any control on this block. Leave it alone unless carrying an existing value forward. |
| `appearance.description` | object |  |  | `{ variant, weight, color }` for the line under the value. Omitted renders a small regular quaternary line. |
| `appearance.label` | object |  |  | `{ variant, weight, color, truncate }`. Every one is optional: leave the object out and the platform supplies a small medium-weight tertiary caption. `truncate: true` clips a long label to one line rather than wrapping. Colour values come from `get_color_tokens`. |
| `appearance.styles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. StatCard's own panel offers textDecoration, width, minWidth, maxWidth, height, minHeight, maxHeight, layout, padding, gap, borderStroke, borderRadius, overflow, visibility, backgroundColor, backgroundImage and rotation — and `borderStroke` is never stored under that name, it splits into `borderWidth`, `borderStyle` and `borderColor`. The block hands the whole object to the shared style processor, so a key outside that list is applied too rather than dropped. Read a key's legal values with `get_style_options` — each key decides its own shape, and a wrong token renders nothing without reporting anything. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.value` | object |  |  | `{ variant, weight, color, styles }` for the number itself — the `styles` on this PART is a different and much narrower thing than the block-level `appearance.styles`: its panel offers exactly one key, `textDecoration`, and the stored type narrows to the same one. `color` is IGNORED whenever `content.enableTrendColor` is on, because the trend colour wins. Omitted, the number renders large and semi-bold. |

**Across keys.**

- `content.thresholdValue` is required when `content.enableTrendColor` is `true`.

**Also enforced, and not visible in the table above.**

- The trend pill formats its own value independently of the stat: its type, decimal places and currency code are its own keys under content.addOns.trend.content, and nothing is inherited from the stat around it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks anywhere on the card. Nothing is clickable until an onClick exists — the pointer cursor and the hover highlight both appear only once one is wired, so a card with no interaction is inert by design rather than by accident. The action receives the whole resolved stat under `field`, so a handler can read the value that was on screen without re-resolving the binding. |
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
StatCard declares no state schema, and its runtime state is its RESOLVED config.
`{{ <id>.content.value }}` is the value AFTER the binding was evaluated —
a number, not the stored string — and `{{ <id>.content.label }}`,
`{{ <id>.content.type }}` and `{{ <id>.appearance.* }}` are live the same way.
The block writes nothing of its own: there is no state for whether the value
resolved, whether the fallback is showing, or which way the trend went.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "StatCard",
  "content": {
    "type": "NUMBER",
    "notation": "standard",
    "style": "decimal",
    "decimalPlaces": 2,
    "value": 1234,
    "label": "Metric",
    "enableTrendColor": false,
    "thresholdValue": 0,
    "invertTrend": false,
    "addOns": {
      "trend": {
        "content": {
          "type": "PERCENT",
          "decimalPlaces": 2,
          "value": 9.9,
          "enableTrendColor": true,
          "thresholdValue": 0,
          "invertTrend": false
        },
        "appearance": {
          "signDisplay": "ARROWS",
          "label": {
            "variant": "text-xs",
            "weight": "medium"
          },
          "styles": {
            "padding": {
              "custom": {
                "r": "pe-sm",
                "b": "pb-xxs",
                "t": "pt-xxs",
                "l": "ps-sm"
              }
            }
          }
        }
      }
    }
  },
  "appearance": {
    "label": {
      "truncate": true,
      "variant": "text-sm",
      "weight": "medium",
      "color": "text-tertiary"
    },
    "value": {
      "variant": "display-sm",
      "weight": "semi-bold",
      "color": "text-primary"
    },
    "description": {
      "variant": "text-sm",
      "weight": "regular",
      "color": "text-quaternary"
    },
    "styles": {
      "padding": {
        "all": "p-lg"
      },
      "borderRadius": {
        "all": "rounded-md"
      },
      "borderWidth": {
        "all": "border"
      },
      "borderColor": "border-tertiary",
      "gap": {
        "all": "gap-sm"
      },
      "overflow": {
        "all": "overflow-hidden"
      },
      "width": "w-fit"
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Turning the trend colour on without a threshold freezes the number on one
colour.** `content.enableTrendColor` compares the value against
`content.thresholdValue`, and with no threshold stored there is nothing to
compare against — every comparison fails, so the answer never changes: the
number is red at every value including a rising one, or, with
`content.invertTrend` on, green at every value including a falling one. Write
both keys or neither.

The trend PILL does not share this, because it treats a missing threshold as
`0`. So a card can show a healthy green pill beside a frozen red number, from
one missing key, and the two look like they are reporting different things
because they are. The two also break a tie in opposite directions: a value exactly ON
the threshold counts as below it for the number and above it for the pill.

**The trend pill is its own stat.** Its type, its decimal places and its currency
code live under `content.addOns.trend.content` and nothing is inherited from the
card around it. A currency stat with a percent trend is the normal pairing, and
it needs `type: "PERCENT"` written on the trend explicitly.

The pill renders NOTHING when its value does not parse as a number — no pill, no
fallback, no message, just a card that looks like it was never given a trend. All
three trend types are numeric, so a trend bound to a text field always disappears
this way.

**`signDisplay` decides two things, and leaving it out gets you half of each.**
Set it and the number is shown unsigned with the direction carried by the mark.
Leave it out and an arrow is still drawn, but the number keeps its own minus — so
a fall reads as a down arrow next to a negative number. There is no way to have
no mark at all; write `"ARROWS"` for the clean version.

**A label that is bound always takes up space.** Whether the label line renders
is decided from the STORED string, before any binding runs, so an expression that
resolves to nothing still leaves the line there. To have no label, leave the key
out.

**The styles panel offers more keys than the card stores.** Height, min and max
width, background image and rotation all appear in the panel and none of them are
kept — the write lands and nothing changes. Width is the only sizing key that
works.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.trend.content.value` — Storing the trend value as text, or as a formatted string like `"+9.9%"`. The pill renders NOTHING at all — no pill, no fallback, no message — unless the value parses as a number. Store `9.9` and let `type: "PERCENT"` add the sign and the symbol.
- `content.transform` — Treating `transform` as a pure case change. It also SPLITS the text into words and rejoins them with single spaces, dropping punctuation on the way — `"UPI-transaction_failure"` becomes `"UPI TRANSACTION FAILURE"`, not `"UPI-TRANSACTION_FAILURE"`. Leave it out when the exact characters matter.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**What shows when the value cannot be read.** Three different situations all end at the same place. An absent value, an empty one, and
a value that does not parse as a number on a numeric type each render
`content.fallbackValue` — and a literal `-` when no fallback is stored. Never a
blank space, so a card never silently collapses.

The whole value line is replaced, prefix and suffix included, rather than the
number alone.

Nothing is logged and no event fires. A dash where a number should be is the only
signal, and it looks identical whether the binding is wrong, the field is empty
or the type is mismatched — so check the type against the bound field's real
shape with `get_data_source_output_schemas` before assuming the binding is at
fault.

**Binding the value to data.** `content.value` takes a binding and wants ONE field off a record —
`"{{ ds_orders['data']['revenue'] }}"`. A binding that lands on a record or a
list is not a number, so the card shows its fallback.

For a count or a total, the binding usually goes through the data source rather
than the card: an aggregation returns the single number, and the card reads it.
Binding a whole list here and expecting a length does not work — there is no
expression evaluated on the result beyond resolving it.

Inside a Repeatable the binding is per row, so one StatCard definition renders a
different metric per record.

**Making the number green or red.** Three keys work together and none of them does anything alone.
`content.enableTrendColor` turns the behaviour on, `content.thresholdValue` is
what the value is measured against, and `content.invertTrend` swaps which side is
good — set it for response time, cost, error counts, anything where smaller is
better.

While it is on, `appearance.value.color` is ignored completely. So a card that
refuses to take the colour you set is usually a card with the trend colour left
on from a seed.

The same trio exists again inside the trend pill, under
`content.addOns.trend.content`, and controls the pill rather than the number.
They are independent: colouring the number does not colour the pill.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `ai-editing/value-formatting.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
<!-- /gen -->
