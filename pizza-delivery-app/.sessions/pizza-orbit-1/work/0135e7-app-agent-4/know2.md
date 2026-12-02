=== concepts/data-sources ===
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
=== actions/control-data-source ===
---
title: 'controlDataSource — re-run a data source on demand'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts
verified: 2026-08-09
requires: concepts/data-sources.md
instead: actions/execute-script.md
---

# controlDataSource — re-run a data source on demand

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `controlDataSource` — write this string exactly.
- **Does:** re-run a data source on demand.
- **Not to be confused with:**
  - `executeScript` — calls a data source's own trigger from an expression, which is how you fire several at once. This action node is the wiring form.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Two keys carry the whole action: `dataSourceId` and `method: "trigger"`.
Write `method` out even though the builder shows it pre-filled — the stored
payload does not inherit that default.

**Resolve the id first.** `get_data_sources` returns every source on the page
and on the app, each with its `runBehaviour` — which is the thing that decides
what a trigger will actually do to it. Writing an id from memory, or guessing it
from the name shown in the builder, produces an action that runs and does
nothing.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
| `method` | builder label | payload keys it reads | available | chaining |
|---|---|---|---|---|
| `trigger` | Trigger | `dataSourceId`, `queryKeyPrefix` | always | returns BEFORE its work lands — never sequence a step that depends on the result straight after it. |
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.dataSourceId` → the id of a data source on this page or on the app, as `get_data_sources` returns it. Fetch with `get_data_sources`. Wrong value: the app's data sources are tried with the same payload, so an app-level id still works from any page; an id that nothing has at either level finishes silently, with nothing run and nothing reported.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.dataSourceId` | text |  | yes | the data source to re-run. Not free text — fetch a legal value with `get_data_sources`. The data source's own `e_…` id. **Three wrong values, three different outcomes.** Left out or empty: nothing runs, anywhere. Names nothing on this page: the same payload is handed outward to the app's data sources, which is how an app-level source works from any page — and only when neither level has it does the action finish having done nothing. Which page counts as "this page" is the one the event fired on, with one addition covered in *Beyond the keys*. A source that was deleted behaves like an id that names nothing. Nobody is told in any of the three cases. All three are what happens WHEN IT RUNS. Before that, the write tools do one check the payload rules cannot: a literal id that is none of the app's own is refused outright, as is a missing or empty one, so a made-up id never reaches stored config in the first place. A `{{ }}` expression is the one form they let through unchecked — which makes a binding the only way a dead id gets stored, and the only case where the run-time outcomes above are what you actually see. |
| `payload.method` | enum-closed: trigger | no | yes | the operation to perform; `trigger` is the only one. A binding here is dead config — the value is matched as the raw string `trigger`, so an unresolved expression runs nothing and takes the app-level retry down with it. Write `"trigger"` literally. It is the only value with any behaviour behind it, and the schema's default fills the BUILDER FORM rather than the stored payload — so an omitted `method` is not read as `trigger`. Leave it out or misspell it and nothing runs AND, unlike a missing `dataSourceId`, the app's data sources are never tried either, so an app-level target is doubly dead. Nothing is reported. |
| `payload.queryKeyPrefix` | text |  |  | Programmatic only: it is in the payload this action reads but not in the builder form, and platform blocks are what set it — a nested Table writes one per row, a comment list one per comment. It gives a run its OWN result slot: the result is stored under `<queryKeyPrefix><dataSourceId>`, so `{{ e_… }}` on the source itself stays empty and only `{{ <prefix>e_… }}` sees the data. Set it only when you deliberately want several independent runs of one source side by side. Omit it and the result lands on the data source's own id, which is what every ordinary binding reads. |

**Also enforced, and not visible in the table above.**

- This action can never fail. A missing id, a source that was deleted, a run that errored — every one of them finishes as a success, so `onErrorActions` on this node are dead config and `onSuccessActions` mean "the trigger ran", never "the data arrived". Branch on the DATA SOURCE's own success and failure events instead; see `concepts/data-source-events.md`.
- Not every target is reliably re-run. A source with no declared `runBehaviour` takes one of three paths depending on how far the page has already got with it, and one of those paths runs nothing and reports nothing. Give such a source an explicit `runBehaviour` before wiring a trigger at it — the per-target table is in *Beyond the keys*.
- An app-level data source can be triggered from anywhere. A page's own can be triggered from that page, and from a page shown inside it by a modal or a drawer. Nothing else reaches it: not a sibling page, and not a page embedded by a Module block, whose miss goes straight past the host page to the app level.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/controlDataSource/ai/validate.ts -->
| Key | Where it leaks from | What happens to it |
|---|---|---|
| `pageId` | a node retyped from a navigate action, which leaves its whole old payload behind — stored `controlDataSource` nodes turn up carrying `pageId`, `target`, `history` and `pageInputs` together | nothing reads it. It does not scope the trigger to a page and it does not navigate. Harmless where you find it; never write one. |
| `target` | the same retyped navigate node | nothing reads it; it does not open anything in a new tab |
| `history` | the same retyped navigate node | nothing reads it |
| `pageInputs` | the same retyped navigate node | nothing reads it, and it is NOT how you pass inputs to a data source — a source reads its own configured inputs, so change those instead. Seeing values in here is the clearest sign the node was meant to be a navigate. |
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the whole action — there is only one shape**

```json
{
  "actionType": "controlDataSource",
  "payload": {
    "dataSourceId": "e_6892214e9efc774c8c7f5a2f",
    "method": "trigger"
  }
}
```

**the third key, which platform blocks write and you almost never should — shown so you recognise it in existing config**

```json
{
  "actionType": "controlDataSource",
  "payload": {
    "dataSourceId": "e_6892214e9efc774c8c7f5a2f",
    "method": "trigger",
    "queryKeyPrefix": "reply_c_41d2"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The named source runs again and every binding that reads it recomputes.

What the action does NOT change is how that source is configured. It is a re-run,
not an override: inputs, filters and run behaviour all stay as they are. To run a
source with different inputs, change the inputs — an automatic source re-runs
itself when they change.

One target is an exception to the first line: a source with no declared
`runBehaviour` is not guaranteed to run at all. See *Beyond the keys*.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**The promise this node returns is not a promise that data arrived.**

Whether it waits depends on the target. A Manual source, and an Automatic one
already on screen, both finish their work before this node resolves. An Automatic
source that has not loaded yet is only queued, so this node resolves straight away
and the fetch happens afterwards. A source with no declared run behaviour may not
run at all, and this node resolves just the same.

So a next step that reads the data is right on some targets and wrong on others —
and on the one target where it is reliably right, a Manual source, it stops being
right the day someone switches that source to Automatic, with nothing to say so.
Put anything that depends on the RESULT on the data source's own success event
instead: that fires on the fetch, on every path. See
`concepts/data-source-events.md`.

**Several sources at once**: two of these nodes in a row fire one after the other,
because each is awaited. To fire them together, use one `executeScript` action
calling each source's own trigger.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.method`, `payload.queryKeyPrefix`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.dataSourceId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check the payload carries `dataSourceId` and `method: "trigger"`, then confirm
that id against `get_data_sources`.

The run happens in the published app, and this action writes no result anywhere it
could show you. If you need to see that the data arrived, look at the data source,
not at this node.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**An onError branch here never runs.** Not on a wrong id, not on a deleted source,
not on a run that failed. Failure handling belongs on the data source's own
failure event.

**onSuccess means "the trigger ran".** It fires even when the fetch errored, so a
"saved!" message wired here shows over a request that failed.

**A wrong `method` and a wrong `dataSourceId` go wrong differently.** An id
this page does not have is tried again further out, so an app-level source still
runs. A `method` other than `"trigger"` stops even that, so nothing is tried
anywhere. Neither reports anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.dataSourceId` — Deriving the id from the data source's display name. Names repeat across an app and are not ids; resolve it with `get_data_sources` first — a name written where an id belongs is refused by the write tools, so the action never even gets as far as running nothing.
- `payload.method` — Writing a method that reads like the intent — `refresh`, `run`, `reload`. Only `trigger` exists; the rest run nothing and also stop the app-level data sources being tried.
- `payload.queryKeyPrefix` — Adding it to an ordinary trigger — to namespace the call, or to force a stuck source with no `runBehaviour` to run. The run happens, but its result is filed under `<prefix><dataSourceId>` and every binding that reads the source's own id shows nothing, with no error. Fix a stuck source by giving it an explicit `runBehaviour` instead.
- `method = trigger` — Hanging the "saved!" snackbar — or any step that reacts to the fetched data — on this node's `onSuccessActions`, or a retry on its `onErrorActions`. This node reports that the trigger ran, not that data arrived: its success branch fires even when the fetch errored, and its error branch never fires at all. Both belong on the data source's own success and failure events.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which sources this can reach.** A data source belongs either to one page or to the app. An app-level source can be
triggered from anywhere.

A page's own source is reachable from that page, and from a page shown inside it
by a modal or a drawer — an id the inner page does not have is handed out to the
page around it, and only then to the app.

Two places it is NOT reachable, and both finish as a plain success with nothing
run and nothing reported: a SIBLING page, and a page embedded by a Module block,
whose miss skips the host page and goes straight to the app level.

`get_data_sources` lists both scopes together for a page, so one call tells you
whether the id you have is reachable from where you are wiring it.

**What a trigger actually does, per target.** The target's `runBehaviour` decides it — including whether anything happens at all. Read it with `get_data_sources` before relying on either the result or the timing.

| Target | What the trigger does | When this node resolves |
|---|---|---|
| **Manual** | A real run: the source and anything it depends on are queued and executed — a manual source is otherwise only run by `{{ myDs.trigger() }}` in a script, or once at page load if `runQueryOnPageLoad` is on. | after the run finishes — on an error as well as on success |
| **Automatic**, already loaded | Not a fresh call: the cached result is marked stale and refetched. | after the refetch |
| **Automatic**, not loaded yet | Queued to run in the page's normal loading order. | at once, before the fetch |
| **No `runBehaviour` set** | Whichever of the above the page has already got to with it: a refetch once it has loaded, a fresh run in most other states, and in one of them nothing at all — no run, no refresh, no error. | whichever of the above applies |

That last row is the one to watch, and the fix is to give the source an explicit
`runBehaviour` — `manual` if this action is meant to be the thing that runs it.
Do not reach for `queryKeyPrefix` to force it: that makes it run and files the
result where no ordinary binding reads it.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `ai-editing/action-nodes.md`
- `concepts/data-source-events.md`
- `concepts/data-sources.md`
- `concepts/data-sources/run-behavior-and-triggering.md`
<!-- /gen -->
=== ai-editing/action-nodes ===
---
title: "Action nodes — the shape every event action uses"
type: reference
surface: concept
---

# Action nodes — the shape every event action uses

## Where actions live on a block

A block's behavior is stored in its `events` array. Each entry wires ONE
action to ONE event type. Several actions on the same event = several
sibling entries sharing the same `eventType`, executed in array order.

```json
"events": [
  { "eventType": "onClick", "id": "Evt_6VRjl",
    "action": { "actionType": "showNotification",
                "payload": { "type": "success", "title": "Saved" },
                "id": "act_674C5" } }
]
```

- Event entry keys: `eventType`, `id` (platform-minted, `Evt_…`/`evt_…`),
  `action`, and optionally `targetId` and `disabled`.
- `disabled: true` on an entry switches the whole handler off: the runtime
  never runs it, the block no longer counts it as an interaction, and the
  builder keeps it to switch back on. Set it with `disabled: true` on the
  `update_event_actions` edit (not on the action node); every entry that
  edit adds is stored switched off. To switch a stored handler off or on,
  use mode `update` with its `eventId` and `disabled: true` or `false`.
  An action's own `disabled` is different: it skips that one action and
  its follow-ups, and the block still counts as interactive.
- The click event key is exactly `onClick` — lowercase "on", capital "C".
  NOT `OnClick`, NOT `on_click`.
- Other event keys seen in real apps: `onChange`, `onSubmit`,
  `onCheckChange`, `onSuccess`, `onFailure`, `onTimerExpire`,
  `onRowSelect`, `onPageLoad`, `onCitationClick`.
  Which events a given block supports comes from that block's spec —
  never assume.
- You never hand-write this array — `update_event_actions` is the only
  way in, and it mints both ids. Its `replace_all` replaces only the named
  event's chain, not the target's others, and needs at least one action.
  To empty an event, use mode `remove` with `removeActionIds` listing every
  top-level `act_` id it holds; `replace_all` with no actions is refused.
- To add an action without minting new ids for the ones already there, use
  `append`, `insert_before` or `insert_after`. The two inserts take
  `anchorActionId`, a top-level `act_` id; a new first action is
  `insert_before` the current first one.
- `remove` also takes a follow-up's `act_` id (inside `onSuccessActions` or
  `onErrorActions`): that follow-up leaves its list, and the handler and
  every other action keep their ids.
- Three events are matched on the entry's own `payload`, not on the event name
  alone: `onReceiveNotification` on `payload.notificationType`,
  `onReceiveMQTTEvent` on `payload.topicId`, and `onScrollVisibilityChange` on
  `payload.targetBlockId` plus `payload.visibilityState`. A handler for one of
  them stored without that payload never runs, and nothing warns.
  `update_event_actions` takes it as `eventPayload` beside `event`, and refuses
  a new handler that omits it. Which keys each event is matched on is one table,
  `EVENT_PAYLOAD_KEYS` in `@unifyapps/defs/types/event`, the same one carbon's
  `getEventsToTrigger` reads. The payload is part of what a mode scopes by, so
  `replace_all`, `insert_after` and `remove` touch only the handlers carrying
  that same payload — two handlers on one event with different payloads stay
  apart. An edit that names no `eventPayload` is not scoped by one at all:
  `update` and `remove` without it reach every handler on the event, whatever
  payload it carries, which is how a handler an older write stored without one
  is still updated or removed by its id.

### Changing one key of an action that is already stored

Use mode `update`, not `replace_all`. A whole resend mints new `evt_` and
`act_` ids, and every sibling key has to be typed again exactly.

`update` finds the handler by `eventId` (its `evt_` id) and the action by
`actionId` (its `act_` id). The action may be a top-level one or a
follow-up inside `onSuccessActions` or `onErrorActions`. `ops` is the same
`{op, path, value}` list `update_blocks` takes. Each path starts inside the
action, at `payload`, `runCondition`, `disabled`, `delayDuration`,
`executionType` or `timeInterval`. Both ids and every key the ops do not
name stay as they are. Read the ids with `get_blocks` first.

```json
{
  "target": { "kind": "block", "id": "b_FKpqF", "pageId": "e_…" },
  "event": "onClick",
  "mode": "update",
  "eventId": "evt_DLzSi",
  "actionId": "act_H2MLd",
  "ops": [{ "op": "set", "path": "payload.pageInputs.managerEmail", "value": "{{ … }}" }]
}
```

The changed action is checked like a new one. A problem the stored action
already had does not stop the edit.

### Block events on different devices

For a block, call `get_interaction_options` with its page and block id before
wiring an event. Omit `device` to inspect the app's base device. Set `device`
to `desktop`, `tablet`, or `mobile` to inspect that device's effective block.
The result names `overriddenOn` (a stored device block or block diff) and
`eventOverridesOn` (a stored event diff). A device with a layout or style diff
but no event diff gets a new base event action when it is rebuilt. A device
with no diff reads the base block unless it has a stored device block; that
stored copy is not refreshed by a base edit.

On each block `update_event_actions` edit, omit `device` when the requested
behavior belongs on the app base. Set `device` when the request is for one
specific device. A base edit rebuilds non-base devices with a non-empty block
diff from the new base plus that diff. An event diff can change or hide the
new base action there. The write warns about these devices. A device edit
leaves the base and other device blocks untouched. Mobile and tablet edits
are independent.

After a base edit, inspect every device named in `overriddenOn` with
`get_interaction_options`. An `eventOverridesOn` entry signals possible event
shadowing, but the counts do not show which actions are stored. Check the
action on that device in preview before sending another edit. Send a separate
`update_event_actions` edit with `device` only when that action is missing or
differs. Matching counts alone do not prove the behavior.

## The action node itself

```json
{ "actionType": "<exact id from the registry>",
  "payload": { …per-action fields… },
  "id": "act_…",
  "runCondition": { "type": "filter", "payload": { … } },
  "onSuccessActions": [ …action nodes… ],
  "onErrorActions": [ …action nodes… ] }
```

- `actionType` — exact machine id. All ~60, with one-liners, are indexed
  in `../actions/README.md`. **Not every one of them can be wired through
  these tools.** `get_interaction_options` returns `actions.configurable`,
  which is the set that can; an id outside it is refused outright on the
  write, with a did-you-mean when the spelling is close. Derive an id from
  the list, never from a builder label — "Run Script" is `executeScript`
  and "Set Language" is not an actionType at all.
- `payload` — fields differ per action; see that action's sheet in
  `../actions/`.
- `id` — minted for you (`act_…`). Optional in the type only for
  backward compatibility — always present in practice; never invent
  one.
- `runCondition` — optional condition gating the action. **The operator
  menu, the exact operand grammar and the traps are in
  `ai-editing/condition-objects.md` — read it before writing one.** The
  shape below is the skeleton only; `filter.value` is text grammar, so
  the operand is a STRING for every operator (`"0"`, never `0`), a list
  for `IN`/`NOT_IN` has to be a `{{ … }}` binding, and an unknown
  operator name makes the parser throw so the WHOLE tree reads false.
  It is an OBJECT, not a string:
  - `{ "type": "boolean", "payload": true|false }`, or
  - `{ "type": "filter", "payload": { "operator": "AND", "filters": [
      { "property": "{{ …binding… }}",
        "filter": { "operator": "EQUAL", "value": "true" } } ] } }`
  Writing a bare string here is WRONG and fails silently.
- `onSuccessActions` / `onErrorActions` — optional arrays of follow-up
  action nodes that run after THIS action succeeds/fails. Exactly ONE
  level deep, enforced: nodes inside them cannot carry their own.
- `timeInterval` (ms) — read by one block only: a Timer's
  `onTimerIntervalElapsed` fires at this pace, and never fires without it.
- Fields that exist on the type and that nothing on the run path reads —
  including `confirmation`, despite the name, so writing one buys no
  confirm dialog: `label`, `icon`, `description`, `confirmation`,
  `visible`, `enabled`. The write drops them. Do not set these unless the
  task asks.

## Gating and timing, on any action

Three keys change WHETHER and WHEN a node runs, and they are checked in
this order — `disabled`, then `runCondition`, then the wait.

- `disabled: true` — the node is skipped outright. Neither
  `onSuccessActions` nor `onErrorActions` run, and nothing is reported.
- `runCondition` false — same outcome: skipped silently, neither branch
  runs. An absent `runCondition` runs the node.
- `delayDuration` (ms) — waited out before the action starts, and the
  rest of the event waits with it. A node that never gets past the two
  gates above never reaches the wait.
- `executionType` — `delay`, or the key left out, is the ordinary
  awaited node. `debounce` and `throttle` take the node OUT of the
  sequence: it is started on its own timer and NOTHING WAITS FOR IT, so
  the next action begins straight away and cannot see this one's work.
  - `debounce` — fires only once triggers stop for `delayDuration` ms.
    A fresh trigger inside the window throws the pending run away
    silently.
  - `throttle` — fires immediately the first time, then at most once
    per `delayDuration` ms. Triggers inside a window collapse into one
    run at the window's end.
  - The timer is keyed by the node's `id`, so two nodes sharing an id
    share a timer. With `delayDuration` absent or `0` there is no timer
    at all — the node runs immediately, still unawaited.
  - Honored only on a node wired straight to an event. Inside
    `onSuccessActions` / `onErrorActions` the key is ignored and the
    follow-up is awaited like anything else; its `delayDuration` still
    applies.

## How the actions on one event run

**ONE AT A TIME — each node is finished before the next one starts.**
Array order is not the whole of it: the runner waits for a node to
settle, and settling includes the node's own `onSuccessActions` or
`onErrorActions` running to the end. Bindings are recomputed for each
node at the moment it runs, so a later node reads what an earlier one
wrote. The only nodes that step out of the queue are the
`debounce`/`throttle` ones above.

Waiting for the NODE is not waiting for its EFFECT. A great many actions
resolve before their work lands — the node finishing means the handler
returned, not that a modal is on screen, a page has loaded, or a fetch
came back. Which of the two you get is per-action; that action's own
sheet says.

Confirm with `get_blocks`, which returns the stored config — that the
node is stored is all it proves. The canvas proves less: it runs in
builder mode, where some actions take another path entirely.

**A failure is contained to the ONE NODE it happened in.** When an
action rejects:

1. its `onSuccessActions` are skipped,
2. its `onErrorActions` run, awaited one at a time like any other list,
3. **and then the NEXT SIBLING ACTION RUNS ANYWAY.**

The failure never escapes. Nothing an action does can stop the rest of
the event — not throwing, not an `onErrorActions` branch, at no depth.
So "submit, then show success" written as two sibling nodes shows the
success message over a form that failed validation. A step that must not
happen on failure belongs in the failing node's `onSuccessActions`,
never after it.

Two actions can settle as NEITHER outcome: no success branch, no error
branch. `controlMediaUploads` does when the user cancels the file
picker, and `controlUser`'s `startImpersonation` and `stopImpersonation`
do the moment their window opens, whatever the person then does in it,
and anywhere but the published app, where they only warn.
The next sibling still runs.

## Choosing between the three chaining mechanisms

1. **Sequential steps on the same event** → sibling event entries, array
   order. Use for "do A, then B" where B does not depend on A's success.
2. **Follow-up only if one action succeeds/fails** → `onSuccessActions` /
   `onErrorActions` on that action node. ONE level only; for a second
   stage put it on the parent or use a sibling event entry.
3. **React to a data source finishing** → put actions on the DATA
   SOURCE's own `onSuccess` / `onFailure` events — see
   `data-source-events.md`. Use this when the work happens after an
   async fetch completes, e.g. "call the data source, then show a
   success snackbar".

None of these is the `actions` name a `{{ }}` expression can reach. That is a
separate, much smaller thing — a handful of platform actions an expression may
fire as it evaluates, with no node, no chain and no success branch. It is not a
substitute for an action node, and it is not filled everywhere a binding runs.
See `concepts/data-binding/actions.md`.
=== blocks/card ===
---
title: 'Card — frame content in a bordered, collapsible panel'
type: reference
surface: block
generatedFrom: packages/blocks/src/Card/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: Stack, Modal, Drawer
---

# Card — frame content in a bordered, collapsible panel

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Card` — builder label "Card", category Rich.
- **Kind:** composite.
- **Not to be confused with:**
  - `Stack` — the same job without framing — no border, background or shadow, and an ordered child list instead of named slots. If you are stripping a Card back to nothing, you want a Stack.
  - `Modal` — a framed panel that sits above the page and takes focus. A Card is part of the page flow.
  - `Drawer` — a framed panel that slides in from an edge. Also above the flow, unlike a Card.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** Create it name-only — `create_block` with
`componentType: "Card"` and no props or children — and the scaffold arrives with
it: a header Stack already holding a "Card Title" Typography, and an empty body
Stack. Set props afterwards with `update_blocks`.

A Card dropped in as a `children[]` subtree node instead gets registry defaults
and NO scaffold, so it comes bare. Create it on its own if you want the scaffold.

Content goes INTO a slot, never into the Card itself, and each slot holds exactly
one block. The scaffold already fills `header` and `body` with a Stack, so put
content inside those Stacks — the Children section names them. `footer` starts
empty: place one block there with `placement.insertPos: "footer"`, a Stack when it
needs several things. A placement with no `insertPos` is refused, because a Card
has no default slot.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Card/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `tooltip` and `draggable`, each independent of the other. |
| `content.addOns.draggable.data` | any |  |  | Makes the card draggable onto a **Calendar** block, and carries the payload that arrives with it. Its PRESENCE is the switch — there is no separate enable flag, and `{}` is enough to turn dragging on. Store an OBJECT: on drop it is spread into the calendar event, so a plain string arrives as its characters keyed by index, silently. A string `title` inside it becomes the dropped event's title; without one the event is titled "New Event". The Calendar adds the card's block id itself, so you do not need to write one, but put whatever else the drop handler has to act on — a record id, a status — in here. `draggable` with no `data` under it is NOT draggable. WEB only; on a mobile app this add-on does not exist. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; setting its `type` to `slot` is what mints the `tooltip` slot. |
| `content.collapsible` | any |  |  | Holds `enabled` and `isInitiallyExpanded`, both booleans. Seeded `{ "enabled": false, "isInitiallyExpanded": true }` on a new card. Leave it out, write `{}`, or write something that is not an object, and you get the same card either way: not collapsible, starting open, with no complaint. Setting `enabled` is what turns the feature on; `isInitiallyExpanded` on its own does nothing. |
| `content.collapsible.enabled` | boolean |  |  | Whether the card can be collapsed at all. False or absent means no toggle affordance and the three collapse events never fire, so wiring `onCollapse`, `onExpand` or `onToggle` while this is off leaves dead config. Turning it on makes the HEADER the toggle — which is why a collapsible card with an empty header cannot be collapsed by a user at all, only by a method. |
| `content.collapsible.isInitiallyExpanded` | boolean |  |  | The STARTING state, read once to seed the runtime `isCollapsed` as `!(isInitiallyExpanded ?? true)` — so absent means the card starts open. Only read while `collapsible.enabled` is true. It is not a live switch: changing it later does not move a card that is already on screen, and the runtime never writes back to it. To collapse a card at runtime, call the `collapse` method rather than editing this. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase style properties, set on the card as inline style over the ones computed from `appearance.styles` — a property set here wins over the same one set there. On a WEB app, WRITE IT HERE: nothing else fills this key in and nothing clears it, so a hand-written value is the only value it will ever have, and `additional.customCSS` will not reach it because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the next builder save regenerates it from `additional.customCSS`, and deletes it when that string is gone — put the JSON in `additional.customCSS` at the block root and let this key follow. A `linearGradient` or `blurConfig` written in here paints nothing on a Card. On mobile, `hideDefaultIcon: true` in here hides the collapsible card's built-in chevron and stops the header responding to taps. |
| `appearance.showDivider` | any |  |  | Draws the rules that separate header, body and footer. A new card is seeded `true`, but the key is not defaulted on read — leave it out and the card has NO dividers. At most two are drawn: one below the header, one above the footer, and each only where that slot holds a block, so a card with an empty footer shows no line above it however this is set. There is never a rule around the body on its own, and none at all while the card is collapsed. Store a BOOLEAN: the value is read as a plain truth test, so any non-empty string turns dividers ON. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Card's own style panel offers gap, padding, margin, width, minWidth, maxWidth, height, minHeight, maxHeight, overflow, layout, borderColor, borderWidth, borderStyle, borderRadius, backgroundColor, backgroundImage, backgroundSize, backgroundRepeat, boxShadow and visibility. This is where the framing lives, and a new card is seeded a full set — background, border, radius, shadow and a 360px minimum width. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, never under `component` — see `concepts/blocks.md`.
- A Card has NO ordered child list. Content goes in a named slot — `header`, `body` or `footer` — and each slot holds exactly ONE block, conventionally a Stack whose own `content.blockIds` carries the real content. Writing `content.blockIds` on a Card does nothing.
- The runtime `isCollapsed` state is derived, not stored: it is seeded from `content.collapsible.isInitiallyExpanded` and then moves on its own. There is no `isCollapsed` key to write in block config.
- On a WEB app a collapsed card removes its body and footer from the tree rather than hiding them; the header stays. So anything living only in the rendered view — a scroll position, an open menu — is lost when it reopens, and a Form inside clears its data unless that Form sets `content.resetFormWhenHidden` to false. On a mobile app nothing unmounts: the card animates its height and everything inside stays put.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Scaffolds at create:** `cardHeaderContainer` (a Stack, seeded with `width: w-full`, in slot `header`), `cardHeaderText` (a Typography, seeded with `width: w-full`), `cardBody` (a Stack, seeded with `width: w-full`, `minHeight: min-h-[200px]`, in slot `body`).
- **Slots the scaffold fills:** `header`, `body`. A slot holds one block, so a block placed straight into one of these is refused while the scaffold's block is there. Put content inside that block instead, or delete it first and then fill the slot. In the same `apply_page_edits` call name it by the composite's tempId and its key — `<tempId>.cardHeaderContainer`, `<tempId>.cardBody` — in `placement.parentBlockId` or `delete_blocks`; after that call, its id is under the same key in the reply's `blockIdsByKey`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | The top band, and the toggle target when the card is collapsible. It stays in the tree while the card is collapsed, which is what makes it the thing you can click to reopen. |
| `component.slots.body` | Stack | The main content. A new card already holds a Stack here, so content goes inside that Stack. On a web app it leaves the tree while the card is collapsed. |
| `component.slots.footer` | Stack | The bottom band, usually actions. On a web app it leaves the tree while the card is collapsed, like the body. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the card body, outside any control that handles the click itself. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the card. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `toggleCollapse` | Toggle Collapse State | — | Flip the card between collapsed and expanded. Works while the card is off screen, and fires onToggle plus whichever of onCollapse/onExpand matches the new state. |
| `collapse` | Collapse Card | — | Collapse the card, or do nothing if it is already collapsed — the events only fire on a real change. |
| `expand` | Expand Card | — | Expand the card, or do nothing if it is already expanded. |
| `generatePreview` | Generate Preview | — | Snapshot the card into its `preview` state, which is empty until this runs. Use it when you need an image of what the card currently shows. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['preview'] }}` | string | A snapshot image of the card, empty until something calls the generatePreview method. |
| `{{ b_<id>['isCollapsed'] }}` | boolean | Whether the card is currently collapsed. Seeded from content.collapsible.isInitiallyExpanded and then moved by the user or by a method — it is never written back to config. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
`{{ <id>.isCollapsed }}` is the live open/closed flag — derived at runtime from
`content.collapsible.isInitiallyExpanded`, never stored back. `{{ <id>.preview }}`
holds a snapshot image of the card, and is empty until something calls the
`generatePreview` method. `appearance.isCollapsed` mirrors the
first one; always read the top-level key.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Card",
  "content": {
    "collapsible": {
      "enabled": false,
      "isInitiallyExpanded": true
    }
  },
  "appearance": {
    "showDivider": true,
    "styles": {
      "backgroundColor": "bg-primary",
      "margin": {
        "all": "m-0"
      },
      "borderColor": "border-tertiary",
      "borderRadius": {
        "all": "rounded-3xl"
      },
      "borderWidth": {
        "all": "border"
      },
      "width": "w-full",
      "minWidth": {
        "custom": "360px"
      },
      "boxShadow": "shadow-overflow-bottom"
    },
    "theme": "inherit"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A Card has no ordered children.** There is no `content.blockIds` — everything
lives in a named slot, and each slot holds exactly ONE block. That is why the
scaffold puts a Stack in each one: the Stack is what gives you a list.

**On WEB, collapsing unmounts — it does not hide.** While a card is collapsed the
body and footer are gone from the tree; the header stays, which is what you click
to reopen it. A scroll position or an open menu inside them is therefore lost, and
a Form inside clears its data on the way out unless that Form sets
`content.resetFormWhenHidden` to false. A value a block keeps in its own state —
a TextInput's text, say — survives and comes back as it was.

**On a MOBILE app nothing unmounts.** The card animates its own height and the body
and footer stay in the tree the whole time, so none of the above applies there.

**A collapsible card with an empty header cannot be opened by a user.** The header
IS the toggle. If you make a card collapsible, put something in the header — or
accept that only the `toggleCollapse` / `expand` methods can move it.

**The starting state is config, the current state is not.** Set
`content.collapsible.isInitiallyExpanded` to choose how it first renders. After
that `isCollapsed` is runtime state; to change it live, call a method rather than
writing config.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.draggable.data` — Writing a plain string here because the panel field looks like a text box. It is spread as an object on drop, so `"order-42"` arrives as `{"0":"o","1":"r",…}` and the calendar event is titled "New Event". Write `{ "id": "order-42" }`.
- `appearance.showDivider` — Writing `showDivider: "false"` as a string to turn dividers off. Any non-empty string is truthy, so that turns them on. Write the boolean `false`, or leave the key out.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a card collapsible, in order.** 1. `content.collapsible.enabled: true` — without this the affordance and all three
   collapse events do not exist.
2. Put something in the `header` slot. It is the toggle; an empty header leaves
   the card stuck.
3. `content.collapsible.isInitiallyExpanded` — omit or `true` to start open,
   `false` to start closed.
4. Wire `onCollapse` / `onExpand`, or `onToggle` for both. Not both kinds —
   `onToggle` fires alongside the other two, so a handler on each runs twice.

**Moving a card from an event.** `toggleCollapse`, `collapse` and `expand` all work through
`controlBlockMethod` and take no payload. They work even while the card is off
screen, which is the way to reset a set of cards before showing them.

None of them writes back to `content.collapsible.isInitiallyExpanded` — that key
only ever describes the first render.

**Dragging a card onto a calendar.** Set `content.addOns.draggable.data` to an object and the card becomes draggable;
leave it absent and it does not. There is no separate enable flag — the presence
of the data IS the switch, and even `{}` turns dragging on.

The drop target is a **Calendar** block, and the object becomes the calendar
event that lands there. A string `title` inside it is what the new event is
called; without one it is called "New Event". Put whatever the drop handler needs
alongside it — the Calendar adds the card's own block id for you:

```json
{ "title": "{{ b_row['context']['item']['name'] }}", "id": "{{ b_row['context']['item']['id'] }}" }
```

Wire the receiving side on the Calendar's `onDropBlock`, not on the card. WEB
only — a mobile app does not offer this add-on at all.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/stack.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
=== blocks/icon ===
---
title: 'Icon — show one glyph from the icon library'
type: reference
surface: block
generatedFrom: packages/blocks/src/Icon/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: IconButton, Image, Avatar, Button
---

# Icon — show one glyph from the icon library

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Icon` — builder label "Icon", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `IconButton` — a pressable icon control with button styling, disabled and loading states, and its own methods. Reach for it whenever the icon is a CONTROL rather than decoration — and always on mobile, where an Icon's onClick does not fire.
  - `Image` — renders a picture from a URL. Icon renders a glyph from a fixed registry; pasting an image URL into `content.icon` happens to work for a few prefixes, but Image is the block for it.
  - `Avatar` — a person or entity marker — a photo, initials, a status ring. Not a general-purpose glyph.
  - `Button` — a labelled button that can carry an icon before or after its text. If the icon needs a label beside it, that is a Button, not an Icon plus a Typography.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Icon"` gives you a plus sign at
size `md` on the transparent variant — one glyph is the whole block, so there
are no children to plant and everything can be set on the create call.

The first update is almost always `content.icon`. Resolve the name with
`get_icon_options` and write its `id` back verbatim; a name that is not in the
registry makes the block disappear rather than fall back. Then pick the look:
`appearance.variant` of `transparent` for a bare tinted glyph, `featured` for
a filled shape, and set the colour key that matches — `transparent.color` or
`featured.color`. There is no flat `appearance.color`.

No methods of its own, and nothing is pre-wired. `onClick` is the only event Icon takes;
add it with `update_event_actions`. Its one slot holds a custom tooltip and you
never create it yourself — see the Notes.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Icon/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `tooltip` and `badge`, each independent of the other. BOTH are web-only: a native app drops the whole `addOns` object, so an icon carrying a tooltip and a badge renders as a bare glyph there. |
| `content.addOns.badge.color` | any |  |  | Which status colour the badge takes. The complete built-in set is error, success, warning, info, and `error` when absent. Watch `info`: it renders GRAY, not blue — the pill underneath has no blue, so `info` is mapped onto the neutral one. A theme can declare its own badge-colour dimension and replace this list. A name outside it is not refused and not dropped: the badge still draws, falls back to the pill's own gray, and carries the name you wrote as a `data-badgeColor` attribute, which is how theme CSS colours a custom one. |
| `content.addOns.badge.size` | enum-closed: sm, md, lg |  |  | How big the badge is: sm, md or lg, and `sm` when absent. It sizes the pill only — the icon under it keeps `appearance.size`. |
| `content.addOns.badge.text` | text |  |  | The label inside a `text` badge, and it is translatable. Empty or absent renders NOTHING AT ALL — not an empty pill, no badge — which is exactly what the builder seeds when someone switches the badge on, so a badge that was turned on and never filled in looks like the feature did not work. Ignored on a `dot` badge. |
| `content.addOns.badge.type` | enum-closed: text, dot |  |  | What the badge IS. `text` (the default when absent) shows a small pill carrying `text`; `dot` shows a coloured dot and ignores `text` entirely. Reach for `dot` when the badge only has to signal "something here" — it needs no text and so cannot come out blank. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; Icon takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. This is where a NEW tooltip goes. Icon also recognises a flat shape of its own: `{ text, placement, width }`. On read the text becomes the tooltip content, the placement carries over, `top` fills in for a missing placement, and `width` is dropped because nothing reads it. Never write the flat shape and never remove one that is already there; write new tooltips in the shape above. |
| `content.icon` | icon name +conditional |  | yes | the glyph; with no icon the block renders nothing at all. The glyph, and the whole payload of this block. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action you want it to perform: the bin is found by "trash" and never by "delete". A name a `{{ }}` binding resolves to that the registry does not hold renders NOTHING — the whole block disappears, silently, with only a console line. It also takes a conditional value, so the glyph can follow app state; every branch has to be a real name, because a branch that misses makes the block vanish rather than fall back. A picture address ending .png .jpg .jpeg .gif .webp renders through an `<img>`, where the colour keys no longer reach it. `http://` is not a picture address. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase CSS properties that lands on the glyph as an inline style, over anything `appearance.styles` set. On a MOBILE app leave it alone: every builder save re-derives it from `additional.customCSS` at the block root and DELETES it when that string is gone — put the styles in `additional.customCSS` as a JSON object instead. On a WEB app nothing writes it and nothing clears it, and `additional.customCSS` there is plain CSS text that never becomes this key — so writing this key by hand is a real way to style the glyph, alongside plain CSS in `additional.customCSS`. |
| `appearance.featured` | object |  |  | One key, `color`. Read on the `featured` variant. |
| `appearance.featured.color` | text +conditional |  |  | The background scheme on the `featured` variant, not a palette token — it names a whole treatment, so `error` gives the error-tinted disc rather than an error-coloured glyph. The picker offers brand, gray, error, success, warning, white, clear, blue-light, blue, indigo, purple, fuchsia, cyan, lime, and the filled shape also styles violet, pink, orange, transparent — all eighteen render. Absent gives `white`, which is also what a new Icon is seeded. A theme can declare its own colour dimension and replace the picker's list, so a name outside it may be real on one app. A name that is in NEITHER list renders a bordered box with no fill and no tint — nothing is reported. It also takes a conditional value. It is read only while `appearance.variant` is `featured`; on `transparent` it is stored and ignored. |
| `appearance.size` | any |  |  | How big the glyph is: xs, sm, md, lg, xl, seeded `md`. A theme can replace this list with its own sizes, so a value outside it may be real on one app and leave the icon at its natural size on another. On the `transparent` variant the five built-in steps draw the glyph at 12, 16, 20, 24 and 32px (the `size-lg` to `size-4xl` classes). On the `featured` variant it also sizes the surrounding shape — a 24, 32, 40, 48 or 56px chip — and it doubles as the badge's positioning scale — changing the size moves the badge with it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Icon's own panel offers layout, padding, margin, borderRadius, visibility and rotation; the block hands the whole object to the shared style processor, so a key outside that list is applied too rather than dropped. Note that the GLYPH is sized by `appearance.size` — a `height` or `width` written here sizes the box around it, not the icon. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.transparent` | object |  |  | One key, `color`. Read on the `transparent` variant. |
| `appearance.transparent.color` | any +conditional |  |  | Only the two stored forms are accepted: a plain string, or `{ "custom": "<css colour>" }`. The glyph tint on the `transparent` variant. A `text-*` design token is the normal value — search them with `get_color_tokens`, and the everyday ones are text-primary (the seeded value), text-secondary, text-tertiary, text-white, text-brand-primary and the status trio text-error-primary, text-warning-primary, text-success-primary. A theme can replace that list with its own, so a token outside it may be real on one app. Raw CSS also reaches the glyph: a hex, an `rgb()`, a named colour or a `var(--token)` is applied as an inline style, and `{ "custom": "#RRGGBB" }` is applied the same way. Anything else is treated as a CSS class name — so a token that does not exist paints nothing and reports nothing. It is read UNCONDITIONALLY, not only on the transparent variant: under `featured` the token form is dropped but a raw-CSS value here still tints the glyph over the featured background, which is the usual reason a featured icon comes out the wrong colour. |
| `appearance.variant` | enum-closed: transparent, featured |  |  | Which of the two looks you get, and which colour key is read. `transparent` is the bare glyph tinted by `appearance.transparent.color`; `featured` wraps it in a filled shape whose scheme comes from `appearance.featured.color`. Only the exact value `transparent` gives the bare glyph. Anything else, INCLUDING leaving the key out, renders the filled featured shape — so an Icon with no variant is a filled badge, not a plain icon. The builder shows this control in the Content section and labels the two "Default" and "Fill", but it is stored on `appearance`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the icon permanently visible, and the `visibility` inside `content.addOns.tooltip.appearance` is a different key that gates only the tooltip.
- Icon takes exactly one event, `onClick`, stored at the block root as `block.events`. It is never pre-wired — nothing fires until you add it — and attaching one is also what gives the icon a pointer cursor. There is no `onMouseEnter` and no `onLongPress`. Wire it with `update_event_actions`. If the Events section above is empty, that is the collector, not the block: the event menu only exists on an Icon that already carries an event.
- Icon declares no methods of its own. To change what an icon shows at runtime, bind `content.icon` to a variable and write the variable instead.
- A native app renders the glyph and nothing around it. The tooltip and the badge are both dropped, and `onClick` never fires there — the native renderer emits no events at all, so an action wired to an Icon works on web and is dead on mobile. `appearance.styles`, both colour keys and `additional.customCSS` all apply on native. `appearance.size` applies too, EXCEPT on a `transparent` icon that also carries an onClick: there the size is dropped and the glyph comes out at its natural size, so a mobile page that needs both is better off on the `featured` variant, where the size applies either way.
- Any string key at the appearance root that Icon does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. So carry an unfamiliar appearance key forward rather than stripping it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.tooltip` | — | Holds a custom block shown inside the tooltip. Switched on by setting `content.addOns.tooltip.type` to `slot`; a `text` tooltip needs no slot. Created and destroyed by that value, never by you. See `concepts/add-on-slots.md`. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
— none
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
Icon writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.icon }}` and
`{{ <id>.appearance.variant }}` read back what you set; a key holding a `{{ }}`
expression or a conditional-value object hands back that expression or object rather
than the glyph it settled on.

Because the block writes nothing, the settled glyph is not on state anywhere — to
know which one it picked, read the thing the expression itself reads. An Icon holds
no user data of its own.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Icon",
  "content": {
    "icon": "Plus"
  },
  "appearance": {
    "variant": "transparent",
    "featured": {
      "color": "white"
    },
    "transparent": {
      "color": "text-primary"
    },
    "size": "md"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The colour key you set depends on the variant, and the two are not cleanly
separated.** `appearance.transparent.color` is read on EVERY render, whichever
variant is active. On `featured` its token form is dropped, but a raw CSS value
left there — a hex, an `rgb()`, a named colour — still paints the glyph on top
of the featured background. So a featured icon coming out the wrong colour is
usually a stale hex in `transparent.color`, not a problem with
`featured.color`.

**A colour that is not a real token fails as silence.** The reader treats a
token-shaped string as a CSS class name and hands anything else to the browser as
a raw colour. A misspelt token is therefore a class that does not exist: no
colour, no warning, no fallback. Search the real ones with `get_color_tokens`.

**Its one slot is driven by config, not created by you.**
`component.slots.tooltip` comes into existence when
`content.addOns.tooltip.type` is set to `slot`, and goes away with it, taking
whatever is inside it. Set the VALUE and read the slot back with
`get_slot_options`, which marks it `autoManaged` and names the value that
drives it in `drivenBy`. A plain text tooltip needs no slot at all.

**Three of Icon's features do nothing in a native app**: the tooltip, the badge
and `onClick`. The native renderer drops the whole `addOns` object and emits no
events, so an action wired to an Icon is web-only. If a mobile app needs a
pressable glyph, use an IconButton.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.badge.text` — Switching the badge on and leaving `text` empty. A `text` badge with no text renders nothing; give it text or set `type: "dot"`.
- `content.addOns.tooltip` — Writing a tooltip as `{ text, placement, width }`. That shape still renders, but `width` does nothing and the current keys are different.
- `content.icon` — Guessing an icon name because it sounds right. An unknown name is refused — confirm the name with `get_icon_options` first, which returns it as `exactMatch` if it is real.
- `content.icon` — Searching the registry for the ACTION instead of the object. "delete" matches nothing; the bin glyph is found by "trash".
- `appearance.customStyles` — Setting `color` in this object on web while `appearance.transparent.color` holds a plain CSS colour such as `fuchsia`. A colour like that becomes an inline style that is merged AFTER this object, so it wins and the `color` written here does nothing. A theme token id does not do this — it becomes a class instead. This applies on the `featured` variant too, because the colour is read from `appearance.transparent.color` either way.
- `appearance.transparent.color` — Reaching for a flat `appearance.color`. Icon has no such key — the colour lives under `appearance.transparent.color` or `appearance.featured.color`, and you set the one matching the active variant.
- `appearance.variant` — Leaving `appearance.variant` out and expecting the plain glyph. Absent renders through the FEATURED path — the filled shape — not the transparent one.
- `appearance.variant` — Storing `variant` under `content` because the builder shows it in the Content section. It is stored at `appearance.variant`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Getting a real icon name.** `get_icon_options` takes several search terms in one call, so ask for every icon you
are about to set at once. Search the OBJECT the glyph depicts rather than the
action you want it to perform — the bin is found by "trash" and never by
"delete", the exit door by "logout", the pencil by "edit" or "pen". Passing a
full name you already have is how you confirm it exists: it comes back under
`exactMatch`, or the term lands in `notFound`. A term that matches nothing
returns no approximate icon, so recover by searching a different word for the
same object, or browse by `category` alone.

Write the `id` back exactly as returned. The full rule, shared with every
icon-taking key on the platform, is `concepts/icon-names.md`.

**Making one icon change with the data.** `content.icon` takes a conditional value, so the glyph can follow app state — an
open/closed eye, a tick that becomes a cross. A plain `{{ }}` binding works too.

Whatever it resolves to has to be a real registry name on EVERY branch, including
the default. A branch that resolves to nothing does not fall back to the default
glyph: the block renders nothing at all until the state changes back. Confirm
each branch's name with `get_icon_options` before writing the condition.

**The corner badge.** `content.addOns.badge` puts a small pill or dot at the top corner of the glyph —
a notification count, an unread mark. Two things catch people out.

A `text` badge with no text renders NOTHING, and empty text is exactly what the
builder seeds when someone switches the badge on, so a badge can look broken when
it is simply blank. Give it text, or use `type: "dot"`, which needs none.

Badge colour `info` renders GRAY. There is no blue in the underlying pill, so
`info` is mapped onto the neutral colour. Use `error`, `success` or
`warning` when the colour has to carry meaning.

The badge is web-only.

**Making an icon clickable.** Add an `onClick` with `update_event_actions`; nothing is pre-wired and there is
no other event. The icon picks up a pointer cursor once an event exists, which is
the only affordance it gets — no hover fill, no pressed state, no disabled or
loading state.

If the icon is a real control, use an IconButton instead. It has the states, it
exposes methods, and its click works in a native app — an Icon's does not.

**Custom CSS on an icon.** `appearance.customStyles` is a flat object of camelCase CSS properties, and Icon
reads it into the glyph's inline style — over anything `appearance.styles` set.

Where you write depends on the app. On a MOBILE app write `additional.customCSS`
at the block root and leave `appearance.customStyles` alone: every save re-derives
it from that string, and DELETES it when the string is gone. On a WEB app nothing
derives it, so what you write stays put — and `additional.customCSS` on web is
plain CSS text that never turns into this key. Both routes work on web.

`additional.htmlAttributes` is the other block-root key you set by hand — its
shape is in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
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
=== concepts/data-binding ===
---
title: "Bindings — the `{{ … }}` expression grammar (entity by id, never by name)"
type: reference
surface: concept
---

# Bindings — the `{{ … }}` expression grammar (entity by id, never by name)

A **binding** is a live value pulled into config with double curly braces:
`{{ … }}`. It is the single most-used piece of syntax on the platform —
block props, page-function bodies, variable initialValues, action payloads,
and condition trees all read live values through it. Get this grammar wrong
and the config renders **empty with no error** (platform physics: things
fail silently). This sheet is the one authoritative home for the grammar;
per-entity sheets link here.

## The one fact everything follows from: the braces hold real JavaScript

The text inside `{{ … }}` is **evaluated as real JavaScript**, against a
context object where **every entity is already in scope as a variable named
by its id** — `var_<id>`, `func_<id>`, `e_<id>` (data sources), `b_<id>`
(blocks) — plus a few context globals (e.g. `userContext`).
In a page-function
body the braces are stripped and the referenced values injected before the
script runs.

Because it is real JavaScript over id-named objects, three things are true at
once and none of them are guesses:

- `{{ var_PQPB0['value'] }}` works — `var_PQPB0` is a real in-scope object.
- `{{ variables.selectedPlan }}` **fails silently** — there is no object
  named `variables` in scope, so it evaluates to `undefined` → empty.
- `{{ b_form1.submitForm() }}` works — `b_form1` is in scope and the call is
  a real method call.

So the grammar is not "our convention"; it is what JavaScript does with the
objects the platform puts in scope. Learn the scope, and every read form
below is obvious.

## The one rule: reference an entity by its ID, then its keys

```
{{ <entityId>['<key>']['<subkey>'] … }}
```

- The handle is always the **id**, and each id is one complete token with
  its type prefix baked in — `e_…` (data sources), `var_…`, `func_…`,
  `b_…`. Use the id exactly as a tool returned it; the prefix is part of the
  id, never something you prepend or strip. Never the display name: there is
  **no name-based read form** and **no `variables.` / `functions.` /
  `blocks.` namespace** — those do not exist in the scope.
- Get the id from a read tool (`get_page_outlines`) or from the create-tool
  envelope. Never invent, guess, or abbreviate one.
- **Bracket `['key']` and dot `.key` are equivalent** — both are ordinary
  JavaScript property access. Real configs use both:
  `{{ b_FzudK['data']['F_xx3Lo']['F_rc7RW'] }}` and
  `{{ b_FzudK.data.F_xx3Lo.F_z905e }}` both appear.
  Prefer
  **bracket** — it survives keys that aren't valid identifiers (ids with
  dashes, field keys, spaces). The builder writes the bracket form.

## Why a name-based binding is the silent-failure trap

This is the exact class of bug that motivated this sheet. An agent that
writes `{{ variables.selectedPlan }}`, `{{ functions.planSummary() }}`, or
`{{ selectedPlan.value }}` (by name) is reaching for a namespace that other
low-code tools have but this platform does not. Each one evaluates against a
scope with no such object → `undefined` → the block renders blank, the
function returns nothing, the action becomes a no-op. **No error is thrown.**
The fix is always the same: swap the name for the entity's id.

| The generic-habit form (WRONG, renders empty) | The real form |
|---|---|
| `{{ variables.selectedPlan }}` | `{{ var_PQPB0['value'] }}` |
| `{{ functions.planSummary() }}` | `{{ func_FnVNT['value'] }}` |
| `{{ selectedPlan.value }}` (by name) | `{{ var_PQPB0['value'] }}` |
| `{{ self['value'] }}` / `{{ actionContext.value }}` (a block's value in a handler) | `{{ b_<id>['value'] }}` — the block, by its id, or bare `{{ value }}` inside the actions of an event that sends it (§ Reading state inside an event handler) |
| bare `{{ formData['field'] }}` outside a Form event's actions | `{{ b_<formId>['data']['field'] }}` — the form, by its id (§ Reading state inside an event handler) |

**A read through a missing key voids the whole binding, fallback too.**
`{{ e_<ds>['data']['properties']['stage'] || '—' }}` shows nothing, not `—`,
while `['data']` or `['properties']` is absent (a source still loading, a
record without that object): reading a key of `undefined` throws, and the
platform catches the throw and gives the WHOLE expression `undefined`, so the
`||` never runs. Guard each level that can be missing:
`{{ (e_<ds>['data']?.['properties'] || {})['stage'] || '—' }}`.

## Read forms per entity

Each entity puts a small object in scope under its id. The common keys
[all VERIFIED 2026-07-20 across real app exports unless noted]:

| Entity | Read form | Notes |
|---|---|---|
| Page/app variable | `{{ var_<id>['value'] }}` | `['value']` is the current value. Name-based reads do not exist.|
| Page function | `{{ func_<id>['value'] }}` | The computed result. If the body returned an object, add the key: `{{ func_<id>['value']['maskDob'] }}`. `['error']` holds a thrown failure. **Read, never called** — see next section. |
| Data source | `{{ e_<dsId>['data']…path… }}` | The result. Also `['rawData']`, `['isLoading']`, and `['error']` / `['error']['message']` for state. A callable-automation source adds `['executionInstanceId']`, the run behind the result (the builder's "Run Id"). Bind the INNER array for lists (`['data']['objects']` or `['data']['content']`), never the wrapper.|
| Block value | `{{ b_<id>['value'] }}` | Input-like blocks (SingleSelect, Checkbox…) expose the selected/entered value at `['value']`.|
| Form data | `{{ b_<formId>['data']['<fieldKey>'] }}` | Field keys are opaque (`F_…` / `field1`); read them from `list_form_fields`.|
| Repeatable item | `{{ b_<id>['context']['item']['<col>'] }}` | Inside a Repeatable's template: `['context']['item']`, `['context']['index']`, `['context']['primaryKey']`.|
| Module I/O | `{{ b_<id>['output']['<key>'] }}`, `{{ b_<id>['state']['<key>'] }}` | For embedded module blocks.|
| Global context keys | `{{ userContext.name }}`, `{{ localStorage… }}`, … | A FIXED, small set in scope directly by bare name (not id-keyed) — the only bare names outside an event's actions. Full list + the id-only rule → § Reading state inside an event handler.|

## Reading state inside an event handler — and the handful of global keys

Outside an event's actions, everything a `{{ }}` can see is one of two kinds:

1. **A fixed, small set of GLOBAL keys**, always available by their bare
   name: `localStorage`, `sessionStorage`, `location`,
   `utils`, `pageInputs`, `pageParams`, `userContext`, `deviceContext`,
   `interfaceRecord`, `runtimeBlocks`, `dataSourcesMeta`, `walkthrough`,
   `envVariables`, `queryMeta`, `mediaUploads`, `theme`, `actions`,
   `appsAndIntegrations`, `serverUtils`. That handful is the ENTIRE
   bare-name vocabulary, apart from the values an event sends (below). (The aliases `__PAGE_VARS__` /
   `__PAGE_FUNCTIONS__` / `__SESSION_STORAGE__` also exist but are
   never the ones to author.)
2. **Every entity's state — reached BY ITS ID.** Page variables
   (`var_<id>`), functions (`func_<id>`), blocks (`b_<id>`), and data
   sources (`e_<id>`) are spread at the root under their id. There is NO bare name for a block's value or a
   form's data — the state store has ONE door: the id.

**Inside an event's actions there is one more kind: the values the event
sent.** A block sends values with most events, and the runtime spreads them
onto the TOP level of the context for that event's actions
(`getActionContext`). So they are read by their bare name, and only there:

| Event | Sends | Read inside its actions as |
|---|---|---|
| an input's change event (Toggle `onChange`, Checkbox `onCheckChange`, Slider, PinInput, Password, …) | `{ value }` | `{{ value }}` |
| a Form's `onChange` / `onFocus` / `onBlur` | `{ formData, fieldId }` | `{{ formData['<fieldKey>'] }}`, `{{ fieldId }}` |
| a Form's `onSubmit` | `{ formData }` | `{{ formData['<fieldKey>'] }}` |

Each block's sheet lists what its events send. The block's id still works
too, once the block has stored the value: `{{ b_<id>['value'] }}`,
`{{ b_<formId>['data']['<fieldKey>'] }}`.

There is NO `actionContext` key: `{{ actionContext.value }}` reads nothing.
`self` / `this` / `event` are not keys either. Outside the actions of the
event that sent it, a bare `value` or `formData` is not a key. Each of these
resolves to `undefined` with no error, and a `setPageVariable` SET fed that
`undefined` silently CLEARS the variable. When in doubt about a state read,
find the entity's id and go through it.

**A `{{ }}` binding runs READ-ONLY.** `fetch`, `XMLHttpRequest`, the timers,
`history`, `document` and the other browser hosts are replaced by quiet
stand-ins, so a call there gives nothing and the block renders empty or wrong.
The page's `localStorage` / `sessionStorage` / `location` values READ, but
their write methods do not exist. The set, the silent failure shapes and where
the work belongs instead are in § A `{{ }}` binding runs READ-ONLY in
concepts/bindings.md.

## Functions vs block methods vs actions — where `()` is legal

The `()` in the incident (`{{ functions.planSummary() }}`) came from blurring
three different things. Keep them apart:

- **A page function is READ, not called.** It runs on its own (automatic) or
  via the `triggerFunction` action (manual), and its result sits at
  `func_<id>['value']`. You never write `func_<id>()` — there is no callable
  there, only a value object.
- **A block METHOD is called with `()`** — but through the block id, and
  almost always inside an action/method context, not a display prop:
  `{{ b_form1.submitForm() }}`. The
  block object really does carry callable methods.
- **An action DOES a thing** and is configured as an action node, not a
  binding at all (see action-nodes.md). Never try to "call" an action from
  inside `{{ }}`.

Rule of thumb: inside `{{ }}` you READ values (`['value']`, `['data']`) and
may call a block's own METHOD `(…)`; you never "call" a function or an
action.

## Where bindings are legal

Anywhere the platform evaluates config against the page context: block prop
values, page-function bodies (inline, braces stripped before the script
runs — concepts/functions.md), variable `initialValue` strings
(concepts/pages/page-variables.md), action payload fields, and the `property` leaves of a
condition/`runCondition` tree (condition-objects.md). The reachability fence
(which variables a given context can see) is a scope question, covered in
concepts/pages/page-variables.md.

**In a block's `content` and `appearance`, evaluation reaches EVERY
position.** It is a single walk over the whole config that evaluates every
string it meets; no schema is consulted and no key opts in or out. So nothing in a block's schema
tells you whether a key "accepts" a binding — the schema is not what decides.

**What decides is the key's editor in the property panel.** A key edited
through a text input takes a binding in place of its declared type, string or
not: `content.data` on Repeatable is an array key bound to
`{{ e_<dsId>['data'] }}`, and a single option's `value` is bound the same way.
A key edited through a STRUCTURED editor — a list builder, a lookup picker, a
colour swatch — stores only the shape that editor writes, and that shape is
the whole contract. `content.options` on the select blocks is the standing
example: its editor adds, edits, reorders and deletes entries and writes back
an array every time, so the option list is an array,
and options that come from somewhere else have their own key —
`optionsType: "LOOKUP"` with a `foreignKeyReference`. Blocks enforce this:
`validateConfig` refuses a bound option list and points at the lookup source.

The question to ask before binding an array or object key is therefore "what
does the panel put here?" — a typed value, or a builder's output. The answer
per key is carried as a Grammar label in every action and block sheet's key
table; `config-key-grammar.md` is what those labels mean.

**The exception is an action payload key its reader consumes RAW.** Action
payloads do not all go through that walk, so here the per-key answer is real
and has to be checked per action. `setPageVariable`'s `variableId` is matched
as a literal string, so a bound id can never name a variable and the action
dies silently — use the static `var_` id. Its
sibling `controlBlockMethod.blockId` does tolerate one. `controlUser`'s
`setLanguage` operation computes only the condition objects inside its
payload, so its `language` key resolves a conditional-value object and passes
a plain string through untouched.

**Two questions hide behind the word "bindable", and their answers differ.**
Whether a binding placed here is EVALUATED: everywhere in block config, and
per-action inside a payload. Whether the key ACCEPTS one: decided by the key's
editor in block config, and by the reader in an action payload. A key whose
editor writes a structure takes that structure and nothing else, however
reliably a binding put there would have been evaluated. So neither answer is
automatic anywhere, and both are carried per key as the Grammar label in the
block's or action's own key table.

## Type preservation and coercion

- A value that is **exactly one binding** keeps the referenced value's type
  — an array stays an array, an object stays an object. This is what lets
  Repeatable bind `content.data` to `{{ e_<dsId>['data'] }}` and get a real
  array.
- **The braces hold an expression, not only a read.** A literal is a legal
  expression, so `{{ ['png','jpg','pdf'] }}` is a real array and `{{ 42 }}` a
  real number. With type preservation above, that is how a non-string value
  is written at a key whose grammar is `text` — the key stores a string, the
  platform sees the array. See `concepts/config-key-grammar.md`.
- **Mixing** literal text with a binding (`"Hi {{ b_x['value'] }}"`) makes
  the whole value a **string** — the binding is stringified into the text.
- Where a prop expects a string but the binding yields something else, the
  renderer coerces it rather than erroring: Typography prints a non-string
  as pretty JSON, Tag calls
  `toString()`. No error is thrown, so a type mismatch shows
  up as odd-looking output, never a crash.

## Traps

- **Never reference by name or a `variables.`/`functions.` namespace.** Use
  the id. Name-based bindings resolve to `undefined` and render empty, with
  no error — the most common silent break on the platform.
- **A page function is read (`func_<id>['value']`), never called (`()`).**
  Calling it is a generic-platform habit that resolves to nothing.
- **Get the id from a tool, never guess it.** Ids are minted by tools; the
  create envelope and `get_page_outlines` are the only sources.
- **Bind the inner array of a data source, not the envelope.** A wrapper
  object bound where an array is expected renders nothing (repeatable.md).
- **An array key edited by a structured builder is not bindable.** A select
  block's `content.options` is the list itself; dynamic options are
  `optionsType: "LOOKUP"` plus a `foreignKeyReference`.
- **A single binding preserves type; text + binding becomes a string.** If
  you need the real array/object, the value must be the binding alone.

## See also

- `concepts/data-binding/binding-context.md` — the fixed set of bare names a binding can reach,
  and what each one holds. This sheet is the grammar; that one is the contents.

- `concepts/pages/page-variables.md` — declaring/reading variables, the
  reachability fence (which context sees which variables).
- `concepts/functions.md` — the `functionBody` contract; `{{ … }}`
  inline inside a function body.
- `concepts/data-sources.md` + `concepts/data-source-output-schema.md` —
  the `e_<dsId>['data']…` shape and how to find the path.
- `ai-editing/condition-objects.md` — bindings as the `property` leaves of a
  condition tree (and the CODE proof that binding text is real JavaScript).
- `actions/control-block-method.md` — calling a block's methods with `()`.
=== actions/navigate-to-page ===
---
title: 'navigateToPage — go to another page of this app, named by its page id'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts
verified: 2026-08-09
instead: actions/navigate.md, actions/navigate-back.md, actions/set-url-parameters.md
---

# navigateToPage — go to another page of this app, named by its page id

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `navigateToPage` — write this string exactly.
- **Does:** go to another page of this app, named by its page id.
- **Not to be confused with:**
  - `navigate` — takes a raw path or an external URL, including `tel:` and `mailto:`. Use it for links out of the app; use this one for anything in it.
  - `navigateBack` — steps back through history without naming a destination. It can also go to a named page, but only with its own `navigateToSpecificPage` toggle on.
  - `setURLParameters` — rewrites the CURRENT page's query string without leaving the page. Reach for it when only the inputs change.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
`pageId` is the only key that must be there.

**Get the id from `get_app_overview`.** It is not the page's name and not its
path — both of those change, and the id does not. Standard pages such as login
count as destinations too, even though they will not show up in an ordinary list
of the app's own pages.

Then answer two questions about the destination, because they take different
keys and neither one is checked for you:

- does its address contain a `:param`? Fill every one through `pageParams`.
- does it declare inputs it reads on open? Pass those through `pageInputs`.

A tool answers each. `get_page_paths` gives every page its resolved address and
the `:param` names that address carries. `get_context_keys`, asked for
`pageInputs` with the DESTINATION page's id, gives the input names that page
declares. `get_app_overview` gives the id and the name and neither of these, so
it is the first call rather than the only one.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.pageId` → a page id from this app, from the component index `get_app_overview` returns. The nine standard pages are legal destinations too and that index lists none of them; their ids are `login`, `signup`, `public_login`, `update_password`, `mfa_verification`, `ua_governance_forgot_password`, `ua_governance_reset_password`, `ua-settings-user-activity` and `ua_settings_user_activity_matrix` — write the id, never the slug the page is addressed by. Fetch with `get_app_overview`. Wrong value: it navigates ANYWAY. An id that names no page is not a no-op — the app lands on a dead route built from whatever string you wrote.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.history` | enum-closed: push, replace | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so a `{{ }}` expression here is compared as literal text, matches neither value, and the action navigates nowhere at all. `push` adds a history entry, so Back returns here; `replace` swaps the current entry, so Back skips it. Absent behaves as `push`, and here that really is the default rather than a form pre-fill. The match is exact: any other non-empty string matches no branch and the action then resolves as a SUCCESS having navigated nowhere. |
| `payload.overridePageAnimation` | boolean |  |  | The switch for `pageTransitionBehavior`. With it absent or false that key is dropped and the destination page opens with its own transition (its Page Settings default, else a slide from the right), so setting a transition without ALSO setting this changes nothing. It only reaches anything in a MOBILE app — check `appType` with `get_app_overview`; a web app drops the transition whatever this says. |
| `payload.pageId` | text |  | yes | the destination page. Not free text — fetch a legal value with `get_app_overview`. The id, never a path and never the page name. Being wrong here is three different outcomes, not one: leave it out or leave it empty and the action stops before it resolves anything, silently; name a page that does not exist and the app navigates anyway, to a dead route built from the id you wrote; name a real page whose address carries a `:param` that `pageParams` does not fill and the whole action does nothing — while building the maker sees an error, but the published app is silent. The address is also mode-scoped, so testing this in the builder lands you on the builder's copy of the page rather than the deployed one. |
| `payload.pageInputs` | object |  |  | The values the destination page opens with, keyed by the input names THAT page declares. Read those names with `get_context_keys` — ask it for `pageInputs` with the id of the page you are navigating TO, not the one you are on. They travel on the address as a query string, so a value that is an object or a list arrives as JSON text rather than as structured data, and a null or undefined value is dropped rather than sent empty. A key the destination does not declare is carried and never read, so a page opening with a blank field is usually a name that does not match rather than a value that did not arrive. |
| `payload.pageParams` | list |  |  | Fills the `:param` segments of the destination page's ADDRESS — a record id, a slug. Not the same as `pageInputs`, which are values the page reads once it is open. Every `:param` must get a value: one left unresolved stops the navigation outright rather than sending the user to a half-built address. `get_page_paths` gives the destination page its resolved address and the params that address carries, so read which ones exist before writing this rather than inferring them from the page name. |
| `payload.pageTransitionBehavior` | enum-closed: default, none, slide_from_right, fade, fade_from_bottom, modal, adaptive_sheet, full_screen_modal, overlay |  |  | How the page change is animated, on MOBILE only. Read only while `overridePageAnimation` is true. Leaving it out while that switch is on is not an error — the page opens with its own transition. On the phone: `default` is the platform's own push; `none` switches with no animation; `slide_from_right`, `fade` and `fade_from_bottom` are pushes with that animation; `adaptive_sheet` opens the page as a sheet over the current one — the native page-sheet card on iOS, and on Android a bottom sheet at 90% of the screen height that does not drag taller; `full_screen_modal` covers the whole screen, sliding up from the bottom, and cannot be swiped away on iOS; `overlay` fades in as a modal over the current page but paints its own page background, so it hides what is below. An explicit `default` overrides a page whose own default is a sheet; leave the key out to keep the page's own transition. `modal` does nothing on the phone — nothing maps it, so the page opens with its own transition. For a page meant to open as a sheet and close with a cross, write `adaptive_sheet`. |
| `payload.target` | enum-closed: _self, _blank | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so only a literal `_blank` can ever open a new tab. Only the exact string `_blank` opens the page alongside the current one; `_self`, absent, or a typo all do an ordinary same-tab route change. `_blank` also leaves the current page standing, which is the one case where actions chained after this one run normally. Two things it does not do: inside an embedded or iframed app it navigates in the SAME tab instead of opening a window, and it does not make `history` irrelevant — `history` still picks the branch, and only the `push` branch runs the link through the app's URL processing. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the ordinary case — a same-tab jump to a static page**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1" }
}
```

**a detail page whose address is /order/:id, with a value it reads on open**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "pageParams": [{ "key": "id", "value": "{{ b_table1['selectedRow']['id'] }}" }],
    "pageInputs": { "tab": "summary" }
  }
}
```

**a redirect Back must not return to, such as the step after a login**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "login", "history": "replace" }
}
```

**opening the page alongside the current one, which keeps this page alive**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1", "target": "_blank" }
}
```

**a mobile app overriding the transition — both keys, or neither does anything**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "overridePageAnimation": true,
    "pageTransitionBehavior": "slide_from_right"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The app moves to the other page. The current page is torn down and anything
unsaved on it is gone — unless `target` is `_blank`, which opens the
destination alongside and leaves this page untouched.

The address is built for the mode you are in: a builder route while building, a
preview route in preview, the real route in the deployed app. Trying the action
in the editor lands you on the editor's copy of the destination, not the
deployed one.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**Do the work before the navigate, not after it.** A same-tab navigation ends the
current page, so an action chained after this one may start and never finish.
With `target: "_blank"` the current page stays put and follow-up actions run
normally.

The action reports success on every path it can take — including a page id that
matches nothing and a destination whose `:param` was never filled — so a chain
that carries on is not evidence that the navigation happened.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.history`, `payload.overridePageAnimation`, `payload.pageInputs`, `payload.pageParams`, `payload.pageTransitionBehavior`, `payload.target`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.pageId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check `pageId` is the id you meant rather than a name or a path.

To check the destination end, open the app in preview and confirm the address
bar: a filled `:param` shows the real value in the path, and `pageInputs`
show up as `?key=value`. A path that still shows a `:something` segment is the
case where the action does nothing at all.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Two different mistakes look alike from here, and they behave opposite ways.**
An id that names no page NAVIGATES, to an address built from the id you wrote. A
real page whose address still has a `:param` that `pageParams` did not fill
does NOTHING. So "the app did not move" points at the second one, and "the app
moved and the page is broken" points at the first — the row for each key says
what to do about it.

**`history` and `target` are the only two keys read exactly as stored.**
Everything else here goes through the binding engine. Put an expression at either
and it is compared as literal text, which is why the table marks them
`Binding: no`.

**`pageParams` and `pageInputs` are not interchangeable.** One fills the
destination's ADDRESS, the other is what the page reads once it is open. A page
can need both, and a value in the wrong one is a silent miss either way.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.history` — Binding this to an expression. The value is read raw, so the unresolved text lands in the payload, matches neither `push` nor `replace`, and the navigation is skipped entirely while the chain carries on as though it worked.
- `payload.overridePageAnimation` — Setting `pageTransitionBehavior` on its own and expecting the animation to change. It is only passed on when `overridePageAnimation` is true.
- `payload.pageId` — Assuming a mistyped, stale or deleted `pageId` is a harmless no-op. It is not — the user lands on a broken route, which is why a renamed page shows up as a dead end rather than as nothing happening.
- `payload.pageParams` — Naming a page whose address has `:param` segments and leaving `pageParams` short. The published app does nothing at all and nothing about the stored payload looks wrong — only the builder and preview show the maker an error.
- `payload.pageTransitionBehavior` — Writing `modal` to open a page as a modal on the phone. Nothing maps that value, so the page opens with its own default or an ordinary slide; use `adaptive_sheet` (a sheet) or `full_screen_modal` (a full-screen modal).
- `payload.target` — Writing `openInNewTab: true`. That is the name the builder puts on its own toggle, not a stored key — nothing reads it here. The stored key is `target`, and the value is `_blank`.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which keys the destination page decides.** Two of these keys are drilldowns off whichever `pageId` you picked, so
resolve them AFTER the id and against THAT page rather than the one you are on.

`pageParams` keys are exactly the `:param` segment names in the destination's
address — `id` for a page addressed `/order/:id`; `get_page_paths` returns
every page's address and the params it carries. `pageInputs` keys are the input
names that page declares; `get_context_keys` returns them when you ask for
`pageInputs` with the destination's id.

Neither is checked when you write the payload and neither is reported at runtime.
A wrong `pageInputs` key is carried along and ignored; a missing `pageParams`
key stops the navigation outright.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/navigate.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/pages/mobile-navigation-patterns.md`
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
=== concepts/add-on-slots ===
---
title: 'Add-on slots — slots a config value calls into existence, and the tooltip add-on that uses them'
type: reference
surface: concept
---

# Add-on slots — slots a config value calls into existence, and the tooltip add-on that uses them

Most slots are declared by a block's schema and offered in its slot menu
(`concepts/slots.md`). An **add-on slot** is different: no schema declares it,
and a CONFIG VALUE on the block calls it into existence. Set the value one way
and the slot exists; set it back and the slot is gone.

The tooltip add-on is the case that exists.

## The driving value

`component.content.addOns.tooltip.type` is either `'text'` or `'slot'`.

- **`'text'`** — the tooltip is the plain string at
  `content.addOns.tooltip.content`.
- **`'slot'`** — the tooltip is a real block subtree, reached through a slot on
  the block.

A stored tooltip with no `type` key at all is read as a plain text tooltip.
A Button can also
carry a tooltip at `content.addOns.buttonTooltip`.

## The remaining tooltip keys

All siblings of `type` under `content.addOns.tooltip`.
Grammar labels come from
`concepts/config-key-grammar.md`; `type` itself is `enum-closed`.

| Key                     | Grammar       | Values                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `content`               | `text`        | The tooltip string, used in `'text'` mode. Rendered as MARKDOWN. An empty `content` renders no tooltip at all.                                                                                                                                                                                   |
| `placementBehavior`     | `enum-closed` | `'auto'` or `'manual'`.                                                                                                                                                                                                                                                                          |
| `placementPosition`     | `enum-closed` | `top` · `top-start` · `top-end` · `bottom` · `bottom-start` · `bottom-end` · `left` · `left-start` · `left-end` · `right` · `right-start` · `right-end`. Read ONLY while `placementBehavior` is `'manual'`; under `'auto'` the position is computed and a stored `placementPosition` is ignored. |
| `appearance.offset`     | `number`      | Gap in px between the block and the tooltip popup. Read only in `'slot'` mode.                                                                                                                                                                                                                   |
| `appearance.visibility` | `object`      | A condition object gating the TOOLTIP, not the block. TRUE → tooltip SHOWS. Operators in `ai-editing/condition-objects.md`.                                                                                                                                                                      |

Switching the add-on on seeds
`{ type: 'text', content: '', placementBehavior: 'auto',
appearance: { visibility: { value: true } } }`.

The builder exposes `placementBehavior`, `placementPosition` and
`appearance.offset` only on the `'slot'` branch — all three sit behind
`if: { type: { const: 'slot' } }`. The
RUNTIME is wider: it passes the resolved placement to the text tooltip as
well. So a manual placement on a text
tooltip takes effect, while the property panel offers no control for it
and a maker editing that block sees nothing to change.

The add-on schema also emits `slotInfo` on the `'slot'` branch. It is
inspector scaffolding — a `TooltipSlotInfoField` that reads the slot's
occupant and offers a reset — and is NEVER stored, so do not emit it.

The stored `component.slots` entry itself — `blockId`, `wrappedInLayout`,
`targetId` — is in `concepts/slots.md`.

## The slot key

The block-level tooltip slot is keyed `tooltip` (`TOOLTIP_SLOT_ID`).

A ButtonGroup carries one tooltip per option instead, each at
`content.options.data[i].addOns.tooltip`, with its slot keyed
`<__id>_tooltip`. The prefix is
the option's `__id`, its stable identity, not the editable `id` a maker can
rename. An option that predates identity backfill has no `__id` and falls back
to `id`.

Both keys live in the ordinary block-level `component.slots` map, in the
ordinary stored shape — `concepts/slots.md` covers that map and how a slot is
filled.

## Blocks that carry a tooltip add-on

Block-level, at `content.addOns.tooltip`: **Button**, **Typography**,
**IconButton**, **Icon**, **Card**
— each passes `content.addOns?.tooltip?.type` and `TOOLTIP_SLOT_ID` to
`useTooltipSlotSync`.

Per option, at `content.options.data[i].addOns.tooltip`: **ButtonGroup**.

`get_slot_options` reports an add-on slot alongside the schema-declared ones for
any block, flagged `autoManaged: true` with a `drivenBy` naming the exact config
path that governs it.

## The subtree the slot is born with

Switching a tooltip to `'slot'` mints a Stack holding two Typography children:

```
Stack direction 'column', alignItems 'flex-start', justifyContent 'flex-start'
        styles: padding p-md · gap gap-xs · backgroundColor 'bg-solid-secondary' · borderRadius 8px
  Typography "Custom tooltip" text-sm · semi-bold · text-white
  Typography "Add blocks to customize accordingly" text-xs · regular · text-gray-mild
```

The two strings come from the English interfaces bundle.
The Stack's display name is `tooltip`.

## The value and the subtree move together

The two are kept in step in both directions:

- Setting `type` to `'slot'` creates the subtree.
- Setting `type` back to `'text'` deletes the subtree.
- Deleting the subtree resets `type` to `'text'`.

So the VALUE is the control surface. Write
`content.addOns.tooltip.type`, then read the slot back with `get_slot_options`
to learn the key and what now occupies it. Build inside the subtree the same way
as any other slot's content.

A tooltip left in `'slot'` mode with no block in its slot renders nothing at
all, which is why the two are bound together rather than tracked separately.

## See also

- `concepts/slots.md` — the `component.slots` map, the fill grammar, and the
  schema-declared menu these slots sit beside.
- `ai-editing/condition-objects.md` — the operator tree
  `appearance.visibility` stores.

