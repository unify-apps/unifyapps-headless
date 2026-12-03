
---
title: "Data-source output schema — knowing what a run returns"
type: reference
surface: concept
---

# Data-source output schema — knowing what a run returns

## What it is

A data source MAY carry `properties.outputSchema`: a JSON Schema
describing the shape of the data its run produces.

Fetch it with `get_data_source_output_schemas({ dataSourceIds: [dataSourceId] })`.

## What it is FOR

Before binding anything to a data source's result — a URL to navigate
to, a value to show, a list to repeat over — confirm the exact path in
the output schema. Bind only to paths the schema declares:

```
{{ e_<dataSourceId>['data']…path from the schema… }}
```

(Also available on results: `['error']['message']` in failure handlers,
`['isLoading']` for loading states — see data-source-events.md.)

## Type-check the TOP LEVEL first

The FIRST question about any schema is not "which field" but "what TYPE
is the whole thing" — then match that type against what the consuming
key expects. Binding a single-record OBJECT where an ARRAY is expected
(e.g. into a Repeatable's `data`) renders nothing, silently — no error
appears anywhere.

- Schema top-level `"type": "object"` describing ONE record usually
  means the source FETCHES one record (fetch-records with
  `inputs.numberOfRecordsToFetch: "SINGLE"`). It contains no array at
  all. If a consumer needs a list: CONFIRM with the user first (a data
  source is shared — other pages may rely on its current shape), then on
  approval reconfigure (`update_data_sources`:
  `numberOfRecordsToFetch: "MULTIPLE"`) — never bind and hope, never
  reconfigure silently.
- List-fetching sources wrap the records: the array lives INSIDE the
  envelope — `['data']['objects']` (fetch-records; VERIFIED ×98) or
  `['data']['content']` (VERIFIED preference-mngmnt). Bind the inner
  array, never the envelope object.
- ANY array is not THE array. An array field inside a single record
  (`tags`, attachments…) is data OF one record, not a list of records —
  binding it repeats per tag, not per record. Match the
  array's CONTENTS against what the user asked to repeat; when the only
  arrays are record fields, treat the source as single-record and ASK
  before switching it to "MULTIPLE".
- The same discipline applies to EVERY binding, both directions: the
  path must exist in the schema AND its declared type must match what
  the consuming key expects (array vs object vs string). A
  type-mismatched binding is as broken as an invented path — it just
  fails silently instead of visibly.

## Why a source has one (the transformer decides)

Whether the entity carries `outputSchema` at all follows one fact:

- **No transformer configured** — the result shape is standard for the
  resource, so the platform derives the schema on demand and the entity
  need not store one.
- **A transformer configured** — the result is post-transform and no
  longer standard, so every run saves the transformed schema onto the
  entity.

Either way a RUN is what produces it; it is never hand-written. The
transformer itself lives at `properties.options.transformerConfig` —
see concepts/data-source-settings.md.

## What its ABSENCE means (the important part)

Most data sources have NO output schema (82 of 102 real ones don't).
No schema = you CANNOT confirm any result path. The rules:

- Never invent a result field ("the response probably has a url…" —
  no). A wrong path renders empty, silently.
- Say plainly: "I can't confirm what <name> returns — there's no output
  schema." Then either ask the user for the exact value/path (fold it
  into your ONE bundled clarification) or use a value the user already
  gave you.
- A schema that exists but lacks the field you need means the same
  thing: that field is not confirmable — ask.

## A shape can come back incomplete, with nothing saying so

The platform works out a source's shape FROM its inputs, resolving them against
live page state first.
An input that is a binding has no value outside a running page, and the answer
that comes back is a schema with whatever depended on that input left out, no
error attached.

`get_data_source_output_schemas` reports this as `partialShape`, naming the bound
inputs. When it is present, the fields listed are real and the absence of a
field proves nothing. A path from such a source is confirmed with the user, not
concluded from the schema. For a source that only reads, `run_data_source`
confirms it against real rows: give each bound input a plain value in its
`inputs` and read what comes back.

The endpoint's own `dynamic` flag comes back as `derivedIsDynamic`. It means the
shape was computed from the inputs rather than being fixed, which is not the
same as incomplete: a fully resolved multi-record fetch is dynamic and complete.

## Only APPLICATION sources have an editor

A data source stores one of three types, and the builder's data-source panel
implements one of them. `API_ENDPOINT` and `QUERY_BY_UA` route to a component
that renders "Not implemented".
So `APPLICATION` is the type a source is created with; the other two describe
records that exist but cannot be opened or configured.

## Nuances

- The schema describes the RAW run result. What bindings see is the
  result under the data-source id (`e_…['data']`, `['rawData']`) —
  match the schema's structure under those roots.
- Schema presence says nothing about WHEN data exists — a manual data
  source still returns nothing until triggered (runBehaviour, see
  data-source-events.md).
