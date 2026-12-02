=== blocks/stat-card ===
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
=== concepts/blocks ===
---
title: 'Blocks — the shape every block shares'
type: reference
surface: concept
---

# Blocks — the shape every block shares

Read this before configuring any block. A per-block sheet documents what is
special about that block. This documents what is true of all of them, so the
per-block sheets do not repeat it and cannot disagree about it.

## Where config lives

```
block
├── component
│   ├── componentType     the exact id, PascalCase, e.g. "SingleSelect"
│   ├── content           what the block holds or shows
│   ├── appearance        how it looks
│   └── slots             named positions holding other blocks
├── visibility            whether it renders at all
├── permissions           who can see it in the running app
├── additional            customCSS, htmlAttributes
├── events                what it does when something happens
└── computed bookkeeping  written for you, never by you
```

A per-block sheet writes paths from `content` and `appearance` down, because that
is where nearly every setting lives. **Those paths sit under `component`.**
`content.label` in a table is `component.content.label` in the block JSON that
`get_blocks` reads back.

**A write path never starts with `component.`** An `update_blocks` op path and a
`create_block` prop path begin inside `component`, so they take the sheet's path
as it is: `content.label`, never `component.content.label`, which is refused. The
only block-root keys a write names are `visibility` and `permissions`, each
written whole by `update_blocks`, and `additional.customCSS` and
`additional.htmlAttributes`.

Anything at the block root is written as `block.x` or named as a root key, so the
two levels stay distinguishable.

**`content` versus `appearance` is not a judgement call.** A block's sheet lists
every key it accepts in one half or the other. If a key is not where you expect,
read the sheet rather than guessing, because a key written into the wrong half is
stored and ignored, silently.

## Whether a block renders

`visibility` is at the **block root**, a sibling of `component`.

```json
{ "visibility": { "value": true } }
```

Absent means visible. `{"value": false}` hides it. `{"value": "conditions"}`
defers to a `conditions` object beside it, whose shape is in
`ai-editing/condition-objects.md`. The direction is that a condition evaluating
TRUE **shows** the block.

**The trap.** The runtime reads exactly one path. A condition written at
`component.visibility`, `component.appearance.visibility` or
`component.appearance.styles.visibility` is **silently ignored**, and the block
renders unconditionally. There is no error. The page simply shows something that
was supposed to be hidden.

**Hidden means not mounted.** A block whose visibility is false is not rendered
at all: it and everything under it leave the page, so page or app custom code
that queries the DOM (a `[data-block-id]` selector, a `data-*` attribute, a
click relayed to it) finds nothing, and a Repeatable that is hidden renders no
rows.

## Who can see it

`permissions` is at the **block root** too, a sibling of `component` and
`visibility`. It is a permission-group map, not a role name and not a condition.

It only HIDES the block in the running app — it does not stop the block's data
source from loading, and it does nothing in the builder preview, so a maker
always sees the block while editing.

**No `permissions` key means everyone sees the block.** That is the default, and
writing `{}` is the way back to it. A group listed with an EMPTY name list
requires nothing from that group.

**A wrong id does the opposite of nothing.** A map naming a group id or a
permission name that does not exist is accepted with nothing reported, and it
hides the block from EVERYONE. The check asks whether the signed-in user holds
that group and every name listed under it, and nobody holds one that is not
real. The builder and the preview always show the block, so this only appears in
the running app. Resolve real ids and names first.

The map shape, the AND rule that makes every listed group required, and the tool
that returns the real ids are all in `concepts/permissions.md`. Read it before
writing one.

## Bindings

A `{{ }}` expression is read at nearly every key. Where it is not, that key's row
says so.

**A binding satisfies the grammar of the key it sits on.** A `{{ }}` string at a
key whose grammar says `boolean` is legal: what is stored is an expression, and
the grammar describes what it resolves to. So "disable this until a region is
picked" is a binding at a boolean key, not a shape you have to invent.

Grammar for the expressions themselves is in `concepts/data-binding.md`.

## Reading a block's own value

Inside an event handler on the block, read its value by the block's **id**:

```
{{ b_<id>['value'] }}
```

Inside the actions of an event that sends the value (most input blocks send
`{ value }` with their change event), bare `{{ value }}` reads it too. The
block's sheet lists what each event sends.

Not `{{ self['value'] }}`. Not `{{ this.value }}`. Not
`{{ actionContext.value }}`.

None of those is in scope. Each resolves to `undefined`, and each
**silently clears** whatever you were writing. There is no error to tell you.

**A control's click does not reach its parent's `onClick`.** A Button,
IconButton, Link, Checkbox, RadioButton or Toggle marks its own click as
handled, and a parent Stack's or Card header's `onClick` skips a marked click.
A nested Stack with its own `onClick` does not mark it, so both fire. A
Repeatable row's `onSelectItem` ignores the mark: when a row holds controls,
put the row's click on its template block's `onClick`.

## Two kinds of state, and the difference matters

**Declared state** is what a block's sheet lists under Exposed state. It comes
from the block's own state schema and is the surface its author committed to.

**Runtime state** mirrors the block's resolved config, with bindings already
evaluated. It exists whether or not anything was declared, which is why a block
whose Exposed state reads `— none` can still be read from elsewhere.

So `— none` under Exposed state means "its author declared nothing", not "nothing
here is readable". When a per-block sheet knows what its runtime state holds, it
says so beneath that table.

## `appearance.theme`: the palette a block pins

`appearance.theme` sets which palette a block and everything inside it resolve
their colour tokens against. `light` or `dark` pins that palette whatever the page
uses, so a dark panel keeps its own colours on a light page. `inherit` (what a new
Stack, Card or Container is seeded with) or no value takes the palette around the
block. Blocks inside follow it unless they pin their own.

The shared block renderer reads it, not the block. But it only paints where the
block draws itself inside the element the renderer marks, and a few blocks — the
dialogs that build their own frame — do not. So on a WEB app the block's own sheet
decides:

- **Its Appearance table lists `appearance.theme`:** the key works on that block.
  Where it covers only part of the block, that row says which part.
- **Its sheet does not list it:** the key does nothing on that block, and the write
  is refused. Leave it out.

It is read from the block's RAW stored `appearance`, not from evaluated state, so a
`{{ }}` expression written there pins nothing — write a literal `light`, `dark` or
`inherit`. Dropdown lists, menus and pop-overs a block opens are drawn in a
floating layer outside the block, so they do not take its palette.

On a MOBILE app nothing reads it: every block is drawn in the app's current light
or dark palette. Where a phone sheet lists `appearance.theme`, it is only accepted
and stored.

## Keys you never write

Some keys on a block are computed. Writing them by hand produces config that is
either overwritten or wrong.

- `dP`, `cP`, `dpOn` and `dataSourceIds` are dependency bookkeeping. The tools
  maintain them. See `concepts/dependency-bookkeeping.md`, which is the one place
  their shapes are described.
- A key a block's sheet leaves out entirely is a key that block stores and reads
  with nothing. Writing one is accepted and changes nothing.

## The escape hatches

`additional.customCSS` takes a raw CSS string on a WEB app; on a MOBILE app it
takes strict JSON of phone style keys instead, parsed into
`appearance.customStyles` (see `ai-editing/native-custom-styles.md`).
`additional.htmlAttributes` takes
an ARRAY of `{ key, value }` pairs, not an object — each pair is emitted onto the
rendered element as an attribute, and the `value` may be a `{{ }}` binding.

```json
{ "additional": { "htmlAttributes": [{ "key": "data-role", "value": "primary" }] } }
```

Both live at the **block root**, not under `appearance`, and both are rarely the
right answer. Reach for a block's own appearance keys first. Carry them forward
where a block already has them; do not invent them.

## See also

- `concepts/data-binding.md`
- `ai-editing/condition-objects.md`
- `concepts/permissions.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/slots.md`
- `concepts/config-key-grammar.md`
=== concepts/appearance-styles ===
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

