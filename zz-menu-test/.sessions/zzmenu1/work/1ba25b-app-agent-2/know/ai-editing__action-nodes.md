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

