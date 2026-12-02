
---
title: "Data-source run behavior — when and how a source fetches"
type: reference
surface: concept
---

# Data-source run behavior — when and how a source fetches

A data source does NOT hold data until it RUNS. Before you bind to a
source or chain steps after triggering it, know what makes it run and
whether its data exists yet. Two independent settings decide this, both
under `properties.advancedOptions`.

## Axis 1 — `runBehaviour`: the decider

`properties.advancedOptions.runBehaviour` is the single key that says
whether a source runs on its own or only when told to.

| Value | Meaning | Runs on its own? |
|---|---|---|
| `"automatic"` | Reactive source | Yes — see "when automatic runs" below |
| `"manual"` | Trigger-only source | No — only via `controlDataSource` / `{{ ds.trigger() }}` |
| *(key absent)* | — | Treated like automatic for running|

Enum values are exactly `manual` / `automatic` — lowercase.

## Axis 2 — `timing.runQueryOnPageLoad`: run at page load?

`properties.advancedOptions.timing.runQueryOnPageLoad` (boolean,
default `false`) decides whether the source is fired when the page first
loads.

This axis is SEPARATE from `runBehaviour`. Their combination is the
whole story:

- automatic + `runQueryOnPageLoad:true` → runs at page load, and again
  on every reactive trigger below.
- automatic + `runQueryOnPageLoad:false` → does NOT run just from page
  load; runs when a rendered block references it, or on input change.
- manual + `runQueryOnPageLoad:false` → runs ONLY on explicit trigger.
- manual + `runQueryOnPageLoad:true` → runs ONCE at page load (it is
  seeded as an initial manual trigger), then only on explicit trigger.
  It still never reacts to input changes.

## When an AUTOMATIC source runs (the key absent counts as automatic)

Any of these fires it:

1. **Page load** — only if `runQueryOnPageLoad:true`.
2. **A consumer renders** — when a block OR a page function that
   references the source (through its `dataSourceIds`) mounts, the
   source is staged and run, even with `runQueryOnPageLoad:false`. A
   page function's own data-source reads subscribe it the same way a
   rendered block does — it does not need to be bound by any block on
   the screen. This is why most automatic sources fetch without any
   page-load flag: something reading them, a block or a function, does.
3. **Its inputs change** — see reactive re-run below.
4. **Window refocus** — a source that has already loaded refetches when
   the user returns to the tab, unless turned off (see `refetchOnWindowFocus`).
5. **On a timer** — if `runQueryPeriodically` is on (see polling).
6. **A `controlDataSource` trigger** — for an already-loaded automatic
   source this is a cache invalidation + refetch, not a fresh call. Full
   branch table lives in `actions/control-data-source.md`; do not
   restate it.

## When a MANUAL source runs — and the trap

A manual source runs ONLY when triggered: a `controlDataSource` action
with `method:"trigger"`, or the script method `{{ myDs.trigger() }}`.
 See
`actions/control-data-source.md` for the trigger payload.

The trap: a manual source referenced by a block returns NOTHING until
triggered. Binding a block to a manual source and expecting data to
appear on load is a silent empty render. If the user wants data on the
screen without a button press, the source must be automatic (or manual
with `runQueryOnPageLoad:true`) — confirm which, don't assume.

## Reactive re-run on input change

Only automatic sources, and sources with the key absent, form the reactive dependency graph;
manual sources are excluded. So when
an automatic source's resolved inputs change — because a value it binds
to (another source's data, a block value, `pageInputs`) changed — it
re-runs by itself. A manual source with the same binding does NOT
re-run; its old result stays until the next explicit trigger. The
`dpOn` / `dataSourceIds` wiring that drives this is bookkept
automatically — see `concepts/dependency-bookkeeping.md`.

## The run-behavior keys (all under `advancedOptions`)

| Key | Type | Effect |
|---|---|---|
| `runBehaviour` | `"automatic"` / `"manual"` | The decider above. Absent behaves like automatic. |
| `timing.runQueryOnPageLoad` | boolean (def false) | Run at page load. |
| `timing.runQueryPeriodically` | boolean (def false) | Poll on an interval. |
| `timing.runQueryPeriodInterval` | number (ms) | Poll period; used only when `runQueryPeriodically` is true and > 0. |
| `refetchOnWindowFocus` | boolean (def true) | Refetch an already-loaded source when the tab regains focus. |
| `queryDisabled` | condition object | When it evaluates truthy the source does NOT fire (run gate). |
| `queryDisabledMessage` | string | Snackbar shown while `queryDisabled` blocks the run. |
| `retryEnabled` | boolean | Turn retry-on-failure on/off explicitly. |
| `retryCount` / `retryDelay` / `retryBackoffFactor` | number | Custom retry shape (only when `retryEnabled:true`). |
| `useDirectApi` | boolean (def false) | Call the source straight from the client. |

`queryEnabled` also exists but is internal-only (entity data sources
forward a block's visibility condition through it) — do not write it by
hand.

## Caching, refetch, polling, retry (how the keys land)

Under the hood a run is a react-query fetch; these keys become its query
options:

- **Caching / refetch:** a result is cached. Re-triggering an
  already-loaded automatic source invalidates the cache and refetches
  (detail in `actions/control-data-source.md`). When an automatic
  source's inputs change back to values it fetched a few seconds ago,
  the cached result is shown with no call — and `onSuccess` still fires
  for it, so `onSuccess` means "a result for these inputs is shown".
- **Window focus:** `refetchOnWindowFocus` defaults true on web; only an
  explicit `false` disables it. (Native mobile defaults it OFF and
  refetches only sources that opt in with `true`.)
- **Polling:** `runQueryPeriodically:true` + `runQueryPeriodInterval>0`
  → refetch every N ms, even when the tab is inactive.
- **Retry:** if `retryEnabled` is unset, the default depends on type —
  automatic sources retry once (delay ~1500 ms, backoff ×2, capped 30 s);
  others do not retry. `retryEnabled:false` → no retry; `retryEnabled:true`
  → your `retryCount`/`retryDelay`/`retryBackoffFactor`.

## The run gate — `queryDisabled`

`queryDisabled` holds a condition object (same shape as visibility /
`runCondition` — see `ai-editing/condition-objects.md`). While it evaluates truthy,
an automatic source is treated as finished WITHOUT fetching, and
`queryDisabledMessage` (if set) shows a snackbar. Use it to hold a fetch
back until inputs are ready (e.g. a filter is chosen) instead of firing
with empty inputs.

## Pagination / infinite loading

Some sources load page-by-page through an infinite-query path instead of
one fetch. This is NOT a free-standing config key — it is decided by the
source's resource and inputs:

- fetch-records with `inputs.numberOfRecordsToFetch: "MULTIPLE"` → infinite.
  `"SINGLE"` → one plain fetch.
- Audit, standard-entities-fetch, analytics-query-reports, and
  call-automation resources → always infinite.

Consequence for binding: an infinite/list source wraps its rows inside
an envelope (`['data']['objects']`, etc.) — bind the inner array, never
the envelope, and confirm the path against the schema. See
`concepts/data-source-output-schema.md`.

## Sequencing — a fetch is async (the part agents get wrong)

Triggering a source does not mean its data is present on the next line.
The reliable "the data arrived" signal is the source's own `onSuccess` /
`onFailure` events — put anything that must react to fetched data THERE,
not in the actions chained after the trigger. See
`concepts/data-source-events.md` and, for the exact resolve timing of each
trigger path, `actions/control-data-source.md`.

Only two paths make chained-after-trigger steps see fresh data: a
**manual** run and an **already-loaded automatic** refetch (both resolve
after the run). An automatic source that has NOT loaded yet resolves at
staging time — before the fetch — so a next step reads stale/empty data.

## Common mistakes

- Binding a block to a **manual** source and expecting data on load — it
  stays empty until triggered. Make it automatic, or trigger it.
- Assuming a just-triggered source's data is ready in the very next
  chained action — only the manual and already-loaded-automatic paths
  guarantee that; otherwise use the source's `onSuccess` event.
- Expecting a **manual** source to re-run when its inputs change — it
  does not; only automatic sources, and sources with the key absent, are reactive.
- Firing an automatic source with empty inputs when it should wait — gate
  it with `queryDisabled` instead.
- Writing `runBehaviour` in the wrong case or a made-up value — the only
  valid values are `manual` and `automatic`.
