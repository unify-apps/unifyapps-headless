
---
title: 'Common field wrapper — one field of a form, and the keys every type carries'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/wrapper.ts
partOf: Form
defines: ai-editing/condition-objects.md
---

# Common field wrapper

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**A field is written as one flat object, and the platform turns it into three.**

You pass a list of these to `create_block` as `fields`, or to `set_form_fields`.
`update_form_fields` takes the same knobs as `edits`, each one flat beside the
`key` of the field it changes. What actually gets stored is a JSON
Schema property, a parallel layout entry and a slot in the layout's order list —
three coordinated writes the verbs make for you. **You never write those three.**
Writing them by hand is how a field ends up storing its value while rendering with
no label and no position, because two of the three were missed.

The smallest complete field is two keys:

```json
{ "type": "STRING", "label": "Full name" }
```

Everything else is optional. A fuller one:

```json
{
  "type": "SINGLE_SELECT_DROPDOWN",
  "key": "status",
  "label": "Status",
  "required": true,
  "placeholder": "Pick one",
  "width": "50%",
  "help": "Only open tickets can be reassigned",
  "options": [
    { "value": "open", "label": "Open" },
    { "value": "closed", "label": "Closed" }
  ]
}
```

**This page is the shared half only: the keys every field carries whatever its
type.** The knobs a type adds on top, its full stored example, what its value looks
like once submitted, and the traps that are its own live on that type's own page,
listed under **Choosing a field type** below. Write a field by taking the wrapper
keys from here and everything else from there.

**Array order is render order**, unlike some other collections on this platform —
the fields appear in the order you list them, and reordering the list is how you
reorder the form.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/wrapper.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `fields[].default` | any |  |  | The value the field starts with. It matches the field's VALUE, not its label, so on an options-based type write the option's `value`. A `{{ }}` binding is read here and re-read whenever it resolves to something new, so a default bound to a record is how an edit form is pre-filled. Omitted leaves the field empty, which is not the same as empty string — an untouched field is absent from the form data entirely. |
| `fields[].description` | any |  |  | Explanatory text for the field, shown above the input. A plain string is the whole of it; the object form carries the same text under `content` plus the display variant. |
| `fields[].disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when this field is greyed out. Greys the field out and stops it being edited; it stays on screen and its value still submits. Takes a bare `true`/`false` or a condition object. **Direction: TRUE disables** — write the condition for when the field should be UNUSABLE, not for when it should work. Omitted means enabled. Disabling the whole form overrides this on every field. |
| `fields[].fields` | list |  |  | Child fields, and only `OBJECT` and `ARRAY` take them — any other type carrying `fields` is refused by name. An `OBJECT` nests its children under itself; an `ARRAY` nests them under each item, and only while the array holds objects (giving it an `array_type` of anything else makes it a list of scalars and refuses the children). Nests to any depth, and every child key still has to be unique across the whole form. |
| `fields[].help` | text |  |  | Small text under the input, always visible. |
| `fields[].key` | text |  |  | The name this field is stored and read under: `{{ b_<formId>['data']['<key>'] }}`. Omit it and one is minted — `field1`, `field2`, the first number not already taken. It has to be unique across the WHOLE form, not just its own level: the verbs mint and match keys against one flat set for the whole form, so a repeat at any depth is refused rather than merged. **Uniqueness is not the same as reachability.** A top-level field is read by its bare key, but a field nested inside an `OBJECT` or an `ARRAY` is read through its parent — `['address']['city']`, or `['lines'][0]['sku']` — so a unique key does NOT mean a one-segment binding. Those two sheets carry the exact paths. On an EXISTING field this `key` only names which field to edit; to change what it is stored under, an `update_form_fields` edit carries `newKey` (or is a remove and an add, which loses every setting the add does not restate). Keep it to letters, numbers, `-` and `_`. Nothing refuses another character, but `resetField`, `resetFields` and `setFieldValue` resolve a field by treating its path the way a dotted lookup does — so a `.` inside a key reads as nesting and those methods stop finding the field, while the field itself still renders and still submits. |
| `fields[].label` | text |  | yes | the text above the input; a field with none is refused. What the user reads above the input. Required — an absent or empty `label` is refused before anything is written, so a batch with one unlabelled field applies none of it. It is display text only: it is NOT how the field is addressed, and two fields may share one label without colliding. |
| `fields[].options` | list |  |  | Each entry is `{ "value": …, "label": "…" }`. `value` is what lands in the form data, `label` is what the user reads. A bare string is also accepted, and the two halves it produces are NOT the same string: the string is kept as the `label`, and the value becomes that string camel-cased, so `"Churn risk"` reads as "Churn risk" and lands in the form data as `churnRisk`. Write the pair whenever the value matters — an id, a status code, anything a data source or a condition is matched against — and keep bare strings for lists where only the label is ever read. Optional on an entry: `icon` (resolve with `get_icon_options`), `color`, `caption`, and the badge trio `showBadge` / `badgeValue` / `badgeColor`. `value`/`label` is the contract these verbs take; write that pair. Passing `options` here is what makes the list STATIC — the verbs set `optionsType: "STATIC"` for you the moment the key is present, so a field meant to read its list from a data source must NOT carry it. For that branch set `optionsType: "LOOKUP"` and `foreignKeyReference` instead, and leave `options` out entirely; writing both stores a static list that wins and a lookup that is never run, with nothing reported. |
| `fields[].placeholder` | text |  |  | The grey hint inside an empty input. Several types draw no placeholder at all — their own sheets say so — and on those the value is stored and never seen. |
| `fields[].readOnly` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when this field can be read but not changed. Shows the value and refuses edits. Unlike `disabled` it is not greyed out. Same two forms and the same direction: TRUE makes it read-only. Omitted means editable. |
| `fields[].required` | boolean |  |  | Whether the form refuses to submit while this field is empty. Omitted counts as FALSE — the field is optional. It is stored one level up, in the parent schema's `required` list rather than on the field, and the verbs keep that list in step for you. **Direction: `true` means the user MUST fill it.**. |
| `fields[].tooltip` | text |  |  | Text behind an info icon beside the label, shown on hover. |
| `fields[].type` | any |  | yes | which widget the field draws; nothing else selects it. The field type, UPPER_SNAKE. The form's own picker offers 26: `STRING`, `TEXTAREA`, `NUMBER`, `INTEGER`, `DATE`, `TIME`, `DATE_TIME`, `SINGLE_SELECT_DROPDOWN`, `MULTI_SELECT_DROPDOWN`, `BOOLEAN`, `SWITCH`, `EMAIL`, `PASSWORD`, `SLIDER`, `OTP`, `PHONE_NUMBER`, `CURRENCY_INPUT`, `RICH_TEXT`, `RADIO`, `RATING`, `CHECKBOX`, `CODE_EDITOR`, `FILE_UPLOADER`, `KEY_VALUE_PAIR`, `JSON_SCHEMA` — plus `SLOT`, which puts an arbitrary block where a field would go. Two more are containers reached by adding a SECTION rather than a field: `OBJECT` and `ARRAY`. A type outside that set is REFUSED by name, so a wrong one costs a message rather than a broken form. |
| `fields[].validationRules` | list |  |  | Shape defined in `ai-editing/condition-objects.md` — the extra checks beyond `required` and the type. Extra checks on top of the type's own. Each entry is `{ "id": "…", "conditions": { "type": "filter", "payload": <condition> }, "errorMessage": "…" }`. **Direction: the condition describes the VALID state, so the message appears when it evaluates FALSE** — the opposite cut from `visibility`. Write the condition that should HOLD for a good value. Omitted means the field is checked only against `required` and its own type. The operator menu is PER FIELD TYPE and is not the one a block visibility condition offers — a DATE offers `DATE_IS_BEFORE`, a STRING offers `MIN_LENGTH`, and neither offers the other's. Resolve them with `get_form_field_validation_options`, asking for every field type you are about to write a rule on in one call, and write each `operator` back verbatim: an operator borrowed from another surface is not refused and does not degrade — the filter parser throws on a name it does not know and the WHOLE condition tree reads false, so one wrong operator silently switches off every rule on that field. |
| `fields[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the field's own show/hide condition. SHOWS the field when it resolves true and removes it when false — it is not a disable. **Direction: TRUE shows**, which is the opposite cut from `validationRules` below, so the two are easy to write backwards against each other. Omitted means visible. A hidden field is dropped from what the form submits, so a required field hidden by a condition does not block submission. |
| `fields[].width` | any |  |  | How much of the row the field takes, as a CSS width string: `"100%"`, `"50%"`, `"320px"`. Omitted means full width. Two fields at `"50%"` sit side by side. The object form `{ "custom": "50%" }` is accepted too and means the same thing. |
<!-- /gen -->

## Choosing a field type

<!-- gen:authored-choosing-a-field-type source=knowledge.prose.ts -->
The request arrives in the builder's words and has to leave in the
stored id, and the two disagree more often than they agree. The middle two columns are
the whole reason this table exists.

| Ask sounds like | `type` | Builder calls it | Its own page |
|---|---|---|---|
| a one-line text box | `STRING` | Text | `blocks/form/fields/string.md` |
| a multi-line text box | `TEXTAREA` | Text Area | `blocks/form/fields/textarea.md` |
| a number box that accepts decimals | `NUMBER` | Number | `blocks/form/fields/number.md` |
| a number box for whole numbers | `INTEGER` | Integer | `blocks/form/fields/integer.md` |
| a date picker | `DATE` | Date | `blocks/form/fields/date.md` |
| a time picker | `TIME` | Time | `blocks/form/fields/time.md` |
| a date and time picker | `DATE_TIME` | Date Time | `blocks/form/fields/date-time.md` |
| a dropdown where one option is picked | `SINGLE_SELECT_DROPDOWN` | Single Select Dropdown | `blocks/form/fields/single-select-dropdown.md` |
| a dropdown where several options are picked | `MULTI_SELECT_DROPDOWN` | Multi Select Dropdown | `blocks/form/fields/multi-select-dropdown.md` |
| ONE checkbox, on or off | `BOOLEAN` | Checkbox | `blocks/form/fields/boolean.md` |
| one toggle, on or off | `SWITCH` | Switch | `blocks/form/fields/switch.md` |
| a text box that checks for an address | `EMAIL` | Email | `blocks/form/fields/email.md` |
| a text box that hides what is typed | `PASSWORD` | Password | `blocks/form/fields/password.md` |
| a slider between two numbers | `SLIDER` | Slider | `blocks/form/fields/slider.md` |
| a row of single-character boxes for a code | `OTP` | Pin Input | `blocks/form/fields/otp.md` |
| a phone box with a country picker | `PHONE_NUMBER` | Phone Number | `blocks/form/fields/phone-number.md` |
| a money box with a currency | `CURRENCY_INPUT` | Currency Input | `blocks/form/fields/currency-input.md` |
| a formatted-text editor | `RICH_TEXT` | Rich Text | `blocks/form/fields/rich-text.md` |
| radio buttons where one option is picked | `RADIO` | Radio Group | `blocks/form/fields/radio.md` |
| a row of stars | `RATING` | Rating | `blocks/form/fields/rating.md` |
| SEVERAL checkboxes where any number are picked | `CHECKBOX` | Checkbox Group | `blocks/form/fields/checkbox.md` |
| a code editor | `CODE_EDITOR` | Code Editor | `blocks/form/fields/code-editor.md` |
| a file picker and drop area | `FILE_UPLOADER` | File | `blocks/form/fields/file-uploader.md` |
| rows of name-and-value the user adds | `KEY_VALUE_PAIR` | Key Value Pair | `blocks/form/fields/key-value-pair.md` |
| a builder where the user defines fields of their own | `JSON_SCHEMA` | JSON Schema | `blocks/form/fields/json-schema.md` |
| a group holding other fields | `OBJECT` | Section | `blocks/form/fields/object.md` |
| a group the user can add more copies of | `ARRAY` | Repeating section | `blocks/form/fields/array.md` |
| any block you like, in a field position | `SLOT` | Slot | `blocks/form/fields/slot.md` |

Three of these are not in the field picker. `OBJECT` and `ARRAY` are SECTIONS —
they hold other fields, and they are the only two types that take a `fields` list.
`SLOT` is not really a field at all: it is a hole you put any block into, in a
field's position.

**The two checkbox types are the trap in this table.** "Add a checkbox" — one box,
ticked or not — is `BOOLEAN`, which the builder confusingly labels "Checkbox".
"Let them tick several of these" is `CHECKBOX`, labelled "Checkbox Group". Reading
the builder's label back as the stored id gets this exactly backwards.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**`label` is required and `key` is not, and that surprises people the wrong
way round.** A field with no `label` is refused outright, and because the verbs refuse
the whole batch before writing anything, one unlabelled field in a list of twelve means
none of the twelve are written. A field with no `key` is fine — one is minted.

**Minted keys are positional, so a `replace` re-mints them.** With no `key` of your
own the fields become `field1`, `field2`, `field3` in the order you listed them.
Call `set_form_fields` again with the same fields in a different order and the same
names land on different fields — every binding that named `field2` now reads something
else, and nothing reports it. Give fields explicit keys the moment anything binds to
them.

**`mode: "replace"` means EXACTLY these fields.** A field that was on the form and
is not in your list is deleted, along with anything bound to it. Read the form with
`list_form_fields` before replacing it.

**Validation and visibility read their conditions in opposite directions.**
`visibility` shows the field when its condition is TRUE. A `validationRules` entry
describes the VALID state, so its message appears when its condition is FALSE. Same
shape, adjacent keys, opposite meaning — and writing either one the other way round
passes every check and fails silently in both directions.

The rule people most often get inside out is "optional, but when it IS filled it has
to look like this". Written as the valid state it reads as *empty OR matching*, which
is why it needs the OR:

```json
{
  "id": "f_vRules_firstName",
  "errorMessage": "2–50 letters only",
  "conditions": { "type": "filter", "payload": { "operator": "OR", "filters": [
    { "property": "{{ b_<formId>['data']['firstName'] }}", "filter": { "operator": "MISSING" } },
    { "property": "{{ b_<formId>['data']['firstName'] }}", "filter": { "operator": "REGEX", "value": "^[A-Za-z ]{2,50}$" } }
  ] } }
}
```

Drop the `MISSING` branch and the field becomes required in practice, because an
empty value fails the pattern — while `required` still says it is optional, and
nothing points at the contradiction. Required-ness itself is the `required` key,
never a validation rule.

**A knob its type does not take is refused.** In `create_block`'s `fields`, in
`set_form_fields` and in an `update_form_fields` edit, a key that is neither a shared
key nor one of the type's own knobs is refused before anything is written, and the
refusal lists the knobs that type does take. So a misspelled knob, a knob borrowed from
another type's page, or knobs wrapped in an object like `set` cost a message, not a
field that silently ignores them. A field is flat: its key and its knobs side by side.

**Only `custom` + `manual` forms have fields you can edit this way.** The verbs
refuse an entity form, a JSON-schema form and a data-mapped form by name. Those three
get their fields from elsewhere, and there is nothing here to write.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `fields[].disabled` — Writing the condition for when the field should WORK. This disables on true, so the inverted version is shape-perfect and dead exactly when it should be usable, with nothing reported.
- `fields[].key` — Renaming a field by editing its `key`: that is a different field, not a rename. `update_form_fields`'s `newKey` is the rename — it moves the stored field, its settings and its own header/footer/start/end slots — but no binding or event follows even that one, so any binding or event that names the field by the key it was renamed from has to be re-pointed by hand.
- `fields[].options` — Giving options as bare strings when something downstream matches on the value. The label survives intact and the value is camel-cased, so `"In progress"` is stored as `inProgress` and every condition, filter or data-source match written against "In progress" stops matching.
- `fields[].type` — Spelling a type in the builder's words instead of its stored id — `Text` for `STRING`, `Checkbox` for `BOOLEAN`, `File` for `FILE_UPLOADER`, `Pin Input` for `OTP`. The label in the picker is not the value.
- `fields[].validationRules` — Writing the condition for the INVALID state. It is the exact inverse of what this key reads, so the rule fires on every good value and passes every bad one, and neither direction reports anything.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/form.md`
- `blocks/form/fields/array.md`
- `blocks/form/fields/boolean.md`
- `blocks/form/fields/checkbox.md`
- `blocks/form/fields/code-editor.md`
- `blocks/form/fields/currency-input.md`
- `blocks/form/fields/date-time.md`
- `blocks/form/fields/date.md`
- `blocks/form/fields/email.md`
- `blocks/form/fields/file-uploader.md`
- `blocks/form/fields/integer.md`
- `blocks/form/fields/json-schema.md`
- `blocks/form/fields/key-value-pair.md`
- `blocks/form/fields/multi-select-dropdown.md`
- `blocks/form/fields/number.md`
- `blocks/form/fields/object.md`
- `blocks/form/fields/otp.md`
- `blocks/form/fields/password.md`
- `blocks/form/fields/phone-number.md`
- `blocks/form/fields/radio.md`
- `blocks/form/fields/rating.md`
- `blocks/form/fields/rich-text.md`
- `blocks/form/fields/single-select-dropdown.md`
- `blocks/form/fields/slider.md`
- `blocks/form/fields/slot.md`
- `blocks/form/fields/string.md`
- `blocks/form/fields/switch.md`
- `blocks/form/fields/textarea.md`
- `blocks/form/fields/time.md`
- `concepts/dropdown-options.md`
<!-- /gen -->
