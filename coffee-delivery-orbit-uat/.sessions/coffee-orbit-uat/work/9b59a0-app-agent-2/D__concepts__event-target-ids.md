
---
title: "targetId - which handler runs when a block event fires"
type: reference
surface: concept
---

# targetId - which handler runs when a block event fires

A block's `events` array is a flat list, but the runtime does not read it flat. It
files every handler into a two-level index keyed first by `targetId`, then by
`eventType`. `targetId` is the optional field on `Event` that says WHICH PART of
the block a handler belongs to. A Table has one `events` array but many clickable
parts (columns, row actions, bulk actions, the save button), and `targetId` is how
one array serves all of them.

Get it wrong and nothing complains. The handler saves, shows up in the config,
reads correctly to a human, and never runs. That is the whole reason this sheet
exists.

## The index

One object, two levels, built at registration time:

```
events = {
  '<targetId>': {
    '<eventType>': [...Event ]
  }
}
```

Registration and emit both funnel an absent `targetId` through one reserved bucket
name, `BASE_BLOCK`.

- Registering. `const targetId = event.targetId || BLOCK_TARGET_ID`,
then `this.events[targetId][eventType].push(event)`.
Every handler in `block.events` is registered,
  in order, with no pre-filtering.
- Emitting. `const targetId = params.targetId || BLOCK_TARGET_ID`.
The block passes whatever it passes, and an absent value lands
  in the same bucket the absent-`targetId` handlers went into.

So `BASE_BLOCK` is the bucket for "the block as a whole". It is a runtime-internal
name. It never appears in stored page JSON, and you never write it.

## A block-level event omits the key entirely

A handler that should fire for the block as a whole has **no `targetId` key at
all**. Not `targetId: null`, not `targetId: ""`, and above all not `targetId:
"<the block's own id>"`.

```json
{ "id": "evt_a1", "eventType": "onClick", "action": { … } }
```

Setting it to the block's own id files the handler under a bucket literally named
after the block id. Nothing emits into that bucket at the root level, because the
block-scoped emitters pass no `targetId` (or pass `undefined`), which normalizes to
`BASE_BLOCK`. The handler is stored, valid-looking, and dead.

## A wrong targetId is dead, not degraded

The lookup is one bare property access with no second attempt.
There is no
retry against `BASE_BLOCK`, no prefix match, no nearest-id fallback. When the
bucket is empty the emit returns immediately:

```ts
if (!events.length) {
  debugNoCodeInteractions(`Event ${eventType} not registered for targetId: ${targetId}`);
  return;
}
```

That log line is the only signal, and it is off by default. `debugNoCodeInteractions`
is the `debug` package's `no-code:interactions` channel, which prints nothing unless
someone sets `localStorage.debug`. In normal use
a typo'd `targetId` produces no error, no warning, and no visible difference from a
handler that was never written.

The platform pins this behavior in its own test, `should not trigger the event if
targetId does not match`. It registers one `onSubmit` handler with
`targetId: 'target1'`, emits `onSubmit` with no `targetId`, and asserts
`expect(mockDoAction).not.toHaveBeenCalled()`.
A child-scoped handler does not answer a block-scoped emit. That is the contract,
not an accident.

## Blocks emit twice, they do not fall back

Because the lookup never falls back, a block that wants both scopes to work fires
the event twice, once per bucket.

Form's `onChange` fires once per changed field with `targetId` set to the field id,
then once more with the key omitted:

```tsx
for (const fieldPath of allFieldPaths) {
  const fieldId = fieldPath.split(ID_SEPARATOR).pop();
  void emitEvent({ eventType: EventTypeEnum.OnChange, actionContext: {…}, targetId: fieldId });
}
void emitEvent({ eventType: EventTypeEnum.OnChange, actionContext: {…} });
```

Table's `onClickCell` does the same, first with the table scope and then with the
clicked column's id.
The table-scope emit passes `targetId: parentTableId`, which is `undefined` on a
root table (so it normalizes to `BASE_BLOCK`) and is the parent column's id when
the table is nested inside another table's column.

Two consequences for the JSON you write:

1. A field-scoped handler and a block-scoped handler on the SAME `eventType` can
   both exist and BOTH run on one user gesture. That is by design, not a duplicate
   to clean up.
2. Never rewrite one form into the other to "fix" a handler that is not firing.
   Dropping the `targetId` off a field handler does not broaden it, it moves it to
   a different bucket and breaks the narrow case. Adding a `targetId` to a
   block-level handler does not narrow it, it kills it.

## Table's dotted composite target is one opaque string

Table registers a target id built by string concatenation,
 `${column.id}.mappedColumnActions`, for a column whose actions come from
mapped data.
The emitter
builds the same string independently in a different file.

The dot means nothing to the matcher. `this.events[targetId]` is a whole-string key
lookup, so `"col_3.mappedColumnActions"` is a single opaque key, not a path into
`col_3`. Treat it as an atom. Do not parse it, do not split on the dot, do not
rebuild it from a column id you found somewhere. The format is a convention two
separate files agreed to spell the same way, which means a hand-built string that
looks right can still miss.

The sibling constants are real values you may see in stored config, and they are
also atoms:

| Constant | Stored value |
|---|---|
| `MAPPED_COLUMN_EVENT_TARGET_ID` | `mappedColumn` |
| `MAPPED_COLUMN_ACTIONS_EVENT_TARGET_ID` | `mappedColumn_mappedColumnAction` |
| `TABLE_SAVE_ACTION_TARGET_ID` | `tableSaveActionAddOn` |

## hidden still fires, disabled does not

`Event` carries both `hidden` and `disabled`, and only one of them affects the
runtime. The filter that runs on every emit drops disabled handlers and never looks
at `hidden`. Registration does not
look at `hidden` either.

So `hidden: true` means "the builder's Interactions panel does not show this row"
and nothing more. The handler runs. `disabled: true` is the one that stops it, and
it skips the event and all its actions.

## The builder's save path deletes unknown targetIds

Each block type can declare its own list of legal target ids through
`getEventTargetIds(block)` on its block state definition.
Note the `?`, it is optional.

When the builder saves a block it runs the block's own events through that list:

```ts
const eventTargetIds = registry.getEventTargetIds(block.component.componentType, block);
if (events?.length && eventTargetIds) {
  events = events.filter(({ targetId }) => !targetId || eventTargetIds.includes(targetId));
}
```

The same filter runs again on each device's diff-applied copy.
A handler with no `targetId` always survives, which is
the block-level case. A handler whose `targetId` is not in the enumerated list is
dropped from the saved block. So a bad `targetId` is not only dead, it is
impermanent, and it disappears the next time that block goes through this save path.

Two limits worth knowing before you rely on this as a safety net. The guard is
skipped entirely when `getEventTargetIds` is undefined for the block type, because
the `&& eventTargetIds` check short-circuits, so plenty of block types keep whatever
`targetId` you wrote. And the prune happens on the builder's block-save action, not
on read, so a bad value can sit in stored JSON indefinitely until something re-saves
that block.

## Where legal target ids actually come from

They are computed from the block's OWN CONTENT, not from its type. Two Tables of the
same componentType have completely different legal target ids because they have
different columns. You cannot derive them from a knowledge sheet, and you cannot
invent them.

What each block family enumerates:

- Table family. Top-toolbar custom action ids, the save-action constant when a save
  action exists, the mapped-column constants in mapped mode, row action ids, bulk
  action ids, every column id, each column's column-action ids (recursively through
  nested action items), the dotted mapped-column-actions composite, and nested-table
  column and action ids.
- Form. One target id per field path in the form's JSON schema, produced by walking
  the schema and taking each path's `key`.
- Others that enumerate targets include Filters, Menu, ButtonGroup, KeyValue,
  MessageInput, CommentInput, CommentList, CopilotInput, and BottomSheet, each with
  its own rule in its `*`.

So the working order is read, then write. Read the block's stored config with
`get_blocks` to see the real ids (a Table's actual column ids, a Menu's actual item
values), and for a Form use `list_form_fields`, which returns the opaque field keys
(`field1`, `field2`, …) you cannot guess. Use `get_interaction_options` for the
separate question of which `eventType` values a target supports. When a write verb
will not take a `targetId` you supplied, its refusal message names what it wanted.
Read the refusal instead of reshaping the value until something is accepted.

## Common mistakes

- **Setting `targetId` to the block's own id for a block-level handler.** Omit the
  key. The block id names a bucket nothing emits into.
- **Assuming a miss degrades to block level.** It does not. One property access,
  no fallback, silent.
- **Deleting a duplicate.** A field-scoped handler and a block-scoped handler on the
  same `eventType` are both legitimate and both fire, because the block emits twice.
- **Splitting or rebuilding `<columnId>.mappedColumnActions`.** It is one opaque
  string. Copy it from the block's real config.
- **Reading `hidden: true` as inactive.** Only `disabled: true` stops a handler.
- **Guessing a target id from the block type.** They come from the block's own
  columns, fields, and configured actions. Read them.
- **Trusting the save-time prune to catch a bad value.** It only runs on block types
  that enumerate targets, and only when that block is next saved through the
  builder's block-save path.

## See also

- `concepts/pages/page-events.md` for page-level `Event` handlers, which use the same
  `Event` shape under `page.interactions`.
- `ai-editing/action-nodes.md` for the `action` node every handler carries.
- `blocks/table.md` and `blocks/form.md` for the per-block target-id inventories.
