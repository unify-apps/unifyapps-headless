
---
title: "Dependency bookkeeping — dP, cP, dpOn, dataSourceIds"
type: reference
surface: concept
---

# Dependency bookkeeping — dP, cP, dpOn, dataSourceIds

Every no-code entity carries a small LEDGER of what it depends on.
The platform derives these fields automatically when the builder
saves; they are "computed/generated values rather than source data".
In these tools the
WRITE TOOLS derive them for you.

**Rule #1 for the agent: NEVER write dP, cP, dpOn or dataSourceIds
yourself.** Tools compute them on every write. Hand-written values
drift from the real ones and break the platform's dependency graph
(which decides what to re-evaluate when data changes).

**Rule #2: READ them freely — they answer "what does this thing
depend on".** `dpOn` on a block or data source is the fastest way to
see its wiring without parsing every prop.

## The four fields

| Field | Platform name | Shape | Meaning |
|---|---|---|---|
| `dP` | DynamicPaths | `[{p: "content.data"}]` | paths (within this entity) whose value contains a `{{ … }}` binding expression|
| `cP` | ConditionalPaths | `[{p: "visibility.conditions"}]` | paths whose value IS a condition object `{type:'filter'\|'boolean', payload}` — see ai-editing/condition-objects.md|
| `dpOn` | DependsOn | `[{id, p: ["<expr>", …]}]` | WHICH other entity each expression reads, grouped by entity id; `p` holds the expression text without braces. `p: ["*"]` means "depends on the entire entity"|
| `dataSourceIds` | — | `["e_…"]` | the dpOn ids that are DATA SOURCES (used for prefetch/suspense)|

A conditionally-visible block carries BOTH pointers at different
depths of the same prop:

```json
"cP": [{ "p": "visibility.conditions" }],
"dP": [{ "p": "visibility.conditions.payload.filters[0].property" }],
"dpOn": [{ "id": "e_…", "p": ["e_…['rawData']['properties']['chart']"] }]
```

## Derivation rules (what the platform's walk does)

1. Walk the entity's config (for a block: `component` + `visibility`;
   for a data source: everything under `properties`).
2. String containing `{{ … }}` → its path joins `dP`; the expression
   (braces stripped, trimmed) joins `dpOn` under the entity id it
   reads (first identifier: `e_…`, `b_…`, `var_…`, or pseudo-entities
   like `pageInputs`).
3. Value shaped `{type:'filter', payload:<object>}` or
   `{type:'boolean', payload:<boolean>}` → its path joins `cP`
   (the walk continues INSIDE it, so its inner expressions still
   join dP/dpOn). Common cP homes: `visibility.conditions`,
   `appearance.disabled`, `appearance.loading`,
   `…conditionalValueFilters[N].conditions`.
4. **EVENTS ARE EXCLUDED.** Bindings inside `events` never enter
   dP/dpOn — events run on demand, they aren't reactive dependencies.
5. **Self-references are excluded** from dpOn ("we don't want to
   depend on ourselves").
6. Paths are deduplicated; the `component.` prefix is stripped
   (`content.data`, not `component.content.data`); top-level
   `visibility` keeps its prefix.
7. `dataSourceIds` = the dpOn ids that are actual data sources — NOT
   simply every `e_` id: an `e_` id can be a page or file entity.
   Blocks without bindings store `dpOn: []`
   and `dataSourceIds: []` and OMIT dP/cP entirely.

## Which entities carry which fields

| Entity | Where | Fields |
|---|---|---|
| Block | top level | dP, cP, dpOn, dataSourceIds|
| Data source | inside `properties` | dP, dpOn (paths relative to properties, e.g. `inputs.…`; dpOn ids include `pageInputs`)|
| Page / variables / functions | per their type defs | dpOn, cP, dP|

## In these tools

Every write verb recomputes the ledger for you using the builder's OWN
imported dependency builders (blockDependencyBuilder and friends) —
pass your props and bindings, the dpOn/dP/dataSourceIds bookkeeping
appears, exactly as the builder UI would write it. Wiring events adds
lookup dependencies at the page level automatically when bindings
reference lookups. You never write dpOn/dP/dataSourceIds by hand, and
`get_dependency_graph` reads this same ledger back as "who uses X /
what breaks if X changes".