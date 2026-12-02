
---
title: 'PHONE_NUMBER field — the phone box, its country picker and what it submits'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/phone-number.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# PHONE_NUMBER field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a Form block's `fields` list, with `type` set to `PHONE_NUMBER`. It
draws a text box with a country picker attached to its left.

A complete field, with the keys every field shares alongside the one object only this type reads:

```json
{
  "type": "PHONE_NUMBER",
  "key": "mobile",
  "label": "Mobile number",
  "required": true,
  "placeholder": "9822419876",
  "default": { "countryCode": "US", "dialCode": "1", "phoneNumber": "" },
  "countryCode": {
    "showCountryCode": true,
    "showCountryFlag": true,
    "flagStyle": "emoji",
    "isConfigurable": true
  }
}
```

`type`, `key`, `label`, `required`, `placeholder`, `default`, `width`, `help`,
`description`, `tooltip`, `disabled`, `readOnly`, `visibility` and `validationRules` are
the shared wrapper and are documented in `blocks/form/fields/common.md`. `countryCode` and its four members
are the whole of this type's own surface.

This field draws its placeholder, so `placeholder` is worth setting — put an example number in
it, without the country code, since the picker already shows that.

**`countryCode` is a name used for two different things.** As a key you write, it is how the
picker is DRAWN. As a key in the value the field submits, it is the country the user's answer was
recorded under. Setting the first does not pre-select a country; only a `default` does that.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/phone-number.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].countryCode` | object |  |  | How the country picker beside the box looks and behaves: `{ "showCountryCode": true, "showCountryFlag": true, "flagStyle": "emoji", "isConfigurable": true }`. Its four members are rows of their own below. **It is display only — it does not choose a country, and it does not stop one being recorded.** Omitting it leaves the picker shown, configurable, with an emoji flag. Writing a partial object REPLACES the whole thing rather than merging, so `{ "showCountryFlag": false }` also discards whatever the other three were set to; write every member you care about, every time. |
| `fields[].countryCode.flagStyle` | enum-closed: image, emoji |  |  | Which kind of flag is drawn. `image`, `emoji` — `emoji` uses the character the device's own font provides, `image` uses a bundled picture. Omitted means `emoji`. Anything the platform does not recognise quietly draws the image flag instead of reporting a problem. Read only while both `showCountryCode` and `showCountryFlag` are on. |
| `fields[].countryCode.isConfigurable` | boolean |  |  | Whether the user may change the country. Omitted means they may. Turning it off leaves the dial code and flag visible but frozen, so the field reads as a fixed-country phone box; pair it with a `default` naming the country you want, because otherwise it freezes on India. A field that is read-only is frozen here too, whatever this says. |
| `fields[].countryCode.showCountryCode` | boolean |  |  | Whether the country picker is drawn to the left of the box. Omitted means shown. **Turning it off hides the control, not the data** — the value still carries a `countryCode` and a `dialCode`, and with nothing to pick from they stay on India (`"IN"` / `"91"`) forever. So hide it only for a form that genuinely serves one country, and pre-set that country with a `default`. Turning it off also takes `showCountryFlag`, `flagStyle` and `isConfigurable` out of the panel, since there is no picker for them to describe. |
| `fields[].countryCode.showCountryFlag` | boolean |  |  | Whether a flag is drawn beside the dial code in the picker. Omitted means shown. It changes nothing about the value. Read only while `showCountryCode` is on; with the picker hidden there is nowhere to draw it. |
| `fields[].default` | object |  |  | The value the field starts with, written as the SAME OBJECT the field submits: `{ "countryCode": "IN", "dialCode": "91", "phoneNumber": "9822419876" }`. `countryCode` is the two-letter country, `dialCode` is that country's dialling prefix WITHOUT a plus, and `phoneNumber` is the national number, digits only. **A plain string does not work here** — the field reads the three parts by name, so `"+919822419876"` leaves the box empty and the picker on India, with nothing reported. This is also the only way to start the field on a country other than India. Resolve the pair with `get_country_code_options`, which returns a country's `code`, its `dialCode` and its `maxLength` together — nothing anywhere checks that the two agree, so a mismatched pair is stored, rendered and submitted without a word. A `{{ }}` binding is read here and re-read whenever it resolves to something new, so bind the whole object rather than the number alone. |
| `fields[].required` | boolean |  |  | Whether the form refuses to submit while no number has been entered. On this type it checks the NUMBER, not the object — which is what you want, because the object turns up as soon as the user touches the picker even with the box still empty. Omitted counts as FALSE. It says nothing about the number being valid or complete: for a length check add a `validationRules` entry with `MIN_LENGTH` or `MAX_LENGTH`, and note that the comparison strips the country code first, so the rule counts the national number alone. Read the operator names back from `get_form_field_validation_options`. |
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
An OBJECT of three strings, never a phone-number string, under the field's
`key` in the form's data — `{{ b_<formId>['data']['mobile'] }}`. What the whole data object
holds is `blocks/form.md`.

```json
{
  "mobile": {
    "countryCode": "IN",
    "dialCode": "91",
    "phoneNumber": "9822419876"
  }
}
```

- `countryCode` — the country's two-letter code, `"IN"`, `"US"`, `"GB"`.
- `dialCode` — that country's dialling prefix, **with no leading plus**, and not always a plain
  number: some are hyphenated, like `"1-264"` for Anguilla.
- `phoneNumber` — the national number, digits only. No spaces, no brackets, no dial code.

So a full international number has to be assembled by whatever consumes it —
`+{{ … ['dialCode'] }}{{ … ['phoneNumber'] }}` — and read one part at a time, never as
`{{ b_form['data']['mobile'] }}` on its own, which resolves to an object.

**A country is stamped on the value even when the picker is hidden, and even when the box is
empty.** As soon as the user touches the field, `countryCode` and `dialCode` are written from
whichever country is selected, and with no `default` that is India. So an untouched field is
absent from the form data entirely, but a touched-then-cleared one is present as
`{ "countryCode": "IN", "dialCode": "91" }` with no `phoneNumber` at all — which is why
`required` on this type checks the number rather than the object.

Typing is filtered as it happens: only digits go in, and only as many as the selected country
allows. A keystroke past that limit silently restores what was there, with nothing on screen to
explain it.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A `default` written as a string does nothing.** The field reads `countryCode`,
`dialCode` and `phoneNumber` by name, so `"+919822419876"` leaves the box empty and the picker
on India. Write the whole object, and bind the whole object when pre-filling from a record.

**Turning `showCountryCode` off hides the control, not the data.** The value still carries a
country and a dial code, and with no picker they stay on India for every user. If the form really
serves one country, hide the picker AND pre-set that country with a `default` — otherwise every
submission claims `+91`.

**Writing a partial `countryCode` object discards the rest of it.** It replaces the stored object
rather than merging into it, so `{ "showCountryFlag": false }` also throws away whatever
`showCountryCode`, `flagStyle` and `isConfigurable` were set to. Write every member you care
about, every time.

**`isConfigurable: false` freezes the picker on whatever country is selected.** With no
`default` naming one, that is India. Pair the two or the field is a fixed Indian phone box.

**A misspelled `flagStyle` picks the other style rather than failing.** The platform tests for
`emoji` and treats everything else as `image`, so a typo silently changes how the field looks
and nothing reports it. The two legal values are `emoji` and `image`; omitted means `emoji`.

**Length rules count the national number alone.** A `validationRules` entry using `MIN_LENGTH`
or `MAX_LENGTH` is compared against the number with the country code already stripped, so
`MIN_LENGTH` of 10 means ten digits after the dial code. Read the operator names back from
`get_form_field_validation_options`, and remember the condition describes the VALID state — the
message shows when it resolves FALSE.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `fields[].countryCode` — Confusing it with the value's own `countryCode`. Two different things share the name: this one is how the picker is drawn, and the other is the two-letter country the user's answer is stored under. Setting this does not pre-select a country — a `default` does.
- `fields[].countryCode.showCountryCode` — Hiding the country code to collect a plain national number. The submitted value is still an object, and it still claims a country — India, unless a `default` says otherwise — so a downstream system reading `dialCode` gets `91` for every user.
- `fields[].default` — Pre-filling with a phone number as a string. Every part of the value is read by name, so a string fills nothing and the field looks untouched.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
<!-- /gen -->
