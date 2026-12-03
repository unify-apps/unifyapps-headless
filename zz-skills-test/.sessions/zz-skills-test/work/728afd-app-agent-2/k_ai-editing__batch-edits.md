
---
title: "Batch edits — build a page in one apply_page_edits call (for the JSON-writing agent)"
type: reference
surface: builder-operation
---

# Batch edits — build a page in one apply_page_edits call (for the JSON-writing agent)

`apply_page_edits` runs many page-scoped write verbs against ONE page as a
single atomic write. Each step is one of the page's own verbs (`create_block`,
`update_blocks`, `create_page_variables`, `create_page_functions`,
`set_form_fields`, `update_event_actions`, …) written as `{tool, args}`, where
`args` is exactly that verb's normal input minus `host`/`interfaceId`/`pageId`.
The steps apply in order to one in-memory page and the page is saved ONCE.

Why it exists: a page is one entity with a version stamp, saved one write at a
time. Making a page with N separate calls costs N saves (N round-trips, and N
chances for two writes to collide on the version). One `apply_page_edits` call
collapses a whole build LAYER into one save.

**`apply_page_edits` is the ONLY way to run 14 of its 15 step verbs — there is
no separate `create_block`/`update_blocks`/`rename_blocks`/`delete_blocks`/
`move_blocks`/`duplicate_blocks`/`create_page_variables`/`update_page_variables`/
`delete_page_variables`/`create_page_functions`/`update_page_functions`/
`delete_page_functions`/`set_form_fields`/`update_form_fields` tool to fall back
to.** A single change is a one-step call — that IS the direct way to make one
edit, not a reason to look for a standalone tool that no longer exists.
`update_event_actions` is the one exception: it is ALSO its own standalone
tool, kept for the one case a step can't cover — see below.

## A later step names a new block by its tempId

A block's id is made when it is created, so you cannot know it ahead. Give
each `create_block` a `tempId` (and each child in its `children[]` one too),
and a LATER step in the same call names that block by its tempId:

- in any block-id field: `blockId`, `blockIds`, `placement.parentBlockId`, an
  event target's `id`;
- inside a `{{ }}` binding: `{{ list['context']['item'] }}`.

The batch swaps each tempId for the real id before the step runs. Plain text is
never touched: a label "list" stays "list". The reply's `idByTempId` maps every
tempId to its real id, so you never read back just to learn ids.

- A tempId must be unique in the call and must not be an existing block id;
  otherwise the call is refused before anything runs.
- A step naming a tempId whose create failed is refused as "depends on step N,
  which failed". Fix step N and the rest runs as written.
- A composite's scaffold child is `<tempId>.<childKey>`, like
  `t_form.submitButton` or `t_drawer.bodyStack`. Block-id fields only: inside
  `{{ }}` a dot reads a property, so it never names a child there. The child
  keys are the ones the block's sheet lists under "Scaffolds at create", the
  same keys as `childBlocks` and the reply's `blockIdsByKey`. If the composite's
  create failed, a step naming its child is refused as "depends on step N".
- **Blocks only.** Page variables, functions and folders get ids you cannot
  name ahead. A binding or event that points at a variable or function created
  in this call goes in a follow-up call, using the id from the reply.

So one call usually builds a whole page: create the blocks with tempIds, fill a
composite through the Stack its scaffold planted (`placement: { parentBlockId:
"<tempId>.<childKey>" }`), set bindings between them, and wire their events with
`update_event_actions`.
Only something that points at a NEW variable or function needs a second call.

### Filling a composite: into the scaffold's block, not into a full slot

A composite's scaffold usually fills its slots at create: a new Card's `header`
and `body` each already hold a Stack. A slot holds one block, so a placement
that names a filled slot (`insertPos: "body"`) is refused. Put the content
INSIDE the scaffold's block instead — `placement: { parentBlockId:
"t_card.cardBody" }` in the same call, or that Stack's real id from the reply's
`blockIdsByKey` once the card exists. A slot the scaffold left empty, like a
Card's `footer`, takes one new block by name: `placement: { parentBlockId:
"t_card", insertPos: "footer" }`. Each block sheet's Children section lists
which slots its scaffold fills and the key of the block in each. See
`creating-blocks.md` for the composite scaffold shapes.

## What a step may and may not be

- **Allowed step verbs** (page-scoped writes): `create_block`, `update_blocks`,
  `rename_blocks`, `delete_blocks`, `move_blocks`, `duplicate_blocks`,
  `create_page_variables`, `update_page_variables`, `delete_page_variables`,
  `create_page_functions`, `update_page_functions`, `delete_page_functions`,
  `create_folders`, `update_folders`, `delete_folders`,
  `set_form_fields`, `update_form_fields`, `update_event_actions`,
  `update_data_sources`.
- **Each verb's `args`.** A key the verb does not take is refused, so write
  exactly these (`?` marks an optional key). Note which entries are keyed
  `blockId` and which `id`:

  | Step verb | `args` |
  |---|---|
  | `update_blocks` | `{ edits: [{ blockId, ops: [{ op?, path, value? }], device? }] }` — 1 to 20 edits |
  | `rename_blocks` | `{ edits: [{ blockId, name }] }` |
  | `delete_blocks` | `{ blockIds: [string] }` |
  | `move_blocks` | `{ moves: [{ blockId, placement: { parentBlockId, insertPos? } }] }` |
  | `duplicate_blocks` | `{ items: [{ blockId, placement? }] }` |
  | `create_page_variables` | `{ variables: [{ name?, type, initialValue?, parentId? }] }` |
  | `update_page_variables` | `{ edits: [{ id, set: { name?, type?, initialValue?, parentId? } }] }` |
  | `create_page_functions` | `{ functions: [{ name?, functionBody, runBehaviour, parentId? }] }` |
  | `update_page_functions` | `{ edits: [{ id, set: { name?, functionBody?, runBehaviour?, parentId? } }] }` |
  | `create_folders` | `{ folders: [{ name, parentId? }] }` |
  | `update_folders` | `{ edits: [{ id, set: { name?, parentId? } }] }` |
  | `delete_page_variables`, `delete_page_functions`, `delete_folders` | `{ ids: [string] }` |
  | `update_event_actions` | `{ edits: [...] }` — 1 to 20 edits; the entry shape is in `action-nodes.md` |
  | `update_data_sources` | `{ edits: [{ id, set, pageIds }] }` |

  An `update_blocks` op is `{ "op": "set", "path": "content.value", "value": … }`
  or `{ "op": "unset", "path": "appearance.styles.height" }`; an op with a
  `value` and no `op` is a set. To add ONE entry to a list without sending
  the list again, use `{ "op": "insert", "path": "content.columns", "value":
  { … }, "index": 0 }` — `index` is where it goes, counted from 0, and left
  out it goes at the end; the entries already there keep their ids, and only
  the new entry's type asks for a sheet. The `path` starts at `content.` or
  `appearance.`, or is exactly `visibility`, `permissions`,
  `additional.customCSS` or `additional.htmlAttributes`. It never starts with
  `component.` (see `concepts/blocks.md`). `create_block`'s `props` are the
  same `{ path, value }` entries, and a `functionBody` dependency list
  (`dataSourceIds`) is worked out by the tool, never sent.
- **List steps take a list and run it in order.** Each entry runs on the page
  the one before it left — so an index in a later move counts the list as the
  earlier moves changed it. Every bad entry is named in one refusal by its
  place in the list (`moves[2]`), and a step with any bad entry fails the whole
  call. More than 20 edits in one `update_blocks` or `update_event_actions`
  step is refused: split them into two steps of the same call.
  `duplicate_blocks` returns `copyIdBySourceId`.
- **`update_event_actions` steps must stay on THIS page** — a block/page
  target whose id is on another page is refused, and so is a `data_source`
  target this page does not own. A data source this page owns (its
  `interfacePageId` is this page) is fine: its callbacks save with the page.
  Wire the others with the standalone verb.
- **`update_data_sources` is a step only for data sources this page owns** —
  `{edits: [{id, set, pageIds}]}`. It
  is saved as its own write right after the page. A later step sees the update,
  and a failed step saves neither; if the platform fails part-way, the error
  names what was saved and what was not. An app-level source is owned by the
  global page (`e_global_<appId>`), so it is a step of a call whose `pageId` is
  that global page, and is refused on any other page. Another page's source is
  refused too. Update either with the standalone `update_data_sources`, or from
  the page that owns it.
- **Creating or deleting a data source is NOT a step** — the platform cannot
  add or remove one beside the page in its single write.
  `create_data_sources`/`delete_data_sources` stay as their own calls. Naming any
  non-step verb refuses that step.
- **Cap: 40 steps per call.** More than 40 refuses the whole call — split it
  across calls.

## Errors come back per step, by index — and nothing is written unless all pass

The whole list is validated first. If any step fails, the call refuses and
returns `{ ok: false, error: "<N of M steps failed…>", errors: [ {step, tool,
error}, … ] }` — EVERY failing step, tagged with its 0-based index, in one
response. Nothing is written: the page is exactly as it was (refuse-before-mutate
at batch scope). Fix all the listed steps and resend.

On success it returns the normal envelope — `created` / `updated` / `deleted`
plus any `warnings`, aggregated across the steps in order. Each entity is named
by its real id, type, name and (for a created block) parent, NOT by its config:
read what is stored — including values the server rewrote on save, like
pretty-printed custom CSS, 8-digit colours and closed `{{ }}` braces — with
`get_blocks` or `get_page_outlines`.

## Worked example — a plan picker that greets by the chosen plan

Two writes, not six.

- **Layer 1** — one `apply_page_edits` on the page:
  - step `create_page_variables` `{ variables: [{ name: "selectedPlan", type: "string" }] }`
  - step `create_block` a `SingleSelect` into the body Stack `{ componentType:
    "SingleSelect", placement: { parentBlockId: "b_body" } }`
  - the result returns e.g. `var_X` for the variable and `b_sel` for the select.
- **Layer 2** — one `apply_page_edits` using those real ids:
  - step `update_blocks` sets the select's value binding to `var_X`
  - step `update_event_actions` wires the select's `onChange` to a set-variable
    action writing `var_X` (target `{ kind: "block", id: "b_sel", pageId }`)

Take the exact SingleSelect prop paths, the set-variable payload shape, and the
binding grammar from the knowledge before writing them — `apply_page_edits` does
not change the shapes each verb expects, only how many land in one save. See
`concepts/data-binding.md`, `ai-editing/action-nodes.md`, and the block's own sheet.

Related: `creating-blocks.md` (the create → scaffold → update rhythm inside a
single `create_block`), `concepts/dependency-bookkeeping.md`.
