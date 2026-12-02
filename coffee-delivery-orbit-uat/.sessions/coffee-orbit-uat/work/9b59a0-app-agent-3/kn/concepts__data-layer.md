
---
title: 'Data layer — writing a page''s rules once, as constants and one validator that every block reads'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/dataLayer/ai/validate.ts
---

# Data layer — writing a page's rules once, as constants and one validator that every block reads

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Data layer.
- **What it is:** writing a page's rules once, as constants and one validator that every block reads.
- **Shape:** It stores no config of its own. What matters is the sequence of calls, and the order they have to happen in.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
Nothing of its own. A data layer is ordinary page config arranged one way: page
variables in a `constants` folder, one manual page function in a `validation` folder, and
blocks and actions that read that function's result. Every piece is written with
`apply_page_edits` steps (`create_folders`, `create_page_variables`, `create_page_functions`)
and `update_event_actions`; each piece's keys are on its own sheet.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**The rule: business logic is written once, and everything else reads it.** A
pattern, a limit, a message or a rule appears in exactly one place on the page. No block, no
condition and no action repeats it. Build it in this order.

**1. Constants.** Make a `constants` folder and declare each fixed value as a page variable with a
plain literal `initialValue` — patterns (`EMAIL_PATTERN`), limits (`PASSWORD_MIN_LENGTH`),
messages (`MSG_INVALID_EMAIL`), defaults (`DEFAULT_DIAL_CODE`). No `{{ }}` in a constant: it is
the value, not a computation. Upper-case names make them easy to tell from state.

- **On a public page** (anyone can open it without signing in) the constants stay on that page. A
  public page cannot read app variables, so a constant on the global page reads as nothing there.
  Two public pages that need the same pattern each declare their own.
- **On pages only a signed-in person reaches**, a constant several pages share may live on the
  global page instead.

**2. One validator per page.** Make a `validation` folder and one page function in it with
`runBehaviour: "manual"`. It reads the constants, the field variables and the touched flags, and
returns one object:

```
{ <field>: { valid, error }, …, canContinue }
```

- `valid` — whether the field's value passes its rule.
- `error` — the message to show: the field's message only when the field has been touched, is not
  empty and is invalid; otherwise `""`. So no message appears before the person has done anything.
- `canContinue` — whether the main action may run.

A function takes no arguments; it reads page state. So run it with `triggerFunction` after the
state it reads has changed: on each field's `onChange` right after the action that writes the
field variable, on each field's `onBlur` right after the action that sets its touched flag, and
once on the page's `onPageLoad`. `triggerFunction` waits for the body to return, so the next
action in the chain already sees the new result. Write the body readable — one statement per line,
two-space indent.

**3. Blocks only read results.** A caption binds `{{ func_<id>['value']['email']['error'] }}` and
is visible while that text is not empty. An input's red border reads the same `error`. The main
button's `appearance.disabled` is a condition on `canContinue`. Not one regex, length check or
message is written into a block or an action.

**4. One plain action chain per button.** A button's `onClick` is one straight sequence with no
`runCondition` on any step. When a button would do different things in different modes, render one
button per mode, each with its own `visibility` and its own plain chain, instead of one button
whose chain branches on conditions.

**5. List shaping lives in a manual function too.** Filtering, sorting or reshaping a list is the
same idea: one manual function does it, and the block binds the plain reference
`{{ func_<id>['value'] }}`. The recipe is in `concepts/functions.md`.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/dataLayer/ai/validate.ts -->
— none
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
A constant's `initialValue` is converted once, when the page loads, by its
declared `type`: a `number` becomes the number, and a `string` stays as written unless its text
is itself valid JSON. That text is parsed first and turned back into text, so `"12.50"` becomes
`"12.5"`, and `"null"`, a list or an object leaves the constant empty. Store a pattern as a
`string` and build the test in the validator with `new RegExp({{ var_<id>['value'] }})`; inside a
function body the braces are removed and the inside is ordinary code, so the pattern arrives as
the string it is. In stored JSON a backslash in a pattern is written twice (`"\\s"` for `\s`).

The validator's result is read at `{{ func_<id>['value'] }}` and is `undefined` until its first
run, which is why the button condition in *Notes* disables on anything but `true`.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
Changing a rule is one edit — the constant or the validator body — and every
caption, border and button follows on the next run. Adding a field is a variable, a touched flag,
two trigger pairs and one more key in the returned object; nothing else on the page changes.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
This is a sequence, not a set of keys. The verbs are in *Working with it*; nothing has to be resolved before you start.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**Step 1 — the two folders, one call (folders are one level deep)**

```
apply_page_edits({
  pageId: "<entryPageId>",
  steps: [
    { tool: "create_folders", args: { folders: [{ name: "constants" }, { name: "validation" }] } }
  ]
})
// read the minted ids back — say fd_constants and fd_validation
```

**Step 2 — the constants: plain literal initial values, in the constants folder**

```
{ tool: "create_page_variables", args: { variables: [
  { name: "EMAIL_PATTERN", type: "string", parentId: "fd_constants",
    initialValue: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$" },
  { name: "PHONE_PATTERN", type: "string", parentId: "fd_constants", initialValue: "^[0-9]{6,14}$" },
  { name: "MSG_INVALID_EMAIL", type: "string", parentId: "fd_constants",
    initialValue: "Enter a valid email address" },
  { name: "MSG_INVALID_PHONE", type: "string", parentId: "fd_constants",
    initialValue: "Enter a valid phone number" },
  { name: "DEFAULT_DIAL_CODE", type: "string", parentId: "fd_constants", initialValue: "+971" }
] } }
```

**Step 3 — the one validator, a manual function in the validation folder. It takes no arguments: it reads the constants, the field variables and the touched flags**

```
const mode = {{ var_entryMode['value'] }};
const email = ({{ var_email['value'] }} || '').trim();
const phone = ({{ var_phone['value'] }} || '').trim();

const emailValid = new RegExp({{ var_EMAIL_PATTERN['value'] }}).test(email);
const phoneValid = new RegExp({{ var_PHONE_PATTERN['value'] }}).test(phone);

let emailError = '';
if ({{ var_emailTouched['value'] }} && email !== '' && !emailValid) {
  emailError = {{ var_MSG_INVALID_EMAIL['value'] }};
}

let phoneError = '';
if ({{ var_phoneTouched['value'] }} && phone !== '' && !phoneValid) {
  phoneError = {{ var_MSG_INVALID_PHONE['value'] }};
}

return {
  email: { valid: emailValid, error: emailError },
  phone: { valid: phoneValid, error: phoneError },
  canContinue: mode === 'email' ? emailValid : phoneValid,
};
```

**Step 4 — the email field's onChange: write the value, then re-run the validator (onBlur is the same pair, writing var_emailTouched "true")**

```
[
  {
    "actionType": "setPageVariable",
    "payload": {
      "variableId": "var_email",
      "operationDetails": { "operation": "SET", "value": "{{ b_emailInput['value'] }}" }
    }
  },
  { "actionType": "triggerFunction", "payload": { "functionId": "func_validateEntry" } }
]
```

**Step 5 — the email caption reads the validator's message, and shows only when there is one**

```
{
  "component": {
    "componentType": "Typography",
    "content": { "type": "PLAIN_TEXT", "value": "{{ func_validateEntry['value']['email']['error'] }}" }
  },
  "visibility": {
    "value": "conditions",
    "conditions": {
      "type": "filter",
      "payload": {
        "operator": "AND",
        "filters": [
          {
            "property": "{{ func_validateEntry['value']['email']['error'] }}",
            "filter": { "operator": "MIN_LENGTH", "value": "1" }
          }
        ]
      }
    }
  }
}
```

**Step 6 — the email Continue: shown in email mode, disabled until the validator says yes (including before its first run), one plain chain**

```
{
  "component": {
    "componentType": "Button",
    "appearance": {
      "disabled": {
        "type": "filter",
        "payload": {
          "operator": "AND",
          "filters": [
            {
              "property": "{{ func_validateEntry['value']['canContinue'] }}",
              "filter": { "operator": "NOT_EQUAL", "value": "true" }
            }
          ]
        }
      }
    }
  },
  "visibility": {
    "value": "conditions",
    "conditions": {
      "type": "filter",
      "payload": {
        "operator": "AND",
        "filters": [
          { "property": "{{ var_entryMode['value'] }}", "filter": { "operator": "EQUAL", "value": "email" } }
        ]
      }
    }
  }
}
// onClick: setPageVariable submitting "true" → emitPageEvent onNavigate { step: "tab_password",
// email } → setPageVariable submitting "false". The phone Continue is a second Button, visible when
// var_entryMode EQUAL "phone", reading the same canContinue, with its own chain to the code step.
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Pick conditions that are safe before the first run.** Disable a button with
`canContinue` NOT_EQUAL `"true"`, not EQUAL `"false"`: before the validator has run the value is
`undefined`, which is not `false`, so the EQUAL form leaves the button enabled. Show a caption with
`MIN_LENGTH "1"` on the error, which is false for `""` and for `undefined` alike.

**A validator that throws reads as "cannot continue".** On a throw the function's `value` is
`undefined` and `['error']` holds the failure, so a button gated as above stays disabled and no
step moves on bad data.

**On a mobile app, check the design against what the Form block cannot do before choosing it.**
The phone renders the same Form, and four things a sign-up design often asks for are out of reach.
Field errors appear only after the first `submitForm` or `validateForm` — never when a field
loses focus — and from then on after every change, on every field at once. Every field label takes
ONE form-wide style from `appearance.fieldTitle` (variant, weight, colour; no line height), and the
gap between a label and its field is a fixed 6 points. The error line is text only, with no icon.
And one Form cannot be split across steps: a stepped flow needs one Form per step, or standalone
fields. When a design needs any of these — errors after blur, an icon in the error row, per-field
label type, steps — build standalone TextInputs with their label add-on and this page's validator
instead.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `Data layer` — Writing the same pattern in a caption's visibility, an input's border colour and a button's disabled condition. Three copies drift: the next change fixes one and the page disagrees with itself. Test it once in the validator and read the result in all three.
- `Data layer` — Putting a public page's constants on the global page. A public page cannot read app variables, so every constant reads as nothing there and every rule built on it quietly fails.
- `Data layer` — One button whose `onClick` chain carries a `runCondition` per mode. Render a button per mode with its own `visibility`, each with one plain chain.
- `Data layer` — Expecting the validator to run by itself. It is manual: a field change does nothing until a `triggerFunction` after the write re-runs it, and the page shows nothing until the `onPageLoad` trigger.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**The worked example — the WASL sign-in Entry step.** One page takes an email or a
phone number, switched by an `entryMode` variable. Its `constants` folder holds `EMAIL_PATTERN`,
`PHONE_PATTERN`, `MSG_INVALID_EMAIL`, `MSG_INVALID_PHONE` and `DEFAULT_DIAL_CODE`; its
`validation` folder holds `validateEntry`. The email and phone fields each write their variable and
re-run `validateEntry` on change, and set their touched flag and re-run it on blur. Each caption
reads its field's `error`. There are TWO Continue buttons: the email one is visible in email mode
and moves to the password step; the phone one is visible in phone mode and moves to the code step.
Both are disabled by the same `canContinue`, and each runs one plain chain. The Examples section
has every piece.

**Reviewing a page for this.** Search the page's blocks and actions for a regex, a `.length`
comparison or a message string. Each hit is a rule written in the wrong place: move it into the
validator (or a constant) and bind the result.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `actions/set-page-variable.md`
- `actions/trigger-function.md`
- `ai-editing/condition-objects.md`
- `blocks/form.md`
- `concepts/appearance-styles.md`
- `concepts/bindings.md`
- `concepts/folders.md`
- `concepts/functions.md`
- `concepts/global-page.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->

