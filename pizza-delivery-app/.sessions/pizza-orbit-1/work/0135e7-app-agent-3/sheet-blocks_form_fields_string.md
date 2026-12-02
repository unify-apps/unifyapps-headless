
---
title: 'STRING field — the one-line text box, its character cap and its as-you-type recasing'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/string.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# STRING field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a form's `fields` list, with `type` set to `STRING`. It draws a
single-line text box, and it is the type a field gets when nothing else fits.

A complete entry, with the keys every field shares alongside the ones only this type reads:

```json
{
  "type": "STRING",
  "key": "fullName",
  "label": "Full name",
  "placeholder": "Ada Lovelace",
  "required": true,
  "width": "50%",
  "maxCharacters": 60,
  "textTransform": "capitalize",
  "textFieldAddOns": { "prefixIcon": { "name": "Mail01" } },
  "blockClipboard": false
}
```

`type`, `key`, `label`, `required`, `placeholder`, `default`, `width`, `help`,
`description`, `tooltip`, `disabled`, `readOnly`, `visibility` and `validationRules`
are the shared wrapper and are documented in `blocks/form/fields/common.md`, which also says where this
list lives on the form. The four below it are this type's own.

This field draws its placeholder, so `placeholder` is worth setting.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/string.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].blockClipboard` | any |  |  | Stops copy, cut and paste inside this field, so the value has to be typed by hand. A new password or code field starts with this ON; a new text, number or whole-number field starts with it OFF — so leaving the key out is not the same choice across the types that offer it. Only `true` and the exact string `"true"` switch it on; every other string reads as off and nothing says so. The string form is there so a `{{ }}` binding can drive it — make sure the expression resolves to a boolean or to the word `true`. It only closes the keyboard-and-menu route: a value put in by `default`, by a binding or by a `setValue` still lands in the field. |
| `fields[].inputMode` | text |  |  | Which on-screen keyboard a phone opens for this field. The picker offers three: `numeric` for a digits pad, `text` for the full keyboard, and `none` for no keyboard at all. Omitted means `text`. `none` keeps the field focusable — tapping it still fires its focus events — but the phone opens no keyboard and the caret is hidden, which is how a field acts as a tap trigger for a picker or bottom sheet wired to focus; the user cannot type into it, so its value has to arrive from `default`, a binding or a `setValue`. Mobile apps only — on a web app the key is stored and never reaches the input, so setting it there changes nothing at all. |
| `fields[].maxCharacters` | number |  |  | Caps the field at this many characters. The box simply stops accepting more — the user cannot type or paste past it — and there is no counter, so nothing on screen says why typing stopped. It is also re-checked at submit, which is the only way it can ever fail: a longer value that arrived from `default`, from a binding or from a `setValue` never passed through the box, and that one is refused with a message naming the limit. Omitted means no cap. It counts characters, not words, and a value exactly at the limit passes. |
| `fields[].textFieldAddOns` | object |  |  | Puts a plain icon inside the box, at the start, the end, or both: `{ "prefixIcon": { "name": "<icon id>" }, "suffixIcon": { "name": "<icon id>" } }`. Resolve each id with `get_icon_options` and write its `id` back verbatim — an id nothing matches draws no icon, leaves the box looking untouched, and reports nothing. Omitted leaves both ends empty. Naming either icon also switches the field OFF its start/end block slots and onto these plain icons, so a text field that was meant to hold a block beside the input should not carry this key at all. |
| `fields[].textTransform` | enum-closed: none, uppercase, lowercase, capitalize |  |  | Recases what the user types, on every keystroke, before the value is stored — so the box shows the transformed text as it is typed and the transformed text is what submits. `none`, `uppercase`, `lowercase`, `capitalize`. `none` is the default and leaves the value alone. `uppercase` and `lowercase` recase the whole value. `capitalize` upper-cases the first letter of every word and leaves the rest of each word EXACTLY as typed, so `hELLO wORLD` becomes `HELLO WORLD`, not `Hello World`. This is not display styling: the stored value really changes. It is also re-checked at submit, so a value put in by `default` or by a binding in a shape the transform would change is REFUSED with a message rather than quietly fixed — pre-fill with a value already in the right case. A name outside the four transforms nothing and reports nothing. |
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
A plain string, under the field's `key` in the form's data —
`{{ b_<formId>['data']['fullName'] }}`. What the whole data object holds is `blocks/form.md`.

```json
{ "fullName": "Ada Lovelace" }
```

An untouched field contributes NOTHING: the key is absent from the form data entirely, not
present and empty. Clearing a box that had text in it goes back to absent as well — it does not
leave `""` behind — so a consumer testing for the key's presence never sees the empty state.
Test the value.

With `textTransform` set, the value stored is the TRANSFORMED one. There is no second copy of
what the user actually typed, so a binding on this field reads `ADA LOVELACE` and not
`ada lovelace`.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**`maxCharacters` stops the typing, with no counter.** The box just refuses the next
character and nothing on screen explains why. If the user needs to see how much room is left,
this is not the type for it — a text-area field draws a live counter for the same key.

**A `default` is not filtered by `maxCharacters` or `textTransform`.** Both are re-checked
at submit precisely because a pre-filled value never passed through the box, so a default that is
too long, or in the wrong case, blocks the form with a validation error the user cannot fix by
retyping. Pre-fill with a value that already satisfies both.

**Naming a start or end icon takes the field's start and end block slots away.** The two are the
same real estate: a plain icon or a block, never both. Leave `textFieldAddOns` off entirely if
something other than an icon belongs beside the input.

**An icon id nothing matches draws nothing and reports nothing.** Resolve every icon with
`get_icon_options` and write the `id` it gives back verbatim — and search for the OBJECT the
glyph shows rather than the action, so a bin is found by "trash" and never by "delete".
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `fields[].blockClipboard` — Reading this as "the value cannot be pasted in at all". It blocks the user's clipboard, not the field — anything the page writes into the field still arrives.
- `fields[].textTransform` — Using this to make a field look upper-case while keeping what the user typed. There is no display-only version — the transformed text is the value, and every binding reading this field reads it transformed.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
<!-- /gen -->
