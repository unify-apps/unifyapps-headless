
---
title: 'EMAIL field — the text box that checks for an address, and what it accepts'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/email.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# EMAIL field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a form's `fields` list, with `type` set to `EMAIL`. It draws a
single-line box marked up as an email box.

This type adds NO knobs of its own — everything it takes is the shared wrapper, documented in
`blocks/form/fields/common.md`:

```json
{
  "type": "EMAIL",
  "key": "workEmail",
  "label": "Work email",
  "placeholder": "name@company.com",
  "required": true,
  "width": "50%"
}
```

What choosing `EMAIL` over `STRING` buys is three things the field pins for you and does not
let you change: a phone opens its email keyboard instead of the plain one, the browser offers
saved email addresses, and the first letter is not auto-capitalised. That is the whole of it.

This field draws its placeholder, so `placeholder` is worth setting.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/email.ts -->
— none
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
A plain string — exactly what the user typed — under the field's `key` in
the form's data, `{{ b_<formId>['data']['workEmail'] }}`. What the whole data object holds is
`blocks/form.md`.

```json
{ "workEmail": "ada@example.com" }
```

An untouched field contributes NOTHING: the key is absent from the form data entirely, not
present and empty.

**The stored field is an ordinary string with no address format on it.** The type's own checks
are the same ones a plain text field gets — is it filled in, is it the right JSON type — and an
address check is not among them. So `not-an-email` is a value this field is happy to hold.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Do not assume the address is validated because the type is called EMAIL.** If a
badly-shaped address has to be refused, add a `validationRules` entry saying so, and remember
those read the other way round from a visibility condition: the condition describes the VALID
state, and the message shows when it comes out FALSE.

**Icons work differently here than on a text field.** The `textFieldAddOns` knob a single-line
text field takes is a text-field knob: on an email field it is stored, reaches nothing, and no
icon appears. An email field's start and end space is served by its slots instead.

**Nothing here caps the length either.** There is no `maxCharacters` on this type — that knob
belongs to the single-line text and text-area types. If an address has to fit a limit, that is a
`validationRules` entry too.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
— none
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
<!-- /gen -->
