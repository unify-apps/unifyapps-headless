
---
title: "Data-source events — running actions when a fetch finishes"
type: reference
surface: concept
---

# Data-source events — running actions when a fetch finishes

## The model

A data source is its own entity (id `e_…`). It has two events:

- `onSuccess` — fires each time the source shows a successful result:
  after every fetch (first load, refetch, polling), and also when
  changed inputs go back to a result still fresh in the cache, which
  shows that result without a call.
- `onFailure` — fires when its run errors. (The platform word is
  "failure", not "error".)

Actions attached to these events are ordinary action nodes (see
ai-editing/action-nodes.md). To edit them, target the DATA SOURCE by its
own `e_…` id with `update_event_actions` — same tool as block events,
different target type.

## The classic pattern (and the classic mistake)

Request: *"click the button → call the data source → then show a success
snackbar and go to a URL."*

- CORRECT: button `onClick` gets `showNotification` (info) +
  `controlDataSource` (trigger). The success snackbar and `navigate` go
  on the DATA SOURCE's `onSuccess` event.
- WRONG: putting all four actions on `onClick` in a row. The later
  actions would not wait for the fetch result and would run even if the
  fetch fails.
- ALSO WRONG for this case: hanging them as `onSuccessActions` of the
  trigger action — for TWO code-verified reasons. (1) Timing: only the
  automatic-loaded and manual paths resolve after the fetch completes;
  the automatic-not-yet-loaded path resolves at STAGING time, before
  any data exists. (2) Meaning:
  the trigger's promise resolves on success AND on failure alike — its
  `onSuccessActions` fire even when the fetch ERRORED.
  The data source's own
  success/failure events are the only true completion signal.

## How it is stored (tool hides this — do not write it by hand)

Real apps store these events under `properties.callbacks` of the data
source entity, in two formats:

- Arrays: `callbacks.successEvents` / `callbacks.failureEvents`, each
  entry `{ "action": {…}, "id": "evt_…", "eventType": "onSuccess" }`.
- Id-keyed objects: `callbacks.onSuccess` / `callbacks.onFailure` with
  the same entry shape inside.

`update_event_actions` with `event: "onSuccess"` on a data-source target
handles both. Never write `callbacks` paths directly.

## Reading a data source's result in bindings

- `{{ e_<dsId>['data']…' }}` — the fetched data.
- `{{ e_<dsId>['rawData']… }}` — raw response variant.
- `{{ e_<dsId>['error']['message'] }}` — the error message (useful in
  onFailure actions).
- `{{ e_<dsId>['isLoading'] }}` — loading flag. (from the product docs)
- `{{ e_<dsId>['executionInstanceId'] }}` — the id of the run behind the
  result (the builder's "Run Id" pill). A callable-automation source
  fills it from the response on success and from the error payload on
  failure, so an onFailure handler reads the FAILED run's own id, not the
  previous good run's. Storage "Fetch records" and streaming sources
  leave it empty.

## Run behavior

`properties.advancedOptions.runBehaviour` holds `"manual"` (run only when
triggered) vs automatic modes.
A manual data source runs ONLY via a `controlDataSource` trigger action.
