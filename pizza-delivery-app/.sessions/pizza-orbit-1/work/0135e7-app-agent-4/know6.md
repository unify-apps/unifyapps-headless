=== concepts/pages/page-variables ===
---
title: 'Page variables — declaring a page''s in-memory state slots'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageVariables/ai/validate.ts
instead: actions/set-page-variable.md, concepts/data-binding/page-inputs.md, concepts/data-binding/page-params.md
---

# Page variables — declaring a page's in-memory state slots

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page variables.
- **What it is:** declaring a page's in-memory state slots.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `actions/set-page-variable.md`, `concepts/data-binding/page-inputs.md`, `concepts/data-binding/page-params.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
Declarations live at `properties.pageVariables` on the page, as a map keyed by each
variable's own id — one entry per variable, and the key repeats the `id` inside the entry.

```
properties.pageVariables["var_DSBrc"] = { id: "var_DSBrc", … }
```

**Reading it back gives you a different address from the one you write.** You write
`properties.pageVariables`; a settings read hands the same map back under `settings`, and the
tree view leaves it out entirely — so a reader that checked the tree and saw nothing has not
learned that this page has no variables.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
Declarations are written through `apply_page_edits`, which is the only way to run
any of them. There is no standalone create tool — `create_page_variables`,
`update_page_variables` and `delete_page_variables` are STEPS of that one call, and a
one-step call is the direct way to make a single change.

- **create_page_variables** — `{ name?, type, initialValue?, parentId? }`. Only `type` is
  required. The id and the creation stamp are assigned for you; omit `name` and it
  auto-names `variable<N>`. A name you pass is kept as written or the step is refused — the
  `name` row lists the checks, including the 3-character minimum. Read the envelope back
  for the id, because that is the only handle a binding can use.
- **update_page_variables** — `{ id, set: { name?, type?, initialValue? } }`. A rename reports
  references to the old name as warnings and rewrites nothing.
- **delete_page_variables** — `{ id }`. Reports remaining references as warnings and deletes
  regardless.

An app-wide variable is not a different entity or a different type. It is an ordinary page
variable declared on the GLOBAL page, whose id is `e_global_<interfaceId>`, so making one
means pointing the same call at that page.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageVariables/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `pageVariables.<variableId>.createdTime` | number |  | yes | Epoch milliseconds, stamped by the create verb. Nothing at runtime reads it. It has a row because a reader inspecting an existing page will meet it, not because anyone should write it. |
| `pageVariables.<variableId>.id` | text | no | yes | A binding here is dead config — the id IS the binding handle, so an expression here would be stored as the handle itself and match nothing. The stable handle, minted as `var_` plus a random suffix. **Every binding reaches the variable by this id, never by its name** — `{{ var_<id>['value'] }}` — so a rename leaves working bindings alone. Never write one by hand: `create_page_variables` assigns it and returns it, and an id that names nothing resolves to `undefined` with no error, no warning and no console line. |
| `pageVariables.<variableId>.initialValue` | text |  |  | A STRING for every type — `"42"`, `"false"`, `"{'status':'new'}"` — or a `{{ … }}` expression. Never a raw number, boolean, object or array. The empty string `""` is a legal value too: the platform stores it, and the conversion table says what it becomes for each type. It is evaluated once when the page loads and the result is coerced to the declared `type`; whatever cannot be coerced becomes `undefined`, silently. Omit it and the variable starts `undefined`, which is a real choice rather than a blank. It is also the ONLY part of a variable that persists: the live value lives in memory and resets to this on every reload. |
| `pageVariables.<variableId>.name` | text |  | yes | What a maker sees in the builder, and no binding reads it. Leave it out of `create_page_variables` and the variable is named `variable<N>` for you. A name you pass is stored exactly as written, or the whole step is refused with the reason — it is never adjusted. It must start with a letter, be at least 3 characters long (`me` is refused with "Name must be at least 3 characters long"), and hold only letters, digits and `_`. It must not be a reserved word: JavaScript, SQL and Java keywords, and browser globals such as `window`, `document` and `history`. It must also be free, ignoring case: not the name of another variable, function, block or folder on this page or the global page, of a walkthrough step on this page, or of any data source in the app. The same checks run on a rename. Renaming does not rewrite anything: `update_page_variables` REPORTS references to the old name as warnings and leaves them where they are, which is harmless for the id-based bindings everything actually uses. |
| `pageVariables.<variableId>.parentId` | text |  |  | Groups the variable under a folder in the builder’s left-hand tree. It has no effect on scope, on bindings, or on anything at runtime — a variable is reachable from exactly the places its PAGE makes it reachable from, folder or no folder. The write verbs take it, and passing `null` on an update moves the variable back to the top level. |
| `pageVariables.<variableId>.type` | enum-closed: string, number, boolean, object, array |  | yes | The five values are lowercase and exact; there is no `date`, `integer`, `json` or `any`. It decides two separate things: which `setPageVariable` operations are legal later, and how `initialValue` is turned into a starting value. Changing the type of a variable that already has an `initialValue` re-runs that conversion, so a seed that was valid can silently become `undefined`. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Only `initialValue` is converted; every other key is read exactly as stored.

It is a STRING whatever the declared type says, and it is turned into the starting value once,
when the page loads. **There are two conversion paths and they do not accept the same text.**

| declared `type` | a LITERAL string becomes | a `{{ … }}` result becomes |
|---|---|---|
| `string` | itself. `"false"` stays the text `"false"` | the value as text — unless it is an object, a function or nothing at all, which all become `undefined` |
| `number` | the number, or `undefined` if it is not numeric. An EMPTY string is `0` | the same |
| `boolean` | `"true"` / `"false"` in any casing become the boolean; every other non-empty string is `true` and only the empty string is `false` | the same |
| `object` | JSON, and failing that JS-style syntax — single quotes and unquoted keys are accepted. Anything that is not a plain object becomes `undefined` | a real object only. A STRING is parsed as strict JSON, so JS-style text becomes `undefined` |
| `array` | JSON, and failing that the same JS-style syntax | a real array only. A string is NEVER parsed here, however much it looks like a list |

The last two rows are the split worth remembering: the identical text is accepted written out and
rejected arriving from an expression.

Nothing reports any of this. A value that cannot be converted becomes `undefined`, which is what
an omitted `initialValue` gives you too, so the two are indistinguishable from every binding.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
Declaring a variable adds one entry to the page's variable map and one name at the
context root, reachable as `{{ var_<id>['value'] }}`. Nothing else on the page changes and no
block starts reading it until you bind something.

**Where it can be read is decided by the page it sits on, and the fence is one-way.** A binding
on a page sees that page's own variables AND every global one. A binding at app level — an
app-level data source, an app event, a global-page variable's own seed — sees ONLY the global
ones. So an app-level data source cannot read a page variable, and neither can a second page.
Nothing reports the miss; the expression simply resolves to nothing. If a value has to be reached
from anywhere outside one page, declare it on the global page.

**A public page cannot read global variables.** A page anyone can open without signing in loads
without the global page, so every app variable resolves to nothing there, silently. Declare what a
public page needs — its constants, its field values, its touched flags — on that page itself, even
when another public page repeats the same constant.

**Deleting one changes nothing else either.** Every binding that referenced it stays exactly as it
was and now resolves to `undefined`, silently. The delete step reports those references as
warnings, and acting on them is yours to do.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
No key here points at another entity, so there is no id to fetch first.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**One stored declaration, as it sits on the page**

```
"pageVariables": {
  "var_DSBrc": {
    "id": "var_DSBrc",
    "name": "show_pan",
    "type": "boolean",
    "createdTime": 1750196246281,
    "initialValue": "false"
  }
}
```

**Reading it — always by id, always through value**

```
{{ var_DSBrc['value'] }}
```

**An object seed, written as a literal**

```
"initialValue": "{'status':'new','retries':0}"
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A page variable is not storage.** Only `initialValue` is written to the page. The live
value lives in memory and is thrown away on every reload, so anything that has to survive one
belongs in local storage or a user preference instead.

**The starting value can be decided somewhere you cannot see from the page.** When an outside
seed supplies a value for a variable — the app-variable values a delta-matrix hand-off carries —
that value wins and `initialValue` is never evaluated at all. A page whose JSON plainly says
`"initialValue": "false"` can therefore start at something else, and nothing on the page records
that it happened.

**A seed expression is evaluated against a deliberately thin context.** It can read blocks, page
inputs, page params, and the whole app state including global variables. It cannot read this
page's other variables — that map is empty at the moment seeds are computed — and if the context
is not ready at all, evaluation is skipped and the variable simply starts `undefined`.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `pageVariables.<variableId>.id` — Reading a variable by its name. `{{ show_pan['value'] }}` resolves to nothing at all, because the context root is keyed by id — and the binding stores fine, so nothing reports it. Fetch the id from `get_page_outlines` and write `{{ var_<id>['value'] }}`.
- `pageVariables.<variableId>.initialValue` — Writing the same object text in an expression that worked as a literal. A literal `"{'a':1}"` is accepted — single quotes and unquoted keys are converted for you — but the identical text arriving from a `{{ … }}` is parsed as strict JSON, fails, and lands as `undefined`. An array is worse: an expression that resolves to a STRING is never parsed at all, whatever it looks like. Have the expression resolve to a real object or array.
- `pageVariables.<variableId>.initialValue` — Seeding one variable from another. An initialValue expression is evaluated against a context whose page-variable map is EMPTY, so `{{ var_<other>['value'] }}` reads nothing — even though the same expression works everywhere else on the page. Global variables are the exception and do resolve, because they arrive with the app state.
- `pageVariables.<variableId>.initialValue` — Reading `"0"` into a boolean and expecting false. Only `"true"` and `"false"` (any casing) are parsed as words; every other non-empty string is truthy, so `"0"` and `"no"` both start the variable at true. And for a number, an EMPTY string is 0 rather than undefined.
- `pageVariables.<variableId>.parentId` — Setting it to change where a variable can be read. Scope is decided by which page holds the variable and nothing else; moving it between folders changes what a maker sees in a tree and no behaviour at all.
- `Page variables` — Treating an app variable as its own kind of thing. There is no app-variable entity and no sixth type — an app variable is this same declaration written on the global page, and the only difference is who can read it.
- `Page variables` — Expecting a page variable to survive a reload because its value is in the page JSON. What is in the JSON is the SEED. The value resets to it every single time the page loads.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Renaming is safe; re-typing is not.** Bindings address the id, so a rename cannot
break one. Changing `type` re-runs the conversion over the stored `initialValue`, so a seed
that was valid under the old type can quietly become `undefined` under the new one. Read the
variable back after a type change.

**Checking your work.** Read the config back with `get_page_outlines`; do not judge it by what the
builder canvas shows. The declaration is the only part of a variable that is stored, so the
config read-back is the whole evidence available.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `actions/set-page-variable.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/data-layer.md`
- `concepts/global-page.md`
<!-- /gen -->

