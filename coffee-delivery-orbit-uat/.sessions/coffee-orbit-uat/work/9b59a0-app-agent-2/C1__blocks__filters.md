
---
title: 'Filters — a bar of filter, sort and search controls whose result other things bind to'
type: reference
surface: block
generatedFrom: packages/blocks/src/Filters/ai/validate.ts
verified: 2026-08-09
requires: concepts/data-sources.md
defines: concepts/appearance-styles.md, blocks/filters/common.md, ai-editing/data-filters.md, ai-editing/condition-objects.md, concepts/permissions.md
instead: Table, SingleSelect
---

# Filters — a bar of filter, sort and search controls whose result other things bind to

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Filters` — builder label "Filters", category Basic.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Table` — has its own filter bar built into its top toolbar, storing the same control entries under `content.addOns.topToolbar` and publishing them under a different key. A Table does not own or create a Filters block, and a binding copied between the two reads nothing.
  - `SingleSelect` — is a form input a user picks a value with. It publishes the value; it does not compose conditions, and nothing filters because of it.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Two steps, and the second is the one that is easy to skip.**

`create_block` with `componentType: "Filters"` mints a bar that is already
populated: a condition-builder control, a date-range control preset to the last
30 days, and a keyword search box, each with a freshly minted id. So the first
edit is usually a change to one of those three rather than an addition — and
adding a second one of them replaces the first instead of appearing beside it.

Then `update_blocks` with `content.dataSourceIds`, naming the sources whose
fields people should be able to filter on. Resolve the ids with
`get_data_sources`. Until that is set the bar has no fields and every control
that needs one is unusable.

**The second step is on the CONSUMING side, and nothing does it for you.** This
block publishes what a user picked and pushes it nowhere. Every data source that
should react has to carry a binding to this block's value in its own inputs — its
filter input bound to `{{ b_<id>['state']['filter'] }}`, its search input to
`{{ b_<id>['state']['search'] }}`, its date bounds to
`{{ b_<id>['state']['dateTimeFilter']['epoch']['startTime'] }}` and the matching
`endTime`. A Filters block created and left there is a row of controls that
update nobody, and it looks completely finished.

Each control is configured in `content.primaryActions`, one entry per control;
read `blocks/filters/common.md` before writing one.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Filters/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `content.dataSourceIds` → the data sources whose field catalogue this bar filters on. Fetch with `get_data_sources`. Wrong value: the bar renders with no fields to filter by: while building each control shows a disabled placeholder explaining there are none, and in the published app the menu simply opens empty

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.dataSourceIds` | list |  |  | Not free text — fetch a legal value with `get_data_sources`. Which sources supply the list of fields a user may filter and sort on. This does NOT connect the bar to those sources: nothing is pushed to them and they do not re-run because of it. A source re-runs only because its own inputs carry a binding to this block's published value. Naming several merges their field catalogues into one list. Leaving it empty or out gives the bar no fields at all, so every control that needs one is unusable. |
| `content.persistFilters` | boolean |  |  | Remembers what a user had applied and restores it when they come back to the page, for that browser session only. Omitted means false, so the bar starts from its controls' initial values every time. With it on, a restored value wins outright: the initial values are skipped entirely, so a change you make to one is invisible to anyone who has already used the bar until their session ends or the value is reset. |
| `content.primaryActions` | list |  | yes | the bar walks this array unguarded, so without it the block fails to render. Shape defined in `blocks/filters/common.md` — one entry per control on the bar. Shape defined in `ai-editing/data-filters.md` — the condition a `data` or `quick` control stores as its initial value, and the tree the bar publishes at `state.filter`. Every control on the bar, in one flat array. A newly created block already holds three of them, so most edits are changes to an existing entry rather than additions. |
| `content.primaryActions[].appearance` | object |  |  | The control's own look, and its shape follows `type`. On `data`, `date`, `sort`, `search` and `ai` exactly three keys are read: `size`, `disabled` and `visibility`. On `quick` and `field` four more are read as well: `startDecorator` and `endDecorator` (icon ids — resolve them with `get_icon_options`), `loading`, and `styles`. `size` takes a different set on each side, because the first five draw a filter tab and the two chips draw a button: `sm` or `md` on the tabs, and `xs`, `sm`, `md` or `lg` on the chips. A key outside its type's set is stored and read by nobody. |
| `content.primaryActions[].appearance.disabled` | boolean +conditional |  |  | Greys the control out and stops it opening; it stays on screen, unlike `visibility`. Two forms: a bare `true`/`false`, or a condition object. **Direction: TRUE disables.** A condition that evaluates true disables the control, so write the condition for the state in which the control should be unusable, not the state in which it should work — the inverted version is shape-perfect and does exactly the wrong thing in both directions. Omitted means enabled. Disabling the whole block overrides this on every control. |
| `content.primaryActions[].appearance.visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the control's own show/hide condition. SHOWS the control when it resolves true and removes it when false — it is not a disable. Omitted means visible. Hidden also means hidden while building, so a control turned off this way cannot be found on the page to turn back on; change the stored value. A control that is hidden still contributes any initial value it carries, because the block seeds its state from the stored config before anything renders. |
| `content.primaryActions[].id` | text |  | yes | the handle every event, selection and state entry for this control is keyed on. Minted as `gfItem_` plus five random characters — nothing to derive, so read the stored array to learn one. It is what an event handler names as its `targetId`, what a quick filter's selected/unselected state is compared on, and what a field control's applied value is stored under. Keep it STABLE across edits: an event whose `targetId` names no control on the block is dropped the next time the block is saved from the builder, with no message, so re-minting an id on what was meant to be an edit destroys that control's wiring. |
| `content.primaryActions[].label` | text |  |  | The text on the control, and how much of it survives depends on the type. On `data` and `date` it shows only while NOTHING is applied — pick a condition or a range and the chip renames itself to "2 conditions" or to the dates — and omitting it falls back to "Filter" and "Date range". On `field` the same, falling back to a generic field-filter label. On `sort` it is not read at all: that chip always names what is applied. On `quick` and `ai` it is printed exactly as stored with NO fallback, so omitting it renders a chip with an icon and no text. `search` has no label; its text is `placeholder`. It is neither unique nor a handle — events and state key on `id`. |
| `content.primaryActions[].permissions` | any |  |  | Shape defined in `concepts/permissions.md` — who may use THIS control. Per-CONTROL access, separate from the block-root permissions that decide whether the whole bar appears. A viewer who fails this map does not see this one control; the rest of the bar renders as usual. Omitted, anyone who can see the block can use the control. |
| `content.primaryActions[].type` | enum-closed: ai, columnVisibility, rowHeight, views, quick, field, data, sort, filterAndSort, date, search |  | yes | which control this is; nothing else selects it. Eleven values exist and a Filters block renders SEVEN of them: `data` (the condition-builder popover), `date` (the date or date-range picker), `search` (the keyword box), `sort` (the sort picker), `ai` (the natural-language box), `quick` (a one-click chip) and `field` (one named field's chip). The other four — `filterAndSort`, `columnVisibility`, `rowHeight`, `views` — are the Table toolbar's own controls; stored on a Filters block they are skipped and render nothing at all. `data`, `date`, `search`, `sort` and `ai` are SINGLETONS: two entries of the same one is legal JSON in which the LAST wins and the first is dead config nobody is told about. Only `quick` and `field` may repeat. |
| `content.primaryActions[].valueSource` | enum-closed: custom, mapped |  |  | Which of the two initial-value keys is live: `custom` reads `initialValue`, `mapped` reads `mappedInitialValue`. Omitted counts as `custom`. The other key stays in the JSON and is ignored, so switching the source does not require deleting the one you left behind — but writing only the key the source does NOT name leaves the control with no initial value at all, silently. On `search` and `field` there is nothing to source: neither takes an initial value, so the key does nothing. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | object |  |  | Written by the custom-style layer rather than by hand. Carry an existing value forward. |
| `appearance.disabled` | boolean +conditional |  |  | Greys out every control on the bar at once and overrides what each one stores for itself — a control with `disabled: false` is still disabled while this is true. A bare `true`/`false`, or a condition object. **Direction: TRUE disables.** Omitted means enabled. |
| `appearance.styles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. The Filters panel offers layout, padding, visibility, borderRadius and rotation. Nothing you store here is dropped: `borderRadius` is taken out and applied to each CONTROL, and every remaining key — a key outside the panel list included — is applied to the row that holds them. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. `borderRadius` is the one that behaves differently: it is passed down to each control, so it rounds the chips rather than the bar. Every other key shapes the row itself. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Keys that only one value of `content.primaryActions[].type` reads are on that value's own page**, not in the tables above. Before writing one, get the page for the value you store:

- `data` → `blocks/filters/data-filter.md`
- `date` → `blocks/filters/date-filter.md`
- `sort` → `blocks/filters/sort-filter.md`
- `search` → `blocks/filters/search-filter.md`
- `quick` → `blocks/filters/quick-filter.md`
- `field` → `blocks/filters/field-filter.md`
- `ai` → `blocks/filters/ai-filter.md`

**Also enforced, and not visible in the table above.**

- Nothing filters until a consuming data source asks for it. This block publishes what a user picked and pushes it nowhere: each source that should react has to carry a binding to this block's value in its OWN inputs, and only a source that re-runs on its dependencies changing will react at all (`concepts/data-sources.md`).
- The published filter is one condition tree in the stored data-filter grammar (`ai-editing/data-filters.md`), holding the condition-builder's own group together with a flat entry per applied field chip. One chip's value is also published on its own under `state.fieldFilters` — a list carrying an entry `{ id, type, filter }` for each APPLIED chip, keyed by that control's `id` — so read it from there rather than walking the tree. A chip nobody has used yet has no entry.
- A control that is hidden by its visibility condition still contributes whatever initial value it carries, because the bar seeds its state from the stored config before anything is drawn.
- Visibility for the whole bar lives at the BLOCK root as `block.visibility`, not under appearance. The `visibility` on a single control hides that control only.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onFilterChange` | On Filter Change | Fires on EVERY change anywhere on the bar — a condition applied or cleared, a<br>date range picked, a sort changed, a keystroke in the search box, a quick chip<br>toggled — and it carries no `targetId`, so a handler wired here cannot tell which<br>control moved. It is the block-level event and the only one this table lists.<br><br>Each control also fires its own `onChange`, and a date control an `onClear` when<br>its range is emptied. Those are not separate events on the block: they are the<br>SAME wiring with the event's `targetId` set to that control's `id`, which is why<br>the control ids are what `get_interaction_options` returns as this block's<br>targets. Both fire for one user action, the control's first.<br><br>The block's state is written before either is emitted, so a handler already reads<br>the new value at `{{ b_<id>['state'][…] }}`.<br><br>It also fires ONCE AT MOUNT whenever any control carries an initial value, or a<br>remembered value is restored — nobody has touched anything and the handler runs<br>anyway, so a handler that assumes a user did something will misfire on page load.<br>It does NOT fire for the `setValue` or `reset` methods, which change the state<br>without announcing it. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `reset` | Reset | `{ fields: array }` | Clears the slices named in `fields`, and `filter` means more than it says: it<br>clears the conditions, the date range, the date preset, both quick chips and<br>every field chip together. `sort` and `search` clear only themselves. With every<br>slice cleared the block's whole `state` becomes undefined rather than an empty<br>object.<br><br>**Always write `fields`.** An empty list is the do-nothing case; leaving the key<br>out — or leaving out `methodPayload` altogether — THROWS when the action runs<br>rather than resetting nothing, which is the one failure on this block that is not<br>silent. The everyday value is `["filter", "sort", "search"]`. |
| `setValue` | Set Value | `{ filter: string, sort: string, search: string, dateTimeFilter: string, dateRangePreset: string }` | Applies values straight into the bar, skipping the controls. The payload keys<br>above are the advertised five; four more are accepted and undocumented in the<br>form — `timeFilter` (a `{ since, until }` pair, an alternative to<br>`dateTimeFilter`), `dataQuickFilter`, `dateQuickFilter` and `fieldFilters` — and<br>the whole payload may also be nested one level under `state`, which is what lets<br>one bar be copied into another.<br><br>Every key is shape-checked on arrival and a key whose value is the wrong shape is<br>DROPPED, silently, leaving the rest applied. So a typo or a binding that resolved<br>to nothing does not fail — it just does less than asked. Passing `null` for a key<br>clears that slice.<br><br>Two clears ride along and are not obvious: setting `filter` also clears the<br>applied data quick chip, and setting `dateTimeFilter` or `timeFilter` also clears<br>the applied date quick chip. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['state'] }}` | object | Everything a user has applied on the bar, in one object. Read a slice out of it: `['state']['filter']` for the conditions, `['state']['search']` for the keyword, `['state']['sort']` for the sort list, and `['state']['dateTimeFilter']['epoch'\|'iso']['startTime'\|'endTime']` for the date range. It is undefined until something is applied, so a consumer reading it must survive that. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
The table above is the DECLARED surface and it is missing four things the bar
really writes. Alongside `filter`, `search`, `sort`, `dateRangePreset` and
`dateTimeFilter`, it writes `dataQuickFilter` and `dateQuickFilter` — the whole
control entry for whichever quick chip is currently applied, or `null` — and
`fieldFilters`, a list of the applied field chips each carrying its own
`filter`. `dateTimeFilter` also carries its four times at the top level as well
as under `iso` and `epoch`, so
`['state']['dateTimeFilter']['startTime']` and
`['state']['dateTimeFilter']['iso']['startTime']` are the same value.

`filterMenuState` is the condition being typed in the open menu, written a
quarter-second behind the keystrokes and BEFORE anyone presses apply. Bind it
only for a live preview; it is not the applied value.

The whole `state` object is undefined until something is applied, and `reset`
clears it back to undefined rather than to an empty object — so read slices
defensively.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Filters",
  "content": {
    "dataSourceIds": [],
    "primaryActions": [
      {
        "id": "gfItem_<minted>",
        "type": "data",
        "showOnlyVisibleFields": true,
        "label": "Filter",
        "appearance": {
          "visibility": {
            "value": true
          }
        }
      },
      {
        "id": "gfItem_<minted>",
        "type": "date",
        "variant": "date-range",
        "label": "Date Filter",
        "enablePresets": true,
        "initialValue": {
          "preset": "last30days"
        },
        "appearance": {
          "visibility": {
            "value": true
          }
        }
      },
      {
        "id": "gfItem_<minted>",
        "type": "search",
        "placeholder": "Search",
        "appearance": {
          "visibility": {
            "value": true
          }
        }
      }
    ]
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Naming a data source does not connect it.** `content.dataSourceIds` is an
input: it says where the list of filterable FIELDS comes from, and nothing more.
The sources named there do not re-run when someone changes a filter, and they are
not filtered. What makes a source react is a binding to this block's value in
that source's own inputs, plus a source that re-runs when its dependencies change
— a source set to run only on demand keeps its old rows, which looks exactly like
a broken binding.

**One control quietly narrows the whole bar.** The condition-builder control's
`allowedFilterFields` is not local to it: the list it names is the field list
every control on the bar sees, and it also sets the order they appear in. So a
field chip pointing at a field left out of that list disappears in the published
app, having shown a disabled placeholder while you were building.

**A stale saved value can outrank the config you just wrote.** With
`content.persistFilters` on, whatever a user last applied is restored on their
next visit and REPLACES every initial value the controls declare — not merged
with them, skipped. Someone who has used the bar before will not see a change to
an initial value until their session ends.

**Read the published filter as one tree, not as one key per control.** The
condition-builder's own group and every applied field chip live together in a
single condition at `['state']['filter']`; the chips are the flat entries beside
the nested group. The grammar is in `ai-editing/data-filters.md`, and it is NOT the
show/hide condition grammar — same operator names, different keys.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.dataSourceIds` — Expecting the named sources to start filtering themselves. They will not. Bind this block's published value into each consuming source's own filter input as a second step.
- `content.persistFilters` — Nesting it under `interactions`. The form that edits this block shows it there and stores it FLAT at `content.persistFilters`; an `interactions` wrapper is read by nothing.
- `content.primaryActions[].appearance.disabled` — Writing the condition for when the control should WORK. This key disables on true; a reader who inverts it gets a control that is dead exactly when it should be usable, and nothing reports it.
- `content.primaryActions[].id` — Re-minting an `id` when editing a control in place. Every event pointing at the old id is dropped on the next builder save.
- `content.primaryActions[].type` — Adding a second `data`, `date`, `search`, `sort` or `ai` control. The later one wins and the earlier renders nothing. A newly created Filters block already carries a `data`, a `date` and a `search`, so those three are edits, not additions.
- `content.primaryActions[].type` — Writing `filterAndSort`, `columnVisibility`, `rowHeight` or `views` here. They belong to a Table's top toolbar and are skipped on a Filters block.
- `content.primaryActions[].valueSource` — Setting `valueSource: "mapped"` and filling `initialValue`. The mapped branch never looks at `initialValue`; write `mappedInitialValue` instead.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Where the filterable fields come from.** Not from a data source's output schema. Each source named in
`content.dataSourceIds` returns a field CATALOGUE beside its rows, and that is
the only thing that knows which fields may be filtered: each entry carries a
field type and a filterable flag, and a field is offered only when the flag is
set and the type is one the filter controls understand. Text, number, boolean,
date and duration fields qualify; a keyword field qualifies only when it is a
lookup or points at another record.

Two ids per field and they are not interchangeable. The one you STORE is the
field's name, underscore-joined for anything nested (`properties_owner`). The
one the output schema shows is the dotted data path (`properties.owner`). Reading
the second and storing it gives a filter that matches nothing and reports
nothing.

No tool serves this catalogue yet, so there are exactly two safe routes: copy an
id from a filter already configured somewhere on the page, or ask. Do not derive
one from an output schema and do not compose one from the user's wording.

**Which operators a field allows.** A drilldown off the chosen field, not a free choice. A text field offers the
contains, starts-with and ends-with family plus the equality and presence
operators and the two regex ones; a number or date field offers the comparisons,
`BETWEEN`, and presence; a boolean offers equality and presence; a duration
offers the comparisons only. A field that is a lookup or points at another record
collapses to `IN` and `NOT_IN` and nothing else — the user picks from existing
values rather than typing one.

Leave a field chip's `enabledOperators` out and it offers exactly that menu,
which is almost always what you want. Setting it REPLACES the menu rather than
narrowing it, and nothing checks the result against the field, so an operator the
field cannot handle is offered to the user and fails at the data source instead.

**The order controls appear in.** Fixed, and not the array order. The bar draws the AI box, then the quick chips,
then the condition-builder control and the field chips, then sort, then the date
picker; the search box sits apart at the end of the row, or at the top on a
narrow screen. Moving an entry in `content.primaryActions` changes nothing.

The one order that is real is WITHIN the quick chips and WITHIN the field chips,
which draw in array order. The field list inside the condition-builder menu has
its own order, set by `allowedFilterFields`.

**Wiring a handler to one control.** A control has nowhere to put a handler. Wire it on the BLOCK with
`update_event_actions`, setting the event's `targetId` to that control's `id` —
those ids are the block's event targets, and `get_interaction_options` lists
them. An event with no `targetId` is a block-level handler that fires for every
change on the bar instead of for one control.

Keep the ids stable. The block re-derives its live target set whenever it is
saved from the builder and drops any event pointing at an id that is no longer
there, with no message. Deleting a control therefore cleans up its handlers,
and re-minting an id during what was meant to be an edit destroys them.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/data-filters.md`
- `blocks/filters/ai-filter.md`
- `blocks/filters/common.md`
- `blocks/filters/data-filter.md`
- `blocks/filters/date-filter.md`
- `blocks/filters/field-filter.md`
- `blocks/filters/quick-filter.md`
- `blocks/filters/search-filter.md`
- `blocks/filters/sort-filter.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-sources.md`
- `concepts/data-sources/run-behavior-and-triggering.md`
- `concepts/permissions.md`
<!-- /gen -->
