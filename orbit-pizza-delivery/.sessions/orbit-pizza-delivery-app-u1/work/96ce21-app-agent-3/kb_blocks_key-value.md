
---
title: 'KeyValue — show one record as labelled pairs, each value typed and formatted for what it is'
type: reference
surface: block
generatedFrom: packages/blocks/src/KeyValue/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, ai-editing/condition-objects.md, concepts/dropdown-options.md, ai-editing/value-formatting.md
instead: Table, Form, StatCard, Repeatable
---

# KeyValue — show one record as labelled pairs, each value typed and formatted for what it is

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `KeyValue` — builder label "Key Value", category Rich.
- **Kind:** composite.
- **Not to be confused with:**
  - `Table` — many records as rows and columns, with sorting, paging and selection. A KeyValue is one record laid out as pairs. Reach for a KeyValue when the answer is "the details of this one thing".
  - `Form` — collecting input with a submit step and one validation pass over everything. KeyValue edits one value at a time and saves it the moment the field closes — there is no submit, and no partially-filled state to hold.
  - `StatCard` — one number as a headline metric, at display size. A KeyValue value is reading size, and the pair is the point.
  - `Repeatable` — renders the same block once per record. Pair it WITH a KeyValue when several records each need their own detail panel — the two are complements, not alternatives.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** `create_block` with `componentType: "KeyValue"` and NOTHING else —
it carries its own scaffold, so a create call that also passes `props` or
`children[]` is refused. What you get is a filled example: a header slot holding
a "Request Details" title, and seven sample pairs (an avatar, some tags, a
currency, a date and three strings). Every one of them is a placeholder.

Then one `update_blocks` replaces the whole field list, because
`content.fields` is an array and arrays replace whole:

```
content.fields = [
  { "id": "kvF_status",  "content": { "type": "STRING",   "label": "Status",
                                      "value": "{{ ds_ticket['data']['status'] }}" } },
  { "id": "kvF_raised",  "content": { "type": "DATETIME", "label": "Raised on",
                                      "value": "{{ ds_ticket['data']['createdAt'] }}",
                                      "dateFormat": "MMM dd, yyyy h:mma" } }
]
```

Each field needs a `type`, a `label` and an `id`. The `type` is what decides how
`value` is read, so it is not bookkeeping — a DATETIME bound to a date and typed
STRING renders the raw epoch number.

Then `appearance.groupLayout` for list or grid, and `appearance.label.position`
for where the labels sit.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/KeyValue/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Documented on a sheet of their own.** Every write is still checked against these keys; their rows are printed on the part's sheet, not here, and a write that reaches one needs that sheet read first.

- **KeyValue mapped fields** → `blocks/key-value/mapped-fields.md`: one pair built per row of bound data instead of written by hand, set with `content.fieldsType: "mapped"`. It holds the keys under `content.mappedFields`.

**Identifiers to fetch before you write.**

- `content.fields[].content.blockId` → another block on this page, rendered in place of this field's value. Fetch with `get_page_outlines`. Wrong value: nothing is rendered in the value cell — no error, no fallback, just an empty half-row

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.fields` | list |  |  | The pairs, in render order. In MAPPED mode this key is written BY the block rather than read: it fills with the fields it built from the data, so whatever you store here is overwritten on the next render. |
| `content.fields[].addOns.field` | object |  |  | `{ startDecorator }` — a mark before the LABEL. There is no end decorator here. |
| `content.fields[].addOns.truncation` | object |  |  | `{ maxNumberOfLines, minNumberOfLines }`. STRING takes both; TAGS takes `maxNumberOfLines` only. Omitted, a text value wraps to as many lines as it needs. The clipped text is still readable in full on hover. |
| `content.fields[].addOns.value` | object |  |  | `{ startDecorator, endDecorator }` — marks either side of the VALUE. |
| `content.fields[].appearance.description` | object |  |  | `{ variant, weight, color }` for the caption under the value. Omitted renders an extra-small regular quaternary line. |
| `content.fields[].appearance.isOverflowing` | boolean |  |  | Holds this ONE field back behind the "show more" button instead of drawing it with the rest. Nothing is measured despite the name: there is no overflow test anywhere, so this stored flag is the whole mechanism. Omitted means false and the field is drawn up front. LIST only — the GRID layout draws every field and has no button. The button appears only while at least one field carries `true`, so a list where none does has no button at all. |
| `content.fields[].appearance.label` | object |  |  | `{ variant, weight, color }` for the label text. Omit the whole object and the platform supplies a small regular secondary label. Colour values come from `get_color_tokens`. |
| `content.fields[].appearance.value` | object |  |  | The value's own styling, and its SHAPE depends on `content.type`. Text-like types (STRING, NUMBER, CURRENCY, PERCENT, TIME, DATE, DATETIME, TIME_OF_DAY, PHONE_NUMBER, LINK) take `{ variant, weight, color }`, and that `color` is a typography token — resolve it with `get_color_tokens`. TAGS takes `{ size, color, startDecorator, endDecorator }` where size is `xs`/`sm`/`md`/`lg`/`xl` and colour is a bare palette NAME, one of `gray`, `brand`, `error`, `warning`, `success`, `blue`, `purple`, `fuchsia`, `cyan`, `lime`, `pink`, `violet`, `indigo`, `rose`, `yellow` (the picker offers the first twelve; the last three render but are not offered). AVATAR takes `{ size, color }` where size is `xxs`/`xs`/`sm`/`md`/`lg`/`xl`/`2xl` and colour is `primary` or `gray`. PROGRESS takes `{ variant, weight, color, hideLabel, progressBar: { size, color, trackColor } }`, and the two progressBar colours come from the CHART palette — stored as the wrapped form `var(--palette-gray-600)` or `transparent`, with no custom colour accepted. Writing one type's shape on another is not refused — the keys are simply not read. |
| `content.fields[].appearance.visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-field visibility condition. Hides this one field. **True SHOWS it**, matching block visibility. This is per FIELD; the block's own visibility is at the block root and hides the whole panel. |
| `content.fields[].content.blockId` | any |  |  | Not free text — fetch a legal value with `get_page_outlines`. BUTTON only, and it is the whole point of that type: the value cell renders the block with this id instead of any text. The block is an ordinary block on the page, not a child of the KeyValue, so create it first and write its id here. `value` is ignored on a BUTTON field. |
| `content.fields[].content.currencyCode` | text |  |  | CURRENCY. The picker lists INR, AED, USD, EUR, GBP, JPY, RUB and accepts any other ISO 4217 code typed in, so the list is a shortcut and not the limit. Leave it out and the amount formats as a PLAIN DECIMAL with no symbol at all — the most common reason a money field renders as a bare number. |
| `content.fields[].content.dateFormat` | text |  |  | DATE and DATETIME. A date-fns pattern — `MMM dd, yyyy`, `dd/MM/yyyy`, `MMM dd, yyyy h:mma`. Omitted means `dd/MM/yyyy`, so a DATETIME with no format silently loses its time. The value itself is an epoch-milliseconds number, a date string or a date object; anything the parser rejects renders as the fallback. |
| `content.fields[].content.dateTimeAddOns` | object |  |  | DATE and DATETIME. Limits which dates the picker offers, under `dateSelectionLimits`. Read only while this field is EDITABLE; a read-only field ignores it entirely. |
| `content.fields[].content.decimalPlaces` | number |  |  | NUMBER, CURRENCY and PERCENT. A MAXIMUM, not a fixed width: `2` renders `1.5` as `1.5`, not `1.50`. Set `padDecimalPlaces` as well to get the fixed width. Omitted, the locale decides — which is 3 places for a plain number and the currency's own convention for money. |
| `content.fields[].content.description` | text |  |  | A caption under the value. Absent means no caption line. In mapped mode this key is filled from `mappedFields.field.caption`, not from a key called `description` — the two names are for the same thing. |
| `content.fields[].content.displayText` | text |  |  | LINK. The text shown in place of the address. Omitted, the address itself is the text — and when the address is empty too, `fallbackValue` is shown as the text while the link still points nowhere, so a broken link looks like a working one. |
| `content.fields[].content.editable` | object — only: conditions, value |  |  | `{ "value": boolean }` or `{ "value": "conditions", "conditions": <condition object> }`. Shape defined in `ai-editing/condition-objects.md` — the conditional form. Lets someone change the value in place. **True means editable**; false or absent means read-only. Write `{ "value": true }` (or `false`), or `{ "value": "conditions", "conditions": … }` for the conditional form. Not every type has an editor — TIME, PHONE_NUMBER, LINK, AVATAR, PROGRESS and BUTTON have none, so marking one editable makes the row hoverable and gives no way to change anything. |
| `content.fields[].content.{enableFreeSolo, enableSelectAll, foreignKeyReference, lookupLabel, multiple, options, optionsAddOns, optionsType, searchBy, searchType}` | any |  |  | Shape defined in `concepts/dropdown-options.md` — every key in this row, in the shared vocabulary. TAGS only, and only while the field is EDITABLE — a read-only TAGS field draws its chips straight from `value` and never consults the option list. |
| `content.fields[].content.fallbackValue` | text |  |  | Shown instead of the value when the value is absent, empty, or not a number on a numeric type. Leave it out and a literal `-` is shown — never a blank space, so a row cannot silently collapse. |
| `content.fields[].content.filter` | object |  |  | TAGS with an entity LOOKUP. Narrows which records become options. Editable fields only. |
| `content.fields[].content.label` | text |  | yes | the key text — the left half of the pair. The label beside the value. A field with no label renders an empty label cell rather than collapsing, so the values below still line up. |
| `content.fields[].content.mappedLabel` | object |  |  | TAGS. The same four-key shape, naming which field of each option record becomes the chip's text. Only `path` is read. |
| `content.fields[].content.mappedValue` | object |  |  | TAGS. `{ key, path, originalPath, originalKey }` naming which field of each option record becomes the chip's stored value. Only `path` is read here. It is the fallback the tags renderer uses when the option source supplies no accessor of its own. |
| `content.fields[].content.max` | number |  |  | PROGRESS. The top of the range. Omitted means 100. |
| `content.fields[].content.maximumFractionDigits` | number |  |  | PROGRESS. Decimal places on the label beside the bar. Omitted means 1. Note the name — a PROGRESS field uses this rather than the `decimalPlaces` the other numeric types use. |
| `content.fields[].content.maxSignificantUnits` | number |  |  | TIME. How many units to show, counting from the largest non-zero one — `2` turns `1h 5m 3s` into `1h 5m`. Clamped to between 1 and 6, so a larger number is not an error and simply shows everything `precision` allows. |
| `content.fields[].content.min` | number |  |  | PROGRESS. The bottom of the range. Omitted means 0. |
| `content.fields[].content.notation` | enum-closed: standard, scientific, engineering, compact, text, comfortable |  |  | Which set is live depends on the sibling `type`. NUMBER takes `standard`, `compact`, `scientific`, `engineering` and `text` — the panel offers standard, compact, scientific, and the other two work equally well. CURRENCY takes `standard` and `compact` only. TIME takes `compact` and `comfortable`, and defaults to `compact`. `text` is the one worth knowing: it prints the digits with NO thousands separators at all, which is what to reach for when the number is an id or a year rather than a quantity. A notation from another type's set is not refused — it fails inside the formatter and the raw number is printed. |
| `content.fields[].content.openInNewTab` | boolean |  |  | LINK. Opens the address in a new tab, with the usual protections applied. Omitted opens in the same tab, which navigates away from the page. |
| `content.fields[].content.optionsDropdownStyles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — width, minWidth and maxWidth only. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. TAGS. Sizes the option dropdown box. Read only while this field is EDITABLE; a read-only field ignores it entirely. |
| `content.fields[].content.placeholder` | text |  |  | Grey prompt text shown in the value cell while the value is empty. Read only while this field is EDITABLE; a read-only field ignores it entirely. It also loses to `fallbackValue`: with both set, an empty value shows the fallback. |
| `content.fields[].content.precision` | enum-closed: years, months, days, hours, minutes, seconds, milliseconds |  |  | TIME. The smallest unit shown; everything below it is dropped. Omitted means `milliseconds`, so an unconfigured duration shows every unit down to the millisecond. Units above the largest non-zero one are never shown, so a two-minute duration reads `2m 0s` and not `0y 0mo 0d 0h 2m 0s`. |
| `content.fields[].content.selection` | enum-closed: single, multiple |  |  | TAGS. A second way to say the same thing — `"multiple"` here does the same job as `multiple: true` — and the two are read together, so either one being set allows several chips. Write `multiple` on new fields. |
| `content.fields[].content.timeStepSize` | number |  |  | TIME_OF_DAY. The minute interval the time picker steps in. Read only while this field is EDITABLE; a read-only field ignores it entirely. Omitted means 15. |
| `content.fields[].content.type` | enum-closed: STRING, NUMBER, CURRENCY, PERCENT, TIME, DATE, DATETIME, TIME_OF_DAY, PHONE_NUMBER, LINK, PROGRESS, AVATAR, TAGS, BUTTON |  | yes | which kind of value this field holds, and therefore how it is rendered. Shape defined in `ai-editing/value-formatting.md` — what `value` must hold for the five formatted types. The switch. It decides how `value` is read, which of the keys below are live, and which editor a maker gets when the field is editable. Keys belonging to another type are stored and never looked at, so switching a type leaves harmless debris. Thirteen of the fourteen appear in the field-type picker; `BUTTON` does not, and swaps the whole value for another block. |
| `content.fields[].content.unit` | text |  |  | NUMBER only. A unit identifier the browser knows — `kilometer-per-hour`, `byte`, `megabyte`, `percent`, `day`. Setting it appends the unit to the formatted number. A name the browser does not recognise is not refused: formatting fails and the bare number is printed, so confirm the identifier rather than inventing one. |
| `content.fields[].content.validationRules` | list |  |  | Shape defined in `ai-editing/condition-objects.md` — the operator grammar inside each rule. A list of `{ id, conditions, errorMessage }`. Read only while this field is EDITABLE; a read-only field ignores it entirely. A failing rule blocks the save and holds the field open, and while it is open no other field on any KeyValue can be opened — so a rule nobody can satisfy strands the whole panel. |
| `content.fields[].content.value` | any |  |  | Shape defined in `ai-editing/value-formatting.md` — the five shared value types. What this holds depends on `content.type`. Beyond the five shared types: DATE and DATETIME take epoch milliseconds or a date string; TIME_OF_DAY takes `"21:00"` or `"09:00 PM"` and anything else falls back; PHONE_NUMBER and LINK take a plain string, and LINK's is the ADDRESS rather than the text; PROGRESS takes a number, and renders NOTHING at all — no bar, no dash — when it is not one; AVATAR takes an OBJECT `{ "title": "…", "description": "…" }`, and a plain string gives an empty circle; TAGS takes one option or a list of them; BUTTON ignores this key entirely and renders the block named by `blockId`. |
| `content.fields[].id` | text |  | yes | the field's own identity, which state and events are keyed by. Any unique string; the builder mints ids prefixed `kvF_`. It is what `{{ <blockId>.values.<fieldId> }}` reads and what a per-field change event targets, so changing an id on an existing field breaks both silently. Two fields sharing an id collapse to one entry in the exposed values. |
| `content.fieldsType` | enum-closed: manual, mapped |  |  | Where the pairs come from. Omitted means `manual`, so a block with no `fieldsType` at all is a manual one. `manual` reads the `fields` list you wrote; `mapped` builds one field per row of bound data and ignores `fields` as an input. The two sets of keys can both sit in the JSON — only the live one is read. |
| `content.hideNilValueFields` | boolean |  |  | Drops a field whose value is empty, removing the whole row including its label rather than showing a dash. Omitted means false: every field renders, empty or not. It applies only to fields with NO `fallbackValue`. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.columns` | number |  |  | GRID only — it does nothing in LIST. Omitted means 1, so a GRID with no `columns` is a single stacked column and looks like a broken LIST. A new block is seeded with 2. |
| `appearance.customStyles` | object |  |  | Written by the theme layer, not by any control on this block. Leave it alone unless carrying an existing value forward. |
| `appearance.decorators` | object |  |  | Spacing around the per-field icons, block-wide: `{ field: { startDecorator: { styles } }, value: { startDecorator: { styles }, endDecorator: { styles } } }`. Margin is the only style read. The icons themselves are set per field, not here. |
| `appearance.divider` | object |  |  | `{ enabled, color }` — a line between pairs, in LIST only. Never drawn after the last pair. `enabled: false` draws none. `color` is a background swatch id or `{ custom: "#RRGGBBAA" }`. |
| `appearance.groupLayout` | enum-closed: LIST, GRID |  | yes | whether the pairs stack as a list or sit in a grid. LIST stacks one pair per row and is the only layout with dividers and a "show more" button. GRID lays the pairs out in `columns` columns, forces the label above the value, and draws no dividers at all whatever `divider` says. Leaving it out does not pick a sensible default — anything that is not exactly `LIST` renders the GRID, so an omitted layout gives a one-column grid with no dividers. |
| `appearance.label` | object |  |  | How the label sits against the value, as one object. `position` is `TOP`, `LEFT` or `BOTTOM` — omitted means `LEFT` in LIST, and GRID renders the label above whatever this says. `truncate` clips a long label to one line. `widthRatio` splits the row between label and value and takes `1_1`, `1_2`, `2_1`, `2_3` or `3_2` — LIST with `position: "LEFT"` only. `valueAlignment` is `LEFT`, `CENTER` or `RIGHT` and is also LEFT-position only. `gap` is the space between the two and takes `gap-0`, `gap-xxs`, `gap-xs`, `gap-sm`, `gap-md` or `gap-lg`. |
| `appearance.showMoreButton` | object |  |  | The button that reveals the fields flagged `content.fields[].appearance.isOverflowing`, in LIST only — nothing is measured, so with no field flagged there is no button to style. `{ label, color, size, variant }` where `color` is `brand`, `neutral` or `danger`, `size` is `xs`, `sm`, `md` or `lg`, and `variant` is `solid`, `outline`, `soft` or `ghost`. Absent, the block builds a ghost brand `md` button labelled "Show More". The button is not a way to paginate — it only reveals fields the block already holds. |
| `appearance.size` | enum-closed: sm, md, lg |  | yes | the table a field with no typography of its own reads its sizes from; without it such a field cannot render. Picks which typography defaults a field falls back to when it carries none: `sm` gives `text-xs`, `md` `text-sm`, `lg` `text-md`. Every field the builder seeds carries its own, which is what makes this key look idle. A MAPPED field never carries one, so it is the field that needs this. Write `md` when unsure. |
| `appearance.styles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; KeyValue's own style panel offers gap, padding, width, margin, minWidth, maxWidth, layout, visibility, borderWidth, borderColor and borderRadius. Read a key's legal values with `get_style_options` — each key decides its own shape, and a wrong token renders nothing without reporting anything. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. `gap` is the odd one: it is taken off this object and applied to the list or grid itself, so it is the space BETWEEN pairs rather than inside the block's border. Padding is what moves the content off the border. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Across keys.**

- `content.mappedFields` is required when `content.fieldsType` is `"mapped"`.

**Also enforced, and not visible in the table above.**

- The header and footer hold ordinary blocks on the page, wired through component.slots. A KeyValue is not a container: nothing can be placed between two pairs.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Scaffolds at create:** `keyValueHeader` (a Stack, seeded with `width: w-full`, in slot `header`), `keyValueHeaderText` (a Typography).
- **Slots the scaffold fills:** `header`. A slot holds one block, so a block placed straight into one of these is refused while the scaffold's block is there. Put content inside that block instead, or delete it first and then fill the slot. In the same `apply_page_edits` call name it by the composite's tempId and its key — `<tempId>.keyValueHeader` — in `placement.parentBlockId` or `delete_blocks`; after that call, its id is under the same key in the reply's `blockIdsByKey`.
- **Addressing:** `placement.insertPos` is a slot name — `"header"` or `"footer"`. Those are the only two places inside a KeyValue, and neither of them is between the pairs: the pairs are config, not child blocks, so nothing can be placed among them.
- **Accepts:** any block, and a slot mints a Stack when you fill it without naming a type.
- **How many:** one block per slot, which is normally a Stack holding whatever the area needs.
- **Notes:** A new KeyValue arrives with its header slot already filled — a Stack holding a Typography reading "Request Details". Change that title by targeting the Typography by its own id; it is an ordinary block on the page. The footer slot is empty and opt-in. Read the current state of both with `get_slot_options`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | A strip above the pairs, pre-filled at create time with a Stack and a title Typography. The Stack is where a subtitle, a status Tag or an action Button goes beside the title. Emptying it does not remove the slot. |
| `component.slots.footer` | Stack | A strip below the pairs, empty on a new block. The usual contents are actions — an edit Button, a link. It sits outside the "show more" collapse, so it stays visible however many pairs are hidden. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Value Click | the user clicks a VALUE — not the label, not the surrounding box. The action receives the whole clicked field under `field`, so one handler serves every pair. Values only become clickable once an onClick exists; before that a click does nothing anywhere on the block. |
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
`{{ <id>.values }}` is the object every binding wants: one entry per field, keyed by
that field's `id`, holding its CURRENT value — inline edits included, and
refreshed whenever the data behind a value changes. One field reads as
`{{ <id>.values.<fieldId> }}`. The block writes it itself from the RESOLVED
fields, so a value bound to a data source lands here already evaluated — this is the
path to read when you want what is on screen.

Every OTHER path is config, and config reads back as STORED — as written, not as
rendered. So `{{ <id>.appearance.* }}` reads back the appearance as configured, and
a key holding a `{{ }}` expression hands back that expression's TEXT rather than
its value.

`content.fields` is the one key where the mode decides the answer, and the two
answers are opposite. In MANUAL mode it is the field list as you wrote it, so a
field whose `value` is bound reads back as the binding — use `values` for what
is actually displayed. In MAPPED mode the block overwrites `content.fields` with
the rows it built from the resolved data, so there it genuinely is the built list,
and it is the only way to read back what mapping produced.

Nothing exposes which field is being edited, or whether an edit failed
validation.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "KeyValue",
  "content": {
    "fields": [
      {
        "id": "kvF_<minted>",
        "content": {
          "label": "Assignee",
          "value": {
            "title": "John Doe"
          },
          "type": "AVATAR"
        },
        "appearance": {
          "description": {
            "color": "text-quaternary",
            "variant": "text-xs",
            "weight": "regular"
          },
          "label": {
            "color": "text-secondary",
            "variant": "text-sm",
            "weight": "regular"
          },
          "value": {
            "color": "primary",
            "size": "xs"
          }
        }
      }
    ]
  },
  "appearance": {
    "size": "md",
    "divider": {
      "enabled": false
    },
    "columns": 2,
    "styles": {
      "padding": {
        "custom": {
          "r": "pe-xl",
          "b": "pb-lg",
          "t": "pt-lg",
          "l": "ps-xl"
        }
      },
      "margin": {
        "all": "m-0"
      },
      "borderColor": "border-tertiary",
      "borderRadius": {
        "all": "rounded-3xl"
      },
      "borderWidth": {
        "all": "border"
      },
      "gap": {
        "all": "gap-xl"
      },
      "width": {
        "custom": "100%"
      }
    },
    "showMoreButton": {
      "label": "Show More",
      "variant": "ghost",
      "color": "brand",
      "size": "md"
    },
    "decorators": {
      "field": {
        "startDecorator": {
          "styles": {
            "margin": {
              "r": "me-md"
            }
          }
        }
      },
      "value": {
        "startDecorator": {
          "styles": {
            "margin": {
              "r": "me-xs"
            }
          }
        },
        "endDecorator": {
          "styles": {
            "margin": {
              "r": "me-xs"
            }
          }
        }
      }
    },
    "label": {
      "valueAlignment": "LEFT",
      "widthRatio": "1_1",
      "gap": "gap-sm",
      "position": "LEFT"
    },
    "groupLayout": "LIST"
  }
}
```

`content.fields` starts with 8 entries; only the first is printed. The other 7 are more samples of the same kind, and a new block keeps all 8 until they are replaced.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The value type is the whole contract, and getting it wrong is silent.** Each
type reads `value` differently and none of them complains. A DATE wants epoch
milliseconds or a date string; a TIME wants a DURATION in milliseconds; a PERCENT
wants the percentage itself, so 9.9% is `9.9`; an AVATAR wants an OBJECT
`{ "title": "…", "description": "…" }` and shows nothing useful for a plain
string. The shared rules are in `ai-editing/value-formatting.md`; the types beyond
those are on the field rows above.

**Three different empty states, and only one of them shows a dash.** A value that
is absent or empty shows `fallbackValue`, or a literal `-` when there is none. A
PROGRESS whose value is not a number renders NOTHING at all — no bar, no dash. A
BUTTON field pointing at an id that does not exist renders an empty value cell.
None of the three is reported anywhere.

**`hideNilValueFields` and `fallbackValue` cancel each other out.** A field is
only hidden when its value is empty AND it has no fallback, so a block where
every field carries a fallback ignores the flag completely and fills with dashes.
Pick one: fallbacks for a panel that should keep its shape, the flag for one that
should close up.

**A KeyValue is one record.** For many records, put a KeyValue inside a Repeatable
and bind each pair to the row, or use a Table. Binding `content.fields` itself to
a list does not repeat anything — the array holds the field DEFINITIONS, and a
list of records dropped in place of it matches no field shape and renders
nothing.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.fields` — Sending one changed field on its own. This is an array and arrays replace whole, so send the entire list back with your one change applied — anything omitted is deleted.
- `content.fields[].appearance.isOverflowing` — Expecting the "show more" button once the list gets long. It is driven only by this per-field flag — with no field carrying `isOverflowing: true` there is no button, however many pairs there are.
- `content.fields[].appearance.value` — Reusing one colour grammar across the value types. A text value takes a `text-*` token, a TAGS value takes a bare palette name like `blue`, and a PROGRESS bar takes a wrapped `var(--palette-blue-500)` string. Each is silently ignored by the other two.
- `content.fields[].content.mappedValue` — Filling `originalPath` here and leaving `path` empty. This is the one place in the block that reads `path`; mapped-field mode reads `originalPath` from an identically shaped object. Get them the wrong way round and the chips render blank with no error.
- `content.fields[].content.validationRules` — Writing a validation condition as the ERROR state. It is the opposite: the condition must be TRUE for the edit to PASS, and the `errorMessage` appears when it evaluates FALSE. So describe the VALID value — "is not empty", "is greater than 0" — never the broken one.
- `content.fields[].content.value` — Reading a TIME_OF_DAY value back and expecting what you wrote. It is rewritten to 24-hour form the first time the block renders, so a stored `"09:00 PM"` shows as `09:00 PM` on screen and reads as `"21:00"` through the exposed values. Write 24-hour form to keep the two the same.
- `content.hideNilValueFields` — Setting this and also giving the fields a `fallbackValue`. A field with a fallback is never hidden — the fallback is what it shows instead — so the panel still fills up with dashes and this key looks broken.
- `appearance.divider` — Writing a `text-*` colour, or a raw `--bg-*` token, into `divider.color`. It takes a BACKGROUND swatch id — `bg-tertiary`, `bg-transparent` — and the token form is what the picker paints with, not what it stores. Resolve the palette with `get_style_options` for `backgroundColor`; a value from neither list draws no line.
- `appearance.size` — Dropping `size` after seeing that every seeded field styles itself. The first mapped field added later reaches the missing table and the whole block throws instead of rendering.
- `appearance.styles` — Setting a rotation here. The styles panel offers one and the block stores none — the write lands and nothing rotates.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Binding one record into the pairs.** Each pair binds separately: `content.fields[n].content.value` takes its own
`{{ }}` expression, and the usual shape is one field off a single record —
`"{{ ds_ticket['data']['status'] }}"`.

Confirm the record's field names AND their types with
`get_data_source_output_schemas` before writing them, because the field's `type`
has to match what the binding resolves to and a mismatch renders the fallback
rather than an error.

A source returning a LIST is the common mistake here. A KeyValue shows one
record, so either bind through the first entry or put the KeyValue inside a
Repeatable driven by the list.

**Reacting to an inline edit.** There is a second event, `onChange` ("On Value Change"), and it belongs to a FIELD
rather than to the block. Its target is a field id, so wiring it means choosing
which pair to listen to — the block-level event list does not carry it.

It fires when someone finishes an edit and it SAVES. An edit blocked by a failing
validation rule does not fire it, and neither does a value changing because the
data behind it changed; only a person editing does.

It exists in manual mode only. A mapped KeyValue offers no field targets at all,
because its fields do not exist until the data resolves — so a mapped panel
cannot react to its own edits.

**Icons beside a label or a value.** Per field, under `addOns`: `addOns.field.startDecorator` sits before the LABEL,
`addOns.value.startDecorator` and `addOns.value.endDecorator` either side of the
VALUE. Each is `{ type, addOns }` — an ICON with a `name`, or an IMAGE with a
`src`.

Resolve an icon with `get_icon_options` and write its `id` back verbatim;
searching by the object the glyph shows rather than the action you want is what
finds it. An unknown id renders nothing and is not refused.

Their SPACING is block-wide rather than per field, under
`appearance.decorators`, and margin is the only style read there.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `ai-editing/value-formatting.md`
- `blocks/key-value/mapped-fields.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dropdown-options.md`
- `concepts/icon-names.md`
- `concepts/slots.md`
<!-- /gen -->
