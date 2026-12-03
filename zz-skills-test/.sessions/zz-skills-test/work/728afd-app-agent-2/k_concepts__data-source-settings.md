
---
title: "Data-source settings — where caching, the transformer and the resource identity are stored"
type: reference
surface: concept
---

# Data-source settings — where caching, the transformer and the resource identity are stored

A data source's settings are edited in the builder's Advanced panel, and that
panel has its own field shape. Storage has a different one. The panel's own
transformer is the map between them.
This sheet is the stored side, which is what a written config must match.

Settings land in two homes under `properties`:

- **`properties.advancedOptions`** — run behaviour, timing, retry, trigger
  conditions, permissions.
- **`properties.options`** — caching and the output transformer.

## Caching lives under `options`, not `advancedOptions`

`properties.options.cacheConfig`:

| Key | Type | What it holds |
|---|---|---|
| `enabled` | boolean | Whether the result is cached. |
| `timeToLive` | **string** | The lifetime. The panel holds a number and stores `.toString()`. |
| `cacheKey` | string | The key a cached result is stored under. |
| `filter` | condition payload | The `payload` of a `{ type: 'filter', payload }` condition object, unwrapped. See `ai-editing/condition-objects.md`. |
| `usagePolicy` | string | `'ALWAYS'`, written whenever `enabled` is true. |
| `useInMemoryCache` | boolean | Also on the type. |

`usagePolicy` is not an independent choice. Caching on means
`usagePolicy: 'ALWAYS'`; caching off means the key is not written at all.

This `cacheConfig` is the stored cache policy for a run. The in-memory
refetch behaviour of an already-loaded source is a separate thing, covered in
`concepts/data-sources/run-behavior-and-triggering.md`.

### Clearing stored results is an action, never a stored key

A cached source keeps answering from its stored result until `timeToLive`
runs out, so after the rows behind it change — or after a fix — the page
still shows the old ones. Clearing it is what the Advanced panel's
**Clear all cache** button does: a call that writes nothing into the source.

`update_data_sources` clears it with `set.clearCache: true` on that source's
own entry, which posts `{ workflowId: <dataSourceId>, nodeId: <dataSourceId>,
clearAll: true }` to `/api/workflow-execution-cache/evict-node-cache` — the
same call the button makes. It takes EDIT on the source, and the next run
fetches fresh rows.

`evictCache` is **not** a `cacheConfig` key: the uac compiler refuses it
(diagnostic 2353), and the platform stores no such field — writing it into
`properties` stores nothing and clears nothing.

`run_data_source` is not a way round this. It runs the source's node directly
and sends no options at all, so it never reads the cache and always answers
fresh rows — which says nothing about what a page will show while the cached
result is still stored.

## Panel names and stored names

Most settings keep their name across the two shapes. These are the ones that
change:

| Advanced panel field | Stored at |
|---|---|
| `timing.runQueryPeriodicallyEnabled` | `advancedOptions.timing.runQueryPeriodically` |
| `timing.runQueryOnPageLoad` | `advancedOptions.timing.runQueryOnPageLoad` |
| `timing.refetchOnWindowFocus` | `advancedOptions.refetchOnWindowFocus` (not under `timing`) |
| `retry.enabled` · `retry.count` · `retry.delay` · `retry.backoffFactor` | `advancedOptions.retryEnabled` · `retryCount` · `retryDelay` · `retryBackoffFactor`, flat |
| `triggerConditions.queryDisabled` · `queryDisabledMessage` · `useDirectApi` | `advancedOptions.queryDisabled` · `queryDisabledMessage` · `useDirectApi`, flat |
| `caching.*` | `options.cacheConfig.*` |
| `permissions` · `runBehaviour` | `advancedOptions.permissions` · `advancedOptions.runBehaviour` |

The retry keys are written only while `retry.enabled` is true, and
`runQueryPeriodInterval` only while periodic running is on.
Every key whose value is undefined is left out
rather than written as `undefined`.

What each `advancedOptions` key DOES, with its defaults and its runtime effect,
is `concepts/data-sources/run-behavior-and-triggering.md`.

## The transformer

A data source can post-process its result with JavaScript. That code lives at
`properties.options.transformerConfig`, and the whole object is built from the
code by one helper:

```json
{
  "enabled": true,
  "includeOriginalOutput": true,
  "inputs": { "code": "<the JavaScript>", "compile_static": false },
  "context": { "type": "APPLICATION", "appName": "<CodeByUA>", "resourceName": "<CodeByUAJavaScript>" },
  "fallbackMode": "FAIL",
  "id": "transformer",
  "type": "javascript"
}
```

The code is the only part that varies. It is read back from
`options.transformerConfig.inputs.code`.

The code receives the run result as `data` and returns the transformed value.
Code equal to `INITIAL_TRANSFORMER_CODE` counts as NO transformer,
and that constant
is the pass-through body:

```js
// Query response is available as the `data` variable
return data;
```

## The transformer decides where the output schema comes from

`properties.outputSchema` has two possible sources, and the transformer picks
which one is in play:

- **No transformer** — the result shape is standard for the resource, so the
  platform derives the schema on demand and the entity need not carry one.
- **A transformer** — the result is post-transform and no longer standard, so
  each run saves the transformed schema onto the entity.

A run is what writes it. See `concepts/data-source-output-schema.md` for reading
one and for what its absence means.

## Identity and call parameters

`properties.context` names WHICH backend thing this data source calls:
`{ type, appName, resourceName, resourceVersion, connectionId?, … }`. Every
value is an exact platform identifier copied from the chosen resource.

`properties.inputs` holds the call's own parameters and bindings, and its shape
follows `properties.type`.

Both are covered key by key in `concepts/data-sources.md`.

## The rest of `options`

`NodeOptions` also carries `retryConfig`, `rateLimitConfig`,
`circuitBreakerConfig`, `businessHoursConfig`, `hookConfig`, `logConfig`,
`telemetryConfig`, `bulkheadConfig`, `timeoutConfig`, `stepError`,
`disableLogging` and `enabledForReExecution`.
The Advanced panel
writes `cacheConfig` and `transformerConfig`; a data source's retry settings are
the `advancedOptions.retry*` keys above, not `options.retryConfig`.

## Inputs can be bindings

A source's `properties.inputs` may hold `{{ }}` expressions — a filter reading a
page variable, an id taken from a selected row. Those are resolved against live
page state every time the source runs.
`properties.dP` lists the input paths that carry one.

That state exists only inside a running page. So a bound input has no value to
resolve anywhere else, and the platform answers a shape request for such a
source with an error rather than a schema — `get_data_source_output_schemas`
returns that as `derivedError`. When it appears, the source's shape is knowable
only from inside the builder, and the honest move is to ask rather than assume
a path.

## See also

- `concepts/data-sources.md` — the entity, its `properties.*` map, and the
  create/update/delete verbs.
- `concepts/data-sources/run-behavior-and-triggering.md` — what every `advancedOptions` key
  does at runtime, with defaults.
- `concepts/data-source-output-schema.md` — reading `outputSchema` and what its
  absence means for bindings.
- `ai-editing/condition-objects.md` — the operator tree behind
  `cacheConfig.filter` and `advancedOptions.queryDisabled`.
