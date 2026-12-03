
---
title: "Data sources — the entity that fetches and sends data"
type: reference
surface: concept
---

# Data sources — the entity that fetches and sends data

## What a data source is

A data source is how a page talks to the outside world: it calls a backend
automation, a resource, or an API endpoint, and hands the result back to the
page. Blocks bind to its result (`{{ e_<dsId>['data']… }}`) and actions
trigger it (`controlDataSource`).

A data source is its OWN entity with its own JSON and its own id — it is NOT
part of the page. One data source can be used by many pages. Because it is
shared, treat every change to an existing one as risky: another page may
depend on its current shape (see concepts/data-source-output-schema.md).

## The entity shape

```
{
  "id": "e_692b0ff16577c74bfe467938",
  "entityType": "e_data_source_deployed",
  "properties": { … see below … }
}
```

Everything the agent cares about lives under `properties`.

`entityType` is one of two literals: `e_data_source_deployed` (a published
data source) or `e_data_source` (a draft). The agent never sets this — the
create tool stamps `e_data_source`. A source only carries `_deployed` once
published; every real EXPORT (the example above) is of an already-published
app, which is why exports always show `_deployed` even though CREATE always
writes the draft literal [VERIFIED live 2026-08-25 — `_deployed` on create
is refused by the entity API].

### Backend-managed top-level fields (agent never writes)

Sitting next to `id`/`entityType`/`properties`, the platform stores its own
bookkeeping: `createdTime`, `modifiedTime`, `deleted`, `standard`, `version`,
`entityVersion`, `deployedEntityVersion`, `deploymentState`, `ownerUserId`,
`lastModifiedBy`, `lastPlatformUpdateBy`, `lastPlatformUpdateOn`. These are
set by the backend on save. Do not read intent into them and never write
them.

## `properties.*` — every key

| Key | Who sets it | What it holds |
|---|---|---|
| `name` | tool (uniqueness) | Display name, e.g. `dataSource1`. Agent may propose one; the tool makes it unique. |
| `type` | agent (on create) | `APPLICATION`, `QUERY_BY_UA`, or `API_ENDPOINT`. |
| `inputs` | agent | The call's parameters/bindings. Shape depends on `type` (see below). |
| `context` | agent | Which backend thing to call — app/resource identifiers. |
| `advancedOptions` | agent | Run behaviour, timing, retries, refetch. |
| `callbacks` | tool (`update_event_actions`) | `successEvents` / `failureEvents`. See concepts/data-source-events.md. |
| `options` | agent (rare) | `NodeOptions` — the caching policy (`cacheConfig`) and the post-run transform code (`transformerConfig`). Both in concepts/data-source-settings.md. |
| `outputSchema` | run-produced | JSON Schema of what a run returns. See concepts/data-source-output-schema.md. |
| `interfacePageId` | tool/platform | The page this data source is mapped to. Always present. |
| `dP`, `dpOn` | tool (computed) | Dependency ledger. See concepts/dependency-bookkeeping.md. |
| `metadata` | platform | `{ isManuallyRenamed }` — stops auto-rename from overriding a hand-set name. |
| `standardDataSourceId` | platform | Marks a built-in/standard data source. |
| `tags` | platform | e.g. `Streaming`; picked from the resource. |
| `parentId` | platform | Parent folder id in the interface explorer. |

The `type` value is a string-literal union, not a named enum — the authoritative
list of allowed values is the `DataSource` union itself.
Every real export in these apps is `APPLICATION` (124×); the other two are
type-legal but unseen in fixtures — do not assume their `inputs` shape without
checking the resource.

### What `inputs` holds (depends on `type`)

`inputs` mirrors the parameters of the thing being called, so its keys are
resource-specific — never invent them. Two real `APPLICATION` shapes:

- Automation call: `{ automationId, parameters: {…}, runtimeConnections,
  version, synchronous }` — each value in `parameters` is usually a binding
  like `"{{ b_FzudK['data']['F_bWorw']['F_SPXuw'] }}"`.
- Record fetch: `{ object_type, triggerInputCondition, searchField, sortBy,
  page, numberOfRecordsToFetch, includeTotalCount, … }` — here
  `numberOfRecordsToFetch` is `"SINGLE"` vs `"MULTIPLE"`, which decides whether
  a run returns one record or a list (see concepts/data-source-output-schema.md).
  `page.limit` is how many rows one run returns. Left out, a MULTIPLE fetch
  returns the default of 20 rows and nothing says the rest exist, so set it to
  the number of rows the page needs; `prepare_data_source` notes when it is
  missing.

### Filtering a list of Storage records

A record fetch (`storage_by_unifyapps_fetch_records`) narrows its rows on the
server through two of its `inputs`. A block bound to the rows filters nothing on
its own. There are three routes:

1. **Conditions: `inputs.triggerInputCondition`.** It holds a wrapper, and the
   condition tree sits at `resolvedFilter.filter`, in the shape
   ai-editing/data-filters.md sets out (field ids such as `properties_status`):

   ```json
   "triggerInputCondition": {
     "operator": "AND",
     "filters": [{ "resolvedFilter": { "filter": "{{ b_<filtersId>['state']['filter'] }}" } }]
   }
   ```

   Bind `filter` to what a Filters block publishes (`['state']['filter']`) or
   to a Table toolbar's applied filter (`['filters']['filter']`), so what a
   user picks reaches the server. `resolvedFilter.filter` must be a STRING:
   a plain object there is refused (`RESOLVED_FILTER_VALUE_MUST_BE_STRING`),
   so a fixed tree goes inside one binding, `"{{ ({ op: 'AND', values: [ … ] }) }}"`.
   A tree sent to the server takes an `IN` list flat, `"values": ["A", "B"]`;
   the doubly nested form returns zero rows. A leaf in `filters` takes a literal list too:
   `{ "property": "properties_status", "filter": { "operator": "IN", "value": ["A", "B"] } }`
   — `prepare_data_source` accepts it on a data source, though an automation
   node refuses the same leaf. A fixed condition can also sit
   in `filters` directly as a leaf in the show/hide grammar,
   `{ "property": "properties_status", "filter": { "operator": "EQUAL", "value": "OPEN" } }`
   (ai-editing/condition-objects.md). A Table whose `content.data` names the object directly (an
   entity-backed table) builds this input for itself from
   `content.inputs.filters`; see blocks/table/toolbar.md.
2. **Search text: `inputs.searchField`.**
   `{ "fields": ["properties_name"], "expression": "{{ b_<filtersId>['state']['search'] }}" }`.
   `fields` are ids from the `searchable` list that
   `get_data_source_resource_shape` returns; `expression` is the text to find.
3. **A bound expression, over rows already fetched.** For a Repeatable:
   `"content.data": "{{ e_<dsId>['data']['objects'].filter((row) => row['properties']['status'] === 'OPEN') }}"`.
   It only sees the rows the fetch returned, one page of `inputs.page.limit`,
   so a matching record past that page never shows. Use it for a short list,
   and route 1 or 2 when the list is long.

### What `context` holds

`NodeContextType`: `{ type, appName, resourceName, resourceVersion,
connectionId, runTimeConnectionEnabled, scopeNodeId }`. It names WHICH backend
app/resource this data source calls. In practice `appName` +
`resourceName` + `resourceVersion` are the ones that carry the identity.
These come from picking a real resource — the agent copies them from the
chosen resource, it does not make them up.

### What `advancedOptions` holds

`ApplicationAdvancedOptionsType`. The one the agent touches most:
`runBehaviour` — `"manual"` (runs only when a `controlDataSource` action
triggers it) or `"automatic"`. Also here: `timing`
(`runQueryOnPageLoad`, `runQueryPeriodically`, `runQueryPeriodInterval`),
`refetchOnWindowFocus`, `queryDisabled`/`queryDisabledMessage`, and retry
settings (`retryEnabled`, `retryCount`, `retryDelay`, `retryBackoffFactor`).

A data source with NO `runBehaviour` set runs like `automatic`; `manual` means it
never runs on its own.

### Keys you may see but should not write

A few fixtures carry keys not in the current type: a lowercase `dp` (same
shape as `dP`, ~20% of exports), a `target: "page"`, and a `standard` inside
`properties`. Treat these as unexplained — read past them, never add
them to a new write. (unconfirmed — the platform may not support this)

## Creating / updating / deleting (the tool flow)

For the common case — building a new source, or changing an existing one's
`inputs` — start with **`prepare_data_source`**. It sequences the catalogue and
field-shape reads into one tool you call repeatedly until it answers
`ready_to_create` or `ready_to_update`, so the ordering and the "is enough known
yet" question stop being yours to re-derive. It writes nothing: its `preview`
is one entry you then send to `create_data_sources` or `update_data_sources`. See
`ai-editing/prepare-data-source.md`.

**Three choices have no default.** `create_data_sources` refuses a call without
`scope` (`page` or `app`) or without `properties.advancedOptions.runBehaviour`
(`manual` or `automatic`; unset used to behave as `automatic`, which runs the
source on every page load). `update_data_sources` and `delete_data_sources`
refuse a call without `pageIds`, the pages to scan for references; an empty
list is allowed.

**`update_data_sources` writes `set.properties` as `{op, path, value}` ops**, the
ops `update_blocks` takes. `op: "set"` writes `value` at the dotted `path`
(`inputs.page.limit`); `op: "unset"` drops that key and takes no value. A
`{path, value}` with no `op` is a set.

**Paging inputs make the source page-scoped.** An app-level source cannot read a
block's live pagination state from one page. If its limit or offset binds to a
Table's `content.page.size` / `content.page.offset`, or a Repeatable's
`pagination.pageSize` / `pagination.offset`, create it with `scope: "page"` and
that page's id.

**Fetch-records MULTIPLE returns a request-state wrapper even when its saved
schema is partial.** Read rows at `{{ e_<id>['data']['objects'] }}` and the total
at `{{ e_<id>['data']['total'] }}`. Each row is
`{ "id": "…", "properties": { … } }`; the keys inside `properties` come from
the selected object. Request state sits beside `data`, not inside it:
`{{ e_<id>['isLoading'] }}` is the first load, `{{ e_<id>['error'] }}` is the
failure, and an infinite source adds `{{ e_<id>['isFetchingNextPage'] }}` for a
bottom loader plus `{{ e_<id>['hasNextPage'] }}`. `isLoading` does not turn true
again for page 2.

**A callable-automation source also carries the id of the run behind its
result**, `{{ e_<id>['executionInstanceId'] }}` — the builder's "Run Id"
pill. It comes from the response on success and from the error payload on
failure, so a FAILED run reports its own id and never the last good run's.
Storage "Fetch records" and streaming sources leave it empty.

The three verbs below stay exactly as they are, and remain the right choice
for manual control, for deleting a source, for a page-scoped one, and for
re-pointing an existing source at a different resource. The agent supplies the
meaningful config; the tools mint identity and keep the dependency ledger
correct.

**Create** — supply `type` (required) plus the `properties` you want
(`inputs`, `context`, `advancedOptions`, …). Optionally propose a `name`. The
tool mints the `id`, stamps `entityType: e_data_source` (the draft literal —
see above), resolves a
unique `name` (yours made unique, or an auto `dataSource<N>` from the app
counter), and computes `dpOn`/`dP`. It returns the full new entity in the
result envelope.

**Update** — pass `set: { name?, settings?, transformer?, properties?, clearCache? }`. Renaming
re-uniques the name and reports any name-based references to the OLD name (the
rename can orphan `{{ oldName… }}` bindings — the tool lists them, it does not
rewrite them). `properties` is a LIST of `{path, value}` writes, never an object:
`[{ "path": "inputs.numberOfRecordsToFetch", "value": 50 }]`. Each `path` is a
dotted PATH that edits the nested value; it does not create a literal dotted
key. An object keyed by path is refused. `dpOn`/`dP` are recomputed on every
update.

`clearCache: true` clears the source's stored results on the platform — the
Advanced panel's **Clear all cache** — so the next run fetches fresh rows
instead of answering from a result cached under `options.cacheConfig`. Nothing
is written into the source, and a clear on its own saves nothing. The clear is
documented in `concepts/data-source-settings.md`.

**Delete** — the tool validates the id, reports references that would dangle
(blocks/functions pointing at this data source by id), and always proceeds —
it reports, it does not refuse. The actual file removal is done by the tool
layer once the delete is confirmed.

### Tool-side vs agent-side (who owns what)

- **Tool owns (agent never writes):** `id`, `entityType`, `dpOn`/`dP`, name
  uniqueness + the app-level `_dataSourceCounter`, and the backend-managed
  top-level fields. Events under `callbacks` are edited through
  `update_event_actions`, not by hand (see concepts/data-source-events.md).
- **Agent owns (supply on create/update):** `type`, `inputs` (the real
  parameters/bindings), `context` (which resource), `advancedOptions`
  (run behaviour, timing, retries). `outputSchema` is produced by running the
  data source — never hand-write it.

## Naming and id rules

- **Name:** auto-generated as `dataSource<N>` from an app-scoped counter when
  you don't give one; a name you supply is made unique against the page,
  the app page, and all existing data-source names.
- **Id:** real ids are backend-minted 24-character hex mongo ids with an `e`
  prefix (e.g. `e_692b0ff16577c74bfe467938`). The agent never picks an id.
  (unconfirmed — the platform may not support this)

## Common mistakes

- **Inventing `inputs`/`context` keys.** They mirror a real resource, and you
  can read that resource's real fields BEFORE writing anything with
  `get_data_source_resource_shape` — see
  ai-editing/data-source-resource-shape.md. Do not create a source and inspect
  what landed, and do not guess a parameter name. That sheet also carries the
  confirm-before-write rule for any id you resolved by searching, and the trap
  that a filter/sort/search field name is the platform's internal name
  (`properties_name`), not the object's declared one (`name`).
- **Hand-writing `dpOn`/`dP`/`callbacks`.** All tool-managed. See
  concepts/dependency-bookkeeping.md and concepts/data-source-events.md.
- **Editing a shared data source silently.** Its result shape may be relied
  on by other pages. Confirm before reconfiguring (e.g. flipping
  `numberOfRecordsToFetch` SINGLE↔MULTIPLE). See
  concepts/data-source-output-schema.md.
- **Expecting a manual data source to run on its own.** `runBehaviour: manual`
  runs only via a `controlDataSource` trigger.
- **Binding to a result path you can't confirm.** No `outputSchema` = you
  cannot confirm any path. See concepts/data-source-output-schema.md.
- **Reading a source's result through `dataSourcesMeta`.** That name is keyed by
  source id like `e_<dsId>` is, but it holds what the platform worked out ABOUT
  a source, never what the source returned. The result stays on
  `{{ e_<dsId>['data'] }}`. See concepts/data-binding/data-sources-meta.md.

