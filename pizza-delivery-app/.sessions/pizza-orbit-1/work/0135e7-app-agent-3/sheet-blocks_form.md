
---
title: 'Form — collects values from a user and hands them to something else'
type: reference
surface: block
generatedFrom: packages/blocks/src/Form/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, ai-editing/condition-objects.md
instead: Filters, KeyValue, TextInput, Module
---

# Form — collects values from a user and hands them to something else

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Form` — builder label "Form", category Form.
- **Kind:** composite.
- **Not to be confused with:**
  - `Filters` — a bar of filter, sort and search controls whose combined result other blocks bind to. Nothing is validated and nothing is submitted; a Form collects values, checks them on submit and fires `onSubmit`.
  - `KeyValue` — shows ONE record as labelled pairs and saves each edited value the moment its field closes. There is no submit step and no validation pass over the whole set, which is exactly what a Form adds.
  - `TextInput` — one standalone line of text that owns its own value and submits nowhere. A text field INSIDE a Form gets a key, `required`, validation rules and a place in `formData`; a TextInput beside a Form gets none of them.
  - `Module` — embeds another page and passes values into it. If the embedded page holds a Form, that Form is configured on the module page, not on the Module block.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**`create_block` with `componentType: "Form"`, and pass the fields in the SAME call.**

A fresh Form is not empty. It arrives with a `header` slot holding a title, a
`footer` slot holding a Reset button and a Submit button already wired to this
block's own `resetForm` and `submitForm` methods, and a couple of example
fields. Each button's wiring is a stored `onClick`, so the Submit button needs
no `content.type` or `content.formBlockId`: setting that pair on it, or adding
another submit to it, would submit the form twice per click and is refused.
Passing `fields` on the create call REPLACES those example fields, and the
blocks the first example field owns — a start element, `field1StartSlot` holding
`field1StartIcon` — are not made at all.

**It also arrives with one event already wired**: an `onSubmit` running
`showNotification` with the title "Form submitted successfully". So a new Form
already tells the user it worked. Adding a second success message gives them two,
and REPLACING the events list rather than adding to it silently removes the one
that was there. Read the block's events before you wire anything onto submit.

A field spec is small — `{ "type": "STRING", "label": "Full name" }` is a
complete one. The keys every field takes are in `blocks/form/fields/common.md`;
the knobs a particular type adds are on that type's own page beside it. Read the
wrapper first, then only the page for the types you are using.

Afterwards there are four verbs, each a step of `apply_page_edits`:

- `set_form_fields` with `mode: "replace"` makes the form hold EXACTLY the
  fields you list, in that order, and clears it when the list is empty. It
  rebuilds every field from what you send, so anything you do not restate is
  lost.
- `set_form_fields` with `mode: "append"` adds to what is there. `mode` has
  no default, so name one. Without `parentKey` the fields go at the top level;
  with `parentKey` naming an OBJECT section, or an ARRAY of objects, they go
  inside it, after its own fields.
- `update_form_fields` edits fields that already exist, matched by `key`, and
  merges rather than replaces: a knob you do not mention survives. It cannot ADD
  a field. It MOVES one, keeping its settings: `newKey` renames it, `parentKey`
  puts it in a section (or `""` at the top level), and `before` or `after`
  reorders it beside a sibling.
- `remove_form_fields` removes the fields named in `keys`, at any depth, and
  leaves every other field as stored.

```json
{ "tool": "set_form_fields", "args": { "blockId": "b_AbC12", "mode": "append", "fields": [
  { "type": "STRING", "key": "email", "label": "Email", "required": true }
] } }
```

```json
{ "tool": "update_form_fields", "args": { "blockId": "b_AbC12", "edits": [
  { "key": "email", "label": "Work email", "placeholder": "name@company.com" },
  { "key": "status", "options": [{ "value": "open", "label": "Open" }, { "value": "closed", "label": "Closed" }] }
] } }
```

**An edit is flat**: the field's `key` and the knobs to change, side by side, in
a list called `edits` — the same knobs a field spec takes. A wrapper such as
`{ "key": "status", "set": { … } }` is refused, and so is any knob the field's
type does not take; the refusal lists the ones it does. A key inside a nested
object — one size in an OTP's `styles` — changes that key and keeps the others.
A `type` that differs from the stored one changes the field's type: the field is
rebuilt from the new type's own starting values with its label kept, and
everything else the old type held is dropped, so restate `required`, `width`
and the new type's own knobs in the same edit.

`list_form_fields` reads them back, and it is a MAP of the form rather than a copy
of it: each field comes back with its `key`, `label`, `type`, `required` and
`orderIndex`. A field that HOLDS children is marked `nested`; a field that IS a
child carries `parentKey` naming the one it sits under — they answer different
questions, and a section that sits inside another section carries both.
`orderIndex` counts position among that
field's own siblings, not across the form, so rebuilding one flat order out of it
collapses the nesting. It does not return
options, defaults, placeholders, widths, help text, visibility or validation rules.
A `replace` cannot be rebuilt from what this returns: writing back what you read
drops every knob it did not report, on every field, silently. Use it to find out
what is there and in what order; `update_form_fields` CHANGES a field and
`remove_form_fields` removes one. Reach for `replace` only when you are
stating the whole form deliberately.

**The three other kinds of form are configured, not authored.** `content.source`
picks between them and the field verbs refuse all three by name. Only reach for
one when the request names the thing it needs: an object definition, a data source
whose rows describe the fields, or a JSON Schema you already have.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Form/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Documented on a sheet of their own.** Every write is still checked against these keys; their rows are printed on the part's sheet, not here, and a write that reaches one needs that sheet read first.

- **Form entity save** → `blocks/form/entity-save.md`: the object-backed form, and the hidden submit event that actually writes the record. It holds the keys under `content.entity`, `content.entityId`, `content.action`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.autocomplete` | enum-closed: on, off |  |  | Whether the browser may offer its own saved values in the fields. `off` asks it not to. It is a request, not a guarantee — browsers ignore `off` on password and address fields routinely. Omitted leaves the browser's default behaviour. |
| `content.defaultFormData` | any |  |  | The starting values for a `json_schema` form. This is that mode's equivalent of `content.initialFormData`, not a second one that stacks with it. |
| `content.fieldsType` | enum-closed: manual, mapped |  |  | The other half of the mode pair with `content.source` — that row lists the four kinds of form. With `source: "custom"`, `manual` is the one you author field by field and the only one the field verbs edit; `mapped` builds its fields from rows of a data source at runtime. Omitted counts as `manual`. Changing it on an existing form does not carry its fields over. |
| `content.initialFormData` | object |  |  | The values the form opens with, keyed by field key: `{ "field1": "Ada", "field2": true }`. A `{{ }}` binding is read here, which is how an edit form is filled from a record. **Setting it turns OFF every field's own `default`** — it replaces the derivation rather than seeding it, so a field left out of this object opens EMPTY even when it declares a default of its own. An EMPTY object counts as set: `{}` opens every field blank, and a binding that resolves to `{}` does the same, which is what a lookup returning no record produces. Omitted, each field falls back to its own default. |
| `content.jsonSchema` | any |  | content.source is "json_schema" | The raw JSON Schema this form renders, as an object or as a JSON string. Only read while `content.source` is `json_schema`. A string that will not parse produces a form with no fields and no message. |
| `content.mappedFields` | object |  |  | How a data-mapped form finds its fields: `data` names the rows, and the rest name which column of a row supplies each part of a field — `fieldId`, `fieldLabel`, `fieldType`, `description`, `helpText`, `defaultValue`, `isOptional`. Per-type knobs live under `additionalFields.<FIELD_TYPE>`, keyed by the same UPPER_SNAKE type ids the manual fields use. Only read while `content.fieldsType` is `mapped`, and the field verbs cannot edit a form in this mode. |
| `content.readonly` | boolean +conditional |  |  | Shows the whole form but refuses every edit, and blocks submit. **Direction: TRUE makes it read-only.** A SECOND key does exactly this, `appearance.readOnly`, and the two are OR'd: setting this one to `false` does not turn the other one off. Omitted means editable. |
| `content.resetFormWhenHidden` | boolean |  |  | What happens to what the user typed when the form leaves the screen — a modal closing, a tab switching, a condition hiding it. **Omitted means TRUE: everything typed is thrown away.** Set it to `false` and the values survive, and the form re-opens showing them instead of its defaults. Only the literal `false` opts out; any other value takes the discard branch. |
| `content.schema` | object |  |  | The fields, stored as a JSON Schema plus a parallel layout object. **Do not write this by hand.** One field is three coordinated entries across the two halves, and the verbs mint all three: pass `fields` to `create_block`, or call `set_form_fields` / `update_form_fields` afterwards, and read them back with `list_form_fields`. Written directly, a field usually stores its value but renders with no label, width or position — two of the three entries were never made. The much smaller shape those verbs take is documented in `blocks/form/fields/common.md`, with one page per field type beside it. Only a `custom` + `manual` form stores fields here that anyone authored; on an `entity` form a tool fills these in from `content.entity`. |
| `content.source` | enum-closed: custom, entity, json_schema |  |  | A form is one of four things and this pair decides which: `source: "custom"` with `fieldsType: "manual"` is the one you author field by field, and the only one the field verbs edit; `source: "custom"` with `fieldsType: "mapped"` builds its fields from rows of a data source at runtime; `source: "entity"` builds them from an object definition; `source: "json_schema"` takes a raw JSON Schema you supply. Omitted, the form RENDERS as custom+manual, but the field verbs are stricter than the reader and refuse a form whose `source` is not the literal `"custom"`, so leave it out and the fields become uneditable by tooling. Always write it. Changing the mode on an existing form does not carry its fields over. |
| `content.uiSchema` | any |  |  | The layout half that goes with `jsonSchema` — labels, widths, widget choices. Only read while `content.source` is `json_schema`. Omitted renders every property with its default widget. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.autoFocus` | boolean |  |  | Puts the cursor in the first field as soon as the form appears. **It does nothing while you are building** — it is switched off in the builder on purpose — so the only way to see it is the published app or a preview. Omitted means no autofocus. |
| `appearance.customStyles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — raw CSS overrides for the form and its error text. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Written by the custom-style layer rather than by hand. Carry an existing value forward; never write a new one. The styling it holds — `asterisk` for the marker beside a required label, and `fieldError`, split into `root` and `errorText`, for the message under a failed field — is written as JSON text in the block-root `additional.customCSS` field, and the platform copies it here. A `{{ }}` inside it is resolved. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when the whole form is greyed out. Greys out every field and blocks submit. It stores a CONDITION OBJECT, not a bare boolean — the always-on form is the boolean-typed object, and the rule-driven form is the filter-typed one. **Direction: TRUE disables.** It overrides each field's own `disabled` rather than merging with it, so a form disabled here cannot be re-enabled field by field. Omitted means enabled. (`content.readonly` is the key on this block that genuinely does take a plain `true`/`false`.) |
| `appearance.fieldDescription` | object |  |  | How every field's description is presented, keyed on `variant`. `inline` prints it under the label and reads nothing else. `dashed-tooltip` underlines the label with a dashed line and shows the text on hover, and takes `dashedLineColor`. `icon-tooltip` puts an info icon beside the label, and takes `iconName` (omitted means `InfoCircle` — resolve others with `get_icon_options`) and `iconColor`. Writing a key belonging to a different variant does nothing, and the builder deletes it the next time the variant is changed. Omitted means `inline`. |
| `appearance.fieldTitle` | object |  |  | The type styling of every field's LABEL, in one place: `{ "weight": …, "variant": …, "color": … }`. It applies to all fields at once; there is no per-field override of it. Each of the three also accepts a conditional value rather than a plain one. Omitted, labels take the theme's own field-label styling. Resolve legal `variant` and `weight` ids with `get_style_options`. |
| `appearance.layout` | enum-closed: column, row |  |  | How each field stacks its label against its input: `column` puts the label above, `row` puts it beside. Omitted means `column`. Changing it REMOUNTS the form, so anything already typed is lost — it is a build-time choice, not something to switch at runtime. |
| `appearance.readOnly` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when the whole form can be read but not changed. Shows every value and refuses every edit. **Direction: TRUE makes it read-only.** It is OR'd with `content.readonly`, so both keys have to be off for the form to be editable and turning this one off alone may change nothing. Omitted means editable. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the form container's own box. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. `width`, and any key written as `{ custom }`, styles the whole block. Written as tokens (`p-3xl`), `padding`, `minWidth`, `maxWidth`, `height`, `minHeight`, `maxHeight`, `overflow` and `gap` style only the fields area; the header and footer slots sit outside it. `gap` spaces the fields. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Across keys.**

- `content.entity` is required when `content.source` is `"entity"`.
- `content.jsonSchema` is required when `content.source` is `"json_schema"`.

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, and takes a condition object — see `ai-editing/condition-objects.md`. It SHOWS on true, which is the opposite direction from `appearance.disabled` on the same block.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Scaffolds at create:** `headerSlot` (a Stack, in slot `header`), `formLabel` (a Typography), `footerSlot` (a Stack, in slot `footer`), `resetFormButton` (a Button), `submitButton` (a Button), `field1StartSlot` (a Stack, seeded with `width: w-fit`), `field1StartIcon` (a Icon).
- **Slots the scaffold fills:** `header`, `footer`. A slot holds one block, so a block placed straight into one of these is refused while the scaffold's block is there. Put content inside that block instead, or delete it first and then fill the slot. In the same `apply_page_edits` call name it by the composite's tempId and its key — `<tempId>.headerSlot`, `<tempId>.footerSlot` — in `placement.parentBlockId` or `delete_blocks`; after that call, its id is under the same key in the reply's `blockIdsByKey`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | Panel label "Header". |
| `component.slots.footer` | Stack | Panel label "Footer". |
| `component.slots.*` | — | This block mints slots from its own config, so the rows above are the DEFAULT-config answer. Ask the registry for the block in hand — `get_slot_options` — before assuming a slot does not exist. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onSubmit` | On Submit | Fires only when the form validated, is enabled and is not read-only. An invalid submit shows the field errors and fires nothing, so this event is not a place to find out that submission failed. It carries `formData`. |
| `onChange` | On Change | On a `custom`, `entity` or data-mapped form it fires TWICE for one edit, and the difference is the `targetId`. Once carrying the changed field's own key — `field3`, never its path `section1.field3` — and once at the block level with no `targetId` at all — so a handler wired to the block runs on EVERY field's change, while a handler given a field's key runs only for that field. A section (an `object` field holding fields of its own) has no handlers: its key is not a target, so wire the fields inside it. Do not wire a list field (an `array` of rows) either: the builder offers it no handlers and cannot show or edit one, so wire the fields in its rows. Two fields with the same key in different sections share that `targetId`, so a handler on it runs for both. A `json_schema` form fires it ONCE, block-level only: there are no per-field handlers to wire there, so a `targetId` handler on one of those never runs. Every one carries `formData`, the whole form's data. A field-level one's `fieldId` is the changed field's full path, like `root.section1.field3`; the block-level one's `fieldId` can be absent, because it also fires when defaults load or hidden fields are cleared, with no user edit. A programmatic reset does NOT fire it; `setFieldValue` does. |
| `onFocus` | On Focus | Fires when the user puts the cursor in a field — and fires TWICE for that one action, the same way `onChange` does: once at the block level with no `targetId`, and once carrying the field's own key. So a block-level handler runs every time the user tabs into ANY field. Both carry `fieldId`, the field's own key, and `formData`, which here is only the value the focused input reports, not the whole form's data. |
| `onBlur` | On Blur | Fires when the user leaves a field, and like `onFocus` it fires twice — once block-level with no `targetId`, once with the field's own key. It fires on leaving the field whether or not anything was typed, so it is not a "they finished editing" signal; for that, watch the value. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `submitForm` | Submit | — | Validates, then submits. It FAILS rather than doing nothing in two cases — the form is disabled or read-only, or a field did not validate — and a failure is a real error, so an `onError` branch wired to this action does fire. On a `custom` or `json_schema` form nothing is sent anywhere by the submit itself: wire what should happen onto the block's `onSubmit` event. An `entity` form is the exception — that one writes its record as part of submitting. |
| `resetForm` | Reset | `{ resetToDefault: boolean }` | Puts the whole form back to a starting state. `resetToDefault` omitted or true rebuilds the values the form opens with, `content.initialFormData` included. **`false` does NOT empty the form** — it re-derives each field's own declared default and drops `content.initialFormData` only, so a field declaring `"default": "high"` comes back holding `high` and a SWITCH comes back `false`. Neither setting fires the change event. To genuinely EMPTY the form, call `resetFields` with every field key and `resetToDefault` left out — that writes each one absent. |
| `validateForm` | Validate | — | Runs the same check `submitForm` runs and fills `errors` from it, without submitting. It always succeeds, even when the form is invalid — the verdict is in the state, not in whether this call failed, so do not chain an `onError` branch off it expecting the invalid case. |
| `resetField` | Reset Field | `{ fieldId: string, resetToDefault: boolean }` | `fieldId` is the field's KEY — the same string used in `data` and in bindings, not a label and not a `root.` path. A key matching no field on the form does NOTHING and reports nothing at all, so a typo here is completely silent. **`resetToDefault` omitted EMPTIES the field**, it does not restore its default: only an explicit `true` restores the declared default value. The properties panel writes `true` for you, which is why the panel and a hand-written payload behave differently. |
| `resetFields` | Reset Fields | `{ fieldIds: string, resetToDefault: boolean }` | The same as `resetField` for several keys at once. **`fieldIds` is a LIST of field keys** — `{ "fieldIds": ["field1", "field2"], "resetToDefault": true }`. A single comma-joined string is not a list: it is walked one character at a time, no character matches a field, and the call resets NOTHING and reports nothing. Every key is resolved independently, so one unknown key in a real list silently skips that field and resets the rest. An empty list does nothing. `resetToDefault` behaves exactly as it does on `resetField` — omitted empties. |
| `setFieldValue` | Set Field Value | `{ fieldId: string, value: string }` | Writes one field's value directly, as though the user had typed it — it fires the field's change handling, so anything bound to that field updates. `fieldId` is the field's KEY. On a `custom`+`manual` or `entity` form the key is resolved against the form's own schema first, and a key matching nothing does NOTHING, silently. On a `json_schema` or data-mapped form there is no schema to resolve against, so the string is used as the path AS GIVEN — the same typo that silently no-ops on one kind of form writes a junk key on another. |
| `setFieldsValue` | Set Fields Value | `{ fields: array }` | Writes several fields at once, as `fields: [{ fieldId, value }]`, firing the change handling once for the batch rather than once per field. Each `fieldId` is the field KEY; one that matches no field is skipped and the rest still apply, silently. An empty list does nothing. |
| `setFieldFocus` | Set Field Focus | `{ fieldId: string }` | Scrolls one field into view and puts the cursor in it. `fieldId` is the field KEY. **Web only — on a mobile app this does nothing at all**, and reports nothing either way, including when the key matches no field. |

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
Nothing is listed above because a Form's declared state is built from the
form's OWN fields — there is no generic list to print. What it really holds is three
things.

`data` is the live form values, keyed by field key:
`{{ b_<id>['data']['field1'] }}` reads one field, `{{ b_<id>['data'] }}` the whole
object.

**An untouched field is usually ABSENT from `data` rather than present and empty**,
which is not the same thing for anything reading it — and a field hidden by its
visibility condition is absent too. "Usually", because a field whose type is created
carrying a default is there from the first render: a SWITCH is the one to remember, as
it starts at `false` whether you asked for it or not. Each field type's own page says
what an untouched one contributes.

`errors` is a LIST of the validation errors from the last check, empty until
something is validated. Each entry carries `message` (the sentence a user should
read, like "must NOT have fewer than 3 characters"), `property` (the failing
field's path, like `.email`), `name` (which check failed, like `minLength`),
`params`, `schemaPath` and `stack`. So the first error's text is
`{{ b_<id>['errors'][0]['message'] }}` and the field it belongs to is
`{{ b_<id>['errors'][0]['property'] }}`; `{{ b_<id>['errors'].length }}` is how
many there are.

`context.currentField` is the field the user is in right now, carrying its
`label`, `description`, `help` and `data`; it is what a form-level hint block
binds to, and it is empty while nothing is focused.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Form",
  "content": {
    "schema": {
      "schema": {
        "additionalProperties": false,
        "type": "object",
        "properties": {
          "field8": {
            "type": "boolean",
            "title": "I hereby declare that the information given above is true to the best of my knowledge and nothing has been concealed therein"
          },
          "field1": {
            "type": "string",
            "title": "First Name"
          },
          "field6": {
            "help": "Upload clear photos in case of scanned documents.",
            "allowPublicAccess": false,
            "format": "file-uploader",
            "additionalProperties": true,
            "type": "object",
            "title": "Upload Documents",
            "properties": {
              "size": {
                "type": "number",
                "title": "Size"
              },
              "name": {
                "type": "string",
                "title": "Name"
              },
              "progress": {
                "type": "number",
                "title": "Progress"
              },
              "isUploaded": {
                "type": "boolean",
                "title": "Is Uploaded"
              },
              "id": {
                "type": "string",
                "title": "ID"
              },
              "mimeType": {
                "type": "string",
                "title": "Mime Type"
              },
              "fileType": {
                "type": "string",
                "title": "File Extension"
              },
              "url": {
                "type": "string",
                "title": "URL"
              }
            },
            "required": [
              "url"
            ],
            "allowDownload": true,
            "multipleFiles": false
          },
          "field5": {
            "oneOf": [
              {
                "const": "driverslicense",
                "showBadge": false,
                "title": "Driver's License"
              },
              {
                "const": "internetphonebill",
                "showBadge": false,
                "title": "Internet/Phone Bill"
              },
              {
                "const": "govtid",
                "showBadge": false,
                "title": "Government-issued ID with address"
              },
              {
                "const": "bankstatements",
                "showBadge": false,
                "title": "Bank Statements"
              }
            ],
            "searchType": "ICONTAINS",
            "format": "single-select",
            "type": "string",
            "title": "Address Proof"
          },
          "field3": {
            "disablePast": false,
            "format": "date",
            "type": "string",
            "dateFormat": "iso",
            "title": "Date of Birth"
          },
          "field7": {
            "help": "Include any relevant information that may help process your application faster.",
            "format": "textarea",
            "type": "string",
            "title": "Additional Comments"
          },
          "field2": {
            "type": "string",
            "title": "Last Name"
          },
          "field4": {
            "countryCode": {
              "isConfigurable": true,
              "showCountryFlag": true,
              "showCountryCode": true
            },
            "format": "phone-number",
            "type": "object",
            "title": "Mobile Number",
            "properties": {
              "phoneNumber": {
                "type": "string",
                "title": "Phone Number"
              },
              "countryCode": {
                "type": "string",
                "title": "Country Code"
              },
              "dialCode": {
                "type": "string",
                "title": "Dial Code"
              }
            },
            "required": [
              "phoneNumber"
            ]
          }
        },
        "required": [
          "field1",
          "field2",
          "field3",
          "field4",
          "field5",
          "field6"
        ]
      },
      "layout": {
        "field8": {
          "ua:fieldType": "BOOLEAN",
          "ua:width": "100%",
          "ui:label": "I hereby declare that the information given above is true to the best of my knowledge and nothing has been concealed therein"
        },
        "field1": {
          "ua:fieldType": "STRING",
          "ua:width": "50%",
          "ui:label": "First Name",
          "ui:placeholder": "Please enter your First Name"
        },
        "field6": {
          "ua:fieldType": "FILE_UPLOADER",
          "ua:width": "100%",
          "ui:field": "FileUploaderField",
          "ui:label": "Upload Documents",
          "ui:placeholder": "Please Upload a document"
        },
        "field5": {
          "ua:disableClearable": true,
          "ua:fieldType": "SINGLE_SELECT_DROPDOWN",
          "ui:options": {
            "ua:searchType": "ICONTAINS",
            "ua:styles": {
              "listbox": {}
            }
          },
          "ua:width": "100%",
          "ua:optionsAddOns": {},
          "ua:hideTagsInDropdown": true,
          "ui:label": "Address Proof",
          "ui:placeholder": "Select your Address Proof"
        },
        "field3": {
          "ua:fieldType": "DATE",
          "ua:width": "50%",
          "ui:label": "Date of Birth",
          "ui:placeholder": "Please Select your DOB"
        },
        "field7": {
          "ua:fieldType": "TEXTAREA",
          "ua:width": "100%",
          "ui:widget": "TextareaWidget",
          "ua:options": {
            "minRows": 3
          },
          "ui:label": "Additional Comments",
          "ui:placeholder": "Enter some additional comments .."
        },
        "field2": {
          "ua:fieldType": "STRING",
          "ua:width": "50%",
          "ui:label": "Last Name",
          "ui:placeholder": "Please enter your Last Name"
        },
        "field4": {
          "ua:fieldType": "PHONE_NUMBER",
          "ua:width": "50%",
          "ui:field": "PhoneNumberInputField",
          "ui:label": "Mobile Number",
          "ui:placeholder": "Please enter your Mobile Number"
        },
        "ui:order": [
          "field1",
          "field2",
          "field3",
          "field4",
          "field5",
          "field6",
          "field7",
          "field8"
        ]
      }
    },
    "resetFormWhenHidden": true,
    "fieldsType": "manual",
    "source": "custom"
  },
  "slots": {},
  "appearance": {
    "layout": "column",
    "styles": {
      "padding": {
        "all": "p-md"
      },
      "width": {
        "custom": "100%"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A `json_schema` form has a ninth method the other three kinds do not.**
The method list is built per form, and `setFormData` is added only when
`content.source` is `json_schema`. It takes `{ formData: … }` and REPLACES the
whole form data rather than merging into it. On a `custom`, `entity` or
data-mapped form it is not a no-op — it is not there at all, and an action naming
it has nothing to call. Use `setFieldValue` or `setFieldsValue` on those three.
The method table above is the list every form has.

**A `custom` or `json_schema` form does not submit itself anywhere.** The Submit
button in the footer is a Button block whose click runs this block's `submitForm`
method, and that method VALIDATES and fires the `onSubmit` event. It does not send
the values anywhere. What happens with them is an action you wire onto `onSubmit` —
running a data source, calling a function, navigating. A form built and left there
collects values perfectly and does nothing with them, and it looks finished. An
`entity` form is the one kind that does save (see `content.entity`).

**A hidden field is not a filled field.** A field whose `visibility` resolves false
is removed from what the form submits, not sent as empty — so a `required` field
that is hidden does not block submission, and a consumer testing for the key's
presence stops matching.

**Validation and visibility cut opposite ways.** A field's `visibility` SHOWS it
when the condition is true. A field's `validationRules` entry describes the VALID
state, so its message appears when the condition is FALSE. The two sit next to each
other on the same field, take the same condition shape, and mean opposite things —
writing one the other's way is shape-perfect, passes every check, and fails silently
in both directions.

**A field is addressed by its `key`, never by its label**, and the key is unique
across the whole form however deeply the field is nested. Changing a key is not a
rename: it makes a different field, and every binding that named the old one now
reads nothing.

**Switching a form's kind leaves the old kind's keys behind.** A form that was
once schema-driven and is now `custom` may still carry `jsonSchema`,
`uiSchema`, `defaultFormData`, `mappedFields` or `action` in its stored
content. They are harmless — `source` and `fieldsType` decide everything — but
do not read them as evidence of what kind of form you are looking at.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.initialFormData` — Using `initialFormData` as a partial or extra seed. Fields left out open empty, ignoring their own defaults, and a key that is not a field (a record id) makes submit fail with "contains extra information that isn't allowed", so `onSubmit` never runs. Keep such values in a page variable.
- `content.readonly` — Setting this to `false` to make a read-only form editable again. It is OR'd with `appearance.readOnly`, so the form stays read-only until the other key is cleared too.
- `content.resetFormWhenHidden` — Expecting a form inside a modal to remember what was typed after the modal closes. It does not, unless this is explicitly `false`.
- `content.schema` — Hand-writing `content.schema` through a generic block update. The layout entry and the `ui:order` slot are separate writes, so the field half-exists and nothing reports it.
- `appearance.autoFocus` — Concluding this key is broken because nothing focuses in the builder. It is suppressed there deliberately; check a preview.
- `appearance.customStyles` — Styling the required asterisk or a field-error message by writing `appearance.customStyles` without the same object in `additional.customCSS`. It stores and validates, and the mobile page transform deletes it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
— none
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `blocks/form/entity-save.md`
- `blocks/form/fields/common.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
<!-- /gen -->
