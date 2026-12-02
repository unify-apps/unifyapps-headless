---
title: 'Tabs mapped tabs — one tab per record of a data source, all sharing one panel in the `views` slot, set with `content.tabType: "mapped"`'
type: reference
surface: concept
generatedFrom: packages/blocks/src/Tabs/ai/validate.ts
partOf: blocks/tabs
ownsPaths: content.mappedTab, content.defaultValueForMappedTab
---

# Tabs mapped tabs

Stored by: `Tabs`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**One panel for every tab.** A mapped strip does not get a block per tab. It gets ONE
block, in the `views` slot, which is re-mounted each time the open tab changes.

That block reads the current record from `{{ b_<id>['context']['currentTab'] }}` —
the raw datum the tab was built from, not the tab object — and its position from
`{{ b_<id>['context']['currentTabIndex'] }}`. So the panel is a template, written once
against one record's shape.

A mapped strip with no `views` slot renders tabs and no content at all. Nothing warns
about it, and the one mapped Tabs block in the production apps is in that state.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/Tabs/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.defaultValueForMappedTab` | text |  |  | Which tab is open when the page loads, matched against a tab's resolved `value` — MAPPED mode only, and it is a plain string rather than a conditional object. The similarly named `content.defaultValue` is NOT read in this mode: the one mapped Tabs block in production stores `defaultValue: ""` and it does nothing there. Because the values come from your data, this is normally a binding rather than a literal. Absent opens the first tab. |
| `content.mappedTab` | object |  |  | How to turn a list of records into tabs — MAPPED mode only. Three of its keys are load-bearing together: `data` (the records), `value` (which field identifies a tab) and `label` (which field titles it). With any one of them missing the block draws ONE greyed-out fake tab reading "Invalid configuration found for mapped tabs" in place of the strip — never a partial strip. |
| `content.mappedTab.badgeLabel` | any when `content.tabType` is `mapped` |  |  | Which field supplies each tab's badge text. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. |
| `content.mappedTab.data` | any when `content.tabType` is `mapped` |  | yes (on that branch) | without records there is nothing to build tabs from, and the block renders its error state rather than an empty strip. The records to build one tab from each, normally a `{{ }}` binding to a data source's output. It has to resolve to a LIST. A list that comes back EMPTY, or a value that is not a list at all, makes the whole block render nothing — no tabs, no message, no empty state; only a `data` that is missing or resolves to nothing takes the error branch that shows a message. While the data source behind it is still loading the block shows a loading state. |
| `content.mappedTab.disabled` | object when `content.tabType` is `mapped` |  |  | Evaluated once per record, so it can differ tab by tab. It is a conditional-boolean object rather than the plain boolean the manual item takes, and it is read from the UNCOMPUTED config so the condition sees each record in turn. Absent behaves as false. |
| `content.mappedTab.error` | object when `content.tabType` is `mapped` |  |  | Evaluated once per record, so it can differ tab by tab. It is a conditional-boolean object rather than the plain boolean the manual item takes, and it is read from the UNCOMPUTED config so the condition sees each record in turn. Absent behaves as false. |
| `content.mappedTab.label` | any when `content.tabType` is `mapped` |  | yes (on that branch) | the mapped branch will not build tabs without it. Which field of each record titles that tab. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. |
| `content.mappedTab.startDecorator` | any when `content.tabType` is `mapped` |  |  | Which field holds the icon id for each tab. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. The value it finds has to be an icon id — resolve the ids with `get_icon_options` and store them in your data. |
| `content.mappedTab.startDecoratorOptions` | any when `content.tabType` is `mapped` |  |  | Which field holds the icon's colour object. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. The value it finds must be an object with a `color`; anything else is dropped. |
| `content.mappedTab.to` | any when `content.tabType` is `mapped` |  |  | Which field holds an address for the tab to navigate to instead of switching panels. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. |
| `content.mappedTab.value` | any when `content.tabType` is `mapped` |  | yes (on that branch) | nothing identifies a tab without it; the block renders its error state. Which field of each record identifies that tab. A FIELD NAME, not text — which field of each record to read. It is stored as an OBJECT, not a bare string: `{ "key": "name", "path": "name", "originalKey": "name", "originalPath": "name" }`, with the same field name in all four. That is the shape the builder writes and the shape real stored config carries. Writing a plain string here is the natural guess and it is the wrong shape. |
<!-- /gen -->

## Slots

<!-- gen:children source=BlockEditorDefinition -->
| Slot | Mints | Notes |
|---|---|---|
| `component.slots.views` | — | The single panel every MAPPED tab shares. It is read only while `content.tabType` is `mapped` — on a manual strip it renders nothing, because manual tabs get their content from each item's own `blockId` instead. Put ONE block here (usually a Stack) and write it as a template against one record: it is re-mounted each time the open tab changes, and reads its record from `{{ b_<id>['context']['currentTab'] }}`. A mapped strip with this slot empty shows tabs and no content at all. |
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['context'] }}` | object | Which record the OPEN tab was built from, on a mapped strip — `currentTab` is that raw record and `currentTabIndex` is its position. This is what the shared `views` block reads to show the right thing, so it is the binding a mapped tab panel is written against. On a manual strip the key still exists but there are no records behind it, and `currentTab` carries the tab rather than a data row. |
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**What a mapped strip needs before it renders anything.** Three keys under
`content.mappedTab` are required together: `data` (the records), `value` (which field
identifies a tab) and `label` (which field titles it). With any one missing the block
draws one fake greyed-out tab reading "Invalid configuration found for mapped tabs" in
place of the strip.

A list that resolves but comes back EMPTY is the other outcome, and it is the quiet
one: the whole block renders nothing — no tabs, no message. So a strip that has
vanished points at the data, and the one grey tab points at the three mappings.

`value` and `label` are FIELD NAMES, and they are stored as objects rather than
strings — `{ "key": "name", "path": "name", "originalKey": "name", "originalPath":
"name" }`, the same field name in all four. A plain string is the natural guess and is
the wrong shape.

Records whose `value` field is empty are skipped silently, so a strip can legitimately
show fewer tabs than the data has rows.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.defaultValueForMappedTab` — Setting `content.defaultValue` on a MAPPED strip. It is the manual mode's key and is never read there; the mapped default is `content.defaultValueForMappedTab`. A production app is already making this mistake.
- `content.mappedTab.value` — Writing the words you want on the tabs into `mappedTab.label`, or an id into `mappedTab.value`. Both are FIELD NAMES resolved against each record — literal text there resolves to nothing on every row.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/tabs.md`
<!-- /gen -->