
---
title: 'Common filter wrapper — one entry of a filter bar, and the keys every control carries'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/filterControls/controlSpec.ts
partOf: Filters
requiresParent: false
defines: ai-editing/condition-objects.md, concepts/permissions.md
---

# Common filter wrapper

Stored by: `Filters`, `Table`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**A flat array of self-describing objects, discriminated by `type`.** Every entry is
one control on the bar, and its `type` decides which keys it reads. There is no nesting by
kind and no map keyed by type — a date control and a search box sit side by side in the same
array.

Two blocks store that array, at two different paths: a Filters block at
`content.primaryActions`, a Table's top toolbar at
`content.addOns.topToolbar.primaryActions`. The entries are the same shape in both. What
differs is which types the host renders and where the applied values are read back from, so
take the binding path from the host's own sheet and never from the other one.

**The paths in the table below are rooted at a Filters block's array.** On a Table's toolbar
the same keys sit under `content.addOns.topToolbar.primaryActions[]` — prefix every row
accordingly.

**This page is the shared half only: the keys every control carries whatever its type.** The
keys a type adds on top, its full stored example, what it publishes into the block's state
and the traps that are its own live on that type's own page, listed under **Choosing a
control** below. Write an entry by taking the wrapper keys from here and everything else
from there.

**Array position is not render order.** The bar draws its controls in a fixed sequence — the
AI box, then the quick chips, then the filter menu and the field chips, then sort, then the
date picker, with the search box on its own at the end — whatever order the array is in. The
only order that survives is WITHIN the quick chips and WITHIN the field chips, which draw in
array order. So reordering the array to move a date control before a search box changes
nothing.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/filterControls/controlSpec.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.primaryActions[].appearance` | object |  |  | The control's own look, and its shape follows `type`. On `data`, `date`, `sort`, `search` and `ai` exactly three keys are read: `size`, `disabled` and `visibility`. On `quick` and `field` four more are read as well: `startDecorator` and `endDecorator` (icon ids — resolve them with `get_icon_options`), `loading`, and `styles`. `size` takes a different set on each side, because the first five draw a filter tab and the two chips draw a button: `sm` or `md` on the tabs, and `xs`, `sm`, `md` or `lg` on the chips. A key outside its type's set is stored and read by nobody. |
| `content.primaryActions[].appearance.disabled` | boolean +conditional |  |  | Greys the control out and stops it opening; it stays on screen, unlike `visibility`. Two forms: a bare `true`/`false`, or a condition object. **Direction: TRUE disables.** A condition that evaluates true disables the control, so write the condition for the state in which the control should be unusable, not the state in which it should work — the inverted version is shape-perfect and does exactly the wrong thing in both directions. Omitted means enabled. Disabling the whole block overrides this on every control. |
| `content.primaryActions[].appearance.visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the control's own show/hide condition. SHOWS the control when it resolves true and removes it when false — it is not a disable. Omitted means visible. Hidden also means hidden while building, so a control turned off this way cannot be found on the page to turn back on; change the stored value. A control that is hidden still contributes any initial value it carries, because the block seeds its state from the stored config before anything renders. |
| `content.primaryActions[].id` | text |  | yes | the handle every event, selection and state entry for this control is keyed on. Minted as `gfItem_` plus five random characters — nothing to derive, so read the stored array to learn one. It is what an event handler names as its `targetId`, what a quick filter's selected/unselected state is compared on, and what a field control's applied value is stored under. Keep it STABLE across edits: an event whose `targetId` names no control on the block is dropped the next time the block is saved from the builder, with no message, so re-minting an id on what was meant to be an edit destroys that control's wiring. |
| `content.primaryActions[].label` | text |  |  | The text on the control, and how much of it survives depends on the type. On `data` and `date` it shows only while NOTHING is applied — pick a condition or a range and the chip renames itself to "2 conditions" or to the dates — and omitting it falls back to "Filter" and "Date range". On `field` the same, falling back to a generic field-filter label. On `sort` it is not read at all: that chip always names what is applied. On `quick` and `ai` it is printed exactly as stored with NO fallback, so omitting it renders a chip with an icon and no text. `search` has no label; its text is `placeholder`. It is neither unique nor a handle — events and state key on `id`. |
| `content.primaryActions[].permissions` | any |  |  | Shape defined in `concepts/permissions.md` — who may use THIS control. Per-CONTROL access, separate from the block-root permissions that decide whether the whole bar appears. A viewer who fails this map does not see this one control; the rest of the bar renders as usual. Omitted, anyone who can see the block can use the control. |
| `content.primaryActions[].type` | enum-closed: ai, columnVisibility, rowHeight, views, quick, field, data, sort, filterAndSort, date, search |  | yes | which control this is; nothing else selects it. Eleven values exist and a Filters block renders SEVEN of them: `data` (the condition-builder popover), `date` (the date or date-range picker), `search` (the keyword box), `sort` (the sort picker), `ai` (the natural-language box), `quick` (a one-click chip) and `field` (one named field's chip). The other four — `filterAndSort`, `columnVisibility`, `rowHeight`, `views` — are the Table toolbar's own controls; stored on a Filters block they are skipped and render nothing at all. `data`, `date`, `search`, `sort` and `ai` are SINGLETONS: two entries of the same one is legal JSON in which the LAST wins and the first is dead config nobody is told about. Only `quick` and `field` may repeat. |
| `content.primaryActions[].valueSource` | enum-closed: custom, mapped |  |  | Which of the two initial-value keys is live: `custom` reads `initialValue`, `mapped` reads `mappedInitialValue`. Omitted counts as `custom`. The other key stays in the JSON and is ignored, so switching the source does not require deleting the one you left behind — but writing only the key the source does NOT name leaves the control with no initial value at all, silently. On `search` and `field` there is nothing to source: neither takes an initial value, so the key does nothing. |
<!-- /gen -->

## Choosing a control

<!-- gen:authored-choosing-a-control source=knowledge.prose.ts -->
Seven types, and the request usually names one of them without naming it.

| `type` | What a user gets | Repeats? | Its own keys |
|---|---|---|---|
| `data` | a **Filter** button opening a builder where they compose conditions over any allowed field, with AND/OR groups | no | `blocks/filters/data-filter.md` |
| `date` | a date or date-range picker, optionally with named shortcuts like "Last 30 days" | no | `blocks/filters/date-filter.md` |
| `search` | a keyword box | no | `blocks/filters/search-filter.md` |
| `sort` | a **Sort** button for choosing fields and directions | no | `blocks/filters/sort-filter.md` |
| `ai` | a box they describe the filter in, in their own words | no | `blocks/filters/ai-filter.md` |
| `quick` | a one-click chip that applies a value you configured | yes | `blocks/filters/quick-filter.md` |
| `field` | a chip for ONE named field, opening just that field's operator and value | yes | `blocks/filters/field-filter.md` |

"Let them filter by anything" is `data`. "Put a Status filter on the toolbar" is a
`field` chip. "Add an Overdue button" is a `quick` chip. "Let them narrow it by
date" is `date`.

Those two pairs behave differently on a bar that carries several. A `field` chip and the
`data` builder coexist: they write into the same published value, side by side, and
neither overwrites the other. A `quick` chip and the `ai` box do not — each REPLACES what
is applied. Which is why the last column matters as much as the second.

The `Repeats?` column is the one to read twice; what a duplicate of a
non-repeating type actually does is under **Traps**.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**Five of the seven types are singletons, and a duplicate is silent.** The bar
keeps one `data`, one `date`, one `search`, one `sort` and one `ai`: a second
entry of the same type simply replaces the first, which then renders nothing and
reports nothing. Only `quick` and `field` may repeat. This bites hardest on a
newly created Filters block, which already carries a `data`, a `date` and a
`search` — so "add a filter" for those three means EDIT the entry that is
already there.

**An event belongs to the block, not to the control.** Each control's handler is
an entry in the block's own event list whose `targetId` is that control's `id`;
there is nowhere on the entry itself to put one. An event with no `targetId` is
a block-level handler that fires for every change instead. And because the block
re-derives its live control ids whenever it is saved from the builder, an event
whose `targetId` matches no control is dropped — so changing an `id` on what was
meant to be an edit destroys that control's wiring with no message.

**`valueSource` decides which of two sibling keys is read, and the other is not
cleared.** `custom` reads `initialValue`; `mapped` reads `mappedInitialValue`.
Writing only the one the source does not name leaves the control with no initial
value at all and says nothing. The two behave differently after mount, too: a
`custom` value is applied once and then belongs to the user, while a `mapped`
one is watched — every time its binding resolves to something new, the control
re-applies it over whatever the user had chosen.

**A control's initial value applies even when the control is hidden.** The bar
seeds its state from the stored entries before anything is drawn, and the
visibility condition is checked when the control is DRAWN. So hiding a data
control that carries an `initialValue` gives you a permanently applied filter
with no visible way to change it — which is sometimes exactly what is wanted, and
never what someone expects by accident.

**Four types publish into one filter key, and only two of them share it.** A `data`
control, its `quick` chips, the `field` chips and the `ai` box all write the same
published filter; a `date` control and its `quick` chips share the date keys the same way.
The `data` builder and the `field` chips MERGE — both values survive — while a `quick`
chip and the `ai` box overwrite, and each clears a different set of neighbours as it lands.
Nothing warns about any of it, so read the pages of the types you are putting on one bar
before you put them there.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.primaryActions[].appearance.disabled` — Writing the condition for when the control should WORK. This key disables on true; a reader who inverts it gets a control that is dead exactly when it should be usable, and nothing reports it.
- `content.primaryActions[].id` — Re-minting an `id` when editing a control in place. Every event pointing at the old id is dropped on the next builder save.
- `content.primaryActions[].type` — Adding a second `data`, `date`, `search`, `sort` or `ai` control. The later one wins and the earlier renders nothing. A newly created Filters block already carries a `data`, a `date` and a `search`, so those three are edits, not additions.
- `content.primaryActions[].type` — Writing `filterAndSort`, `columnVisibility`, `rowHeight` or `views` here. They belong to a Table's top toolbar and are skipped on a Filters block.
- `content.primaryActions[].valueSource` — Setting `valueSource: "mapped"` and filling `initialValue`. The mapped branch never looks at `initialValue`; write `mappedInitialValue` instead.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `ai-editing/data-filters.md`
- `blocks/filters.md`
- `blocks/filters/ai-filter.md`
- `blocks/filters/data-filter.md`
- `blocks/filters/date-filter.md`
- `blocks/filters/field-filter.md`
- `blocks/filters/quick-filter.md`
- `blocks/filters/search-filter.md`
- `blocks/filters/sort-filter.md`
- `concepts/permissions.md`
<!-- /gen -->

