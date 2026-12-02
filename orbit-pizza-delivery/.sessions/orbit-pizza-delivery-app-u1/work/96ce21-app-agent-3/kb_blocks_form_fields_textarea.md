
---
title: 'TEXTAREA field — the multi-line text box, and how tall it grows'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/textarea.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# TEXTAREA field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a form's `fields` list, with `type` set to `TEXTAREA`. It draws a
multi-line box that grows as the user types.

A complete entry, with the keys every field shares alongside the ones only this type reads:

```json
{
  "type": "TEXTAREA",
  "key": "notes",
  "label": "Notes",
  "placeholder": "Anything the team should know",
  "width": "100%",
  "maxCharacters": 500,
  "minRows": 3,
  "maxRows": 8
}
```

The shared wrapper keys are documented in `blocks/form/fields/common.md`; `maxCharacters`, `minRows`
and `maxRows` are this type's own.

This field draws its placeholder, so `placeholder` is worth setting.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/textarea.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].maxCharacters` | number |  |  | Shows a live remaining-characters counter in the bottom corner of the box, and refuses the value at submit once it is over. It does NOT stop the typing: the user keeps typing, watches the counter go past zero, and only finds out when they try to submit. Omitted means no cap and no counter. This is the opposite of what the same key does on a single-line text field, where typing simply stops at the cap and no counter is ever drawn — do not carry an expectation across from one to the other. |
| `fields[].maxRows` | number |  |  | How tall the box may grow before it starts scrolling, counted in rows of text. Omitted means 5. Same parsing as `minRows`: a whole number or a string holding one, anything else silently ignored. It is a display limit only — it caps the height of the box, never the amount of text, so a user can still put far more in than the box can show. |
| `fields[].minRows` | number |  |  | How tall the box is when it opens, counted in rows of text. Omitted means 2. A whole number, or a string holding one, both work; anything else — `"3.5"`, `"three"`, an empty string — is dropped and the box falls back to 2 with nothing reported. |
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
A plain string, under the field's `key` in the form's data —
`{{ b_<formId>['data']['notes'] }}`. Line breaks are stored as newline characters in that
string; nothing turns them into markup. What the whole data object holds is `blocks/form.md`.

```json
{ "notes": "Called the customer.\nThey want a callback on Friday." }
```

An untouched field contributes NOTHING: the key is absent from the form data entirely, not
present and empty.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**`maxCharacters` here is a counter and a submit check, not a typing limit.** The user
can keep typing past it — the counter simply runs into the negative — and the form only refuses
the value when they try to submit. The identical key on a single-line text field does the
opposite and stops the typing outright. Carrying an expectation from one to the other is the
mistake this type invites.

**A user who is over the limit sees no error until they submit.** If the cap has to be obvious
while typing, say so in `help` as well; the counter alone reads as information, not a rule.

**`minRows` and `maxRows` are height, not length.** They control how much of the text is
visible before the box scrolls. Neither one limits what can be typed, and neither one is what
`maxCharacters` measures.

**A row count that is not a whole number is dropped in silence.** `"3.5"`, `"three"` and an
empty string all leave the box at its default height with nothing reported. Write whole numbers.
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
