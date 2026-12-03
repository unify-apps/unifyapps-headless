
---
title: 'dataSourcesMeta — what the platform learned ABOUT a data source, keyed by that source id — never its result'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/dataSourcesMeta/ai/validate.ts
defines: concepts/data-sources.md
instead: queryMeta
---

# dataSourcesMeta — what the platform learned ABOUT a data source, keyed by that source id — never its result

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `dataSourcesMeta` — a bare name, reached without an id.
- **Holds:** what the platform learned ABOUT a data source, keyed by that source id — never its result.
- **Read as:** `{{ dataSourcesMeta['e_dQ3k9x']['aggregationMetadata']['data'] }}`
- **Not to be confused with:** `queryMeta`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Keyed by DATA SOURCE ID, and it holds two things the platform worked out about a
source rather than anything the source returned. Resolve the ids with `get_data_sources`; a source
id starts `e_`, the same as the name you read the source's own result through, which is what makes
the mistake below so easy.

Which ids are here depends on where the source lives. A source that belongs to a PAGE appears only
when something asked for it — a filter or table block wanting the fields it can filter by, or a maker
previewing the source in the builder — so a page source that just feeds a list has no entry at all,
and that is correct rather than a fault. A source that belongs to the APP gets an entry on web
whether anything needed it or not, so at app scope the presence of an entry tells you nothing.

Both members arrive over the network some time after the page starts, so an early read gives back
nothing on a source that will have an entry a moment later.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `<dataSourceId>` | object |  |  | Side results the platform worked out ABOUT one data source, under that source's own id. Exactly two members and nothing else: `aggregationMetadata` and `previewResult`. Which ids appear depends on where the source lives: a PAGE source is here only when something asked for it, so most page ids are simply not here, while an APP-level source gets an entry on web whether anything needed it or not. Shape defined in `concepts/data-sources.md` — what a data source is and how its actual result is read. |
| `<dataSourceId>.aggregationMetadata` | object |  |  | What the platform learned about the FIELDS a source can be filtered, sorted and grouped by — fetched separately from the source's own run, over the network. Exactly five members are ever written here: `data`, `isLoading`, `isFetching`, `error` and `queryKey`. Which sources get it depends on scope. A PAGE source gets it only while a Filters, CategoryFilter, Table, NestedTable or GroupTable block using it is mounted; nothing else on a page pulls it. Every APP-level source gets it on web with no block involved at all. Two kinds are skipped in both scopes: a source set to run manually, and one whose own result already carries the field list. |
| `<dataSourceId>.aggregationMetadata.data` | object |  |  | The field list itself, as three members: `aggregationFields`, the array to read, plus `aggregationFieldByNameMap` and `aggregationFieldByFieldMap`, which hold the same entries keyed for lookup. This is the path a custom filter source binds to. |
| `<dataSourceId>.aggregationMetadata.error` | any |  |  | Whatever the failed lookup threw, passed through untouched rather than turned into a message. Its shape is not fixed, so branch on whether it is set instead of reading a field out of it. |
| `<dataSourceId>.aggregationMetadata.isFetching` | boolean |  |  | True whenever the lookup is in flight, including refetches after the first success. Use it for a spinner and `isLoading` for a first-load placeholder. |
| `<dataSourceId>.aggregationMetadata.isLoading` | boolean |  |  | True while the field lookup has never yet returned. Once it has returned this stays false across refetches — `isFetching` is the one that goes true again. |
| `<dataSourceId>.aggregationMetadata.queryKey` | list |  |  | Internal caching bookkeeping for the lookup. It is here because the whole result object is stored, not because a page has any use for it. |
| `<dataSourceId>.previewResult` | object |  |  | The result of a preview run a maker triggered while building, shaped like the result the source itself gives back — `data`, `rawData`, `isLoading`, `error` and the rest — because the same machinery fills both. It exists only while the app is being edited: a running app never writes it, so anything bound to it works on the canvas and resolves to nothing for every real visitor. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page and app contexts, on web and mobile, when reading or acting, filled asynchronously, so an early read can see nothing.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `<dataSourceId>.previewResult` | page and app contexts | web and mobile | reading or acting | only after someone runs that source from the builder to preview it |

- `<dataSourceId>` — undefined for a page source the platform has had no reason to look up, which is the normal case for a page source that is not feeding a table or a filter. An app-level source almost always has an entry on web, so finding one there says nothing about whether anything inside it is filled.
- `<dataSourceId>.aggregationMetadata` — undefined until the platform starts watching that source — it appears as soon as the watch begins, filled but empty, rather than when an answer arrives — and undefined forever for a page source no filter or table block is using.
- `<dataSourceId>.aggregationMetadata.data` — undefined while the lookup is in flight, undefined after one that failed, and undefined for good on a source the lookup never ran for — so an empty read is not "no fields", and `isLoading` separates only the first of those three from the rest.
- `<dataSourceId>.aggregationMetadata.error` — NULL rather than undefined whenever the lookup has not failed — the transport hands back an explicit empty value and the query node stores it as it is. A truthiness check handles both, a check for `undefined` does not.
- `<dataSourceId>.previewResult` — undefined in a running app, always, and undefined in the builder until that source has been previewed.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
— none
<!-- /gen -->

## Where the keys come from

<!-- gen:key-source source=knowledge.ts -->
The keys are entity ids on this page. Fetch them with `get_data_sources`.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the fields a source can be filtered and sorted by**

```
{{ dataSourcesMeta['e_dQ3k9x']['aggregationMetadata']['data']['aggregationFields'] }}
```

**hold a filter panel back until the field list has arrived**

```
{{ dataSourcesMeta['e_dQ3k9x']['aggregationMetadata']['isLoading'] }}
```

**say so when the field lookup failed rather than rendering an empty filter list**

```
{{ dataSourcesMeta['e_dQ3k9x']['aggregationMetadata']['error'] ? 'Filters are unavailable right now' : '' }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
Read only. No action writes this; the platform assembles it and a binding reads what it finds.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A source's RESULT is not here.** The rows a data source returned are read through its
own id — `{{ e_dQ3k9x['data'] }}` — and nothing about them is copied into this map. Reaching in here
for records gives back nothing however much data the source fetched, and nothing reports the miss.
`get_data_source_output_schemas` gives the paths that exist under that source's own `data`. This
map holds only `aggregationMetadata` and `previewResult`, and it has no third member.

**`previewResult` only exists while you are building.** It is written by a preview run a maker
triggers in the builder and by nothing else, so a binding on it shows data on the canvas and resolves
to nothing for every real visitor. That flip is invisible where you would test it. If you want what
the source returns at runtime, read the source itself.

**`aggregationMetadata` is fetched for some sources and not others.** On a page, only a source
feeding a Filters, CategoryFilter, Table, NestedTable or GroupTable block pulls the lookup, and only
while that block is mounted. At app level there are no blocks to check, so every app source pulls it
on web. Two kinds are skipped either way: a source set to run manually, and one whose own result
already carries the field list. So an empty read means "nobody asked for this" far more often than it
means "this source has no filterable fields".

**Spell it `aggregationMetadata`.** The shortened `aggregationMeta` is written nowhere, so a
binding on it resolves to nothing on every page and looks exactly like metadata that has not arrived.

**An absent read and a loading read look identical.** Both give back nothing. `isLoading` is true
only until the first answer arrives and `isFetching` is true for every later refetch as well, so
branch on those rather than on whether `data` is set. There is a third case neither flag catches:
when the source's own settings give the lookup nothing to ask about it never runs, and the entry sits
there for good with `data` empty and both flags false.

**`error` is `null` when nothing went wrong, not missing.** Test it for truthiness. A comparison
against `undefined` is false on a lookup that succeeded and false on one that failed, so it never
tells you anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `<dataSourceId>` — This is not where a data source's result lives. A source is read through its own id — `{{ e_<id>['data'] }}` — and reaching for it here gives back nothing however real the source is and however much data it returned.
- `<dataSourceId>` — The member is `aggregationMetadata`, with the full word. `aggregationMeta` is a plausible-looking near-miss that nothing ever writes, so a binding on it resolves to nothing on every page and reads exactly like a source that has no field metadata yet.
- `<dataSourceId>.aggregationMetadata` — Reading this as proof a lookup ran. The entry is written the moment the platform decides to watch a source, before and whether or not it fetches anything — and a source whose own settings give the lookup nothing to ask about never fetches, leaving `data` empty with `isLoading` and `isFetching` both false for good. That is indistinguishable from a lookup that finished and found no fields.
- `<dataSourceId>.previewResult` — Binding to this because it has data in front of you. It is filled only by a preview run in the builder, so the binding will look correct while you build and give back nothing in the running app, with nothing reported. Read the source itself instead.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Driving a custom filter list from a source.** The field list a filter panel needs
is `aggregationMetadata.data.aggregationFields`. The same entries are also served keyed for lookup,
as `aggregationFieldByNameMap` and `aggregationFieldByFieldMap`, when you want one field rather
than the whole array.

**App sources and page sources share one map.** A page's own sources are merged over the app's, so
where the two use the same id the page's entry is the one you read. Resolve which scope a source lives
in before assuming which entry you are getting.

**Nothing you write puts a value here.** No action fills this map — the platform assembles it from
lookups it decided to run. To make an entry appear, give the source a block that needs its field
metadata; to change what a source returns, run the source, which is a different surface entirely.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `actions/control-data-source.md`
- `blocks/filters.md`
- `blocks/table.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-sources.md`
<!-- /gen -->
