
---
title: 'INTEGER field — the whole-number box, and what it does with a decimal'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/integer.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# INTEGER field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a Form block's `fields` list, with `type` set to `INTEGER`. It draws
the same one-line number box as `blocks/form/fields/number.md`, with the decimal point taken away.

A complete field, with the keys every field shares alongside the ones only this type reads:

```json
{
  "type": "INTEGER",
  "key": "quantity",
  "label": "Quantity",
  "placeholder": "1",
  "required": true,
  "width": "50%",
  "minimum": 1,
  "maximum": 99,
  "blockClipboard": false
}
```

The formatting bag works here too, even though the builder only offers it on a NUMBER field — a
typing mask is what a card, account or reference number wants, and those are whole numbers:

```json
{
  "type": "INTEGER",
  "key": "accountNumber",
  "label": "Account number",
  "numberAddOns": { "autoFormat": { "formatType": "xxxx-xxxx-xxxx" } }
}
```

`type`, `key`, `label`, `required`, `placeholder`, `default`, `width`, `help`,
`description`, `tooltip`, `disabled`, `readOnly`, `visibility` and `validationRules`
are the shared wrapper and are documented in `blocks/form/fields/common.md`. The four below them —
`minimum`, `maximum`, `numberAddOns` and `blockClipboard` — are this type's own, and they
are the same four the NUMBER field has.

This field draws its placeholder, so `placeholder` is worth setting.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/integer.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].blockClipboard` | any |  |  | Stops copy, cut and paste inside this field, so the value has to be typed by hand. A new password or code field starts with this ON; a new text, number or whole-number field starts with it OFF — so leaving the key out is not the same choice across the types that offer it. Only `true` and the exact string `"true"` switch it on; every other string reads as off and nothing says so. The string form is there so a `{{ }}` binding can drive it — make sure the expression resolves to a boolean or to the word `true`. It only closes the keyboard-and-menu route: a value put in by `default`, by a binding or by a `setValue` still lands in the field. |
| `fields[].maximum` | number |  |  | The highest value allowed, INCLUSIVE — a value exactly equal to it passes. Omitted on a number or whole-number field means no upper bound; omitted on a slider means 100, written in for you. On a number or whole-number field typing simply stops once a positive value would pass it, so the user sees the keystroke do nothing; a value over it that got in some other way is wiped when the field loses focus, or refused at submit if it never went through the box. Setting it to 0 or below also blocks the plus key. On a slider it is the right-hand end of the track and the label under that end. **On a `range` slider the field holds an object, so neither bound is checked at submit at all** — the track enforces them and nothing else does. |
| `fields[].minimum` | number |  |  | The lowest value allowed, and the bound is INCLUSIVE — a value exactly equal to it passes. Omitted on a number or whole-number field means no lower bound; omitted on a slider means 0, which is written in for you when the field is created. On a number or whole-number field it does more than validate: set it to 0 or anything above and the minus key stops working entirely, so the field can never hold a negative. A value below it is not corrected to the minimum — it is WIPED when the user leaves the field, with nothing said, so the box just goes empty. A value that never passed through the box (a `default`, a binding, a `setValue`) is not wiped; it is refused at submit with a message instead. On a slider it is simply the left-hand end of the track, and the label under that end, and the slider cannot produce a value below it. |
| `fields[].numberAddOns` | object |  |  | Two independent formatting add-ons in one bag: `{ "autoFormat": { "formatType": "…" }, "decimal": { "decimalPlaces": 2, "padDecimalPlaces": false } }`. Each is a row of its own below. Omitted leaves a plain number box that accepts any number of decimals and formats nothing. **They are alternatives, not companions**: a `formatType` swaps the whole input for a masked one that ignores the `decimal` block AND ignores `minimum` and `maximum`, so pick one side. Do NOT file the field's help, description or tooltip text in here — write them at `help`, `description` and `tooltip` instead. |
| `fields[].numberAddOns.autoFormat` | object |  |  | `{ "formatType": "…" }` — a typing mask. `formatType` is the only key it has, and an `autoFormat` object without it does nothing at all. |
| `fields[].numberAddOns.autoFormat.formatType` | text |  |  | A typing mask, written as a TEMPLATE rather than chosen from a list — there is no fixed set of format names. Every letter and digit in the template is one slot the user fills with a digit; everything else is a separator drawn for them as they type. `"xxxx xxxx xxxx xxxx"` is a card number, `"dd-mm-yyyy"` a date, `"xxx-xxx-xxxx"` a phone number — `dd-mm-yyyy` and `xx-xx-xxxx` behave identically. **The separators are never part of the value**: what submits is the digits alone, read as one whole number, so `4111 1111 1111 1111` stores `4111111111111111`. That also means a masked field can never submit a decimal — a `.` in the template is just another separator. Past about sixteen digits the number loses its last digits to floating-point rounding, so a long card or account number belongs in a text field, not here. With no `placeholder` of its own the field shows this template as its hint. Setting it also switches OFF the decimal add-on and the `minimum`/`maximum` bounds. |
| `fields[].numberAddOns.decimal` | object |  |  | `{ "decimalPlaces": 2, "padDecimalPlaces": false }`. `decimalPlaces` is what switches it on: leave that key out and nothing here applies, however the rest of the object reads. |
| `fields[].numberAddOns.decimal.decimalPlaces` | number |  |  | How many digits are allowed after the decimal point. It caps typing — the keystroke that would add one too many simply does nothing — and, when the user leaves the field, it ROUNDS the value to that many places and stores the rounded number. So this changes the SUBMITTED value, not just the display. The panel offers 1 to 10; `0` also works and blocks the decimal point entirely. Omitting this key switches the whole decimal add-on off even when `padDecimalPlaces` is set, so a number written with no decimal places at all is `0`, never an absent key. |
| `fields[].numberAddOns.decimal.padDecimalPlaces` | boolean |  |  | Whether the box shows trailing zeros up to `decimalPlaces`, so `1.5` reads as `1.50`. Display only: the number that submits is the same either way, because trailing zeros are not part of a number. Omitted means no padding. It does nothing unless `decimalPlaces` is also set. |
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
A plain number that is always whole, under the field's `key`:
`{{ b_<formId>['data']['quantity'] }}`. What the whole data object holds is `blocks/form.md`.

```json
{ "quantity": 3 }
```

There is no separate "integer" value in the data — it is an ordinary number, the same shape a
NUMBER field, a single-handle slider, a rating and an `epoch` DATE all store. The difference is
enforcement, not shape: the box cannot produce a fraction, and the form refuses to submit one
however it arrived.

An untouched field with no `default` contributes NOTHING: the key is absent from the form data
entirely. Emptying a box that had a number in it goes back to absent as well, so test the value
rather than the key's presence.

With an `autoFormat` mask the separators are never part of the value — the digits alone are
stored as one whole number.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Typing `1.5` leaves `15`.** The decimal point is swallowed rather than refused, so
the two digits run together and the field ends up ten times what the user meant, with nothing on
screen to explain it. If fractions are legal here, this is the wrong type — use a NUMBER field.

**A pasted decimal is dropped whole.** Pasting `1.5` leaves the box exactly as it was — not
`1`, not `15`, nothing — and nothing says the paste was refused. The same goes for any pasted
text the box cannot read as a whole number.

**A fraction from a `default` or a binding is displayed and then blocks the form.** Nothing
filters a value on its way in, so the box shows `1.5` quite happily and the form refuses to
submit until somebody edits that field. Pre-fill with whole numbers, and round in the binding if
the source can produce a fraction.

**The formatting add-ons work here even though no panel offers them.** `numberAddOns` reaches
this type as well as the NUMBER type, so a whole-number field can carry a typing mask. What it
cannot carry is a useful `decimal` add-on: the box already refuses fractions, so all the decimal
half can do is pad the display with zeros.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `fields[].blockClipboard` — Reading this as "the value cannot be pasted in at all". It blocks the user's clipboard, not the field — anything the page writes into the field still arrives.
- `fields[].maximum` — Expecting an out-of-range value to be pulled back to the limit. On a number or whole-number field it is thrown away instead: the user tabs out and the box is empty, with no message explaining why.
- `fields[].numberAddOns.autoFormat.formatType` — Reaching for a named format like `currency` or `phone`. There are no names — anything that is not a template of slots and separators is treated as one anyway, and its letters become digit slots.
- `fields[].numberAddOns.decimal.decimalPlaces` — Writing `{ "decimal": { "padDecimalPlaces": true } }` and expecting two decimal places. With no `decimalPlaces` the add-on never runs, and nothing reports it.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
- `blocks/form/fields/number.md`
<!-- /gen -->
