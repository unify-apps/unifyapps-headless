
---
title: "prepare_data_source — work out a data source's create or update payload"
type: reference
surface: concept
---

# prepare_data_source — work out a data source's create or update payload

Building a data source by hand takes five calls in one exact order, with you
holding all the state between them: list the apps, list the app's resources,
read the resource's field shape, read it again for every round of newly
unblocked fields, then write it. Nothing in those tools tells you that order,
and nothing tells you when enough is known to write.

`prepare_data_source` is the reading part of that sequence as ONE tool. You
call it over and over with everything you have settled so far, and every answer
tells you which step you are on. It resolves nothing new — it calls the same
`get_data_source_options` and the same resource-shape walker underneath.

**It writes nothing.** It stops at `ready_to_create` / `ready_to_update` with a
`preview` that is one exact entry of the verb that writes: `create_data_sources`
(in its `sources` list) or `update_data_sources` (in its `edits` list). You send that preview there
yourself, adding the choices that have no default (see "Then write it with the
verb that writes" below). A write is always a call you can see.

## It remembers nothing between calls

There is no session. Your own accumulating input IS the state: every call
carries the whole `inputs` object again, and the tool recomputes the field
shape, the readiness and the preview from those values alone.

## One `status` per answer

| `status` | What it means | What comes back |
|---|---|---|
| `pick_app` | CREATE, no `appName` yet | `apps: [{appName, displayName, needsConnection}]` |
| `pick_resource` | CREATE, have the app | `resources: [{resourceName, displayName, resourceVersion, description}]` |
| `need_input` | Have both, but required fields are unresolved | `fields` (the same rows `get_data_source_resource_shape` returns) plus `blocking`, the paths holding it up |
| `ready_to_create` | CREATE, everything settled | `preview`: `{type, name, properties}`, the `create_data_sources` input minus the choices you still make. `outputSchema`: what `get_data_source_output_schemas` would answer, so bind from it (`outputSchema.unavailable` says why when it could not be worked out) |
| `ready_to_update` | UPDATE, everything settled | `changed` (a DIFF), `sharedWarning`, and `preview`: `{id, set}`, the `update_data_sources` input minus `pageIds`. No `preview` when `changed` is empty. With a `preview`, `outputSchema` too, for the inputs as they will be after the update |

`fields` in a `need_input` answer is narrowed, not complete: it carries every
blocking row, plus every row you still have a real choice to make in (one with
`candidates`, one reporting `needs`, one reporting a `gap`). Read
`ai-editing/data-source-resource-shape.md` for what each `kind` means — that
sheet is the field vocabulary and this one does not repeat it.

Every answer you can still act on — `need_input`, `ready_to_create` and both
`ready_to_update` answers, not `pick_app` / `pick_resource` — also carries three fields to read before you act: `violations`
(what the platform found wrong in the values you sent; an undeclared key is
named here together with the key it probably meant, and it is NOT refused, so
it is stored exactly as sent if you leave it), `normalizedInputs` (the same
values as the node would really hold them, with the resource's own defaults
filled in — this is a READ, not something a write applies for you; see
below), and `notes` (plain sentences about what the read changed and what it
could not settle — a note naming a PLACEHOLDER schema on a field means do not
fill that field from guesswork).

## `inputs` is keyed by dotted PATH, nested

Exactly as `get_data_source_resource_shape` takes it — the SAME object shape
as the field's own `path`, nested rather than written as a literal dotted
string:

```json
{ "contact": { "id": "c_1" } }
```

not `{ "chosen": { "id": "c_1" } }` and not `{ "contact.id": "c_1" }`. This is
because one leaf field NAME can sit at more than one address — `contact.id`
and a top-level `id` both exist on plenty of resources — and a name-keyed value
cannot say which one it means. The preview carries `inputs` unchanged, and
`create_data_sources` / `update_data_sources` store it unchanged — nothing
corrects it on the way in. `normalizedInputs`, read back on the same call, tells you what the
platform found wrong or would fill in, but it is a REPORT, not a correction:
`cleanNodeInputs` reports and does not clean, so `normalizedInputs` can still
carry the very key `violations` flagged as undeclared, right beside the
defaults it filled. Fix anything `violations` names yourself, in `inputs`,
before you write — leaving it unfixed stores it exactly as sent.

`search`, by contrast, stays keyed by field NAME
(`search: { object_type: "customer" }`), because it names a field to search
IN, not an address to write a value to. Do not carry a name from `search` into
`inputs`'s nesting, or a path from `inputs` into `search`'s flat keys — the two
are keyed on purpose differently.

Two consequences worth knowing:

- An array is always supplied WHOLE, at its own path
  (`{ "updateFields": [...] }`), never element by element — a row whose `path`
  contains `.items.` (like `updateFields.items.fieldName`) describes one
  element's shape, so you cannot address element 2 on its own. Such a row is
  never blocking on its own for exactly this reason; it is satisfied by
  supplying the whole array at the parent path.
- A required field that lives inside an OPTIONAL group does not block.
  `page.paginateBy` is required of the `page` object, and `page` itself is
  optional, so a fetch is ready to create without one.
- A `needs` entry of `contextData.connectionId` is answered with the
  `connectionId` argument on the call, not by inventing a matching key inside
  `inputs`.

## CREATE and UPDATE seed `inputs` differently

**CREATE** starts from nothing. Everything in `inputs` comes from what you put
in `inputs` yourself.

**UPDATE** starts from the source. Passing `dataSourceId` pre-seeds `inputs`
from the source's own stored `properties.inputs`, so changing one field means
sending only that one path — everything else is inherited rather than silently
dropped. Where you supply a path the source already had, yours wins, merged
object by object. An ARRAY you send REPLACES the stored one rather than
merging into it — the walker can only address an array whole, so a shorter new
array never ends up wearing the tail of the old one.

The connection works the same way: the source's own stored `connectionId`, if
it has one, is what its fields resolve through. A `connectionId` you pass on
an UPDATE call only helps a source that has none yet.

### UPDATE never re-points `context`

On the UPDATE path the app and the resource are read off the source's own
`properties.context` and are never asked for again. `pick_app` and
`pick_resource` are CREATE-only states and cannot fire here, and an `appName`
or `resourceName` you pass alongside a `dataSourceId` is not used.

This is deliberate, not a gap. Changing WHICH resource a live source calls
changes its OUTPUT shape, and every page bound to that source breaks
underneath. That edit stays on `update_data_sources`, where it is visible as
what it is.

## The UPDATE answer is a diff, not the config

`changed` is `[{path, from, to}]` and lists ONLY what actually
differs — `path` is the dotted path the write uses, prefixed with `inputs.`
for a value inside `inputs` (`inputs.numberOfRecordsToFetch`), or the bare key
for `advancedOptions` / `options`. A full-payload preview would bury the one
real edit in a wall of unchanged config, which is exactly how a shared source
gets changed by accident.

If `changed` comes back empty there is nothing to send and no `preview`.

`preview.set` is `changed` written as an `update_data_sources` entry takes it:
`{ properties: [{ path, value }] }`, one entry per changed path. A key to
remove is not something this preview makes: send
`{ op: "unset", path: "inputs.<key>" }` in `set.properties` yourself.

`sharedWarning` is non-null whenever blocks elsewhere in the app
already read this source, and names them as `pageId:blockId`. A data source is
shared by design, so include that sentence in what you show the user.

## Then write it with the verb that writes

Show the user the preview (for an update, `changed` and `sharedWarning`) and
get a yes. Then send it on, adding the choices that have NO default — a
missing one is refused, naming both options:

- **`create_data_sources`**: one entry of `sources`, made of the preview plus `scope` (`page` files the source
  under `pageId` and only that page reads it; `app` files it on the global page
  so every page reads it), `pageId`, and
  `properties.advancedOptions.runBehaviour` (`manual` runs only when an action
  triggers it; `automatic` runs on its own, on page load too — an unset value
  used to behave as `automatic`, so a callable that writes would run on every
  page load).
- **`update_data_sources`**: one entry of `edits`, made of the preview plus `pageIds`, the pages to scan for
  references. An empty list is allowed, but you send it on purpose. A source
  this page owns can also be updated as an `apply_page_edits` step, in the same
  save as the page.

The same rule governs any id you found through `search`: present the label AND
the value, show the runner-up candidates, and use only what the user picks.
The single narrow exception is exactly one candidate coming back with
`matchType: 'exact'`, and even then read it back in one line first. Silently
taking the top match fails this rule even when the guess turns out to be
right — the failure is not showing the choice.

## What this tool does not carry

- **Scope.** You choose it on each `create_data_sources` entry. An app-level source cannot
  read a page block's paging state: if the source's limit or offset binds to a
  Table's `content.page.size` / `content.page.offset`, or a Repeatable's
  `pagination.pageSize` / `pagination.offset`, the source must be `page`
  scoped. Changing scope later means deleting and recreating it.
- **Events.** `callbacks` is not an input here. Wire success/failure handlers
  with `update_event_actions` after the source exists — see
  `concepts/data-source-events.md`.
- **Deleting.** `delete_data_sources`, unchanged.

`advancedOptions` and `options` ARE accepted, as plain pass-through folded
straight into the preview. They have a fixed shape that does not
depend on which resource was picked, so they need no round trip — see
`concepts/data-source-settings.md` and
`concepts/data-sources/run-behavior-and-triggering.md` for what goes in them.

## See also

- `ai-editing/data-source-resource-shape.md` — the field vocabulary every
  `need_input` answer speaks, the ENTITY_FIELD naming trap, and why `inputs`
  is keyed by path.
- `concepts/data-sources.md` — the entity itself and the individual verbs.
- `concepts/data-source-settings.md` — what `advancedOptions` / `options`
  hold.
