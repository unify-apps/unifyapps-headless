=== blocks/link ===
---
title: 'Link — send someone somewhere, as text or as a whole clickable area'
type: reference
surface: block
generatedFrom: packages/blocks/src/Link/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md
instead: Button, Typography, Card
---

# Link — send someone somewhere, as text or as a whole clickable area

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Link` — builder label "Link", category Basic.
- **Kind:** composite.
- **Not to be confused with:**
  - `Button` — the block for an ACTION — submitting, saving, opening a modal — with its own variants and loading state. A Link is for going somewhere. When the thing being clicked changes data rather than location, it is a Button.
  - `Typography` — plain text. A Link is Typography that navigates; if there is no destination and no click behaviour, it should be a Typography.
  - `Card` — a framed container. A `block`-type Link and a Card both wrap content, but the Link makes the whole area navigate — put a Card INSIDE a block-type Link when you want both.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Two blocks in one, chosen by `content.type`.**

`inline` — the default, and what an absent key behaves as — is a piece of clickable
text. `create_block` with `componentType: "Link"` gives you one already saying
"Click here", underlined on hover and coloured brand. Set `content.url` and
`content.label` and it is finished.

`block` turns the whole link into a clickable AREA. Setting that value creates a
`body` slot for you, already holding a Stack with a text block inside it, and the
link then renders that slot instead of its label. This is how a whole card becomes
one link. Set the value and read the slot back with `get_slot_options` — never
author the slot yourself.

A Link needs no `content.url` to be useful: with an `onClick` wired and no url it
is a text button that navigates nowhere.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Link/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.label` | text |  |  | The words the user reads. Absent, the link falls back to showing the raw `content.url`, so a link with neither renders as nothing clickable at all. In `block` mode this is only a FALLBACK: it is used when the body slot is empty and ignored the moment the slot holds something. |
| `content.openInNewTab` | object |  |  | Whether the link opens in a new tab, and the one key on this block that is never written as a bare value. It is always an OBJECT: `{ "value": true }` to open a new tab, `{ "value": false }` for the seeded off state, or `{ "value": "conditions", "conditions": <condition object> }` to let the data decide. A bare `true` is not a shorter spelling of the first — it makes the whole block fail to render, so the link disappears rather than opening in the wrong place. A `{{ }}` binding fails the same way for the same reason: it has to resolve to one of the three OBJECTS, and one resolving to a plain boolean takes the block down, so make this follow the data with the `conditions` form rather than with a binding. An empty `{}` is worse than useless: it matches none of the three and opens a new tab anyway. Absent is the safe way to say no. Turning it on also adds `rel="noopener noreferrer"`, so the new tab cannot reach back into the app. |
| `content.type` | enum-closed: inline, block |  |  | Which of the two shapes this link takes. `inline` is a piece of clickable text and is what an absent key behaves as. `block` turns the whole link into a container and renders whatever is in its `body` slot instead of the label — a card, a row, an image, anything. Setting `block` CREATES that slot for you, already holding a Stack with a "Click here" text inside it, so read the slot back with `get_slot_options` rather than authoring it. Setting it back to `inline` DELETES the body slot and everything inside it, with no warning and no way back — move anything worth keeping out first. |
| `content.url` | text |  |  | Where the link goes. Absent, the link still renders and still fires its `onClick`, it just navigates nowhere — so a Link used purely to trigger an action is a legitimate thing with no `url` at all. An in-app path and an outside address both work here. Note that this is a plain address, not an action: to decide the destination at runtime, bind it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | any |  |  | The link colour. The built-ins are `brand`, `neutral` and `error`, and `brand` is both the seeded value and what an absent key behaves as. A themed app can add its own colours to this key, so a value outside the three is not necessarily wrong and nothing refuses one. The value is not a colour the block paints — it is handed to the theme as a styling hook, so a value the app's theme does not define paints nothing of its own and the link is left showing whatever `appearance.styles.color` gives it, which on a new Link is the seeded brand token. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. Greys the link out and stops it navigating. A plain `true`/`false`, a `{{ }}` binding resolving to one, or a condition object (`{ "type": "boolean", "payload": true }`). It is NOT the `{ "value": … }` wrapper `content.openInNewTab` takes: an object of that shape is no condition, stays truthy, and disables the link for good. |
| `appearance.endDecorator` | icon name +conditional |  |  | An icon beside the text. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action. An unknown id a `{{ }}` binding resolves to renders no icon and the link is otherwise unaffected. This key also takes a conditional value object, so the icon can follow the data. Drawn at the END of the text instead of before it. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.startDecorator` | icon name +conditional |  |  | An icon beside the text. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action. An unknown id a `{{ }}` binding resolves to renders no icon and the link is otherwise unaffected. This key also takes a conditional value object, so the icon can follow the data. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Link's own panel offers layout, visibility and rotation, and the block additionally reads the four text-colour keys its seed writes — `color`, `hoverColor`, `activeColor` and `fontWeight`. Read a key's legal values with `get_style_options`. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. A new Link is seeded with three of these already set — `color: "text-brand-tertiary"`, `hoverColor` and `activeColor` — which is what gives it its link colouring. Changing `appearance.color` does NOT clear them, so a link that still looks brand-coloured after a colour change is one whose seeded style keys are still in place; clear them too. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.underline` | enum-closed: none, hover, always |  |  | When the underline shows: `none`, `hover` or `always`. Seeded `hover`. It is the only thing that marks the text as clickable when the colour is the same as the surrounding text, so `none` on a neutral-coloured link leaves nothing to tell a reader it is a link. |
| `appearance.variant` | any |  |  | The text size and style, from the shared typography scale — the same values a Typography block takes, `text-sm` being the seeded one. It is applied as a class alongside the link's own, so it sets the size and the line height together. |
| `appearance.weight` | any |  |  | The font weight, from the shared typography scale, `regular` being the seeded one. Set it with `variant` rather than reaching for `appearance.styles.fontWeight`, which is a second way to say the same thing. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A raw `{{ }}` boolean string is not a condition object and does nothing there.
- An appearance key this block does not know is not ignored — it is passed through as a theme VARIANT DIMENSION. `Link.tsx` collects every appearance key outside its own known set and turns each into a `data-` attribute the theme styles against. So a misspelled appearance key does not error and does not warn; it becomes a styling hook nobody defined, and the setting it was meant to be simply never happens.
- The body slot exists only while `content.type` is `block`. Placing a block into it on an `inline` link stores the slot and renders none of it, and the next switch of `content.type` deletes it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Composite:** flagged composite, but no scaffold is registered here — see **Notes** for what a fresh block actually contains (a composite flag alone does not mean children are planted at create).
- **Addressing:** One slot, `body`, and it exists only while `content.type` is `block`. Do not create it — set `content.type: "block"` and read the slot back with `get_slot_options`, which returns it as `autoManaged` with `content.type` named as what drives it.
- **Accepts:** any block, at any depth — the slot arrives holding a Stack, so place into that.
- **How many:** exactly one block in the slot, which is why the scaffold puts a Stack there.
- **Notes:** Switching `content.type` back to `inline` DELETES the slot and its whole subtree. Nothing warns and nothing is recoverable, so move anything worth keeping out of the slot first.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.body` | Stack | Panel label "Body". |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the link, on both shapes. It fires alongside the navigation rather than instead of it, so a link with a `content.url` AND an `onClick` does both — leave the url out when the click should only run the action. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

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
Link declares no state schema, but its runtime state mirrors its STORED config, so
`{{ <id>.content.url }}` and `{{ <id>.appearance.disabled }}` both read back. What
comes back is what is stored, NOT what the block rendered: a key holding a `{{ }}`
expression hands that expression's text back rather than its value. A Link holds no
user data either — nobody types into it and it remembers nothing about being
clicked — so there is no "was this clicked" value to read. Count clicks by wiring
`onClick` to something that stores a value.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Link",
  "content": {
    "type": "inline",
    "label": "Click here",
    "openInNewTab": {
      "value": false
    }
  },
  "appearance": {
    "variant": "text-sm",
    "weight": "regular",
    "color": "brand",
    "underline": "hover",
    "disabled": false,
    "styles": {
      "color": "text-brand-tertiary",
      "hoverColor": "hover:text-brand-secondary",
      "activeColor": "active:text-brand-secondary"
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**`appearance.disabled` and `content.openInNewTab` take OPPOSITE shapes, and they sit
two lines apart.** `openInNewTab` is always a `{ "value": … }` wrapper and never a bare
boolean; `disabled` is a bare boolean, a `{{ }}` binding or a condition object
(`{ "type": "boolean" | "filter", "payload": … }`, the shape its panel writes), and
never a `{ "value": … }` wrapper. Swap them and both fail, in different ways. A
`{ "value": false }` wrapper at `disabled` is no condition, an object is truthy,
and the link is disabled forever. A bare boolean at `openInNewTab` is worse: the
block does not render at all, so the link disappears off the page.

**Going back to `inline` destroys the body.** The switch to `block` builds a slot
and the switch back deletes it, along with every block anyone put inside. There is no
warning and no undo through the tools, so treat a type change on an existing
block-type link as a delete.

**A misspelled appearance key does not fail loudly — it becomes a theme hook.** This
block collects every appearance key it does not recognise and turns each into a
styling attribute for the theme. So `appearance.colour`, `appearance.textColor` or
`appearance.underlineStyle` are all accepted, all silent, and all do nothing. If a
setting is not taking effect, check the key against the contract table before
checking the value.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.openInNewTab` — Writing `content.openInNewTab: true`. It is not a shorter form of `{ "value": true }` — a bare boolean takes the whole block down, so the link vanishes instead of opening in the wrong place.
- `content.type` — Creating the `body` slot by hand. It is driven by `content.type` — set the value and read the slot back with `get_slot_options`, which returns it as `autoManaged`.
- `content.type` — Switching back to `inline` to "simplify" a block-type link. That DELETES the body slot and every block inside it.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The label is a fallback chain, not a required key.** What renders is `content.label`, and failing that `content.url`. So a link with a url
and no label shows the raw address as its text, which is rarely what anyone wants and
is easy to miss when the address is short.

A link with NEITHER renders nothing at all — an empty clickable region with no text
in it. That is the state to check for when a link "disappeared".

In `block` mode the label is the fallback for the SLOT: it shows while the body slot
is empty and is ignored the moment anything is in there. So a block-type link that
still shows "Click here" has an empty body.

**A new tab, safely.** `content.openInNewTab` is ALWAYS wrapped. There are exactly three shapes:

```json
{ "value": true }
{ "value": false }
{ "value": "conditions", "conditions": { … a condition object … } }
```

A bare `true` is not a shorthand for the first: it makes the block fail to render
outright, so the link disappears rather than opening in the wrong place. An empty
`{}` matches none of the three and opens a new tab anyway, which is the opposite of
what an empty object looks like it means. Leave the key out when you want the same
tab.

Turning it on also sets `rel="noopener noreferrer"`, so the page you open cannot
reach back into the app. That is automatic and there is no key that turns it off,
which is the right default and worth knowing when someone asks why a popup cannot
talk to its opener.

**The seeded colour lives in two places.** A new Link carries `appearance.color: "brand"` AND three style keys that also colour
it — `styles.color`, `styles.hoverColor` and `styles.activeColor`, all pointing at
brand tokens.

So changing `appearance.color` alone often looks like it did nothing: the seeded
style keys are still there and still painting. Clear them, or set them to the new
colour, when you change the link's colour.

`appearance.color` itself is theme-extensible — `brand`, `neutral` and `error` are
the built-ins, and a themed app may define more — so a value outside the three is not
automatically a mistake.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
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
=== blocks/table/columns/date ===
---
title: 'Date column (DATE) — a date or date and time, its format grammar, and the timezone it renders in'
type: reference
surface: column
generatedFrom: packages/blocks/src/common/ai/tableColumns/types/date.ts
partOf: Table
requiresParent: false
requires: blocks/table/columns/common.md
---

# Date column (DATE)

Stored by: `Table`, `GroupTable`, `NestedTable`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a table's `columns` array, with `type` set to `DATE` or `DATE_ONLY`.
It prints one moment in time as text — a created-at stamp, a due date, a renewal day.

**`DATE` and `DATE_ONLY` render identically.** Same component, same code, same output for the
same value and the same format. Nothing clamps a `DATE_ONLY` column to a date: give it a format
with a time in it and it prints the time. They differ in one thing you can act on — when the
column is `editable`, `DATE_ONLY` opens a calendar and `DATE` opens a calendar with a clock.
Choose `DATE_ONLY` when the time of day is meaningless, and set a date-only `format` to match,
because that is the only thing that will.

A complete stored column:

```json
{
  "id": "_a4k9d",
  "label": "Created at",
  "type": "DATE",
  "fieldKey": { "path": "created_at", "key": "created_at" },
  "addOns": {
    "format": "mdyhma",
    "dateFormat": "iso8601",
    "fallbackValue": "Never"
  },
  "columnComponentProps": {
    "appearance": { "width": 180, "align": "left", "variant": "text-sm", "weight": "regular" }
  },
  "columnAddOns": { "tooltip": { "type": "overflow" } }
}
```

`id`, `label`, `fieldKey`, `value`, `visibility`, `editable`, `permissions`, the sizing
keys and `columnAddOns` are the shared wrapper every column carries, documented in
`blocks/table/columns/common.md`. Only the keys below are this type's own. The table that holds this array is
`blocks/table.md`.

Two neighbours are easy to reach for by mistake. A length of time — "4h 12m", how long a job ran —
is a different type, `blocks/table/columns/time.md`. A wall-clock time with no date attached — "09:30",
an opening hour — is `blocks/table/columns/time-only.md`.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/tableColumns/types/date.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.columns[].addOns` | object |  |  |  |
| `content.columns[].addOns.dateFormat` | enum-closed: iso8601, unix |  |  | What an inline edit WRITES BACK, which is a different question from how the cell reads. `iso8601` stores an ISO string, `unix` stores epoch milliseconds — the name says unix, the value is milliseconds, not seconds. Omitted, epoch milliseconds. It changes nothing on screen and nothing on a read-only column; set it to match what the rest of your data holds, or an edited row comes back in a different shape from every other row. |
| `content.columns[].addOns.fallbackValue` | text |  |  | What the cell shows when the row has NO value here — `null` or `undefined` only. An empty string, a `0` and a `false` are all values, so they render as themselves and never reach this. Omitted, the cell is simply blank. It prints as plain text, with none of the formatting the column type would have given a real value — no pill, no symbol, no date format. A fallback SLOT on the column wins over this string when it holds any blocks. |
| `content.columns[].addOns.format` | text |  |  | How the date is printed, and the only key that decides it. Two grammars in one: a preset NAME, or a date-fns format string written out in full — `"dd/MM/yyyy"`, `"MMM d, h:mm a"`. Omitted, dates print as `MM/dd/yyyy H:mm` — 24-hour, and the hour carries no leading zero, so nine in the morning is `9:00` and not `09:00`. Presets, with what each prints for one instant: `dmyhms` → `20 Mar 2024, 16:05:09` · `dmhms` → `20 Mar, 16:05:09` · `dmyhma` → `20 Mar 2024, 16:05 PM` · `dmyhm` → `20 Mar 2024, 16:05` · `hhmm` → `16:05` · `mdyhma` → `Mar 20, 2024 4:05 PM` · `mdhma` → `Mar 20, 4:05PM` · `mdyhm` → `03/20/2024 16:05` · `Mdy` → `March 20, 2024` · `dMy` → `20 Mar 2024` · `yyyyMMdd` → `2024-03-20` · `ddMMyyyy` → `20-03-2024` · `ddMMyyyyhma` → `20-03-2024 4:05 PM` · `ddMMM` → `20 Mar` · `dMMM` → `20 Mar` · `iso` → `2024-03-20T16:05:09+00:00` · `hma` → `4:05 PM` · `DayMMddyyyy` → `Wednesday, 03-20-2024`. Two more print a phrase rather than a date: `relative-time-to-now` gives `about 5 hours` (no "ago"), `relative-time-ago` gives `8 hours ago`. `YYYY`, `YY`, `DD` and `D` read as the calendar year and day of the month, so `"DD/MM/YYYY"` prints the same as `"dd/MM/yyyy"`; `YYY` is the week-numbering year and prints the next year for the last days of December. A format string date-fns cannot read — `"Month"`, `"dd MMM of yyyy"`, anything with a stray unquoted letter — makes every row print its RAW stored value instead, so a column of timestamps shows `1710950709000` and nothing is reported. |
| `content.columns[].columnComponentProps` | object |  |  |  |
| `content.columns[].columnComponentProps.appearance.color` | any |  |  | The text colour, as a colour token. Resolve one with `get_color_tokens` and write it back verbatim. This key also accepts a condition object, so the colour can vary per row — no other appearance key on this type does. Omitted, the cell inherits the table's own text colour. A token that names nothing is used as written and paints nothing, with no error. |
| `content.columns[].columnComponentProps.appearance.fontFamily` | any |  |  | A font utility CLASS, not a font name — `font-mono`, `font-serif`. It is dropped into the cell's class list exactly as written, so a real font name produces a class that matches no rule and the text keeps the table's font. |
| `content.columns[].columnComponentProps.appearance.variant` | any |  |  | The text size. Built in: `display-2xl`, `display-xl`, `display-lg`, `display-md`, `display-sm`, `display-xs`, `text-xl`, `text-lg`, `text-md`, `text-sm`, `text-xsm`, `text-xs`, `text-xxs`, `text-xxxs`, `text-code-xs`, `text-code-xxs`, `text-code-xxxs`, `para-md`, `para-xmd`, `para-sm`, `para-xs`. Omitted or empty, `text-sm`. A theme can add sizes beyond this list, so an unfamiliar name is not necessarily wrong — but a name nothing knows renders the text unstyled at whatever size it inherits, and nobody is told. |
| `content.columns[].columnComponentProps.appearance.weight` | enum-closed: thin, extra-light, light, regular, medium, semi-bold, bold, extra-bold, black |  |  | How heavy the text is. Omitted or empty, `regular`. |
<!-- /gen -->

## What the cell renders

<!-- gen:authored-what-the-cell-renders source=knowledge.prose.ts -->
With no `format` set — so `MM/dd/yyyy H:mm`, 24-hour, no leading
zero on the hour — for a viewer whose clock is UTC:

| stored value | the user sees |
| --- | --- |
| `"2024-03-20T16:05:09Z"` | `03/20/2024 16:05` |
| `"2024-03-20"` | `03/20/2024 0:00` — and `03/19/2024 20:00` in New York |
| `1710950709000` (epoch ms) | `03/20/2024 16:05` |
| `"1710950709000"` (the same as text) | `03/20/2024 16:05` |
| `1710950709` (epoch seconds) | `01/20/1970 19:15` |
| `true` | `01/01/1970 0:00` |
| `"20-03-2024"` | `20-03-2024` — printed back untouched |
| `"hello"` | `hello` — printed back untouched |
| `""` | an empty cell |
| `0` | an empty cell |
| `null`, or the field missing | `addOns.fallbackValue`, or the column's fallback slot |

Only `null` and a missing field reach the fallback. An empty string, a `0` and an unreadable
string are all VALUES, so they render as themselves — blank or verbatim — and no fallback and no
message appears. That is the shape to watch for: a column that looks half-populated is usually a
column whose empty rows hold `""` rather than nothing.

The cell is text, and it is always cut off at one line rather than wrapped. Give the column
`columnAddOns: { "tooltip": { "type": "overflow" } }` if the format can outgrow the width.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Three keys are called some kind of format and only the two inside `addOns` do
anything.** `addOns.format` decides how the cell is PRINTED. `addOns.dateFormat` decides what
an inline edit WRITES BACK. Both sit inside `addOns`; a `format` or `dateFormat` written at
the column root is a different key that this table never reads, and it looks exactly like a
configured column while every row keeps the default format.

**Epoch SECONDS render as January 1970, on every row, with nothing reported.** The cell never
inspects the size of a number: a number is milliseconds since 1970, always, and there is no
guessing between the two units. A column fed Unix seconds — the shape most backends return —
shows `01/20/1970` for a value that means March 2024. Multiply in the column's `value`
expression instead of changing the format: `{{ b_<tableId>['context']['currentRow']['created_at'] * 1000 }}`.

**Two people can see two different days for the same row.** Formatting happens in the VIEWER's own
timezone, read off their browser, and there is no timezone setting on the column or on the table. A
stored date-only string like `"2024-03-20"` counts as midnight UTC, so a viewer in New York sees
`03/19/2024`. A stored instant — ISO with an offset, or epoch — shifts only the clock time, which
still crosses midnight for someone. Nothing on this column can pin the display to one zone: if
every viewer must read the same day, format the string upstream and show it in a `TEXT` column.

**Month and day names are always English.** `March`, `Wednesday`, `Mar` — whatever language
the app is running in, because no locale ever reaches the formatter. In a localised app prefer a
numeric format such as `yyyyMMdd` or `ddMMyyyy`.

**A format string the platform cannot read does not fall back to the default.** It makes every row
print its own raw stored value, so a column of timestamps turns into a column of numbers like
`1710950709000`. Words must be quoted: `"dd MMM 'of' yyyy"` works and `"dd MMM of yyyy"` does not.

**A long date cannot wrap, and neither text key changes that.** A date cell always
cuts long text off at one line. `columnComponentProps.appearance.truncate` and `.textOverflow`
are stored and not read on this type. To let a clipped date be read in full, set
`columnAddOns.tooltip` to `{ "type": "overflow" }`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/columns/common.md`
- `blocks/table/columns/time-only.md`
- `blocks/table/columns/time.md`
- `concepts/config-key-grammar.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.columns[].addOns.format` — Using a relative preset on a column whose values are not all dates. `relative-time-ago` and `relative-time-to-now` read ISO strings and epoch milliseconds (as numbers or text), but text the date parser rejects (a word) makes the cell THROW while rendering, where every other format prints the raw value instead. An empty or blank string does not throw: it prints as decades ago (1 January 1970).
- `content.columns[].addOns.format` — Binding this key on a column that is also `editable`. A `{{ }}` here is evaluated per row for DISPLAY, but pasting or bulk-editing parses the typed text against the un-evaluated expression, so the paste is read against nonsense and silently discarded. Keep `format` a plain string wherever cells can be edited.
- `content.columns[].columnComponentProps.appearance.color` — Writing `null` at a column's `appearance.color` to mean "no colour". The helper that reads it treats `null` as a condition object and throws while the cell is rendering. To mean no colour, leave the key out.
- `content.columns[].columnComponentProps.appearance.fontFamily` — Putting a font name in `fontFamily` — `"Inter"`, `"Helvetica, sans-serif"`. The value is used as a CSS class, so a font name does nothing at all and nothing reports it. Write a font utility class instead.
<!-- /gen -->
=== concepts/icon-names ===
---
title: "Icon names — how to get a name that renders, for any key that takes one"
type: reference
surface: concept
---

# Icon names — how to get a name that renders, for any key that takes one

Many keys across many blocks hold an ICON NAME: an Icon block's
`content.icon`, a Button's `startDecorator`, a Tag's decorators, a
navigation item's `startDecorator`, a text field's `prefixIcon.name`, a
Rating's `ratingIcon`. They all draw from ONE generated registry, and they
all fail the same way. This sheet is the rule for every one of them; the
block and field sheets name their own key and point here.

## The value space

The registry holds roughly a thousand entries, each with an id, a human
label and one of 21 categories. Ids are PascalCase and
often `Svg`-prefixed — `SvgCheck`, `Trash01`, `Mail01`, `LinkExternal01`,
`AlertCircle`. The prefix is not predictable from the concept: `Home01` and
`SvgFileCheck02` are both real, and neither pattern generalises.

That is a SEARCH, not an enum. No sheet can list it, and it is not
something to recall from memory.

## Getting a name

`get_icon_options` serves it. Give it the terms for every icon you are
about to set, in one call; it returns matching ids with their labels and
categories, best first.

**Search the OBJECT the glyph depicts, not the action you want it to
perform.** Matching is a substring test over each icon's id and its label,
so a word that never appears in either finds nothing however well it
describes the intent. The bin is `trash`; `delete` matches nothing at all.
The exit door is `logout`. The pencil is `edit` or `pen`.

A term that matches nothing comes back in `notFound` naming NO icon,
because a word absent from every id and label does not indicate which icon
was meant. Recover by searching another word for the same object, or by
passing `category` alone to browse a category and choose from its labels.

## Confirming a name you already have

Pass the full name as the query. It comes back as `exactMatch` if it is
real, or lands in `notFound` if it is not. Do this for any name that came
from somewhere other than this tool — copied from another block, supplied
by the user, or carried in from an older config.

## Why it matters more than it looks

An unresolved icon name renders NOTHING — no placeholder, no error, no
console message the agent can see. The block still exists, still occupies layout,
still reports as created. That is why a name is resolved before it is written
rather than corrected afterwards.

Where a name genuinely cannot be confirmed, say so and ask. A plausible
name is a guess, and this is the failure mode that guessing produces.

## A write checks the name

A key whose Grammar cell reads `icon name`, and a nav item's `icon` and
`activeIcon` in `apply_navigation_edits`, refuse text the block cannot
draw. What it can draw is:

- an id the registry holds, exactly as `get_icon_options` returns it;
- a picture address — `/…`, `https://…` or `data:…`. An icon uploaded to
  the app or its theme is stored this way, as its file address, so it is
  accepted with no lookup. `http://…` is not a picture address;
- raw `<svg …>` markup, on the few keys whose note says so.

The refusal names the registry ids that contain the text you sent, so
`File03` comes back with nothing and `PLACEHOLDER` with `Placeholder`.

Two things are still not checked. A `{{ }}` binding is accepted as written,
because its value is known only when the page runs, so a binding that
resolves to an unknown name still draws nothing. And a key whose cell does
not read `icon name` stores any text; its own note says what an unknown
name does there.

## Some icons keep their own colours

A hit that `get_icon_options` marks `colored: true` is a multi-colour glyph.
It draws with its own fills and ignores the colour a block gives its icon,
so beside line icons that take the tint it comes out as a solid coloured
shape. When the icon should follow the block's colour, pick a hit without
the flag — the same object usually has a line version (`SvgFolder02`
rather than the colored `SvgFolder`).

## A conditional icon resolves per branch

Where a key accepts a conditional value, EVERY branch resolves
independently — each `propertyValue` and the `defaultValue` are separate
lookups, and one bad branch renders nothing only when its condition is the
one that fires. Confirm each name, not just the default.
`concepts/config-key-grammar.md` has the stored shape.

## Not every icon key is a bare name

Some keys wrap the name in an object or accept a URL instead. The wrapper
belongs to the key, so its own sheet states it — `blocks/text-input.md`'s
`{ name, visibility }`, `blocks/menu.md`'s `{ type, icon, imageUrl }`,
`blocks/icon.md`'s URL forms. The NAME inside any of them is resolved the
same way.

## See also

- `blocks/icon.md` — the Icon block, whose whole payload is one of these.
- `concepts/config-key-grammar.md` — what a key may hold, including the
  conditional form.
=== concepts/blocks ===
---
title: 'Blocks — the shape every block shares'
type: reference
surface: concept
---

# Blocks — the shape every block shares

Read this before configuring any block. A per-block sheet documents what is
special about that block. This documents what is true of all of them, so the
per-block sheets do not repeat it and cannot disagree about it.

## Where config lives

```
block
├── component
│   ├── componentType     the exact id, PascalCase, e.g. "SingleSelect"
│   ├── content           what the block holds or shows
│   ├── appearance        how it looks
│   └── slots             named positions holding other blocks
├── visibility            whether it renders at all
├── permissions           who can see it in the running app
├── additional            customCSS, htmlAttributes
├── events                what it does when something happens
└── computed bookkeeping  written for you, never by you
```

A per-block sheet writes paths from `content` and `appearance` down, because that
is where nearly every setting lives. **Those paths sit under `component`.**
`content.label` in a table is `component.content.label` in the block JSON that
`get_blocks` reads back.

**A write path never starts with `component.`** An `update_blocks` op path and a
`create_block` prop path begin inside `component`, so they take the sheet's path
as it is: `content.label`, never `component.content.label`, which is refused. The
only block-root keys a write names are `visibility` and `permissions`, each
written whole by `update_blocks`, and `additional.customCSS` and
`additional.htmlAttributes`.

Anything at the block root is written as `block.x` or named as a root key, so the
two levels stay distinguishable.

**`content` versus `appearance` is not a judgement call.** A block's sheet lists
every key it accepts in one half or the other. If a key is not where you expect,
read the sheet rather than guessing, because a key written into the wrong half is
stored and ignored, silently.

## Whether a block renders

`visibility` is at the **block root**, a sibling of `component`.

```json
{ "visibility": { "value": true } }
```

Absent means visible. `{"value": false}` hides it. `{"value": "conditions"}`
defers to a `conditions` object beside it, whose shape is in
`ai-editing/condition-objects.md`. The direction is that a condition evaluating
TRUE **shows** the block.

**The trap.** The runtime reads exactly one path. A condition written at
`component.visibility`, `component.appearance.visibility` or
`component.appearance.styles.visibility` is **silently ignored**, and the block
renders unconditionally. There is no error. The page simply shows something that
was supposed to be hidden.

**Hidden means not mounted.** A block whose visibility is false is not rendered
at all: it and everything under it leave the page, so page or app custom code
that queries the DOM (a `[data-block-id]` selector, a `data-*` attribute, a
click relayed to it) finds nothing, and a Repeatable that is hidden renders no
rows.

## Who can see it

`permissions` is at the **block root** too, a sibling of `component` and
`visibility`. It is a permission-group map, not a role name and not a condition.

It only HIDES the block in the running app — it does not stop the block's data
source from loading, and it does nothing in the builder preview, so a maker
always sees the block while editing.

**No `permissions` key means everyone sees the block.** That is the default, and
writing `{}` is the way back to it. A group listed with an EMPTY name list
requires nothing from that group.

**A wrong id does the opposite of nothing.** A map naming a group id or a
permission name that does not exist is accepted with nothing reported, and it
hides the block from EVERYONE. The check asks whether the signed-in user holds
that group and every name listed under it, and nobody holds one that is not
real. The builder and the preview always show the block, so this only appears in
the running app. Resolve real ids and names first.

The map shape, the AND rule that makes every listed group required, and the tool
that returns the real ids are all in `concepts/permissions.md`. Read it before
writing one.

## Bindings

A `{{ }}` expression is read at nearly every key. Where it is not, that key's row
says so.

**A binding satisfies the grammar of the key it sits on.** A `{{ }}` string at a
key whose grammar says `boolean` is legal: what is stored is an expression, and
the grammar describes what it resolves to. So "disable this until a region is
picked" is a binding at a boolean key, not a shape you have to invent.

Grammar for the expressions themselves is in `concepts/data-binding.md`.

## Reading a block's own value

Inside an event handler on the block, read its value by the block's **id**:

```
{{ b_<id>['value'] }}
```

Inside the actions of an event that sends the value (most input blocks send
`{ value }` with their change event), bare `{{ value }}` reads it too. The
block's sheet lists what each event sends.

Not `{{ self['value'] }}`. Not `{{ this.value }}`. Not
`{{ actionContext.value }}`.

None of those is in scope. Each resolves to `undefined`, and each
**silently clears** whatever you were writing. There is no error to tell you.

**A control's click does not reach its parent's `onClick`.** A Button,
IconButton, Link, Checkbox, RadioButton or Toggle marks its own click as
handled, and a parent Stack's or Card header's `onClick` skips a marked click.
A nested Stack with its own `onClick` does not mark it, so both fire. A
Repeatable row's `onSelectItem` ignores the mark: when a row holds controls,
put the row's click on its template block's `onClick`.

## Two kinds of state, and the difference matters

**Declared state** is what a block's sheet lists under Exposed state. It comes
from the block's own state schema and is the surface its author committed to.

**Runtime state** mirrors the block's resolved config, with bindings already
evaluated. It exists whether or not anything was declared, which is why a block
whose Exposed state reads `— none` can still be read from elsewhere.

So `— none` under Exposed state means "its author declared nothing", not "nothing
here is readable". When a per-block sheet knows what its runtime state holds, it
says so beneath that table.

## `appearance.theme`: the palette a block pins

`appearance.theme` sets which palette a block and everything inside it resolve
their colour tokens against. `light` or `dark` pins that palette whatever the page
uses, so a dark panel keeps its own colours on a light page. `inherit` (what a new
Stack, Card or Container is seeded with) or no value takes the palette around the
block. Blocks inside follow it unless they pin their own.

The shared block renderer reads it, not the block. But it only paints where the
block draws itself inside the element the renderer marks, and a few blocks — the
dialogs that build their own frame — do not. So on a WEB app the block's own sheet
decides:

- **Its Appearance table lists `appearance.theme`:** the key works on that block.
  Where it covers only part of the block, that row says which part.
- **Its sheet does not list it:** the key does nothing on that block, and the write
  is refused. Leave it out.

It is read from the block's RAW stored `appearance`, not from evaluated state, so a
`{{ }}` expression written there pins nothing — write a literal `light`, `dark` or
`inherit`. Dropdown lists, menus and pop-overs a block opens are drawn in a
floating layer outside the block, so they do not take its palette.

On a MOBILE app nothing reads it: every block is drawn in the app's current light
or dark palette. Where a phone sheet lists `appearance.theme`, it is only accepted
and stored.

## Keys you never write

Some keys on a block are computed. Writing them by hand produces config that is
either overwritten or wrong.

- `dP`, `cP`, `dpOn` and `dataSourceIds` are dependency bookkeeping. The tools
  maintain them. See `concepts/dependency-bookkeeping.md`, which is the one place
  their shapes are described.
- A key a block's sheet leaves out entirely is a key that block stores and reads
  with nothing. Writing one is accepted and changes nothing.

## The escape hatches

`additional.customCSS` takes a raw CSS string on a WEB app; on a MOBILE app it
takes strict JSON of phone style keys instead, parsed into
`appearance.customStyles` (see `ai-editing/native-custom-styles.md`).
`additional.htmlAttributes` takes
an ARRAY of `{ key, value }` pairs, not an object — each pair is emitted onto the
rendered element as an attribute, and the `value` may be a `{{ }}` binding.

```json
{ "additional": { "htmlAttributes": [{ "key": "data-role", "value": "primary" }] } }
```

Both live at the **block root**, not under `appearance`, and both are rarely the
right answer. Reach for a block's own appearance keys first. Carry them forward
where a block already has them; do not invent them.

## See also

- `concepts/data-binding.md`
- `ai-editing/condition-objects.md`
- `concepts/permissions.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/slots.md`
- `concepts/config-key-grammar.md`
=== concepts/permissions ===
---
title: 'Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source'
type: reference
surface: concept
---

# Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source

Access on a block or a data source is stored as a PERMISSION-GROUP MAP.
It is not a role name, not a boolean, and not a condition object. This
sheet is the shape of that map, how you resolve what goes in it, how you
set it, and — most importantly — how it decides who gets in, because the
rule cuts the opposite way from how it reads.

## The stored shape

The same shape lives in two places:

- a block, at `block.permissions` (a block-root key, a sibling of
  `component` and `visibility` — never under `content` or `appearance`)
- a data source, at `advancedOptions.permissions`

```json
{
  "<permission group id>": ["<permission name>", "<permission name>"],
  "<permission group id>": ["<permission name>"]
}
```

The KEY is a permission group's id. The VALUE is a list of permission
NAMES from that same group. Both are exact platform identifiers, and
neither is forgiving. The check asks whether the signed-in user holds
this group and every name listed under it, so an id or a name that does
not exist is a requirement nobody can meet: the block is hidden from
everyone, and nothing is reported.

## The names are per-group — there is no VIEW/EDIT vocabulary

The permission names are NOT a fixed global set. Each group defines its
own list. One group might grant `VIEW` and `EDIT`; another might grant
`READ`, `WRITE`, `APPROVE`; another something else entirely. So you can
never write a name from memory — `["VIEW"]` is a guess unless you have
seen that this group defines `VIEW`.

Resolve both the id and the names with **`get_permission_group_options`**.
It returns every group in this app as `{ id, name, standard, permissions:
[{ name, displayName }] }`. Match the user's words to a group by its
`name`; `displayName` is the label a person sees for each permission.
Write the group's `id` and the permission `name`s back verbatim.

## How to set it

Blocks — through `update_blocks`, path `permissions`, a whole-object
write:

```json
{ "blockId": "b_report", "ops": [
  { "op": "set", "path": "permissions",
    "value": { "pg_managers": ["VIEW"] } } ] }
```

Data sources — through `update_data_sources`, `set.settings.permissions`,
the same map shape:

```json
{ "id": "e_orders", "set": { "settings": { "permissions": {
  "pg_managers": ["VIEW"] } } } }
```

To remove all restriction, `unset` the block's `permissions` path (or
write an empty `{}` on either surface). Both mean the same thing — see
below.

## What absent and empty mean

- **No `permissions` key at all, or `{}`** → EVERYONE can access. This is
  the default, and removing access means getting back to it.
- **`{ "pg_x": [] }`** (a group with an empty name list) → that group
  requires NOTHING. It is present but imposes no restriction. This is not
  the same as leaving the group out, but the access result is the same:
  no gate from it.
- Only a **non-empty name list under a group** actually restricts.

## The rule reads backwards from how you set it

This is the part that gets configured wrong. The map is a set of
requirements that must ALL be met:

- **Across groups:** every group listed must be satisfied. Two groups in
  the map means the user must be in BOTH.
- **Within a group:** every name listed must be held. `["VIEW", "EDIT"]`
  means the user needs VIEW *and* EDIT, not either.

So adding a group NARROWS access — it never widens it. "Let managers and
admins see this" is a trap: writing `{ "pg_managers": ["VIEW"],
"pg_admins": ["VIEW"] }` requires someone to be in BOTH groups, which is
almost never what was meant and often locks everyone out. If the intent
is "managers OR admins", that is a single group that contains both, or a
choice the user has to make — not two entries.

## Confirm before you write

The user will usually under-specify. "Only admins", "restrict this to the
finance team", "make it internal" name a GROUP by rough description, not
by id, and never name the permission within it. Do not guess your way
from those words to a map.

1. Call `get_permission_group_options` and read the real group names.
2. Match the user's words to a group. If one clearly fits, use it. If
   several could fit, or none does, **ask the user which group** — show
   them the names you found. A wrong group here is invisible until the
   wrong person is let in or the right person is locked out.
3. Before writing, echo back the exact effect in plain words: "this will
   let only people in *Finance Managers* with *View* see the block;
   everyone else will not see it." Confirm, then write.
4. If you are writing more than one group, say so explicitly — the user
   needs to know it means AND, because it usually reads as OR.

## How a permission group reaches a real user

A group alone decides nothing — nobody "holds" a group directly. The chain is:

**Permission Group** (this sheet) → granted on a **Role**, as that Role's own permission-group
map → that **Role** given to a **User or Team**, via a **RoleMapping**.

So "only finance managers should see this" needs all three links written, in order, not just the
block's `permissions` map:

1. Create or reuse the group here (`get_permission_group_options`,
   `apply_permission_edits`).
2. Grant that group on the Role finance managers hold, with `apply_role_permission_edits`.
   Resolve the Role first with `get_role_options`. This writes the SAME shape as a block's
   `permissions` — `{ <group id>: [<permission name>, ...] }` — but onto the Role's own map, not
   onto a block or data source.
3. Give that Role to the actual people, with `apply_role_mapping_edits`, naming a user (by email,
   id, or exact name) or a team, plus the Role. This REPLACES the set of Roles that person or
   team holds in the scope you write to — a Role they already hold and leave out is removed.
4. Only now does setting the group on a block (`permissions`) or a data source
   (`advancedOptions.permissions`) actually gate anyone: the group has to be reachable through a
   Role a real person holds, or it restricts access to nobody.

A Role's own permission-group map can hold groups from several different apps at once — one set
per app whose "Roles > Application" tab someone has used — so `apply_role_permission_edits`
always takes an `appId` and only ever touches that app's groups on the Role; groups from other
apps are left exactly as they were.

`apply_role_mapping_edits` can scope the grant two ways: omit `appId` for a TENANT-WIDE Role
assignment (what Settings > Users saves), or pass it to scope the same person's Role to one app
only, mirroring the Roles > Application tab's own per-app grant.

**Creating a group here does nothing on its own.** It has no effect on who can access anything
until some Role grants it and some RoleMapping gives that Role to a person. A block set to require
a brand-new group with no Role granting it yet is set to be invisible to everyone, including its
own maker testing it live.

## Hiding a block is not protecting its data

A block's permissions and a data source's permissions are enforced in
different places, and this catches people out:

- **A block's `permissions` only HIDE the block in the running app.** The
  block renders as nothing for a user who is not permitted. It does NOT
  stop the block's data source from loading — the data is still fetched,
  just not shown. And it has no effect in the builder preview at all: a
  maker always sees the block while editing, so you cannot test a block
  permission by previewing it.
- **A data source's `advancedOptions.permissions` are enforced by the
  backend.** This is the real gate on the DATA.

So "only finance should see these numbers" usually means setting BOTH:
the block, so the UI hides, and the data source behind it, so the numbers
never leave the server for anyone else. Setting only the block leaves the
data reachable; ask the user whether they mean to protect the view or the
data, and set the data source too when it is the data.

## Traps

- **A bare array is the silent-killer shape.** `permissions` is a MAP of
  group id → names. Writing `["VIEW"]` (a name list with no group) is
  refused now, but the deeper trap is writing a plausible map with a
  group id or name that does not exist: it is accepted, and it locks
  EVERYONE out. `hasAccess` fails on any group the user does not hold,
  and nobody holds a group that is not real. Nothing is reported.
  Resolve ids and names first.
- **Absent means open, not closed.** Leaving `permissions` off does not
  make a block private — it makes it visible to everyone. Restricting
  requires writing a real entry.
- **You cannot verify a block permission in the builder.** It only
  applies in the deployed app, and only in the running (not preview)
  view.

## See also

- `concepts/blocks.md`
- `ai-editing/condition-objects.md`
- `concepts/data-source-settings.md`
- `concepts/data-binding/user-context.md` — who the visitor is at runtime, which
  is what a permission condition on the page side is usually written against.
=== ai-editing/condition-objects ===
---
title: 'Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression'
type: reference
surface: concept
---

# Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression

The platform never stores show/hide or run/skip logic as a raw
`{{ a && b }}` expression. It stores a CONDITION OBJECT and evaluates
it with a fixed menu of operators. This sheet is the operator menu and
— more importantly — what each operator ACTUALLY returns for the edge
values (empty array, empty string, 0, false, null).

## The two shapes

```typescript
type ConditionEvaluationObject =
  | { type: 'boolean'; payload: boolean }
  | { type: 'filter'; payload: UIFilter };
```

Only `filter` is evaluated — its payload is walked for `{{ }}`, which is also
what registers the dependency. `boolean` is returned verbatim, so its payload
must already BE the answer: the literal `true` or `false`. An expression there
stays the string it is, and a non-empty string reads as satisfied everywhere.
Anything depending on page state is `filter`, with the expression as a leaf's
`property`; `boolean` is for a constant.

A `UIFilter` payload is either a GROUP or a LEAF — and groups nest
RECURSIVELY (OR inside AND inside OR is legal):

```json
{ "operator": "AND", "filters": [ <group or leaf>, … ] }

{ "property": "{{ e_…['data'] }}",
  "filter": { "operator": "MISSING" } } ← leaf; "value" added for
                                                  operators that need one
```

The parser accepts a bare leaf as the whole payload,
but EVERY stored real-app example
wraps leaves in a group — always write
`{"operator": "AND", "filters": [<leaf>]}` even for one condition,
so your JSON matches the builder's stored shape.

Block visibility wraps it one level deeper:

```json
"visibility": { "value": "conditions", "conditions": { "type": "filter", "payload": { … } } }
```

Consumers: block visibility, action `runCondition`,
`appearance.disabled` / `appearance.loading`, data-source disabled.condition-objects.md

One more consumer nests the same object one level down. A key whose
grammar carries `+conditional` may hold a conditional-value object, where
each entry pairs a `propertyValue` with a `conditions` key holding exactly
the `type: 'filter'` shape above. The full wrapper and its `defaultValue`
fallback are in `concepts/config-key-grammar.md`.

A style key under `appearance.styles` is that consumer too, with one extra
rule: a conditional-value object stands in for the key's VALUE, so it goes in
the slot that value occupies. On a key whose value sits under a direction the
object goes inside the direction (`"borderColor": { "all": { … } }`); on a key
whose value sits at the key it goes at the key. `get_style_options` reports the
slot per key as `conditional.slot`, and `concepts/appearance-styles.md` carries the
worked examples.

## The leaf's three keys

| key               | Grammar       | holds                                                     |
| ----------------- | ------------- | --------------------------------------------------------- |
| `property`        | `text`        | what you are testing — almost always a `{{ … }}` binding. |
| `filter.operator` | `enum-closed` | exactly one name from the table below.                    |
| `filter.value`    | `text`        | what you are testing it against.                          |

Grammar labels are defined in `concepts/config-key-grammar.md`. `value` being `text`
is the fact the whole table follows from: the property panel mounts ONE
variable text input on it for **every** operator, so the stored operand is a
string whatever the operator wants, and anything not naturally a string is
written as a `{{ … }}` binding that evaluates to it.

Groups take `AND` or `OR`. Everything else is a leaf operator:

<!-- gen:condition-operators source=carbon/no-code/validation/conditionObjects.ts -->

| Operator                     | Builder label                         | Right-hand side          | Coerced as | Offered on                                                                                                                | Notes                                                                                                                          |
| ---------------------------- | ------------------------------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `CONTAINS`                   | Contains                              | one scalar               | string     | block conditions · any field                                                                                              | Substring, case-sensitive. Not array membership — that is `IN`.                                                                |
| `DATE_IS_AFTER`              | Is after                              | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_BEFORE`             | Is before                             | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_AFTER`        | Is on or after                        | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_BEFORE`       | Is on or before                       | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `ENDS_WITH`                  | Ends with                             | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `EQUAL`                      | Equals to                             | one scalar               | as-is      | block conditions · any field                                                                                              | Strict `===` after coercion. An empty string coerced as a number is NaN, which equals nothing — not even another empty string. |
| `EXISTS`                     | Is present                            | — omit `value`           | as-is      | block conditions · any field                                                                                              | Anything that is not null/undefined, including `[]`, `""`, `0` and `false`.                                                    |
| `GT`                         | Greater than                          | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `GTE`                        | Greater than or equal to              | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `IN`                         | In                                    | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | Membership of a LIST. Both sides are stringified, so `1` matches `"1"`; case is not normalised. An empty list is always false. |
| `IREGEX`                     | Matches regex case insensitive        | one scalar               | string     | block conditions                                                                                                          | The only case-insensitive text test there is — `ICONTAINS` is not a real operator.                                             |
| `LT`                         | Less than                             | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `LTE`                        | Less than or equal to                 | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `MAX_LENGTH`                 | Maximum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY, as `MIN_LENGTH`.                                                                                                  |
| `MIN_LENGTH`                 | Minimum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY. A non-string — an array included — is false, so `MAX_LENGTH 0` does not detect an empty list.                     |
| `MISSING`                    | Is not present                        | — omit `value`           | as-is      | block conditions · any field                                                                                              | Literally null or undefined. An EMPTY ARRAY IS NOT MISSING, and neither is `""`, `0` or `false`.                               |
| `NOT_CONTAINS`               | Does not contain                      | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_ENDS_WITH`              | Does not end with                     | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `NOT_EQUAL`                  | Does not equal                        | one scalar               | as-is      | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_IN`                     | Not in                                | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | The inverse of `IN`. An empty list — including a binding that failed to resolve — is always TRUE.                              |
| `NOT_IREGEX`                 | Does not match regex case insensitive | one scalar               | string     | block conditions                                                                                                          |                                                                                                                                |
| `NOT_REGEX`                  | Does not match regex                  | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_STARTS_WITH`            | Does not start with                   | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `REGEX`                      | Matches regex                         | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `STARTS_WITH`                | Starts with                           | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `TIME_IS_AFTER`              | Is after                              | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_BEFORE`             | Is before                             | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_EQUAL_TO`           | Is equal to                           | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_AFTER`  | Is equal to or after                  | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_BEFORE` | Is equal to or before                 | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |

<!-- /gen:condition-operators -->

Reading the table:

- **Right-hand side** is what `filter.value` holds. `— omit \`value\``means
the key is not read at all;`a list, as {{ [ … ] }}` means a raw JSON array
  is the wrong form even though it evaluates (see below).
- **Coerced as** is what BOTH sides are converted to before comparing, taken
  from the operator's own runtime declaration. It explains most surprises:
  `string` is why `MIN_LENGTH` returns false for an array, and `number` is why
  an empty string never equals anything (it coerces to NaN). `as-is` means the
  type is inferred from the property rather than forced.
- **Offered on** is which picker a MAKER can choose it from. An operator
  offered on neither is still writable and still evaluates — it just cannot be
  chosen or re-edited in the builder, so a human cannot maintain it. Field-type
  names list the form-field types whose validation menu carries it.

**An operator outside this table is not a degraded condition — it is a dead
one.** The parser looks the name up in a fixed map and THROWS on a miss; the
throw is caught one level up, where the whole condition object — every sibling
leaf and group in the same tree — resolves to `undefined` and reads false.
`ICONTAINS` and `NOT_ICONTAINS` are the pair to know about: they read like
members of the family and appear in old stored configs, and they are not in
the map. Case-insensitive matching is `IREGEX` / `NOT_IREGEX`.

**A value the block never holds is refused.** A leaf whose `property` is a
STATIC StepperV2's `{{ b_<id>['activeStepId'] }}` compares to one of its
steps' `value`s. A manual Tabs' `{{ b_<id>['activeTab']['value'] }}` compares
to one of its tabs' `value`s. Any other literal there, on `EQUAL`,
`NOT_EQUAL`, `IN` or `NOT_IN`, never changes the leaf's answer, so the write
refuses it and names the values the block has. Add the step or tab first, in
the same batch or before it.

## Writing a list for `IN` / `NOT_IN`

Write the list as a `{{ }}` expression, not as raw JSON:

```json
{
  "property": "{{ b_row['context']['item']['fileType'] }}",
  "filter": { "operator": "IN", "value": "{{ ['png','jpg','jpeg','gif','webp','svg'] }}" }
}
```

Every dynamic path in a condition is resolved before the filter runs —
`value` included — and the resolved value keeps its type, so this arrives
at the evaluator as a real array. Binding a list you already have is better
than retyping one: `"value": "{{ e_ds_types['data']['allowed'] }}"`.

A raw JSON array (`"value": ["png","jpg"]`) also evaluates correctly, and
that is what makes it worth naming: it passes every runtime test. What it
does not survive is the builder. The condition panel renders `value` with a
single variable text input — there is no multi-value or chip widget for
`IN` on any surface — and that input shows a blank box for anything whose
`typeof` is `object`, which an array is. So a maker who opens that condition
sees an EMPTY value, and the moment they touch it and press Set, the blank
is saved over the list. Nothing warns. The binding form is a string, so it
renders as its own text, reads clearly, and is written back unchanged.

Two more facts about the list:

- **Both sides are stringified before comparison**, so `1` matches `'1'`.
  Case is not normalised: `'PNG'` does not match `'png'`. If the data's
  casing varies, lower-case the property side.
- **An empty list makes `IN` always false and `NOT_IN` always true** —
  nothing is a member of nothing. A binding that fails to resolve lands
  here, so a mistyped binding silently turns `NOT_IN` into always-true.

## What the operators ACTUALLY return (the trap table)

| Property value → | `null`/`undefined` | `[]`                      | `''`           | `0`      | `false`  | `{}`     |
| ---------------- | ------------------ | ------------------------- | -------------- | -------- | -------- | -------- |
| `MISSING`        | **true**           | false                     | false          | false    | false    | false    |
| `EXISTS`         | false              | **true**                  | **true**       | **true** | **true** | **true** |
| `MIN_LENGTH n`   | true iff n ≤ 0     | **false (not a string!)** | true iff n ≤ 0 | false    | false    | false    |
| `MAX_LENGTH n`   | true iff n ≥ 0     | **false (not a string!)** | true iff n ≥ 0 | false    | false    | false    |

- `MISSING` is literally `value === null || undefined`.
  An EMPTY ARRAY IS NOT MISSING. An empty string is not missing. 0 and
  false are not missing.
- `MIN_LENGTH`/`MAX_LENGTH` are STRING-ONLY — a non-string (including
  an array) returns false via `typeof this.value !== 'string'`.
  `MAX_LENGTH 0` does
  NOT detect an empty array.
- `CONTAINS` is string-only too: both sides go through `.toString()`
  then `String.includes`, and it is case-sensitive — `IREGEX` is the
  case-insensitive substring test. It does not test array
  membership — that's `IN`/`NOT_IN`.
- `EQUAL` compares with strict `===` after per-dataType coercion
  (numbers via `Number()`, empty string → NaN → never equal; objects
  via lodash `isEqual`; mismatched dataTypes are simply not equal).
- A `property` binding that fails to resolve is treated as `undefined`
  → `MISSING` fires, `EXISTS` doesn't.

## RECIPE — "data source returned empty"

Two different reads look identical and mean opposite things, and this
is the recipe's whole job to separate:

| the source | `isLoading` | `data` | the row list inside it |
|---|---|---|---|
| never mounted — manual before its first trigger | missing | missing | — |
| fetching | `true` | missing | — |
| mounted but shut by its own `disabled` condition | `false` | missing | — |
| failed | `false` | missing | — |
| came back with nothing | `false` | present | `[]` |

So **count the rows; never read missing data as empty data.** Only
"came back with nothing" is an empty result; the other four are a
source that has no answer for you yet.

**"Not asked yet" is longer than one frame, and how long depends on the
source's own run settings.** One with `runQueryOnPageLoad` on is queued
before any block mounts, so it is only unasked for the first render.
With the flag off — the default — it is queued by the block that reads
it, on that block's own mount, so the page draws at least once with the
block present and the source untouched. That is the window an empty
state must not fire in, and it is wide enough to see.

**The row count does not live at `data['length']`, and this is the
mistake that makes an empty state unreachable.** `data` is the whole
adapted response, an object, and the row list sits INSIDE it at a path
that particular source decides — `['data']['objects']` for a
fetch-records source, `['data']['content']` for others. `['length']` on
the envelope is `undefined` forever, so an `EQUAL "0"` leaf written
against it never fires and the empty state never shows.

So the count leaf is **whatever expression you bound the rows to, plus
`['length']`** — the same path, never a shorter one. Resolve it with
`get_data_source_output_schemas` rather than guessing. `MAX_LENGTH 0`
does not work on arrays either, so the length has to be read directly:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "false" }
    },
    { "property": "{{ e_<dsId>['error'] }}", "filter": { "operator": "MISSING" } },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } },
    {
      "property": "{{ e_<dsId>['data']['objects']['length'] }}",
      "filter": { "operator": "EQUAL", "value": "0" }
    }
  ]
}
```

`['objects']` there is the example source's path, not a constant.
Replace it with the one your rows are bound to.

Why it holds: the response arrived with an empty list → `data` exists,
the count is 0 → both leaves fire. A non-empty list → the count leaf is
false. No response at all → the `EXISTS` leaf is false, whatever
`isLoading` says, so nothing fires while a source is waiting, gated or
broken.

**`isLoading` is not `true` before a source is asked — it is missing.**
The flag only exists once the request is queued, so until then there is
no flag and no data. `EQUAL false` reads false against a missing value,
so the first leaf happens to block the empty state there. Do not lean
on that alone.

**`EXISTS` is the leaf that covers a source nobody has asked to run**,
and it is the only leaf that covers both halves of that case. The two
halves read differently, which is why `isLoading` alone cannot do the
job: a manual source before its first trigger has no store entry at
all, so `isLoading` is MISSING; one that mounted and is held shut by its
own `disabled` condition has an entry and reads `false`. Neither has
data, and in both the empty state would show permanently rather than
for a frame.

Do NOT reach for `data MISSING` here. It fires on four of the five rows
above and the reader cannot tell which, so an empty state written that
way announces "nothing found" before anything has been asked for.

## RECIPE — "still waiting"

The mirror of the one above, for a `Loader` or a skeleton. `isLoading`
alone is not enough, and the unasked window is why: there is no flag
yet, so `EQUAL true` is false and the loader is DARK in exactly the
stretch it exists for. That stretch is the first render for a source
with `runQueryOnPageLoad` on, the first render plus its block's mount
for one with the flag off, and open-ended for a manual or gated source.
Cover both with an OR:

```json
{
  "operator": "OR",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "MISSING" } }
  ]
}
```

This is the one place `data MISSING` is the right leaf: "no data yet"
is exactly what a loading state is for, and it is the only one of the
two that is true before the source has been asked. On a manual source, decide which
you want in the untriggered window — a loader, or a prompt to run it —
because this shape chooses the loader, and holds it for as long as
nobody triggers the source.

## RECIPE — the opposite condition, written out

Every loader instruction in the corpus says to give the real content
"the opposite condition", and this is what that looks like. **There is
no `NOT` group and no negation wrapper** — groups take only `AND` and
`OR` — so an inverse is built by hand, swapping the group operator and
each leaf for its opposite. Getting this wrong shows the loader and the
content at the same time.

The two leaf inverses you need here:

| leaf | its opposite | against a MISSING value |
|---|---|---|
| `EQUAL` `"true"` | `NOT_EQUAL` `"true"` | `EQUAL` is false, so `NOT_EQUAL` is TRUE |
| `MISSING` | `EXISTS` | `MISSING` is true, `EXISTS` is false |

So the mirror of the OR above is an AND, not another OR:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "NOT_EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } }
  ]
}
```

**A failed source spins the loader forever**, because `data` is missing
on an error too and the OR cannot tell a failure from a wait. With
three siblings — loader, error, content — gate the first and last on the
error as well, and the three become mutually exclusive:

| sibling | `visibility` condition |
|---|---|
| loader | `AND(` `error` MISSING `,` `OR(` `isLoading` EQUAL `"true"` `,` `data` MISSING `))` |
| error | `error` EXISTS |
| content | `AND(` `error` MISSING `,` `isLoading` NOT_EQUAL `"true"` `,` `data` EXISTS `)` |

Groups nest, so the loader's `OR` goes inside its `AND` as one entry of
`filters` — the same `{operator, filters}` shape, one level down.

Error state stays simple: `{{ e_<dsId>['error'] }}` `EXISTS`.

## Edge cases

- `{type:'boolean', payload:true|false}` — returned as-is; this is
  what a plain checkbox toggle stores.
- Empty `filters: []` array — evaluates by group operator: empty AND
  → TRUE (MatchAll), empty OR → FALSE (MatchNone); and a group with NO
  `filters` key at all evaluates FALSE (the builder path bails before
  the operator is consulted).
  Still never WRITE an empty
  group (give every group at least one leaf) — but when READING old
  configs, know an empty-AND group is an always-true condition, not a
  broken one.
- Which props accept `{type:'boolean'|'filter', payload}` condition
  objects — the enumerable set: `disabled` (near-universal on
  interactive blocks, but not on a web SingleSelect: its
  `appearance.disabled` takes only `true`/`false` or a `{{ }}` binding,
  and a condition object there is refused), `loading` (Button, ButtonGroup options,
  IconButton, TextInput, TemplateComponent, Table save/toolbar
  actions), `readOnly` (Form + form fields), `error` (Tabs, per-tab),
  and Table custom-cell conditional formatting's `conditions`. The
  runtime recognizes the shape only under these keys.
  `visibility` is the OTHER
  grammar — `{value: true|false|'conditions', conditions}` — common to
  all blocks; never conflate the two shapes.
=== concepts/dropdown-options ===
---
title: 'Dropdown options — the shared option-list vocabulary'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/dropdownOptions.ts
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md
---

# Dropdown options

Stored by: `SingleSelect`, `MultiSelect`, `Radio`, `Checkbox`, `KeyValueTags`, `TableTags`, `CurrencyInput`, `FilterSelect`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**Flat on the host's `content`, not nested.** A SingleSelect stores
`content.optionsType` and `content.searchBy` directly beside `content.label`.
There is no `content.options.type` wrapper — the vocabulary's keys sit as
siblings of the host's own keys, which is why one host's contract table lists
both without distinction.

The one exception is `appearance`, a nested object this vocabulary declares and
several hosts ignore.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.appearance` | object |  |  | Options-panel appearance — `showOptionDivider` and `optionsDropdownStyles`. NOT every host reads it: SingleSelect stores `showOptionDivider` flat on content instead. |
| `content.enableFreeSolo` | boolean |  |  | Lets a user enter a value outside the list. Multi-pick and tag variants only — a single-pick host allows free entry through `optionsAddOns.allowCustomValue` instead. |
| `content.enableSelectAll` | boolean |  |  | Offers a "select all" control. Declared only for the multi-pick and tag variants. |
| `content.foreignKeyReference` | any |  |  | The LOOKUP source, in one of two shapes: an OBJECT bound to a data source (`dataSource` is a binding to the result ARRAY, `lookupOptions` maps record fields onto the option shape), or a plain STRING naming an entity type. An invented id binds to nothing and renders an empty dropdown silently. |
| `content.lookupLabel` | text |  |  | Entity-lookup only: the entity FIELD to show as each option label. |
| `content.multiple` | boolean |  |  | Whether more than one option may be picked. Defaults true and is READ-ONLY on MULTI_SELECT_DROPDOWN; single-pick hosts hard-code it false and ignore this key. |
| `content.options` | list |  |  | The inline list, live when `optionsType` is STATIC. It holds the options THEMSELVES: a binding goes inside an option field, never in place of the array. |
| `content.optionsAddOns` | object |  |  | Shared add-ons. `allowCustomValue: { label? }` present means a user may enter a value outside the list; absent means only listed options are selectable. |
| `content.optionsType` | enum-closed: STATIC, LOOKUP |  | yes | where the options come from. The switch that decides which source is LIVE. The other source may still sit in the JSON — a LOOKUP host often keeps its seeded sample `options[]` — and that is harmless. |
| `content.optionsValueType` | enum-closed: string, number |  |  | Declares how a host should interpret an option value. The option values themselves are untouched: `value` is a string either way. A host that DOES read it uses it to TYPE what the field stores — the Form field types re-type the field, or a multi-pick field's items, from it, and their own sheets say how. |
| `content.searchBy` | enum-closed: LABEL, LABEL_AND_VALUE |  |  | Which option field the search matches on. Default LABEL. |
| `content.searchPlaceholder` | text |  |  | Placeholder inside the search input. |
| `content.searchType` | enum-closed: ICONTAINS, STARTS_WITH |  |  | The match strategy. Default ICONTAINS. |
<!-- /gen -->

## content.options[]

<!-- gen:contract-element source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.options[].badgeColor` | any +conditional |  |  | The badge's colour, as a palette id — a plain name, not a design token and not a hex. The picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan, and the badge also renders indigo, rose, yellow, blueDark. The palette is semantic: red is `error` and green is `success`. Absent gives a gray badge; a name in neither list gives an uncoloured one, silently. It also takes a conditional value. Setting it does NOT draw a badge on its own — `badgeValue` is the switch, so a colour with no `badgeValue` renders nothing at all and the colour is simply never reached. |
| `content.options[].badgeValue` | text |  |  | Badge text, and the switch that actually draws the badge. `showBadge: true` with a colour but no `badgeValue` renders nothing at all, silently. |
| `content.options[].caption` | text |  |  | Secondary line under the label. |
| `content.options[].color` | text +conditional |  |  | The colour of the option's ICON in the open dropdown — NOT its text, which keeps the row's own colour. A palette id, not a design token and not a hex: the picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan and the renderer also honours indigo, rose, yellow, blueDark. The palette is semantic — red is `error`, green is `success`. Anything else paints nothing, silently. Setting it on an option with no `icon` does nothing at all. |
| `content.options[].const` | text |  |  | Builder-seeded leftover on SAMPLE options, alongside a duplicated `title` and a nested `content: { showBadge }`. None of the three is required — write the flat shape and never hand-copy these forward. |
| `content.options[].content` | object |  |  | Builder-seeded leftover on SAMPLE options that ship with an icon: a nested `{ "showBadge": false }`. Not required and not read — the live switch is the flat `showBadge` key above, and this nested one never reaches it. Never hand-copy it forward. |
| `content.options[].disabled` | any |  |  | Visible but not selectable, and it DISABLES when the condition is true. Store `{ "type": "boolean", "payload": true }` for a fixed one or `{ "type": "filter", "payload": <condition> }` for a conditional one; a bare `true` / `false` also works. Absent means selectable. |
| `content.options[].icon` | icon name +conditional |  |  | Not free text — fetch a legal value with `get_icon_options`. An id from a fixed registry of about a thousand icons, drawn at the start of the option row in the open dropdown (names and shape in `concepts/icon-names.md`). A name a `{{ }}` binding resolves to that is not in it renders NOTHING, with no error. Search the OBJECT the glyph depicts, not the action you want: the bin is found by "trash", never by "delete". Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options[].label` | text |  |  | The display text. An option with no label shows its value instead. |
| `content.options[].showBadge` | boolean |  |  | Turns the badge chip on. |
| `content.options[].title` | text |  |  | Builder-seeded leftover on SAMPLE options, duplicating `label` under the panel's own field name. Not required and not read — write `label` and never hand-copy `title` forward. |
| `content.options[].value` | text |  | yes | the stored identity; what defaultValue and bindings match on. Should be unique across the list — a duplicate makes selection ambiguous. An empty string counts as missing and is refused, so an "All" choice cannot be `{ "value": "", "label": "All" }`: give it a real value such as `"ALL"`, and have whatever reads the selection treat that value as no filter. |
| `content.options[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-option visibility condition. Whether the option appears at all. It SHOWS on true and REMOVES the option on false — hidden is gone from the list, not greyed; use `disabled` for greyed. Absent means visible. |
<!-- /gen -->

## Where the options come from

<!-- gen:authored-where-the-options-come-from source=knowledge.prose.ts -->
`optionsType` is the switch, and it decides which source is LIVE. The other may
still sit in the JSON — a LOOKUP host often keeps its seeded sample
`options[]` — and that is harmless.

**Shape A — bound to a data source.** `foreignKeyReference` is an OBJECT:

```json
"foreignKeyReference": {
  "dataSource": "{{ e_<dataSourceId>['data']['res'] }}",
  "lookupOptions": {
    "mappedLabel": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" },
    "mappedValue": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" }
  }
}
```

`dataSource` is a binding to the source's result ARRAY — a LIST of records, not
a single record; match the binding's top-level type or the dropdown renders
empty (`concepts/data-source-output-schema.md`). Each `lookupOptions` entry is a
`MappedProperty`: four strings, `{ path, key, originalPath, originalKey }`,
usually the same field name repeated. `mappedLabel` and `mappedValue` are the
two that matter; `mappedColor`, `mappedIcon`, `mappedDisabled` and
`mappedVisible` are optional cosmetics.

**Shape B — bound to an entity.** `foreignKeyReference` is a plain STRING (the
entity type), paired with `lookupLabel` naming the field to display.

**Never author a LOOKUP without confirming the real data-source id and field
names.** An invented id binds to nothing and renders an empty dropdown SILENTLY
— no error, no empty state, just a control with nothing in it.

Wiring a data-source LOOKUP also maintains the block-level dependency arrays
(`dataSourceIds`, `dpOn`, `dP`). The tools compute those from the binding; never
hand-write them (`concepts/dependency-bookkeeping.md`).
<!-- /gen -->

## Stored but dead

<!-- gen:authored-stored-but-dead source=knowledge.prose.ts -->
One panel serves eight variants, so a host stores keys it never reads. A key is
in one of three states on any given host:

1. **live** — the host reads it.
2. **inert** — the host stores it and never reads it. Writing it LANDS and
   returns a warning, not a refusal: refusing would break pages that already
   store it, and silence would let you believe the knob worked.
3. **absent** — that variant's panel never offers it.

Verified on SingleSelect: it hands its dropdown the option list, the
placeholder, the size, the mobile container, the leading decorator and the
footer slot — and nothing about search, so `searchType`, `searchBy` and
`searchPlaceholder` never leave storage and the widget searches on its own
defaults. It also hard-codes single-pick, so `multiple`, `enableSelectAll` and
`enableFreeSolo` are inert there too; free entry on that host is
`optionsAddOns.allowCustomValue`.

Read the host's own **Config rules** table rather than assuming a key here is
live everywhere.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**The list is an array; a binding goes INSIDE it.** Replacing the whole
`options` array with a single binding is the most common mistake in this
vocabulary. The bindable part is a single option's FIELDS. When the list's
LENGTH is dynamic, the answer is `optionsType: "LOOKUP"`, not a bound array.

**`color` and `badgeColor` store a plain palette ID, not a design token.**
"Blue" stores `blue`. `--utility-blue-50` is the swatch the picker paints
ITSELF with and is never what lands in your config — write it and the colour
matches no palette entry and paints nothing. The palette is also SEMANTIC: there
is no `red` (it is `error`) and no `green` (it is `success`).

**`color` colours the option's ICON, not its text.** The label keeps the row's
own colour whatever you set here, so `color` on an option with no `icon`
changes nothing you can see.

**The badge renders, and `badgeValue` is what switches it on.** Followed end to
end on SingleSelect: an option's extra keys ride along beside its value and
label, and the row renderer draws the pill only when `showBadge` AND
`badgeValue` are both set. So `showBadge: true` with a colour and no
`badgeValue` renders NOTHING, silently. It draws at the end of the open dropdown
row, never on the closed control.

Proven for SingleSelect only. A host that routes options through a different
widget needs its own check before relying on this.

**Seeded options carry junk.** A builder-seeded sample option has a DUPLICATED
nested `content: { showBadge }` beside the flat `showBadge`, plus leftover
`const` / `title`. None is required — write the minimal flat shape and never
hand-copy those forward.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/icon-names.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.options[].badgeColor` — Writing a design token like `--utility-blue-50`. That is the swatch the picker PAINTS with, not what it stores; the stored value is the plain id `blue`, and a token here leaves the badge uncoloured.
- `content.options[].disabled` — A half-written wrapper like `{ "type": "boolean", "payload": "yes" }`. It is not recognised, so it is left in place as an object — and every object is truthy, which disables the option permanently. `payload` on a `boolean` must be a real boolean.
<!-- /gen -->
=== concepts/appearance-styles ===
---
title: "Appearance styles — the style-key universe and how it stores"
type: reference
surface: concept
---

# Appearance styles — the style-key universe and how it stores

Code paths below are relative to
 unless
noted otherwise.

## What `appearance.styles` is, and how to use this sheet

A block's visual styling lives at `appearance.styles`: a flat map of
style KEY → value (`{ "padding": {...}, "backgroundColor": "bg-workspace",...
}`).

You are blind to the valid VALUES. This sheet gives you two things: the
KEY UNIVERSE (which keys exist, and what KIND of value each one takes)
and the CAVEATS (the shapes and traps). It does NOT list the valid
values themselves.

- Pick the KEY(S) you need from this sheet.
- Call `get_style_options(keys[], applicationType?)` for the actual valid
  values of those keys.
- A value that is on the key's option list is applied as that Tailwind
  class. Any other value is written straight into CSS as that property's
  value. So a real CSS value such as `"18px"` lands exactly as typed,
  while a class id that is not on the list becomes an invalid declaration
  and the browser drops it — silently, with no error.
- The preset list is therefore a shortlist, not the whole grammar. When
  the size you need is not on it, reach for the CSS value, never for a
  class id of your own construction. `get_style_options` returns
  `acceptsCustomValue` per key, which says whether the panel offers that
  free-text value beside its presets.

The key list and value-KINDS are in this sheet. The value LIST comes from
the tool. See the Fetch map at the bottom.

## The KEY UNIVERSE

Every key below comes from `getStyleItemConfig` (the authoritative panel
map). Each key is tagged with its
value-KIND (defined in the next section). Fixture column is what real
stored values look like.

**Spacing**
- `padding` — directional (all, x, y, t, r, b, l)
- `margin` — directional (all, x, y, t, r, b, l)
- `gap` — directional (all, x, y)
- `gapSecondary` — directional (all, x, y). Marked "TODO: Remove" in
  code; prefer `gap`.
- `legendsPadding` — directional (Chart-specific; uses the padding config)
- `tableCellPadding` — directional (all, t, r, b, l); its preset ids are
  themselves raw px strings (Table-specific)

**Border** — `borderWidth`, `borderStyle` and `borderColor` are edited
through one `borderStroke` control, which wraps each in a direction (see
Caveats). `borderRadius` has its own control.
- `borderWidth` — directional (all, t, r, b, l); values are CSS lengths
- `borderStyle` — static-enum (per-side custom also allowed)
- `borderColor` — color-token (per-side custom t, r, b, l also allowed)
- `borderRadius` — directional (all, tl, tr, bl, br)
- `borderStroke` — SPLITTER, never stored as-is (see Caveats)

**Outline**
- `outlineWidth` — enum+custom-unit (px)
- `outlineStyle` — static-enum
- `outlineColor` — color-token
- `outlineOffset` — enum+custom-unit (px)

**Sizing**
- `width`, `height` — enum+custom-unit (px, %)
- `minWidth`, `minHeight`, `maxWidth`, `maxHeight` — enum+custom-unit (px, %)
- `dividerWidth`, `dividerHeight` — enum+custom-unit (px, %) (Divider-specific)

**Color**
- `backgroundColor` — color-token
- `color` — color-token (CSS `color`; e.g. icon/text foreground)
- `chartHoverColor`, `chartActiveColor` — color-token (Chart-specific)

**Layout / flex**
- `layout` — static-enum
- `flexWrap`, `flexDirection`, `justifyContent`, `alignItems` — static-enum
- `display` — static-enum
- `overflow` — directional (`all`, `x`, `y`; no per-side custom)
- `breakAfter` — static-enum

**Background**
- `backgroundImage` — image URL (custom object; see Caveats)
- `backgroundSize`, `backgroundRepeat` — static-enum
- `boxShadow` — static-enum (distinct from `effects`, see Caveats)

**Position**
- `position` — static-enum
- `top`, `left` — enum+custom-unit (px, %)
- `offsetX`, `offsetY` — enum+custom-unit (px, %)

**Typography-ish**
- `fontFamily` — static-enum
- `textDecoration` — static-enum
- `lineHeight`, `letterSpacing` — enum+custom-unit (rem, px, em)

**Misc**
- `visibility` — static-enum (`visible` / `invisible`)
- `rotation` — input string, stored `{custom: "0deg"}`
- `opacity` — input number 0–100 (stored as the number string; renderer
  divides by 100)

## WHERE a value sits vs WHAT a value is — two separate questions

Every key answers both, and the answers are independent. Read WHERE off
`isDirectional`, which `get_style_options` returns for every key.

- **Directional** (`padding`, `margin`, `gap`, `gapSecondary`,
  `borderWidth`, `borderRadius`, `overflow`, `legendsPadding`,
  `tableCellPadding`) — the value sits under a direction key.
  `{ all: <value> }` puts one value on every side;
  `{ custom: { t: <value>, r: <value> } }` sets sides separately, keyed by
  `customDirectionKeys`. `borderStyle` and `borderColor` join them when
  written through the stroke control (see Caveats).
- **Every other key** — the value sits DIRECTLY at
  `appearance.styles.<key>`, with no wrapper. That is 41 of the 51 keys:
  every colour key, every sizing key, every flex key.

```
"padding": { "all": "p-xl" } directional → under a direction
"backgroundColor": { "custom": "#FF0000FF" } otherwise → at the key
"backgroundColor": "bg-workspace" a listed token, same place
```

One style object commonly holds both shapes, because the shape follows the
key rather than the block. `isDirectional` is the whole rule, and
`get_style_options` also returns `storedExample` — a copy-ready stored
value for that key, built from its own option list.

The `all` / `x` / `y` names inside `get_style_options`' `options` group the
PRESET LIST by which side a preset applies to. They describe that list, not
the stored value.

**A direction slot resolves as a border colour when it holds an object.**
The renderer walks a style value's direction keys, and any slot holding an
object is passed to the border-colour resolver, which emits `borderColor` /
`border<Side>Color` without reading the style key.

On a colour key that is the intended result, so `borderColor` legitimately
stores `{ all: { custom: "var(--border-tertiary)" } }` — a colour on every
side. On every other key it is not: a `{ custom: … }` leaf there belongs at
the value root (`{ custom: <value> }`) or under a per-side `custom` map
(`{ custom: { t: <value> } }`). The write tools refuse the shapes this
misroutes, and the refusal carries the correct one.

## Value-kind contracts (the stored shapes)

**static-enum** — a single Tailwind class id STRING.
```
"backgroundSize": "bg-contain"
"boxShadow": "shadow-none"
"visibility": "visible"
```
The valid id list per key comes from `get_style_options`.

**enum+custom-unit** — a preset id STRING, OR a custom object
`{ "custom": "150px" }`. The custom string is a number plus one of the
key's own units: `^\d+(\.\d+)?(px|%)$`, or rem/px/em for lineHeight &
letterSpacing.
```
"height": { "custom": "56px" }
"minHeight": "min-h-[200px]"
"maxWidth": { "custom": "440px" }
```
Several preset ids are themselves square-bracket Tailwind classes, like
the `min-h-[200px]` above. They work because they are ON the list; the
`{ custom }` object is how a size the list does not carry is expressed.

**color-token** — a token id STRING, a hex string, an rgba string, or a
`{ custom }` object. Color fields are DELIBERATELY unconstrained in the
schema — any of these shapes validates. All non-directional, so no `all` wrapper.

A CUSTOM colour is always stored 8-digit uppercase — `{ custom:
"#FF0000FF" }`, the trailing `FF` being full opacity. That is what the
builder's own picker commits, and the picker's label reads the alpha out
of digits 7-9, so a 6-digit value shows as `NaN%` in the panel. The write
tools normalize a 6-digit, lowercase, or named colour to this form for
you.
```
"backgroundColor": "bg-workspace"
"color": "text-primary"
"borderColor": "border-tertiary"
```
Still fetch the token ids from `get_style_options` — an unknown token id
resolves to nothing even though the schema won't reject it.

**directional** — a plain STRING (applies to `all`), a per-axis object
`{ "all"|"x"|"y"|"t"|"r"|"b"|"l": id }`, or a custom object
`{ "custom": { <axis>: id,... } }`. The axis keys differ per key:
- `gap`, `gapSecondary` → `x`, `y`
- `padding`, `margin`, `legendsPadding` → `t`, `r`, `b`, `l` (plus `x`, `y`)
- `borderWidth`, `borderColor`, `borderStyle` → `t`, `r`, `b`, `l`
- `borderRadius` → `tl`, `tr`, `bl`, `br`
- `overflow` → `all`, `x` or `y`, one per value, and no custom object.
  An axis takes only the ids listed under it: `{ "x": "overflow-x-auto" }`
  scrolls sideways on web. An id from the `all` list under `x`
  (`{ "x": "overflow-auto" }`) is written out as CSS and does nothing.
```
"borderRadius": { "all": "rounded-none" }
"borderWidth": { "t": "border-t" }
"margin": { "custom": { "t": "mt-0", "r": "me-4xl", "b": "mb-0", "l": "ms-0" } }
```

A directional key also takes a CSS value the preset list does not carry,
and it holds that value BARE in the same slot an id would occupy — there
is no `custom` wrapper around it. `{ all: "5px" }` puts a 5px border on
every side; `{ custom: { t: "5px", b: "2px" } }` sets sides separately.
The directional keys that accept this are `padding`, `margin`, `gap`,
`gapSecondary`, `legendsPadding`, `tableCellPadding`, `borderWidth` and
`borderRadius`; `overflow` takes listed ids only. Two non-directional
keys accept one too, in their own `{ custom }` wrapper: `borderStyle` and
`boxShadow`. `get_style_options` answers this per key as
`acceptsCustomValue`, and hands back a `typed` example beside the listed
one.
```
"borderWidth": { "all": "5px" }
"padding": { "custom": { "t": "18px", "b": "18px" } }
```

**input** — `rotation` and `opacity` use a free input, not an id list.
`rotation` stores `{ "custom": "0deg" }`; `opacity` stores a bare number
0–100.

## CAVEATS (the traps)

**A fixed `height` inside a column Stack can shrink.** A Stack's children are
flex items that may shrink, and the page body `root_id` is a column with
`height: h-full`. Once its children are taller than the screen, a child's
`height` is only a starting size: a Chart or Loader written at 320px can draw
at 70px while `get_blocks` still reads 320px. Write `minHeight` with the same
value beside it, or `layout: "flex-shrink-0"`, whenever the block must keep its
height.

**`borderStroke` splits into three stored keys.** The panel's combined
border control is `borderStroke`, but writing it produces `borderWidth` +
`borderStyle` + `borderColor`. No `borderStroke` key is ever stored. Set
those three keys directly.

That control is also the ONLY editor those three keys have, and it wraps
each of them in a direction — including `borderStyle` and `borderColor`,
whose own entries are not directional. One stroke edit stores:
```
"borderWidth": { "all": "1px" }
"borderStyle": { "all": "border-solid" }
"borderColor": { "all": { "custom": "var(--border-secondary)" } }
```
A plain value is accepted on these keys either flat or wrapped, and the
wrapped one is what an existing page holds — so match it when you edit a
border rather than flattening it. A CONDITION goes inside the direction,
because that is where the value it replaces sits. Width is a CSS length:
`{ all: "5px" }` is a 5px
border on every side. A palette colour is stored as its CSS variable, so
`border-tertiary` becomes `{ custom: "var(--border-tertiary)" }`; call
`get_style_options(['borderStroke'])` for the token list and the exact
stored shape of each of the three.

**Device variants — a value may be a device ARRAY.** Instead of a single
value, a key may hold `[base, tablet, mobile]`, where each slot is the
SAME value-kind and `0` marks "no override at this breakpoint". Index 0
is the base (desktop) value. This is extremely common in real pages.
```
"minHeight": ["min-h-[200px]", 0, 0]
"padding": [{ "all": "p-0" }, 0, 0]
"backgroundColor": ["bg-transparent", "bg-secondary"]
```
Read the existing value's shape before writing: if it is an array, keep
the array form; a scalar write onto an array key drops the breakpoint
overrides.

**Conditional styles — a condition stands in for a VALUE, so it sits where
the value sits.** A condition object is
`{ conditionalValueFilters: [ { propertyValue, conditions }, … ], defaultValue?: <value> }`,
and it replaces the value in that value's own slot. Which slot that is comes
from `storedContainer` in `get_style_options`:

- `at-key` — the value sits at the key, so the condition does too.
  ```json
  "backgroundColor": {
    "conditionalValueFilters": [ { "propertyValue": "bg-error-solid", "conditions": { … } } ],
    "defaultValue": "bg-primary"
  }
  ```
- `direction-map` — the value sits under a direction, so the condition goes
  inside the direction.
  ```json
  "borderColor": {
    "all": {
      "conditionalValueFilters": [ { "propertyValue": { "custom": "var(--border-error)" }, "conditions": { … } } ],
      "defaultValue": { "custom": "var(--border-secondary)" }
    }
  }
  ```

`propertyValue` and `defaultValue` carry the SAME shape as the value they
stand in for. Under a stroke-written `borderColor` that is
`{ "custom": "var(--border-…)" }`; on a key that holds a bare token id it is
that id. Condition bookkeeping paths (`cP` / `dP`) name the slot too, so on a
`direction-map` key they carry the `.all.` segment.

Whether the property panel can EDIT a condition on a key is a separate fact,
served as `conditional.editable`. The panel mounts a condition editor on the
colour keys; on every other key it offers a plain value. A condition written
where there is no editor resolves and paints correctly, and afterwards no
control in the builder can open or change it — so it is reachable only from
here. Prefer a plain value unless the condition is the point.

Do not overwrite a conditional value with a flat value unless you mean to drop
the conditions.

**`effects` is a SEPARATE array from `boxShadow`.** `appearance.effects`
sits beside `appearance.styles`, NOT inside it, and is Stack-only.
 It is
a Figma-style layer list; each entry is:
- drop-shadow / inner-shadow → `{ id, type, visible?, x, y, blur, spread, color }`
- layer-blur / background-blur → `{ id, type, visible?, blur }`

 The four `type`
values are `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`.
Numeric axes are px numbers. `color` is a hex object `{ custom: "#00000040" }`
or a BACKGROUND color token id — NOT a Tailwind border id (a bare class id
poisons the CSS declaration).
Rendering works on web and native Stack; the builder exposes the effects
EDITOR on the mobile Stack panel only.

**`applicationType` (web/mobile) changes some option lists — pass it.**
Mobile drops `position: fixed` and `position: sticky`, and adds
safe-area inset options (`p-safe`, `px-safe`, …) to padding/margin;
width/height/overflow lists also differ. So
pass `applicationType` to `get_style_options` when you know the surface.

**On a mobile interface `overflow` scrolls a Stack and nothing else.** React
Native has no `overflow: auto` and no `overflow: scroll`, so the phone turns
the token into scrolling on one block only. A **Stack** whose `overflow` is
`overflow-y-scroll`, `overflow-y-auto`, `overflow-scroll` or `overflow-auto`
puts its children in a vertical scroll view, and one whose `overflow` is
`overflow-x-scroll` or `overflow-x-auto` in a horizontal one. On any other
block, and with any other token, a box clips what runs past its edge. The page
body itself is a plain bounded View, so content taller than the screen is CUT
OFF rather than scrolled unless something inside it scrolls: such a Stack, a
**Scrollable** block, or a **Repeatable** with `content.scrollable` (a
Repeatable's own `overflow` never scrolls it). The same `overflow` value
scrolls ANY block on web, so a page that scrolls fine in the web builder can
still render a clipped screen on mobile when the block carrying it is not a
Stack. See `native/blocks/stack` for the scrolling Stack's own rules.

**Panels show a subset; JSON writes are NOT block-gated.** A block's
appearance panel only surfaces the keys that make sense for it, but the
JSON accepts ANY style key on ANY block. Some keys are only meaningful on
one block, though: `dividerWidth`/`dividerHeight` → Divider,
`chartHoverColor`/`chartActiveColor`/`legendsPadding` → Chart,
`tableCellPadding` → Table.

**Stored keys outside the panel map.** Real JSONs also carry
`hoverColor` and `activeColor` (state-variant color, stored as a
state-prefixed Tailwind class like `"hover:text-brand-secondary"`); these
are not in `getStyleItemConfig`. The schema also lists a `textColor`
color-field alongside `color`. Treat them as color-token when you
meet them; don't add them speculatively.

## `appearance.customStyles` — not a style key, and the write rule is PER APP TYPE

`appearance.customStyles` is absent from `getStyleItemConfig` and from
`STYLE_SCHEMA_PROPS` — it is not panel-editable, and this sheet's style
vocabulary above does not cover it. Whether you may write it depends on the
app type, not on this sheet:

- **On a WEB app, each block's own sheet says whether to write `appearance.customStyles`.**
  Nothing else fills this key in or clears it there, so a value written here
  is the only value it will ever have — `additional.customCSS` does not reach
  it, because on web that string is served as a real stylesheet instead.
  Several blocks read a hand-written value (Stack, Card, Icon, Typography and
  others), some say never to write a new one (Button, Drawer, Modal), and a
  few declare it `inert` (RichText has no custom-styles hook wired in).
- **On a MOBILE app, write `additional.customCSS` instead of `appearance.customStyles`: the platform rebuilds `appearance.customStyles` from it.**
  Every builder save re-parses `additional.customCSS` into this key, and a
  save with no `additional.customCSS` DELETES it — so a hand-written value
  does not survive a reload. Write the JSON object into
  `additional.customCSS` as text, and let this key follow.

Block sheets document the shape and point back here rather than re-explaining
the vocabulary; read the block's own sheet for whether it is `inert` on this
key before relying on either branch above.

## Custom CSS and HTML attributes — writable (T12, shipped 2026-07-20)

`additional.htmlAttributes` and `additional.customCSS` are real stored
fields, writable through `create_block`'s `props` and `update_blocks`'
`ops[].path` (`'additional.htmlAttributes'` / `'additional.customCSS'`).
Everything
else under `additional` (`isRootBlock`, `isSlotRoot`, `slotName`,
`isCustomCSSValid`) stays platform-managed and refused.

**`additional.htmlAttributes`** — an array of `{key, value}` pairs
(NOT a flat map). Set the
WHOLE array on every write, same as the real builder's own field —
there's no per-key upsert. Diffs per device exactly like content/
appearance (pass `device` on the edit to target a variant). Values
containing `{{binding}}` expressions ARE evaluated at render time and
DO feed the dependency graph on write — this is real platform behavior,
though it's an
emergent property of a generic scanner, not a documented/tested
feature — treat it as real but unofficial.

**`additional.customCSS`** — a raw CSS string. **No per-device
variant exists on this platform** — the real builder's own CSS field
always writes one shared value across all devices; a `device` on the
edit is silently ignored for this one path (matches the platform's
own lack of a per-device affordance here, not a tool limitation).
**No dynamic bindings** — `{{...}}` inside `customCSS` is never
evaluated (confirmed: the write path skips dependency recompute for
it, and the render path reads the raw block data straight into a
`<style>` tag, never the evaluated state). Write only literal, static
CSS.

**A theme colour in custom CSS is its CSS variable.** Write the same
`var(--…)` string a colour style key stores — the `value` of each colour
`get_style_options` returns for that key, such as
`var(--border-secondary)` for a border or `var(--palette-brand-600)` — not a
hex. The variable follows the app theme; a hex freezes one shade.

**The selector convention (web) — this is the part an agent must get
right for the CSS to do anything:** there is no auto-scoping. Every
top-level rule must carry `[data-block-id='<this block's own id>']`
as its selector, exactly like the platform's own "add custom CSS"
button seeds:
```css
[data-block-id='b_Abc123'] {
  /* rules here */
}
```
A wrong or missing selector doesn't error — it silently targets the
wrong block or nothing. The tool WARNS (doesn't refuse) on this and on
invalid CSS syntax, and auto-computes `isCustomCSSValid` for you —
read the warning and fix the CSS text, don't ignore it.

**The stored text is always pretty-printed, not whatever you sent
verbatim** — minified/single-line CSS you write
comes back 2-space-indented, one declaration per line, one blank line
between rules. Cosmetic only, the rules themselves aren't rewritten.
Read the write's response back rather than assuming your original
formatting survived. **One exception:** the platform's pretty-printer
strips the quotes off an attribute selector when it re-serializes the
stored text — `[data-block-id='b_Abc123']` comes back as
`[data-block-id=b_Abc123]`. Functionally identical (both match the same
element), but don't diff the read-back text against what you sent
character-for-character and treat a quote difference as a real change.

**Mobile apps are a different feature entirely.** On `applicationType:
MOBILE`, "Custom CSS" is relabeled "Custom Styles" in the builder and
is JSON (a React Native inline style object), not CSS — no selector,
no `data-block-id`. Check the app's `appType` (via `get_app_overview`)
before writing `additional.customCSS` — CSS syntax is a web-only
convention.

**No built-in transition/animation exists.** There is no declarative
transition/animation key anywhere in the style panel system [checked
 for `transition`/`animation` — zero hits] — custom
CSS is the only route to any kind of animation on this platform.

## Fetch map

Options for ANY key on this sheet come from one tool:
`get_style_options(keys[], applicationType?)`. This sheet is the KEY list
and the value-KINDS; the tool is the value list.
=== blocks/table/columns/common ===
---
title: 'Common column wrapper — one column of a table, and the keys every column carries'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/tableColumns/columnSpec.ts
partOf: Table
requiresParent: false
defines: ai-editing/condition-objects.md, concepts/dropdown-options.md, concepts/permissions.md
---

# Common column wrapper

Stored by: `Table`, `GroupTable`, `NestedTable`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**A flat array of objects, one per column, discriminated by `type`.** Every entry is one
column of the grid, and its `type` decides both what the cell renders and which `addOns` keys
mean anything. Columns draw in array order.

Three blocks store this array, all at `content.columns`: `Table`, `GroupTable` and
`NestedTable`. The entries are the same shape in all three. Where a host genuinely differs, that
type's own page says so — a plain `Table` drops a `NESTED_TABLE` column outright, and column
groups belong to `GroupTable`.

**The paths in the table below are rooted at one ENTRY of the array**, so a row reading
`addOns.fallbackValue` is stored at `content.columns[2].addOns.fallbackValue`.

**This page is the shared half only: the keys every column carries whatever its type.** The keys a
type adds, its full stored example and the traps that are its own live on that type's own page,
listed under **Choosing a column type**. Write a column by taking the wrapper keys from here and
everything else from there.

**Two different add-on objects sit on a column and nothing reads across between them.** The per-type
`addOns` holds that type's own settings — a date's `format`, a tag's `colorMapping`. The
separate `columnAddOns` holds exactly two things, a per-cell `tooltip` and a footer `summary`.
Putting either of those under `addOns` stores the key and turns nothing on.

**A column's whole configuration is one object; the cell is not a separate thing.** There is no
per-cell config anywhere — anything that should vary row by row is either a `{{ }}` expression or a
condition object at the column level, resolved against each row as it draws.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/tableColumns/columnSpec.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.columns[].bodyComponentProps` | object |  |  | Raw body-cell props, `{ "className": "text-right", "align": "left" \| "right" \| "center" }`. Its `align` applies only while `columnComponentProps.appearance.align` is unset, since that key overrides both halves. A `className` here does NOT add to the cell`s classes — it replaces them, and the cell background and text colour that `columnComponentProps.appearance.cellAppearance` produced go with them. |
| `content.columns[].columnActions` | list |  |  | Menu items on this column`s header. Each is `{ "id": "…", "label": "…" }` and may nest `items` to make a submenu. Like the column itself, an entry is PRESENTATION only — what a click does lives in the block`s events, keyed on the entry`s `id` as `targetId`. Changing an entry`s `id` deletes its handler on the next edit to the block. |
| `content.columns[].columnActionsType` | enum-closed: manual, mapped |  |  | Whether this column`s header menu items are hand-written in `columnActions` or derived at runtime from `mappedColumnActions`. Omitted counts as `manual`. |
| `content.columns[].columnAddOns` | object |  |  | A SECOND add-ons object on the column, holding exactly two things and nothing else. `summary` puts a footer figure under the column — `{ "type": "NUMBER", "addOns": { "maximumFractionDigits": 2 } }` — and draws only while the table's own summary row is switched on. `tooltip` is either `{ "type": "overflow" }`, which shows the full text when it is cut off, or `{ "type": "custom", "content": "…" }`, whose content may be a binding read per row. Overflow tooltips are only offered on `TEXT`, `TAG`, `AVATAR`, `DATE`, `DATE_ONLY`, `TIME_ONLY`, `LINK`, `NUMBER`, `CURRENCY`, `PERCENT`, `TIME`, `TEXT_DESCRIPTION`; on any other type use `custom`. |
| `content.columns[].columnComponentProps.appearance.align` | enum-closed: left, right, center |  |  | Aligns BOTH the header and the cells. It is the last alignment applied, so it overrides the `align` inside `headerComponentProps` and `bodyComponentProps`. Unset, content sits left. Numbers and currency usually read better as `right`. |
| `content.columns[].columnComponentProps.appearance.cellAppearance` | object |  |  | This column's own cell background and text colour, one level in under `styles`: `{ "styles": { "backgroundColor": "var(--palette-alpha-white-100)", "color": "text-primary" } }`. Those two keys are the whole surface — no borders and no padding, and padding is `cellStyles`. The two colours take different values. `backgroundColor` is a chart palette id, `var(--palette-<family>-<step>)` such as `var(--palette-error-50)`, or `transparent` — get the list from `get_style_options` for the key `chartHoverColor` and write an entry's `id`. `color` is a text-colour token such as `text-primary`, from `get_color_tokens`. A hex code, a `{ "custom": "#…" }` object or any other form is stored and paints nothing, and nobody is told. A conditional-value object's `propertyValue` and `defaultValue` follow the same rule. Either colour may instead hold a conditional-value object so it varies per row; the table-level `appearance.cellAppearance` in `blocks/table/appearance.md` has a worked example, and the same object works here. Setting this REPLACES the table's own cell appearance for this column rather than adding to it; leaving it out lets the table's through. |
| `content.columns[].columnComponentProps.appearance.cellStyles` | object |  |  | Padding inside this column`s body cells, and nothing else: `{ "tableCellPadding": { "x": "12px", "y": "6px" } }`. The members are `x`, `y`, `t`, `b`, `l`, `r`, `all`, plus a `custom` object holding its own `t`, `b`, `l`, `r`. The most specific one wins per side — `t` beats `y`, which beats `custom.t`, which beats `all`. Omitted, the column follows the table`s own cell padding. |
| `content.columns[].columnComponentProps.appearance.grow` | any |  |  | Lets the column soak up leftover horizontal space. `true` shares the slack in proportion to each growing column`s own width, so a wider column grows faster; a number is used as a raw weight. Unset, the column keeps its width and the slack goes unused — except on a phone, where every column grows by default. |
| `content.columns[].columnComponentProps.appearance.header` | object |  |  | The header`s own look — typography, `backgroundColor`, `fontFamily`, and a `startDecorator` icon id. Resolve an icon with `get_icon_options` and write the id back verbatim. Do not set `headerComponentProps` on the same column: it is applied afterwards and wipes everything computed here. |
| `content.columns[].columnComponentProps.appearance.headerStyles` | object |  |  | Padding inside this column`s header cell, in the same shape as `cellStyles` — `{ "tableCellPadding": { "l": "16px" } }`. Same members and same precedence per side. Omitted, the header follows the table`s own header padding. |
| `content.columns[].columnComponentProps.appearance.maxWidth` | any |  |  | How far the column may be stretched, in pixels — `600` or `"600px"`. This is the copy the builder writes and the one that wins when the base-level `maxWidth` is also set. Unset, 1000px. Percentages are discarded silently here too. |
| `content.columns[].columnComponentProps.appearance.minWidth` | any |  |  | How far the column may be squeezed, in pixels — `40` or `"40px"`. This is the copy the builder writes and the one that wins when the base-level `minWidth` is also set. Unset, 40px. Percentages are NOT understood: `"20%"` is discarded silently and the floor stays at 40px. Worth setting on any column a user can resize, because 40px is narrow enough to hide the header text. |
| `content.columns[].columnComponentProps.appearance.pinned` | enum-closed: left, right, none |  |  | Freezes the column against one edge so it stays put while the table scrolls sideways. Unset behaves as `none`. |
| `content.columns[].columnComponentProps.appearance.width` | any |  |  | The column`s width in pixels — `140` or `"140px"`. This is the copy the builder writes and the one that wins when the base-level `width` is also set. Unset, a column is 180px wide, or 60px on a phone. Percentages are NOT understood: `"20%"` is discarded silently and the column stays at its default. |
| `content.columns[].editable` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — when a user may edit this column`s cells. Lets a user change this column's cells in place. **Direction: TRUE means editable.** Three forms: `true`, `{ "value": true }` (what the builder writes), or `{ "value": "conditions", "conditions": … }` to decide per row. Omitted means read-only. It does nothing at all unless the column also has a `fieldKey` and its `type` is one of `TEXT`, `NUMBER`, `PERCENT`, `CURRENCY`, `TAG`, `TOGGLE`, `DATE`, `DATE_ONLY`, `TIME_ONLY`, `MAPPED` — on any other type the key is stored and no editor ever appears. |
| `content.columns[].editCellComponentProps` | any |  |  | Shape defined in `concepts/dropdown-options.md` — the option list a TAG editor picks from. How the editor behaves once it opens. Which keys apply follows the column`s `type`: a TAG column`s editor takes an option list — static, a lookup, or bound to a data source — while DATE and TIME_ONLY columns take their own editor props. `validationRules` here is what refuses a bad value BEFORE it reaches the changeset; a value that fails is not committed and the cell stays in edit mode. |
| `content.columns[].enableHiding` | boolean |  |  | Set `false` to stop a user hiding this column. The toggle still appears in the show/hide menu but is locked — which is the difference from `visibleInShowHideMenu: false`, where no toggle appears at all. Omitted, the user may hide it. |
| `content.columns[].enableResizing` | boolean |  |  | Set `false` to stop a user resizing this ONE column while the rest of the table stays resizable. Only `false` does anything — `true` and an omitted key are the same, because a resize handle needs the whole table switched on at `content.addOns.columnResizing.enabled` first, and this key can only take the handle away. Useful on a narrow fixed column such as an icon or action column, where a user dragging it wider is never what you want. |
| `content.columns[].fieldKey` | object |  |  | Which field of the row this column shows: `{ "path": "user.email", "key": "email" }`. `path` is the only part the runtime reads for the value — dots walk into nested objects — and a bare string is accepted in its place. Set `key` to the LAST segment of `path`; the validation-rules panel builds its binding from `key`, so a mismatch binds the rules to the wrong field. A row a Storage (object) data source fetches keeps the fields of the object one level down, under `properties`, so a column over one reads `{ "path": "properties.status", "key": "status" }` — a bare `status` renders every row blank with nothing reported. Read the row shape with `get_data_source_output_schemas` before writing the path. Omitting `fieldKey` is legal only when `value` supplies the cell instead, and even then you lose sorting, filtering and inline editing on this column, because all three key off `fieldKey`. |
| `content.columns[].headerComponentProps` | object |  |  | Raw header-cell props, `{ "className": "…", "align": "left" \| "right" \| "center" }`. Setting this at all WIPES whatever header styling `columnComponentProps.appearance.header` produced, silently and with no merge, so treat the two as alternatives. Style headers through the appearance key and leave this alone. |
| `content.columns[].id` | text |  | yes | the handle this column`s events, slots and hide-list entries are all keyed on. Minted as an underscore plus five random characters — nothing to derive, so read the stored array to learn one. One string is five different handles at once: the `targetId` of every event on this column, the prefix of every slot it owns, its name in the initially-hidden list, and the id reported back on a cell edit. Keep it STABLE. Changing it deletes every event wired to the column the next time the block is edited, strands the slot blocks it owned, and quietly stops any hide-list entry naming it from doing anything — none of which is reported. |
| `content.columns[].info` | object |  |  | An explanatory header with an info marker: `{ "label": "Billed monthly, excluding tax" }`. It needs `label` set to render at all. It REPLACES a custom header slot or a header decorator on the same column rather than sitting beside one, so use one or the other. |
| `content.columns[].isDataEmpty` | boolean |  |  | Set `false` to stop this column`s own `emptyState` slot from taking the column over. It only matters on a column that HAS an empty-state slot with a block in it, and what that slot does is not what the name suggests: the block covers the WHOLE column and every cell under it is blanked, whether or not any row has a value here. It is drawn while the table has rows and hides when the table has none — the reverse of the table-level empty state. Use it for a column that is a standing message or a call to action rather than data; set this key `false` to switch that off without deleting the slot. |
| `content.columns[].label` | text |  |  | The column header text. Write it on every column that shows data. For a column with no header text — an accent strip, a column of row buttons — write `""`: the header cell renders empty, and the column is left out of the show/hide columns menu, so a user cannot hide it from a blank, unnamed row. Do not fake an empty header with a zero-width character: the header looks the same, but the column then gets exactly that blank row in the menu. `info` renders only while this is non-empty. It is not a handle — events and slots key on `id` — and it need not be unique. |
| `content.columns[].mappedColumnActions` | object |  |  | Header menu items derived from data rather than listed out. `data` binds to an array; `label` and `children` are field keys INTO one entry of it — `{ "path": "name", "key": "name" }`, or a bare string path. Live only while `columnActionsType` is `mapped`, and only while `data` genuinely resolves to an array. With `label` unset the items are titled `Action 1`, `Action 2` and so on; with `label` naming a field an entry does not have, that entry shows its generated id instead. `appearance` holds `menuItemVariant`, `startIcon`, `endIcon`, `disabled` and `visibility`, each resolved against the entry, so they can differ item by item — resolve an icon with `get_icon_options` and write the id back verbatim. One handler covers the lot: it is wired on the single target `<columnId>.mappedColumnActions` rather than per item, and the clicked entry`s own data arrives with the event. |
| `content.columns[].maxWidth` | any |  |  | How far the column may be stretched, in pixels. Unset, it is 1000px. |
| `content.columns[].minWidth` | any |  |  | How far the column may be squeezed, in pixels. Unset, it is 40px. Worth setting on any column a user can resize, because 40px is narrow enough to hide the header text. |
| `content.columns[].originalData` | object |  |  | A free-form object this column publishes to its own cells as `currentColumn`. Any `{{ }}` expression evaluated for this column — the column`s `value`, a conditional colour, a binding inside a custom cell — can read it as `{{ b_<tableId>['context']['currentColumn']["…"] }}`, alongside `currentRow` and `currentRowIndex` in that same `['context']`. It also rides along with the event a header menu item raises, so a shared handler can tell which column it came from. Leave it out and `currentColumn` is undefined for this column: it does NOT fall back to the column`s own config, so an expression reading `currentColumn["label"]` gets nothing. A `mapped` table fills this in for you with the source row each generated column was built from. |
| `content.columns[].permissions` | any |  |  | Shape defined in `concepts/permissions.md` — who may see this column. Who may see this column. A viewer who fails it does not get a greyed-out or empty column — the column is not there at all, and it is missing from the show/hide menu too. Omitted, anyone who can see the table can see the column. Two edges are easy to get backwards: naming a group with an EMPTY permission list grants access, while naming a group the viewer does not have at all denies it. |
| `content.columns[].reorderable` | boolean |  |  | Set `false` to lock this one column in place while the rest of the table can still be rearranged by dragging. It does two things at once: the column loses its own drag handle, AND no other column can be dropped into its position. `true` and an omitted key are the same thing — a column is only draggable when the whole table has reordering on at `content.addOns.columnOrdering.enabled`, so this key narrows that permission and never grants it. Reordering is switched off on the builder canvas, so the effect only shows in the published app. |
| `content.columns[].type` | enum-closed: ATTACHMENT, AVATAR, CURRENCY, CUSTOM, DATE, DATE_ONLY, HTML, ICON, ICON_BUTTON, INTEGER, LINK, MAPPED, NUMBER, PERCENT, PROGRESS, STATUS, STRING, TAG, TEXT, TEXT_DESCRIPTION, TIME, TIME_ONLY, TOGGLE, GROUPED, NESTED_TABLE |  |  | What the cell renders as, and it decides which `addOns` keys mean anything. Omitting it is not a neutral default: a column with no type installs no cell renderer at all, so it shows nothing. The builder writes `TEXT` when a maker adds a column. A type outside the list above renders an EMPTY cell — the header still appears, every row is blank, and the only trace is a browser console line nobody sees. `STRING` is a second spelling of `TEXT` and `INTEGER` a second spelling of `NUMBER`; both work and neither is what the builder writes. Each type's own keys are on its own page, listed under **Choosing a column type**. |
| `content.columns[].value` | text |  |  | A `{{ }}` expression computing the cell from the whole row, for a value no single field holds — `{{ b_<tableId>['context']['currentRow']["firstName"] + " " + b_<tableId>['context']['currentRow']["lastName"] }}`. It is evaluated per row, and the three things it can read — `currentRow`, `currentRowIndex` and `currentColumn` — all hang under the TABLE block`s own `[<id>]['context']`, never at the top of the expression. An expression that reaches for one of them at the top of the path resolves to nothing and reports nothing. It WINS over `fieldKey` whenever both are set, with no fallback between them: if the expression resolves to nothing the cell shows its fallback, never the field. Keep `fieldKey` set alongside it anyway — sorting, filtering and editing all read `fieldKey`, not this. |
| `content.columns[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — whether this column exists at all. Whether this column is in the table at all. **Direction: it SHOWS on true.** Write the condition for when the column should be VISIBLE, not when it should be hidden. Omitted means visible. A column hidden this way is not merely off-screen — it is not built, so it is absent from the show/hide menu and a user cannot bring it back. Note that a column set to `value: "conditions"` renders as hidden on the BUILDER canvas whatever the condition says, while behaving normally at runtime; that is a quirk of the canvas, not a broken condition. |
| `content.columns[].visibleInShowHideMenu` | boolean |  |  | Set `false` to keep the column out of the columns show/hide menu. The column still renders normally — this is only about the menu. It also drops the column from a toolbar export, which is rarely what someone intends by it. Omitted, the column is listed. |
| `content.columns[].width` | any |  |  | The column`s width, as a bare number of pixels (`140`) or a `px` string (`"140px"`). Left unset a column is 180px wide, or 60px on a phone. `columnComponentProps.appearance.width` is the same setting one level down and WINS over this one; the builder writes only that copy, so prefer it and do not set both. |
<!-- /gen -->

## Choosing a column type

<!-- gen:authored-choosing-a-column-type source=knowledge.prose.ts -->
The request usually names a type without naming it. 25
values, grouped by what someone is actually asking for. **Read the page in the third column before
writing the entry** — it holds that type's own keys, its stored example and the traps that are its
own, none of which are on this page.

| They want | `type` | Its page |
|---|---|---|
| words, a name, a description | `TEXT` (`STRING` is the same cell) | `blocks/table/columns/text.md` |
| a headline with smaller text under it | `TEXT_DESCRIPTION` | `blocks/table/columns/text-description.md` |
| rich text they already hold as markup | `HTML` | `blocks/table/columns/html.md` |
| a plain number, a count | `NUMBER` (`INTEGER` is the same cell) | `blocks/table/columns/number.md` |
| money | `CURRENCY` | `blocks/table/columns/currency.md` |
| a percentage | `PERCENT` | `blocks/table/columns/percent.md` |
| a bar showing how far along something is | `PROGRESS` | `blocks/table/columns/progress.md` |
| a date, or a date and time | `DATE`, or `DATE_ONLY` for no time | `blocks/table/columns/date.md` |
| how long something took, or how long ago | `TIME` | `blocks/table/columns/time.md` |
| a clock time with no date | `TIME_ONLY` | `blocks/table/columns/time-only.md` |
| a coloured pill per value — a status, a priority | `TAG`, or `STATUS` for a dotted pill no maker can pick from the builder | `blocks/table/columns/tag.md`, `blocks/table/columns/status.md` |
| something clickable that goes somewhere | `LINK` | `blocks/table/columns/link.md` |
| a symbol per row | `ICON` | `blocks/table/columns/icon.md` |
| a button per row that DOES something | `ICON_BUTTON` | `blocks/table/columns/icon-button.md` |
| a person, with their picture | `AVATAR` | `blocks/table/columns/avatar.md` |
| files on the row | `ATTACHMENT` | `blocks/table/columns/attachment.md` |
| a yes/no they can flip | `TOGGLE` | `blocks/table/columns/toggle.md` |
| anything else — your own blocks in the cell | `CUSTOM` | `blocks/table/columns/custom.md` |
| several columns under one heading | `GROUPED` | `blocks/table/columns/grouped.md` |
| a whole table inside a row | `NESTED_TABLE` | `blocks/table/columns/nested-table.md` |
| columns decided by the data, not listed | `MAPPED` | `blocks/table/columns/mapped.md` |

A page path is never assembled from a `type` value: `DATE_ONLY`, `INTEGER` and `STRING` have
no page of their own and are covered on the date, number and text pages above.

"Show whether it's active" is `TOGGLE` if they can change it and `STATUS` if they cannot. "Show
the owner" is `AVATAR` with a name, `TEXT` without a picture. "Let them open the record" is
`LINK` if it navigates and `ICON_BUTTON` if it runs an action.

**Omitting `type` is not a neutral default.** A column with no type installs no cell renderer at
all, so every row is blank while the header still shows. The builder writes `TEXT` when a maker
adds a column; do the same.

**A type outside this list fails the same silent way** — the header appears, every cell is empty,
and the only trace is a line in the browser console nobody reads. Take the value from the table
above rather than composing something plausible: `BOOLEAN`, `EMAIL` and `IMAGE` all look
reasonable and none of them exists.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A column id is four wires at once, and re-minting one cuts all four.** It is the
`targetId` of every event on the column, the prefix of every slot the column owns, its name in the
initially-hidden list, and the id reported back when a cell is edited. Change it and the events are
deleted the next time the block is edited, the slot blocks are stranded, and the hide-list entry
stops matching — none of it reported. Edit a column in place; never give it a new id.

**Three keys look like they hide a column and only one removes it.** `visibility` decides whether
the column EXISTS — and a column hidden that way is not built at all, so it is absent from the
show/hide menu and a user cannot bring it back. `enableHiding: false` means the user may not hide
it. `visibleInShowHideMenu: false` keeps it out of that menu (and out of exports).

**`value` beats `fieldKey` and there is no fallback between them.** Set both and `fieldKey` is
never read for display — but keep it set anyway, because sorting, filtering and inline editing all
key on `fieldKey` rather than on `value`. An expression that resolves to nothing renders the
fallback, never the field.

**Widths are pixels only.** A bare number or a `px` string works; `"20%"` is discarded silently
and the column falls back to its default width. Our own schema description claims percentages work
and it is wrong.

**Styling a header two ways discards one of them.** `headerComponentProps` is applied after the
computed header style and replaces it outright, with no merge and no warning. Style headers through
`columnComponentProps.appearance.header` and leave the other key alone.

**Permissions never bite while you are building.** A permission-gated column always shows on the
canvas and only disappears in the published app, so it cannot be checked where it is configured.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/table.md`
- `blocks/table/appearance.md`
- `blocks/table/columns/attachment.md`
- `blocks/table/columns/avatar.md`
- `blocks/table/columns/currency.md`
- `blocks/table/columns/custom.md`
- `blocks/table/columns/date.md`
- `blocks/table/columns/grouped.md`
- `blocks/table/columns/html.md`
- `blocks/table/columns/icon-button.md`
- `blocks/table/columns/icon.md`
- `blocks/table/columns/link.md`
- `blocks/table/columns/mapped.md`
- `blocks/table/columns/nested-table.md`
- `blocks/table/columns/number.md`
- `blocks/table/columns/percent.md`
- `blocks/table/columns/progress.md`
- `blocks/table/columns/status.md`
- `blocks/table/columns/tag.md`
- `blocks/table/columns/text-description.md`
- `blocks/table/columns/text.md`
- `blocks/table/columns/time-only.md`
- `blocks/table/columns/time.md`
- `blocks/table/columns/toggle.md`
- `concepts/config-key-grammar.md`
- `concepts/dropdown-options.md`
- `concepts/permissions.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.columns[].bodyComponentProps` — Adding a `className` through `bodyComponentProps` to nudge one column while `cellAppearance` colours its cells. The computed cell classes are discarded wholesale and the colours vanish with them, silently. Style cells through `columnComponentProps.appearance.cellAppearance` and leave this alone.
- `content.columns[].columnAddOns` — Writing `columnAddOns` as the ONLY object on the column. It is copied onto the column only when `columnComponentProps` or the per-type `addOns` is also present, so a column carrying nothing else loses its overflow tooltip with no message. Give the column a `columnComponentProps` object as well — even an empty appearance — whenever you set `columnAddOns`.
- `content.columns[].columnAddOns` — Putting `tooltip` or `summary` under the per-type `addOns`. They are read from `columnAddOns`, and nothing reads across between the two objects.
- `content.columns[].columnComponentProps.appearance.cellAppearance` — Setting `columnComponentProps.appearance.color` and `cellAppearance` on the same TEXT, HTML, NUMBER, CURRENCY, PERCENT, DATE, TIME, AVATAR or TEXT_DESCRIPTION column. On those types they are the same setting: the first time a maker touches the cell colours in the builder `appearance.color` is folded into `cellAppearance.styles` and then DELETED. Write one of the two.
- `content.columns[].editable` — Setting `editable` and expecting edits to be SAVED. They are not. An edit only lands in the table`s changeset in memory; nothing writes it back to the data source. To persist, the table needs `content.addOns.saveAction` AND an `onSave` handler wired to it that performs the update itself. Without both, every edit is lost on reload and nobody is warned.
- `content.columns[].editable` — Making a column editable on a table with no `content.identifier`. The edit is discarded the instant it is committed — no changeset entry, no event, no message. The table needs a row identifier before any column can be edited.
- `content.columns[].editable` — Making a column editable when its value comes from `value` rather than `fieldKey`. There is nothing to write back to, so the editor never mounts however the key is set.
- `content.columns[].headerComponentProps` — Adding `headerComponentProps` to nudge one header while `columnComponentProps.appearance.header` styles the column. The whole computed header style is discarded and nothing reports it.
- `content.columns[].id` — Re-minting an `id` when editing a column in place. Every event whose `targetId` was the old id is dropped on the next edit to the block, the column`s custom header and cell slots stop rendering, and nothing says so.
- `content.columns[].id` — Hand-writing an id that is a PREFIX of a sibling's — `col` beside `col_2`. Slots resolve by prefix scan, so the shorter column swallows the longer one's slot entries. Keep to the minted shape.
- `content.columns[].id` — Reusing one of the table's own pseudo-column ids — `mrt-row-spacer`, `mrt-row-select`, `mrt-row-expand`, `mrt-row-drag`, `mrt-row-actions`, `row-actions`. Those name the selection, expansion, drag and row-action columns the table mints for itself.
- `content.columns[].isDataEmpty` — Reading this key as a "there is no data" flag to bind from a data source. Nothing evaluates the rows against it. It only ever turns a column`s empty-state slot off, and the table`s own empty state is the block-level `content.isDataEmpty` with the block-level `emptyState` slot.
- `content.columns[].isDataEmpty` — Putting a block in a column`s `emptyState` slot to show a placeholder in the rows that have no value. It covers every row in the column instead, including the ones with data, and blanks them all. A per-row placeholder is `addOns.fallbackValue`, or the column`s `fallback` slot.
- `content.columns[].mappedColumnActions` — Switching `columnActionsType` to `mapped` and leaving `data` unbound, or binding it to something that is not an array. The column`s header menu goes empty — the hand-written `columnActions` are dropped on that branch too, rather than used as a fallback — and nothing reports it.
- `content.columns[].maxWidth` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
- `content.columns[].minWidth` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
- `content.columns[].permissions` — Checking a permission-gated column in the builder. Permissions are not enforced while building — the column always shows on the canvas and only disappears in the published app.
- `content.columns[].type` — Inventing a type name — `BOOLEAN`, `EMAIL`, `IMAGE`. Nothing refuses it. The column renders every row blank and only a console line says why.
- `content.columns[].value` — Setting `value` and expecting `fieldKey` to cover the rows where the expression yields nothing. It never does; an empty result renders the fallback.
- `content.columns[].visibility` — Writing the condition for when the column should be HIDDEN. This key shows on true, so the inverted version is shape-perfect and hides the column exactly when it should appear.
- `content.columns[].width` — Writing a percentage — `"20%"`. Only a bare number and a `px` string are understood; anything else is discarded and the column falls back to its default width as though nothing were set. The key`s own description in our schema claims percentages work. It is wrong.
<!-- /gen -->

