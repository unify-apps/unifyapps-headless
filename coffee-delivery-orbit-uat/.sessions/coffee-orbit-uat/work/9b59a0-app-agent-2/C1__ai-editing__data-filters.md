
---
title: 'Data filters — the stored condition a filter applies, and what a bound filter value looks like'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/dataFilters.ts
---

# Data filters

Stored by: `Filters`, `Table`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**One object shape, used as both the branch and the leaf.** A condition is either a
GROUP — no `field`, an `op` of `AND` or `OR`, and `values` holding more
conditions — or a LEAF, which has a `field`, a comparison `op`, and `values`
holding exactly one element. Nothing marks which is which except whether `field`
is there, and groups nest as deep as you like.

```json
{
  "op": "AND",
  "values": [
    { "field": "status", "op": "IN", "values": [["OPEN", "PENDING"]] },
    { "op": "OR", "values": [
      { "field": "priority", "op": "EQUAL", "values": ["HIGH"] },
      { "field": "assignee", "op": "MISSING", "values": [] }
    ]}
  ]
}
```

**Wrap even one condition in a group, and wrapping is not optional.** A filter
control puts one more `AND` around whatever you hand it as an initial value, and
that wrap does NOT rescue a bare leaf: a leaf ends up as a direct entry of the
top group, which is the position an applied field chip occupies. The data really
is filtered, and the person then opens the condition builder to find it empty and
no way to remove the condition. Write

```json
{ "op": "AND", "values": [ { "field": "status", "op": "EQUAL", "values": ["OPEN"] } ] }
```

even for one condition, so that after the control's own wrap the builder finds a
group where it expects one.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/dataFilters.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `field` | text |  |  | The field id to test, and the key that decides which kind of entry this is. Present makes it a LEAF; absent makes it a GROUP whose `values` hold more conditions. Write the field id — the field's own name, underscore-joined for a nested field — not its dotted data path. |
| `metadata` | object |  |  | Backend-supplied bookkeeping. Carry it forward if it is there; never write one. |
| `op` | enum-closed: AND, OR, EQUAL, NOT_EQUAL, IN, NOT_IN, LT, LTE, GT, GTE, BETWEEN, EXISTS, MISSING, CONTAINS, NOT_CONTAINS, ICONTAINS, NOT_ICONTAINS, STARTS_WITH, NOT_STARTS_WITH, ENDS_WITH, NOT_ENDS_WITH, REGEX, NOT_REGEX |  |  | On a group, `AND` or `OR`. On a leaf, the comparison: `EQUAL`, `NOT_EQUAL`, `IN`, `NOT_IN`, `LT`, `LTE`, `GT`, `GTE`, `BETWEEN`, `EXISTS`, `MISSING`, `CONTAINS`, `NOT_CONTAINS`, `ICONTAINS`, `NOT_ICONTAINS`, `STARTS_WITH`, `NOT_STARTS_WITH`, `ENDS_WITH`, `NOT_ENDS_WITH`, `REGEX`, `NOT_REGEX`. The `I` prefix means case-insensitive. Which of them a given field accepts depends on that field's type. |
| `options` | object |  |  | Per-field query options the field catalogue supplies with the field. Carried through as stored; there is nothing here to author by hand, so copy it forward if a condition you are editing already has one and leave it out otherwise. |
| `values` | list |  |  | Always an array, and what it holds depends on the entry. On a GROUP it is the child conditions. On a LEAF it is the value, as a ONE-element array: `{ "field": "status", "op": "EQUAL", "values": ["OPEN"] }`. `EXISTS` and `MISSING` take an empty array. A list operator inside the page keeps that rule, so the list is the single element and looks doubly nested — `{ "op": "IN", "values": [["OPEN", "PENDING"]] }`. Two places take the list FLAT instead, `{ "op": "IN", "values": ["OPEN", "PENDING"] }`: what a field chip publishes, and any tree a Storage fetch sends to the server at `resolvedFilter.filter`, where the doubly nested form returns zero rows with no error. |
<!-- /gen -->

## Reading one back

<!-- gen:authored-reading-one-back source=knowledge.prose.ts -->
A published filter is ONE tree, however many controls contributed to it. Here is
a bar where someone used the condition builder to ask for open tickets created
this quarter, and also clicked a **Priority** field chip:

```json
{
  "op": "AND",
  "values": [
    { "op": "AND", "values": [
      { "field": "status", "op": "IN", "values": [["OPEN"]] },
      { "field": "created_at", "op": "GTE", "values": ["2026-07-01T00:00:00Z"] }
    ]},
    { "field": "priority", "op": "IN", "values": ["HIGH", "URGENT"] }
  ]
}
```

**Telling the two apart is structural.** Inside the top group, the entry with NO
`field` is the condition builder's own group; every entry that HAS a `field` is
one applied field chip. That is the whole rule, and it is why a chip's value is
not readable as a key of its own — to get one chip's value you walk the top
group's entries and match on `field`.

A bar where nobody has touched the condition builder still looks like this,
minus the nested group. A bar where nothing at all is applied publishes no value:
the whole state is undefined, not an empty group.

**A published tree filters nothing until a data source carries it.** A Storage
record fetch takes it at `inputs.triggerInputCondition`, inside a wrapper, as
`resolvedFilter.filter`. The wrapper, and the two other ways to filter a list of
Storage records, are on `concepts/data-sources.md`.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**This is not the show/hide condition object.** That one is the vocabulary behind
block visibility, `disabled` conditions and a data source's run condition, and
it is described in `ai-editing/condition-objects.md`. It uses the SAME operator
names and different keys, so config copied from one to the other looks right and
matches nothing:

| | show/hide condition | this |
|---|---|---|
| group | `{ "operator": "AND", "filters": [ … ] }` | `{ "op": "AND", "values": [ … ] }` |
| leaf | `{ "property": …, "filter": { "operator": …, "value": … } }` | `{ "field": …, "op": …, "values": [ … ] }` |
| leaf value | a scalar, inside `filter` | always an ARRAY, one element |

One place deliberately takes the OTHER grammar: a quick filter's data value is
authored as a show/hide condition and converted on use. That is the exception,
and its own row says so.

**Where an `IN` list is nested and where it is flat.** Inside the page, a leaf's
value is a one-element array even when the value is a list: the conversion wraps
once, so `IN` over two options stores `"values": [["OPEN", "PENDING"]]` and
the page's own evaluator reads the first element as the list. A field chip
publishes the list flat, `"values": ["OPEN", "PENDING"]`, and so does the
server: a tree a Storage fetch sends at `resolvedFilter.filter` needs the flat
list, and the doubly nested form there returns zero rows with no error.

**A group with no `field` and a leaf with one are told apart structurally, and a
consumer relies on it.** A filter bar keeps the condition-builder's own group and
the per-field chips in ONE top-level group, and tells them apart by whether an
entry has a `field`. So writing your whole condition as a flat list of leaves at
the top level makes every one of them read as a field chip; writing it as a
nested group makes it read as the condition builder's. A value bound into a data
control's mapped initial value has to be the nested form, or nothing is applied.

**Field ids are not schema paths.** The `field` is the field's id from the data
source's field catalogue, which is underscore-joined for a nested field
(`properties_owner`) where the output schema's path is dotted
(`properties.owner`). An id that names no field is not refused; the condition
simply matches nothing.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `field` — Calling it `property`. That is the show/hide condition vocabulary; here it is `field`, and a `property` key is read by nothing.
- `op` — Calling it `operator`, or nesting it as `filter.operator`. Both belong to the show/hide condition vocabulary.
- `values` — Writing a leaf's value as a bare scalar instead of a one-element array. In a tree a Storage fetch sends to the server, nesting an `IN` list one level deeper (`[["X"]]`). Neither is refused and neither matches anything.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `blocks/filters.md`
- `blocks/filters/common.md`
- `concepts/data-source-output-schema.md`
- `concepts/data-sources.md`
<!-- /gen -->
