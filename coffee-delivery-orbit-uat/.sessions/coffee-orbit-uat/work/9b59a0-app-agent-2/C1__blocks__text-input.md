
---
title: 'TextInput — collect one line of text'
type: reference
surface: block
generatedFrom: packages/blocks/src/TextInput/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md
instead: TextArea, Form, SingleSelect
---

# TextInput — collect one line of text

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `TextInput` — builder label "Text Input", category Form.
- **Kind:** parent.
- **Not to be confused with:**
  - `TextArea` — the multi-line version of this block — a growing box with a row range and an optional character limit. Reach for it whenever the text is longer than a line.
  - `Form` — the block that owns validation, required fields and submission. A text field inside a Form has a name, validation rules and an error state, none of which exist on a standalone TextInput.
  - `SingleSelect` — picking one value from a known list. Use it rather than asking someone to type a value you already have the options for.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "TextInput"` seeds the
builder's defaults — placeholder "Enter Value" and a label add-on reading
"Label" — then `update_blocks` for everything else. Replace the seeded label
before shipping; it is a placeholder, not a default worth keeping.

The first update on almost every TextInput is the same three keys:
`content.addOns.label.value` for what it is called,
`content.placeholder` for the hint, and `content.defaultValue` if it
starts with something. Wire `onChange` with `update_event_actions` when
something else on the page has to react to what is typed.

To put a block at either end of the field — an icon, a badge, a button —
place it in the `start` or `end` slot with `get_slot_options` rather than
setting an icon add-on. The icon add-ons switch
both slots off.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/TextInput/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `label`, `caption`, `errorMessage`, `prefixIcon`, `suffixIcon` and `dictation`. Every one is optional and each is switched on by its own key being present. Absent means the field renders on its own with nothing around it. |
| `content.addOns.caption.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-tertiary. |
| `content.addOns.caption.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.caption.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.caption.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.caption.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.caption.value` | text |  |  | Secondary helper text. Where it renders depends on the device: above the field on desktop, below it on mobile and tablet. An empty string renders nothing. |
| `content.addOns.dictation` | object |  |  | Switches on a microphone button that types what the user says into the field. Write the empty object `{}` — the key's PRESENCE is the whole setting and nothing inside it is read. The button shows only while the field is empty, and disappears once there is text. Speech arrives by the same path as typing, so it DOES fire `onChange`. Setting an `end` slot switches dictation back off. |
| `content.addOns.errorMessage.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-error-primary. |
| `content.addOns.errorMessage.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.errorMessage.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.errorMessage.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.errorMessage.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.errorMessage.icon` | icon name |  |  | An icon name drawn before the error text, 14 points square, in the text's colour. Seeded `AlertCircle`; absent or an unknown name draws the text alone. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.errorMessage.value` | text |  |  | The error text, drawn under the field only while `appearance.error` is true; while it shows, the caption is hidden. An empty string draws nothing. |
| `content.addOns.label.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-primary. |
| `content.addOns.label.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.label.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.label.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.label.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.label.value` | text |  |  | The label text, rendered above the field. An EMPTY string renders nothing at all rather than an empty line, so clearing it is a real way to drop the label. |
| `content.addOns.prefixIcon.name` | icon name |  |  | An icon shown inside the field at the start. Search `get_icon_options` for the OBJECT the glyph depicts, not the action, so the bin is found by "trash" and never by "delete". An id a `{{ }}` binding resolves to that matches nothing renders nothing and nobody is told. Absent, and the start of the field is empty. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.prefixIcon.visibility` | object |  |  | Shows or hides this one icon without touching the rest of the field. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It SHOWS on true — the same direction as block visibility, the opposite of `appearance.disabled`. Absent means shown, and a condition object that fails to evaluate also falls back to shown. |
| `content.addOns.suffixIcon.name` | icon name |  |  | An icon shown inside the field at the end. Search `get_icon_options` for the OBJECT the glyph depicts, not the action, so the bin is found by "trash" and never by "delete". An id a `{{ }}` binding resolves to that matches nothing renders nothing and nobody is told. Absent, and the end of the field is empty. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.suffixIcon.visibility` | object |  |  | Shows or hides this one icon without touching the rest of the field. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It SHOWS on true — the same direction as block visibility, the opposite of `appearance.disabled`. Absent means shown, and a condition object that fails to evaluate also falls back to shown. |
| `content.defaultValue` | text |  |  | The text the field starts with. It is re-applied EVERY time its resolved value changes, replacing whatever the user has typed, and no `onChange` fires when it does — so a default bound to something that moves will keep overwriting the user. When the binding depends on a data source or a page function the field waits for that to finish loading before seeding. Absent, the field starts empty. |
| `content.inputType` | enum-closed: text, email, password, phone, number +conditional |  |  | The kind of value typed: `email`, `password` (masked), `phone` or `text`. The eye toggle on a password is a condition here: `defaultValue: "password"` with a `text` branch on the variable the eye button flips. Absent means a plain text field. |
| `content.placeholder` | text |  |  | Hint text shown while the field is empty. Absent, the field shows nothing. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.autoFocus` | object |  |  | Focuses the field when it appears. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It FOCUSES on true. Absent means false — never auto-focus. It fires when the value goes from false to true, so it will not re-focus while it stays true. |
| `appearance.autoSelect` | object |  |  | Selects the text already in the field whenever the field takes focus — by click, by tab or by `autoFocus`. Same three shapes and same direction as `autoFocus`: it SELECTS on true, and absent means false. |
| `appearance.customStyles` | object |  |  | A style object keyed by the part it styles — `input` for the field box, `startIcon` and `endIcon` for the two icon positions, anything else for the block as a whole. Do NOT write it: it is filled in from `additional.customCSS` and is deleted again the next time the page loads without that key, so a hand-written value disappears. Carry an existing one forward and change `additional.customCSS` instead. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. DISABLES on true — the field becomes uneditable AND unfocusable, and its text cannot be selected. That is the opposite direction from block visibility, which SHOWS on true. Absent means enabled. Use `readOnly` instead when the text should stay selectable. |
| `appearance.error` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `error` position. Shows the field as invalid while true; it stays editable. The message is `content.addOns.errorMessage`, drawn under the field only while this is true. Absent means no error look. |
| `appearance.inputBox` | object |  |  | Padding INSIDE the field box, as `{ "padding": <style value> }`. Setting it takes the box off the named sizing that `appearance.size` drives, so the box is then sized entirely by this padding. Absent means the size preset decides. |
| `appearance.loading` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `loading` position. Shows a spinner at the end of the field on true. While it is true the spinner REPLACES whatever else sits at that end — the suffix icon, the dictation button and the `end` slot all disappear until it goes false. Absent means no spinner. It does not stop the user typing; pair it with `disabled` or `readOnly` if it should. |
| `appearance.placeholder` | object |  |  | How the PLACEHOLDER looks: `{ "weight": …, "color": …, "align": … }`. It has no size key — the placeholder always renders at the control's own scale. Absent means the theme's default placeholder styling. |
| `appearance.placeholder.align` | enum-closed: left, center, right |  |  | Which way the placeholder text is aligned inside the field. Omitted means left. It moves the PLACEHOLDER only — the text the user types is not re-aligned with it. |
| `appearance.placeholder.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. |
| `appearance.placeholder.weight` | any |  |  | One of regular, medium, semi-bold, bold or light — and ONLY those. Unlike the typed-text weight beside it, this key does not understand the font-normal / font-medium / font-semibold / font-bold / font-light spellings: one written here renders at the default weight and nobody is told. Omitted means regular. |
| `appearance.readOnly` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `readOnly` position. Makes the field read-only on true. Unlike `disabled`, a read-only field still takes focus and its text can still be selected and copied; the user simply cannot change it. Absent means editable. |
| `appearance.size` | text |  |  | Built in: sm and md. Omitted means `md`. It also sets the size of the loading spinner and the dictation button, and it is overridden for the field box itself the moment `appearance.inputBox.padding` is set. An app whose theme declares its own size dimension replaces that pair, so a value outside it can be real on one app and meaningless on another. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; TextInput's own style panel offers width, minWidth, maxWidth, layout, margin, padding, borderRadius, backgroundColor, rotation and visibility. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. These do not all land in the same place: `backgroundColor` and `borderRadius` are applied to the field box, and everything else to the block as a whole — so padding here spaces the label, field and caption group, not the inside of the field. For padding INSIDE the box use `appearance.inputBox.padding`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.value` | object |  |  | How the TYPED TEXT looks: `{ "variant": …, "weight": …, "color": … }`. The size lives at `variant`, not at a `size` key. Weight and colour apply straight away; the size waits until the field has text, so it never reaches the placeholder. |
| `appearance.value.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. |
| `appearance.value.variant` | any |  |  | The SIZE of the typed text, despite the key being called variant. Built-in ids are display-2xl, display-xl, display-lg, display-md, display-sm, display-xs, text-xl, text-lg, text-md, text-sm, text-xsm, text-xs, text-xxs, text-xxxs, para-md, para-xmd, para-sm and para-xs; a theme can change the set. Omitted means text-sm. It only takes effect once the field HAS text — an empty field keeps its default scale, so this size never enlarges the placeholder. An id outside the set is applied as a class that matches nothing and the text stays at its default size. |
| `appearance.value.weight` | any |  |  | One of regular, medium, semi-bold, bold or light. The font-normal / font-medium / font-semibold / font-bold / font-light spellings also render here, so config carrying one is not broken; write the bare word on anything new. A weight outside both sets renders at the default rather than being refused. Omitted means regular. |
| `appearance.variant` | text |  |  | Built in: ghost, outlined, solid. Omitted means `outlined`. `ghost` additionally removes the focus ring, which `outlined` and `solid` keep — on DESKTOP only, because on mobile and tablet the ring is dropped for every variant, so this key cannot be what puts one back. An app whose theme declares its own variant dimension replaces those three, so a value outside them can be real on one app and meaningless on another. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, and takes a condition object — see `ai-editing/condition-objects.md`. It SHOWS on true, which is the opposite direction from `appearance.disabled` on the same block.
- The two icon add-ons and the two slots are mutually exclusive, and the icons win. Writing a name at `content.addOns.prefixIcon.name` or `content.addOns.suffixIcon.name` makes the block ignore BOTH `component.slots.start` and `component.slots.end` — including a slot at the opposite end from the icon you set.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Addressing:** Two slots, `start` and `end`, one block each. Ask `get_slot_options` for them and place into the one you want rather than writing `component.slots` by hand.
- **Accepts:** Any block. In practice an Icon, an IconButton or a Tag — whatever sits inside the field at that end.
- **How many:** One block per slot.
- **Notes:** Both slots are ignored entirely while either icon add-on carries a name, and the `end` slot additionally switches dictation off.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.start` | Stack | A block rendered inside the field, before the text. Filling it plants a row Stack that ALREADY holds an Icon, plus an empty position beside it — so you get a working decorator to adjust rather than an empty container to fill. Ignored while either icon add-on carries a name. |
| `component.slots.end` | Stack | A block rendered inside the field, after the text. Same planted row Stack with an Icon in it as the start slot. Ignored while either icon add-on carries a name, hidden while `appearance.loading` is true, and it switches the dictation microphone off when set. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onChange` | On Change | the text changes because the USER changed it — every keystroke, and every insertion from dictation. It carries the new text as `value`. The setValue and resetTextInput methods and a changed `defaultValue` do NOT fire it. |
| `onSubmit` | On Submit | the user presses Enter in the field. Shift+Enter does not fire it. Nothing is submitted for you — this event is only the signal, and what happens next is whatever you wire to it. |
| `onFocus` | On Focus | the field takes focus, by click, by tab or by auto-focus. |
| `onBlur` | On Blur | the field loses focus. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `resetTextInput` | Reset | `{ resetToDefault: boolean }` | Puts the field back to a starting state without firing On Change. Which starting state depends on the payload. `resetToDefault` — true restores the field to its configured default value; false, or leaving the payload out, empties the field completely even when a default exists. |
| `setValue` | Set Value | `{ value: string }` | Writes a new value into the field, replacing whatever is there. It does NOT fire On Change, so anything that must happen afterwards has to be sequenced here rather than hung off that event. `value` — The text to store. Anything that is not already text is turned into text first, so an object lands as its text form rather than as an object. |
| `focusTextInput` | Focus | — | Moves focus into the field. It does nothing if the field already has focus, so it cannot be used to re-select text — use `appearance.autoSelect` for that. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['value'] }}` | string | The text currently in the field. Always text, never an object. Unlike the config keys, this is a REAL value rather than the stored text: a bound `content.defaultValue` lands here already resolved, on load and again whenever that resolved value changes — silently, with no On Change. So it is genuinely empty only when there is no default and the user has not typed. |
| `{{ b_<id>['isFocused'] }}` | boolean | Whether the field has focus right now. It flips on the same edges that fire On Focus and On Blur. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
The split here is per KEY, not per block, and it decides what you get back.

`value` and `isFocused` are real values — the block writes both itself. `value`
is not only what a person typed: a `content.defaultValue` holding a `{{ }}`
expression is RESOLVED first and the result is written here, on load and again
whenever that resolved value changes. So `value` is the resolved text either way,
whoever put it there.

Every other path is config, and config reads back as STORED — as written, not as
rendered. `{{ b_<id>['content']['placeholder'] }}` and
`{{ b_<id>['appearance']['size'] }}` do read back, but a config key holding a
`{{ }}` expression hands back that expression's TEXT rather than its value, so a
placeholder bound to a data source reads back as the binding. To get the value, read
the thing the expression itself reads.

`content.defaultValue` is the pair worth holding in mind: read it and you get the
expression, read `value` and you get what it resolved to.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "TextInput",
  "content": {
    "placeholder": "Enter Value",
    "addOns": {
      "label": {
        "value": "Label",
        "appearance": {
          "variant": "text-sm",
          "weight": "medium",
          "color": "text-secondary"
        }
      }
    }
  },
  "appearance": {
    "size": "md",
    "variant": "outlined",
    "styles": {
      "maxWidth": {
        "custom": "50%"
      }
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Nothing here validates anything.** This block has no required flag, no
validation rules, no error state and no field name. Whatever the user types is
accepted, and there is no length limit, no format check and no message to show.
If the value has to be checked before something happens, the check belongs to
whatever consumes it — a condition on the action you wire to `onSubmit`, or a
Form, which is the block that owns validation.

A Form's text field is a different thing from this block: it is a field inside
a form's data and submit flow, it carries its own name and its own validation
rules, and its value is read off the Form rather than off itself. Reach for
this block when you want one input sitting on a page with a value of its own,
and for a Form field when the input is part of something being submitted.

**A Form field's validation rule runs the opposite way round from the
condition keys here.** A validation rule PASSES when its condition is true, so
its message appears when the condition is FALSE — the condition describes the
VALID state. Every condition-valued key on THIS block reads the other way —
each one makes its own thing HAPPEN on true, with no exceptions:
`appearance.disabled` disables, `appearance.readOnly` locks,
`appearance.loading` shows the spinner, `appearance.autoFocus` focuses,
`appearance.autoSelect` selects, both icon `visibility` keys show their icon,
and `block.visibility` shows the block. Carrying a rule across from a form
field without inverting it produces a config that is shape-perfect and exactly
backwards, and nothing reports it.

**Icons and slots cannot both be used, and the icons win.** The moment either
`content.addOns.prefixIcon.name` or `content.addOns.suffixIcon.name` holds a
name, the block stops reading BOTH `component.slots.start` and
`component.slots.end` — so an icon at the start silently blanks a block you
placed at the end. The icon add-ons are still read on blocks that carry them; on anything you write, use the slots.

**Three ways to change the value, and only one of them fires `onChange`.**
Typing and dictation fire it. The `setValue` method, the `resetTextInput`
method and a `defaultValue` whose bound value changed all write the value
silently. Anything that must happen after a programmatic write has to be
sequenced there, not hung off `onChange`.

**Not under `component`.** The "Custom CSS" and "HTML attributes" panel
fields store at the BLOCK ROOT under `additional.customCSS` (raw CSS, scoped
by the builder to this block) and `additional.htmlAttributes`. Rarely needed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.caption.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.caption.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.addOns.errorMessage.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.errorMessage.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.addOns.label.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.label.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.defaultValue` — Binding a default to a value the page keeps updating, and expecting the user to be able to type over it. Each new value overwrites the field silently.
- `appearance.autoFocus` — Writing a bare `true` here. This key takes the wrapped `{ "value": true }` form, and a bare boolean resolves to false — the field is never focused and nothing is reported.
- `appearance.value` — Writing the text size at `appearance.value.size`. The stored key is `appearance.value.variant`; a `size` key here is read by nothing and the text stays at its default scale.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The value is always a string.** `{{ b_<id>['value'] }}` is the text in the field. The `setValue` method turns whatever it is handed into text first, so passing it an object stores that object's text form rather than the object — bind the exact string you want.

**Email, password and phone fields.** `content.inputType` sets the HTML input type: `email`, `password` (masked), `phone` (`tel`), `number` (a decimal keyboard; the value stays a string) or `text`. For an eye toggle, make `content.inputType` a condition: `defaultValue: "password"` with a `text` branch on a boolean variable an end-slot button flips; while it holds the password shows as text.

**Method ids.** They are `resetTextInput`, `setValue` and `focusTextInput`. Bare `reset` and `focus` are not ids this block answers to.

**Clearing versus resetting.** `resetTextInput` with `{ "resetToDefault": true }` puts the field back to its `defaultValue`. With `false`, or with the payload left out, it empties the field completely even when a default exists — those are two different outcomes from one method.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `blocks/form/fields/string.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/icon-names.md`
- `concepts/slots.md`
<!-- /gen -->
