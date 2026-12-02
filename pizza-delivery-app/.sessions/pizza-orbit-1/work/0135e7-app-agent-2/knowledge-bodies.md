=== ai-editing/batch-edits ===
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
=== ai-editing/creating-blocks ===
---
title: "Creating blocks — the create → scaffold → update rhythm (for the JSON-writing agent)"
type: reference
surface: builder-operation
requires: ai-editing/batch-edits.md
---

# Creating blocks — the create → scaffold → update rhythm (for the JSON-writing agent)

`create_block` is the only verb that adds a block. It is a pure insert gesture:
name → counter → id → birth stamps → registry defaults → (composite scaffold)
→ parent stitch → dependency bookkeeping → the wall. One call = one subtree.
Every refusal is thrown BEFORE anything is written, so a refused call leaves the
page untouched (no half-created blocks, no bumped counters).

**`create_block` is not its own tool — run it as a step inside
`apply_page_edits`, even for a single block.** Same for every verb this sheet
mentions (`update_blocks`, `move_blocks`, …). See `ai-editing/batch-edits`
for the step grammar and layering rules.

## The three block categories (this decides what a create call may carry)

A type's category is read from the platform registry, not guessed: a type is a
COMPOSITE iff its editor definition exposes `getCompositionData`; otherwise it is
a free container (if it holds ordered children) or a leaf.

1. **Composite** — scaffolds its own fixed child tree. Create it NAME ONLY.
   Passing `props` or `children[]` is refused (see refusal sentences below);
   set props afterward with `update_blocks`, add extra children with their own
   `create_block` placed INSIDE the blocks the scaffold planted — a slot the
   scaffold filled holds one block and refuses a second.
   Escape hatch: `compose: false` skips the scaffold and gives you a bare block
   — then it behaves like a container/leaf.
   Composite types include **Card, Form, Repeatable, StepperV2** (StepperV2's scaffold: 12 track-visual child blocks across 4 slots; seeded VERTICAL on web and HORIZONTAL on mobile — set orientation explicitly).

2. **Free container** — nests ordered children in `content.blockIds`, no named
   slots. `props` allowed at create. **Stack, Scrollable and Pressable** can also
   nest MANY children in one call via `children[]`, wired into `content.blockIds`
   in order.

3. **Leaf** — no child blocks of its own. `props` allowed at create. Some leaves
   expose named slots for special sub-content (see the slot table).
   Leaf types include **Button, Typography, SingleSelect**
   (SingleSelect seeds sample options — replace `content.options` whole).

## How props are passed at create

`props` is a LIST of `{path, value}` writes, never a keyed object. Each
`path` is a literal dotted prop path (`appearance.variant`,
`appearance.styles.gap`) — the dot lives inside the `path` VALUE, never as a
JSON key (the agent platform cannot put a `.` in a key; a dotted key is
mangled before the call arrives). Same grammar as `update_blocks`' ops, minus
the op (create always sets):
`props: [{ path: "appearance.variant", value: "text-lg" }, { path: "appearance.align", value: "center" }]`.

**Content paths differ per block type — read the block's own sheet for its
content key before you write one.** There is no shared `content.text` or
`content.label`. Typography's text is `content.value`.
A Button's label is also `content.value`.
A SingleSelect's choices are `content.options` (above). A path
that does not exist on the type is written into storage unread — the block
keeps rendering its seeded default and nothing errors.
The
create envelope returns the complete stored component — if the key you meant
to set still holds the seeded default, you wrote the wrong path.

## The type wall

`create_block` validates every `componentType` before writing anything. An
unknown string gets a nearest-match hint. A real platform type the tool
will not create is refused with a message naming why and what to use
instead — that refusal is the live answer, so make the call rather than
working from a list.

SingleSelect creates as a leaf with the builder's sample options seeded —
replace `content.options` whole as the first update (arrays replace whole).

**Plain `Stepper` cannot be created — create refused with a redirect:**
`'Stepper' cannot be created — create 'StepperV2' instead
(existing Stepper blocks stay editable)`. StepperV2 is a COMPOSITE
(create name-only); the plain Stepper sheet remains for edits.

## Exact refusal sentences the tools return (recognize these — they are recoverable)

Composite guards:
- children on a composite → `'<Type>' is a composite block — it scaffolds its own children; drop the children[] you passed`
- props on a composite → `'<Type>' is a composite block — create it first (name only), then set its props with update_blocks`

Type wall:
- unknown string → `unknown componentType '<x>' — did you mean <hint>?`

Subtree/children shape:
- non-container with children → `'<Type>' can't nest children in one call — create it, then add children with their own placement (Stack, Scrollable, Pressable and Repeatable nest children in one call)`
- Repeatable with >1 child → `a Repeatable holds exactly one item-template child — wrap several blocks in one Stack and make that the single child`
- child missing tempId → `every child block needs a tempId (your temporary handle for this call)`
- duplicate tempId → `duplicate tempId '<x>' — tempIds must be unique within the call`

Prop namespace:
- `events`/`events.*` as a prop → `…: events are wired with update_event_actions after the block exists, not as a prop`
- `slots.*` / `content.blockIds` / `content.blockId` as a prop → `…: '<key>' is parent-child wiring — express it with children/placement, not props`
- `additional.customCSS` / `additional.htmlAttributes` as a prop → ACCEPTED, same as on `update_blocks` (since 25 Aug)
- any other `additional.*` path → `…: '<key>' isn't writable — only 'additional.customCSS' and 'additional.htmlAttributes' are (other additional.* fields are platform-managed)`
- any other path → `…: prop path '<key>' must start with 'content.', 'appearance.' or 'visibility'`

Placement/capacity:
- unknown parent → `parent block '<id>' not found — did you mean <hint>?`
- Repeatable with a stray token → `'<id>' (Repeatable) takes its item template with no insertPos, or a slot name (header) — not '<x>'`
- Stack index out of range → `'<id>' (<Type>) holds N children — insertPos must be an index from 0 to N, or omitted to append`
- wrong slot name → `'<Type>' has no slot '<slot>' — did you mean '<hint>'? (slots: …)`
- slotted parent without a token → `'<id>' (<Type>) holds children in named slots — set insertPos to one of: …`
- items parent without/with a bogus token → `'<id>' (<Type>) holds children on its items — set insertPos to an item value (…)` / `'<id>' (<Type>) has no item '<x>' — did you mean '<hint>'? (item values: …)`
- socket-list index out of range → `'<id>' (<Type>) has N child sockets — insertPos must be an index from 0 to N-1, or omitted to append`
- leaf → `can't place a block inside '<id>' (<Type>) with <token> — it takes no child blocks`
- occupied template → `Repeatable '<id>' already holds a template block ('<id>') — a Repeatable holds exactly one item template`
- occupied slot → `slot '<name>' on '<id>' already holds '<id>' — a slot holds exactly one block`
- occupied item → `item '<value>' on '<id>' already holds '<id>' — delete or move it first`
- occupied socket → `socket <n> on '<id>' already holds '<id>' — insertPos replaces that socket; delete or move it first`

## Per-type table (category · scaffold · slots · props-at-create)

| Type | Category | Scaffold on create | Placement slots | Props at create |
|---|---|---|---|---|
| Button | leaf | — | `content` (custom contentMode only) | yes |
| Typography | leaf | — | `collapsedTypography`, `expandedTypography`, `tooltip` | yes |
| Stepper (plain) | leaf | — | none | n/a — cannot be created, create `StepperV2` |
| StepperV2 | composite | 12 track-visual children across 4 slots. WEB: 4 sample steps, VERTICAL seed. MOBILE: 3 sample steps, HORIZONTAL seed, descriptions hidden | `stepTrack`, `stepBody`, `subStepTrack`, `subStepBody` | NO — name only |
| Stack | free container | — | none (ordered `content.blockIds`) | yes; nests many `children[]` |
| Card | composite | `slots.header` → Stack (holds a "Card Title" Typography), `slots.body` → Stack | `header`, `body`, `footer` | NO — name only |
| Form | composite | `slots.header` → Stack (holds a "Form" title Typography), `slots.footer` → Stack (holds Reset + Submit Buttons wired to the form's `resetForm`/`submitForm` methods) | `header`, `footer` | NO — name only |
| Repeatable | composite | WEB: `content.blockId` → a Card template → `slots.body` → Stack → one description Typography. MOBILE: `content.blockId` → one Tag keyed `tag`, bound to the row's `label` and `icon` | `header` | NO — name only |
| SingleSelect | leaf | — (sample STATIC options seeded) | none | yes |
| Scrollable | free container | — | none (ordered `content.blockIds`) | yes; nests many `children[]` |
| Pressable | free container | — | none (ordered `content.blockIds`) | yes; nests many `children[]` |

A block sheet's `Kind:` line is the builder's composite flag, not what `create_block` does: `create_block` treats a type as composite only when it scaffolds children, as this table shows. Button is flagged composite but scaffolds nothing, so its props are written at create.

The table above is the SEED view: what a freshly created block of each type
declares. A block's live slot menu belongs to the block INSTANCE, because the
registry answers against that block's current config — a Button declares a
`content` slot only while its `contentMode` is `custom`, a Form declares a pair
per field that supports one. There is no flat slot allowlist and no per-type
table to read it off. `get_slot_options` returns the menu for a block in hand;
`concepts/slots.md` covers the stored shape, per-target keys, and deletion.

## Placement grammar (the builder's own addressing)

`placement = { parentBlockId, insertPos? }` — exactly the builder's
`InsertBlockContext`. `insertPos` is a positional TOKEN whose meaning depends
on the parent's kind, resolved in the builder's own branch order:

| Parent kind | insertPos token | What happens |
|---|---|---|
| Repeatable | OMITTED | becomes the single `content.blockId` item template |
| Repeatable | `'header'` | lands in the header slot |
| Stack / Scrollable / Pressable | index string `'0'`…`'N'`, or omitted | spliced into `content.blockIds` at that index; omitted = append just before the trailing `'__PLACEHOLDER__'` |
| slotted type (Card, Form, Button, Typography, …) | the SLOT NAME | `slots[name] = { blockId, wrappedInLayout: true }` (the builder lazy-creates the slots map on Table/SingleSelect/Repeatable/TemplateComponent/Button/Typography/Card) |
| items type (Tabs-style `content.items`) | the ITEM VALUE | that item's `blockId` pointer is set to the new block |
| socket list (fixed-size `content.blockIds`, e.g. Container) | index string | REPLACES the `'__PLACEHOLDER__'` socket at that index; omitted = push |

- There are no before/after verbs: to place a sibling, read the outline (it
  shows children in order) and pass the target index on the parent.
- Empty-string insertPos = omitted = append.
- DELETION resets the socket: a deleted block's item or template pointer
  becomes `'__PLACEHOLDER__'` and the entry stays; a Stack child is spliced out
  (the last one leaves `['__PLACEHOLDER__']`); a parentless layout root resets
  `layout[key]`. Re-creating into the freed socket is the normal round trip.
- A SLOT goes further: deleting the block in a slot empties the pointer AND
  drops the slot entry, so the slot returns to the block's addable menu.
- each move_blocks entry uses the same `{blockId, placement}` addressing: detach (socket
  reset) first, then attach — a same-parent Stack index refers to the
  POST-detach list. A move is detach-only, so a slot it empties KEEPS its entry.

## tempId rules (subtree creates only)

`tempId` is your temporary handle for a block within ONE create call, used so
sibling blocks can reference each other before real ids exist.

- The root block's `tempId` is optional. EVERY block in `children[]` needs a
  unique `tempId` (refused otherwise).
- Inside binding strings (`{{ … }}`, event payloads), write the child's `tempId`;
  the tool rewrites it to the minted id, whole-token, longest-first.
- Subtree children are built from REGISTRY DEFAULTS only — a composite type
  placed as a `children[]` node does NOT get its scaffold. To get a scaffold,
  create the composite with its own name-only call, then place into the blocks
  its scaffold planted.
- Every subtree node is born with `visibility: { value: true }` (always visible)
  unless a `visibility` prop overrides it.

## Condition-object capsule (visibility / runCondition / appearance.disabled|loading)

**Condition objects** — visibility, action `runCondition`, and `appearance.disabled`/`loading` store a fixed operator tree, never a raw `{{ a && b }}`. Block-visibility root shape:
`"visibility": { "value": "conditions", "conditions": { "type": "filter", "payload": <group> } }` · always-visible is just `{ "value": true }`.
Group line: `{ "operator": "AND", "filters": [ <group or leaf>, … ] }` — operator is `AND`/`OR`, groups nest recursively; wrap even a single leaf in one group.
Leaf line: `{ "property": "{{ … }}", "filter": { "operator": "MISSING" } }`.
The compared value goes INSIDE `filter` (`"filter": { "operator": "EQUAL", "value": 0 }`); presence operators (`MISSING`, `EXISTS`) take no value.
Full operator menu + edge-case traps (empty array ≠ MISSING; MIN/MAX_LENGTH are string-only; the empty-data recipe) → `ai-editing/condition-objects`.

## See also

- `ai-editing/batch-edits` — `apply_page_edits`, which runs many of
  these create calls (plus the `update_blocks` and `update_event_actions`
  that follow them) against one page as a single save. It also covers how a
  later step in the same call names a block an earlier step created: by its
  `tempId`, or `<tempId>.<childKey>` for a scaffold child.
=== concepts/blocks ===
---
title: 'Blocks — the shape every block shares'
type: reference
surface: concept
---

# Blocks — the shape every block shares

Read this before configuring any block. A per-block sheet documents what is
special about that block. This documents what is true of all of them, so the
per-block sheets do not repeat it and cannot disagree about it.

## Where config lives

```
block
├── component
│   ├── componentType     the exact id, PascalCase, e.g. "SingleSelect"
│   ├── content           what the block holds or shows
│   ├── appearance        how it looks
│   └── slots             named positions holding other blocks
├── visibility            whether it renders at all
├── permissions           who can see it in the running app
├── additional            customCSS, htmlAttributes
├── events                what it does when something happens
└── computed bookkeeping  written for you, never by you
```

A per-block sheet writes paths from `content` and `appearance` down, because that
is where nearly every setting lives. **Those paths sit under `component`.**
`content.label` in a table is `component.content.label` in the block JSON that
`get_blocks` reads back.

**A write path never starts with `component.`** An `update_blocks` op path and a
`create_block` prop path begin inside `component`, so they take the sheet's path
as it is: `content.label`, never `component.content.label`, which is refused. The
only block-root keys a write names are `visibility` and `permissions`, each
written whole by `update_blocks`, and `additional.customCSS` and
`additional.htmlAttributes`.

Anything at the block root is written as `block.x` or named as a root key, so the
two levels stay distinguishable.

**`content` versus `appearance` is not a judgement call.** A block's sheet lists
every key it accepts in one half or the other. If a key is not where you expect,
read the sheet rather than guessing, because a key written into the wrong half is
stored and ignored, silently.

## Whether a block renders

`visibility` is at the **block root**, a sibling of `component`.

```json
{ "visibility": { "value": true } }
```

Absent means visible. `{"value": false}` hides it. `{"value": "conditions"}`
defers to a `conditions` object beside it, whose shape is in
`ai-editing/condition-objects.md`. The direction is that a condition evaluating
TRUE **shows** the block.

**The trap.** The runtime reads exactly one path. A condition written at
`component.visibility`, `component.appearance.visibility` or
`component.appearance.styles.visibility` is **silently ignored**, and the block
renders unconditionally. There is no error. The page simply shows something that
was supposed to be hidden.

**Hidden means not mounted.** A block whose visibility is false is not rendered
at all: it and everything under it leave the page, so page or app custom code
that queries the DOM (a `[data-block-id]` selector, a `data-*` attribute, a
click relayed to it) finds nothing, and a Repeatable that is hidden renders no
rows.

## Who can see it

`permissions` is at the **block root** too, a sibling of `component` and
`visibility`. It is a permission-group map, not a role name and not a condition.

It only HIDES the block in the running app — it does not stop the block's data
source from loading, and it does nothing in the builder preview, so a maker
always sees the block while editing.

**No `permissions` key means everyone sees the block.** That is the default, and
writing `{}` is the way back to it. A group listed with an EMPTY name list
requires nothing from that group.

**A wrong id does the opposite of nothing.** A map naming a group id or a
permission name that does not exist is accepted with nothing reported, and it
hides the block from EVERYONE. The check asks whether the signed-in user holds
that group and every name listed under it, and nobody holds one that is not
real. The builder and the preview always show the block, so this only appears in
the running app. Resolve real ids and names first.

The map shape, the AND rule that makes every listed group required, and the tool
that returns the real ids are all in `concepts/permissions.md`. Read it before
writing one.

## Bindings

A `{{ }}` expression is read at nearly every key. Where it is not, that key's row
says so.

**A binding satisfies the grammar of the key it sits on.** A `{{ }}` string at a
key whose grammar says `boolean` is legal: what is stored is an expression, and
the grammar describes what it resolves to. So "disable this until a region is
picked" is a binding at a boolean key, not a shape you have to invent.

Grammar for the expressions themselves is in `concepts/data-binding.md`.

## Reading a block's own value

Inside an event handler on the block, read its value by the block's **id**:

```
{{ b_<id>['value'] }}
```

Inside the actions of an event that sends the value (most input blocks send
`{ value }` with their change event), bare `{{ value }}` reads it too. The
block's sheet lists what each event sends.

Not `{{ self['value'] }}`. Not `{{ this.value }}`. Not
`{{ actionContext.value }}`.

None of those is in scope. Each resolves to `undefined`, and each
**silently clears** whatever you were writing. There is no error to tell you.

**A control's click does not reach its parent's `onClick`.** A Button,
IconButton, Link, Checkbox, RadioButton or Toggle marks its own click as
handled, and a parent Stack's or Card header's `onClick` skips a marked click.
A nested Stack with its own `onClick` does not mark it, so both fire. A
Repeatable row's `onSelectItem` ignores the mark: when a row holds controls,
put the row's click on its template block's `onClick`.

## Two kinds of state, and the difference matters

**Declared state** is what a block's sheet lists under Exposed state. It comes
from the block's own state schema and is the surface its author committed to.

**Runtime state** mirrors the block's resolved config, with bindings already
evaluated. It exists whether or not anything was declared, which is why a block
whose Exposed state reads `— none` can still be read from elsewhere.

So `— none` under Exposed state means "its author declared nothing", not "nothing
here is readable". When a per-block sheet knows what its runtime state holds, it
says so beneath that table.

## `appearance.theme`: the palette a block pins

`appearance.theme` sets which palette a block and everything inside it resolve
their colour tokens against. `light` or `dark` pins that palette whatever the page
uses, so a dark panel keeps its own colours on a light page. `inherit` (what a new
Stack, Card or Container is seeded with) or no value takes the palette around the
block. Blocks inside follow it unless they pin their own.

The shared block renderer reads it, not the block. But it only paints where the
block draws itself inside the element the renderer marks, and a few blocks — the
dialogs that build their own frame — do not. So on a WEB app the block's own sheet
decides:

- **Its Appearance table lists `appearance.theme`:** the key works on that block.
  Where it covers only part of the block, that row says which part.
- **Its sheet does not list it:** the key does nothing on that block, and the write
  is refused. Leave it out.

It is read from the block's RAW stored `appearance`, not from evaluated state, so a
`{{ }}` expression written there pins nothing — write a literal `light`, `dark` or
`inherit`. Dropdown lists, menus and pop-overs a block opens are drawn in a
floating layer outside the block, so they do not take its palette.

On a MOBILE app nothing reads it: every block is drawn in the app's current light
or dark palette. Where a phone sheet lists `appearance.theme`, it is only accepted
and stored.

## Keys you never write

Some keys on a block are computed. Writing them by hand produces config that is
either overwritten or wrong.

- `dP`, `cP`, `dpOn` and `dataSourceIds` are dependency bookkeeping. The tools
  maintain them. See `concepts/dependency-bookkeeping.md`, which is the one place
  their shapes are described.
- A key a block's sheet leaves out entirely is a key that block stores and reads
  with nothing. Writing one is accepted and changes nothing.

## The escape hatches

`additional.customCSS` takes a raw CSS string on a WEB app; on a MOBILE app it
takes strict JSON of phone style keys instead, parsed into
`appearance.customStyles` (see `ai-editing/native-custom-styles.md`).
`additional.htmlAttributes` takes
an ARRAY of `{ key, value }` pairs, not an object — each pair is emitted onto the
rendered element as an attribute, and the `value` may be a `{{ }}` binding.

```json
{ "additional": { "htmlAttributes": [{ "key": "data-role", "value": "primary" }] } }
```

Both live at the **block root**, not under `appearance`, and both are rarely the
right answer. Reach for a block's own appearance keys first. Carry them forward
where a block already has them; do not invent them.

## See also

- `concepts/data-binding.md`
- `ai-editing/condition-objects.md`
- `concepts/permissions.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/slots.md`
- `concepts/config-key-grammar.md`
=== ai-editing/condition-objects ===
---
title: 'Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression'
type: reference
surface: concept
---

# Condition objects (no-code filters) — the stored operator menu for show/hide and run/skip logic, never a raw expression

The platform never stores show/hide or run/skip logic as a raw
`{{ a && b }}` expression. It stores a CONDITION OBJECT and evaluates
it with a fixed menu of operators. This sheet is the operator menu and
— more importantly — what each operator ACTUALLY returns for the edge
values (empty array, empty string, 0, false, null).

## The two shapes

```typescript
type ConditionEvaluationObject =
  | { type: 'boolean'; payload: boolean }
  | { type: 'filter'; payload: UIFilter };
```

Only `filter` is evaluated — its payload is walked for `{{ }}`, which is also
what registers the dependency. `boolean` is returned verbatim, so its payload
must already BE the answer: the literal `true` or `false`. An expression there
stays the string it is, and a non-empty string reads as satisfied everywhere.
Anything depending on page state is `filter`, with the expression as a leaf's
`property`; `boolean` is for a constant.

A `UIFilter` payload is either a GROUP or a LEAF — and groups nest
RECURSIVELY (OR inside AND inside OR is legal):

```json
{ "operator": "AND", "filters": [ <group or leaf>, … ] }

{ "property": "{{ e_…['data'] }}",
  "filter": { "operator": "MISSING" } } ← leaf; "value" added for
                                                  operators that need one
```

The parser accepts a bare leaf as the whole payload,
but EVERY stored real-app example
wraps leaves in a group — always write
`{"operator": "AND", "filters": [<leaf>]}` even for one condition,
so your JSON matches the builder's stored shape.

Block visibility wraps it one level deeper:

```json
"visibility": { "value": "conditions", "conditions": { "type": "filter", "payload": { … } } }
```

Consumers: block visibility, action `runCondition`,
`appearance.disabled` / `appearance.loading`, data-source disabled.condition-objects.md

One more consumer nests the same object one level down. A key whose
grammar carries `+conditional` may hold a conditional-value object, where
each entry pairs a `propertyValue` with a `conditions` key holding exactly
the `type: 'filter'` shape above. The full wrapper and its `defaultValue`
fallback are in `concepts/config-key-grammar.md`.

A style key under `appearance.styles` is that consumer too, with one extra
rule: a conditional-value object stands in for the key's VALUE, so it goes in
the slot that value occupies. On a key whose value sits under a direction the
object goes inside the direction (`"borderColor": { "all": { … } }`); on a key
whose value sits at the key it goes at the key. `get_style_options` reports the
slot per key as `conditional.slot`, and `concepts/appearance-styles.md` carries the
worked examples.

## The leaf's three keys

| key               | Grammar       | holds                                                     |
| ----------------- | ------------- | --------------------------------------------------------- |
| `property`        | `text`        | what you are testing — almost always a `{{ … }}` binding. |
| `filter.operator` | `enum-closed` | exactly one name from the table below.                    |
| `filter.value`    | `text`        | what you are testing it against.                          |

Grammar labels are defined in `concepts/config-key-grammar.md`. `value` being `text`
is the fact the whole table follows from: the property panel mounts ONE
variable text input on it for **every** operator, so the stored operand is a
string whatever the operator wants, and anything not naturally a string is
written as a `{{ … }}` binding that evaluates to it.

Groups take `AND` or `OR`. Everything else is a leaf operator:

<!-- gen:condition-operators source=carbon/no-code/validation/conditionObjects.ts -->

| Operator                     | Builder label                         | Right-hand side          | Coerced as | Offered on                                                                                                                | Notes                                                                                                                          |
| ---------------------------- | ------------------------------------- | ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `CONTAINS`                   | Contains                              | one scalar               | string     | block conditions · any field                                                                                              | Substring, case-sensitive. Not array membership — that is `IN`.                                                                |
| `DATE_IS_AFTER`              | Is after                              | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_BEFORE`             | Is before                             | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_AFTER`        | Is on or after                        | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `DATE_IS_ON_OR_BEFORE`       | Is on or before                       | one scalar               | string     | block conditions · Date, DateTime                                                                                         |                                                                                                                                |
| `ENDS_WITH`                  | Ends with                             | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `EQUAL`                      | Equals to                             | one scalar               | as-is      | block conditions · any field                                                                                              | Strict `===` after coercion. An empty string coerced as a number is NaN, which equals nothing — not even another empty string. |
| `EXISTS`                     | Is present                            | — omit `value`           | as-is      | block conditions · any field                                                                                              | Anything that is not null/undefined, including `[]`, `""`, `0` and `false`.                                                    |
| `GT`                         | Greater than                          | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `GTE`                        | Greater than or equal to              | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `IN`                         | In                                    | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | Membership of a LIST. Both sides are stringified, so `1` matches `"1"`; case is not normalised. An empty list is always false. |
| `IREGEX`                     | Matches regex case insensitive        | one scalar               | string     | block conditions                                                                                                          | The only case-insensitive text test there is — `ICONTAINS` is not a real operator.                                             |
| `LT`                         | Less than                             | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `LTE`                        | Less than or equal to                 | one scalar               | number     | block conditions · any field                                                                                              |                                                                                                                                |
| `MAX_LENGTH`                 | Maximum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY, as `MIN_LENGTH`.                                                                                                  |
| `MIN_LENGTH`                 | Minimum length                        | one scalar               | string     | block conditions · String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio, TextArea, PhoneNumber | STRING-ONLY. A non-string — an array included — is false, so `MAX_LENGTH 0` does not detect an empty list.                     |
| `MISSING`                    | Is not present                        | — omit `value`           | as-is      | block conditions · any field                                                                                              | Literally null or undefined. An EMPTY ARRAY IS NOT MISSING, and neither is `""`, `0` or `false`.                               |
| `NOT_CONTAINS`               | Does not contain                      | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_ENDS_WITH`              | Does not end with                     | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `NOT_EQUAL`                  | Does not equal                        | one scalar               | as-is      | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_IN`                     | Not in                                | a list, as `{{ [ … ] }}` | list       | block conditions · any field                                                                                              | The inverse of `IN`. An empty list — including a binding that failed to resolve — is always TRUE.                              |
| `NOT_IREGEX`                 | Does not match regex case insensitive | one scalar               | string     | block conditions                                                                                                          |                                                                                                                                |
| `NOT_REGEX`                  | Does not match regex                  | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `NOT_STARTS_WITH`            | Does not start with                   | one scalar               | string     | String, Email, Password, Otp, RichText, CodeEditor, SingleSelectDropdown, Radio                                           |                                                                                                                                |
| `REGEX`                      | Matches regex                         | one scalar               | string     | block conditions · any field                                                                                              |                                                                                                                                |
| `STARTS_WITH`                | Starts with                           | one scalar               | string     | any field                                                                                                                 |                                                                                                                                |
| `TIME_IS_AFTER`              | Is after                              | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_BEFORE`             | Is before                             | one scalar               | string     | Time, TimeOfDay                                                                                                           |                                                                                                                                |
| `TIME_IS_EQUAL_TO`           | Is equal to                           | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_AFTER`  | Is equal to or after                  | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |
| `TIME_IS_EQUAL_TO_OR_BEFORE` | Is equal to or before                 | one scalar               | string     | block conditions · Time, TimeOfDay                                                                                        |                                                                                                                                |

<!-- /gen:condition-operators -->

Reading the table:

- **Right-hand side** is what `filter.value` holds. `— omit \`value\``means
the key is not read at all;`a list, as {{ [ … ] }}` means a raw JSON array
  is the wrong form even though it evaluates (see below).
- **Coerced as** is what BOTH sides are converted to before comparing, taken
  from the operator's own runtime declaration. It explains most surprises:
  `string` is why `MIN_LENGTH` returns false for an array, and `number` is why
  an empty string never equals anything (it coerces to NaN). `as-is` means the
  type is inferred from the property rather than forced.
- **Offered on** is which picker a MAKER can choose it from. An operator
  offered on neither is still writable and still evaluates — it just cannot be
  chosen or re-edited in the builder, so a human cannot maintain it. Field-type
  names list the form-field types whose validation menu carries it.

**An operator outside this table is not a degraded condition — it is a dead
one.** The parser looks the name up in a fixed map and THROWS on a miss; the
throw is caught one level up, where the whole condition object — every sibling
leaf and group in the same tree — resolves to `undefined` and reads false.
`ICONTAINS` and `NOT_ICONTAINS` are the pair to know about: they read like
members of the family and appear in old stored configs, and they are not in
the map. Case-insensitive matching is `IREGEX` / `NOT_IREGEX`.

**A value the block never holds is refused.** A leaf whose `property` is a
STATIC StepperV2's `{{ b_<id>['activeStepId'] }}` compares to one of its
steps' `value`s. A manual Tabs' `{{ b_<id>['activeTab']['value'] }}` compares
to one of its tabs' `value`s. Any other literal there, on `EQUAL`,
`NOT_EQUAL`, `IN` or `NOT_IN`, never changes the leaf's answer, so the write
refuses it and names the values the block has. Add the step or tab first, in
the same batch or before it.

## Writing a list for `IN` / `NOT_IN`

Write the list as a `{{ }}` expression, not as raw JSON:

```json
{
  "property": "{{ b_row['context']['item']['fileType'] }}",
  "filter": { "operator": "IN", "value": "{{ ['png','jpg','jpeg','gif','webp','svg'] }}" }
}
```

Every dynamic path in a condition is resolved before the filter runs —
`value` included — and the resolved value keeps its type, so this arrives
at the evaluator as a real array. Binding a list you already have is better
than retyping one: `"value": "{{ e_ds_types['data']['allowed'] }}"`.

A raw JSON array (`"value": ["png","jpg"]`) also evaluates correctly, and
that is what makes it worth naming: it passes every runtime test. What it
does not survive is the builder. The condition panel renders `value` with a
single variable text input — there is no multi-value or chip widget for
`IN` on any surface — and that input shows a blank box for anything whose
`typeof` is `object`, which an array is. So a maker who opens that condition
sees an EMPTY value, and the moment they touch it and press Set, the blank
is saved over the list. Nothing warns. The binding form is a string, so it
renders as its own text, reads clearly, and is written back unchanged.

Two more facts about the list:

- **Both sides are stringified before comparison**, so `1` matches `'1'`.
  Case is not normalised: `'PNG'` does not match `'png'`. If the data's
  casing varies, lower-case the property side.
- **An empty list makes `IN` always false and `NOT_IN` always true** —
  nothing is a member of nothing. A binding that fails to resolve lands
  here, so a mistyped binding silently turns `NOT_IN` into always-true.

## What the operators ACTUALLY return (the trap table)

| Property value → | `null`/`undefined` | `[]`                      | `''`           | `0`      | `false`  | `{}`     |
| ---------------- | ------------------ | ------------------------- | -------------- | -------- | -------- | -------- |
| `MISSING`        | **true**           | false                     | false          | false    | false    | false    |
| `EXISTS`         | false              | **true**                  | **true**       | **true** | **true** | **true** |
| `MIN_LENGTH n`   | true iff n ≤ 0     | **false (not a string!)** | true iff n ≤ 0 | false    | false    | false    |
| `MAX_LENGTH n`   | true iff n ≥ 0     | **false (not a string!)** | true iff n ≥ 0 | false    | false    | false    |

- `MISSING` is literally `value === null || undefined`.
  An EMPTY ARRAY IS NOT MISSING. An empty string is not missing. 0 and
  false are not missing.
- `MIN_LENGTH`/`MAX_LENGTH` are STRING-ONLY — a non-string (including
  an array) returns false via `typeof this.value !== 'string'`.
  `MAX_LENGTH 0` does
  NOT detect an empty array.
- `CONTAINS` is string-only too: both sides go through `.toString()`
  then `String.includes`, and it is case-sensitive — `IREGEX` is the
  case-insensitive substring test. It does not test array
  membership — that's `IN`/`NOT_IN`.
- `EQUAL` compares with strict `===` after per-dataType coercion
  (numbers via `Number()`, empty string → NaN → never equal; objects
  via lodash `isEqual`; mismatched dataTypes are simply not equal).
- A `property` binding that fails to resolve is treated as `undefined`
  → `MISSING` fires, `EXISTS` doesn't.

## RECIPE — "data source returned empty"

Two different reads look identical and mean opposite things, and this
is the recipe's whole job to separate:

| the source | `isLoading` | `data` | the row list inside it |
|---|---|---|---|
| never mounted — manual before its first trigger | missing | missing | — |
| fetching | `true` | missing | — |
| mounted but shut by its own `disabled` condition | `false` | missing | — |
| failed | `false` | missing | — |
| came back with nothing | `false` | present | `[]` |

So **count the rows; never read missing data as empty data.** Only
"came back with nothing" is an empty result; the other four are a
source that has no answer for you yet.

**"Not asked yet" is longer than one frame, and how long depends on the
source's own run settings.** One with `runQueryOnPageLoad` on is queued
before any block mounts, so it is only unasked for the first render.
With the flag off — the default — it is queued by the block that reads
it, on that block's own mount, so the page draws at least once with the
block present and the source untouched. That is the window an empty
state must not fire in, and it is wide enough to see.

**The row count does not live at `data['length']`, and this is the
mistake that makes an empty state unreachable.** `data` is the whole
adapted response, an object, and the row list sits INSIDE it at a path
that particular source decides — `['data']['objects']` for a
fetch-records source, `['data']['content']` for others. `['length']` on
the envelope is `undefined` forever, so an `EQUAL "0"` leaf written
against it never fires and the empty state never shows.

So the count leaf is **whatever expression you bound the rows to, plus
`['length']`** — the same path, never a shorter one. Resolve it with
`get_data_source_output_schemas` rather than guessing. `MAX_LENGTH 0`
does not work on arrays either, so the length has to be read directly:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "false" }
    },
    { "property": "{{ e_<dsId>['error'] }}", "filter": { "operator": "MISSING" } },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } },
    {
      "property": "{{ e_<dsId>['data']['objects']['length'] }}",
      "filter": { "operator": "EQUAL", "value": "0" }
    }
  ]
}
```

`['objects']` there is the example source's path, not a constant.
Replace it with the one your rows are bound to.

Why it holds: the response arrived with an empty list → `data` exists,
the count is 0 → both leaves fire. A non-empty list → the count leaf is
false. No response at all → the `EXISTS` leaf is false, whatever
`isLoading` says, so nothing fires while a source is waiting, gated or
broken.

**`isLoading` is not `true` before a source is asked — it is missing.**
The flag only exists once the request is queued, so until then there is
no flag and no data. `EQUAL false` reads false against a missing value,
so the first leaf happens to block the empty state there. Do not lean
on that alone.

**`EXISTS` is the leaf that covers a source nobody has asked to run**,
and it is the only leaf that covers both halves of that case. The two
halves read differently, which is why `isLoading` alone cannot do the
job: a manual source before its first trigger has no store entry at
all, so `isLoading` is MISSING; one that mounted and is held shut by its
own `disabled` condition has an entry and reads `false`. Neither has
data, and in both the empty state would show permanently rather than
for a frame.

Do NOT reach for `data MISSING` here. It fires on four of the five rows
above and the reader cannot tell which, so an empty state written that
way announces "nothing found" before anything has been asked for.

## RECIPE — "still waiting"

The mirror of the one above, for a `Loader` or a skeleton. `isLoading`
alone is not enough, and the unasked window is why: there is no flag
yet, so `EQUAL true` is false and the loader is DARK in exactly the
stretch it exists for. That stretch is the first render for a source
with `runQueryOnPageLoad` on, the first render plus its block's mount
for one with the flag off, and open-ended for a manual or gated source.
Cover both with an OR:

```json
{
  "operator": "OR",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "MISSING" } }
  ]
}
```

This is the one place `data MISSING` is the right leaf: "no data yet"
is exactly what a loading state is for, and it is the only one of the
two that is true before the source has been asked. On a manual source, decide which
you want in the untriggered window — a loader, or a prompt to run it —
because this shape chooses the loader, and holds it for as long as
nobody triggers the source.

## RECIPE — the opposite condition, written out

Every loader instruction in the corpus says to give the real content
"the opposite condition", and this is what that looks like. **There is
no `NOT` group and no negation wrapper** — groups take only `AND` and
`OR` — so an inverse is built by hand, swapping the group operator and
each leaf for its opposite. Getting this wrong shows the loader and the
content at the same time.

The two leaf inverses you need here:

| leaf | its opposite | against a MISSING value |
|---|---|---|
| `EQUAL` `"true"` | `NOT_EQUAL` `"true"` | `EQUAL` is false, so `NOT_EQUAL` is TRUE |
| `MISSING` | `EXISTS` | `MISSING` is true, `EXISTS` is false |

So the mirror of the OR above is an AND, not another OR:

```json
{
  "operator": "AND",
  "filters": [
    {
      "property": "{{ e_<dsId>['isLoading'] }}",
      "filter": { "operator": "NOT_EQUAL", "value": "true" }
    },
    { "property": "{{ e_<dsId>['data'] }}", "filter": { "operator": "EXISTS" } }
  ]
}
```

**A failed source spins the loader forever**, because `data` is missing
on an error too and the OR cannot tell a failure from a wait. With
three siblings — loader, error, content — gate the first and last on the
error as well, and the three become mutually exclusive:

| sibling | `visibility` condition |
|---|---|
| loader | `AND(` `error` MISSING `,` `OR(` `isLoading` EQUAL `"true"` `,` `data` MISSING `))` |
| error | `error` EXISTS |
| content | `AND(` `error` MISSING `,` `isLoading` NOT_EQUAL `"true"` `,` `data` EXISTS `)` |

Groups nest, so the loader's `OR` goes inside its `AND` as one entry of
`filters` — the same `{operator, filters}` shape, one level down.

Error state stays simple: `{{ e_<dsId>['error'] }}` `EXISTS`.

## Edge cases

- `{type:'boolean', payload:true|false}` — returned as-is; this is
  what a plain checkbox toggle stores.
- Empty `filters: []` array — evaluates by group operator: empty AND
  → TRUE (MatchAll), empty OR → FALSE (MatchNone); and a group with NO
  `filters` key at all evaluates FALSE (the builder path bails before
  the operator is consulted).
  Still never WRITE an empty
  group (give every group at least one leaf) — but when READING old
  configs, know an empty-AND group is an always-true condition, not a
  broken one.
- Which props accept `{type:'boolean'|'filter', payload}` condition
  objects — the enumerable set: `disabled` (near-universal on
  interactive blocks, but not on a web SingleSelect: its
  `appearance.disabled` takes only `true`/`false` or a `{{ }}` binding,
  and a condition object there is refused), `loading` (Button, ButtonGroup options,
  IconButton, TextInput, TemplateComponent, Table save/toolbar
  actions), `readOnly` (Form + form fields), `error` (Tabs, per-tab),
  and Table custom-cell conditional formatting's `conditions`. The
  runtime recognizes the shape only under these keys.
  `visibility` is the OTHER
  grammar — `{value: true|false|'conditions', conditions}` — common to
  all blocks; never conflate the two shapes.
=== concepts/functions ===
---
title: "Page functions — `page.properties.pageFunctions`"
type: reference
surface: concept
---

# Page functions — `page.properties.pageFunctions`

A **page function** is a named, reusable JavaScript snippet that lives on the
page. It runs, produces a value, and that value is readable from any binding
elsewhere on the page. Think of it as a computed field: you write the logic
once, and blocks/variables/other functions read its output by id.

Stored as an id-keyed map at `page.properties.pageFunctions`.
Each entry's
id starts with `func`.

## The stored shape — every key

The value under each id is a `JavaScriptFunction`:

| Key | Type | Who writes it | Meaning |
|---|---|---|---|
| `id` | string | TOOL | `func…` id, also the map key. Set by the tool, never by the agent. |
| `createdTime` | number | TOOL | epoch ms, stamped at create. |
| `name` | string | agent (optional) | display label, e.g. `Mask_DOB`. Used by the builder UI and for uniqueness; **not** how the function is referenced. Omit it and the tool auto-names (`function<N>`). |
| `functionBody` | string | agent (required) | the JavaScript to run — see below. |
| `dataSourceIds` | string[] | TOOL (derived) | ids of the automatic data sources the body reads. The tool scans `functionBody` and computes this on every create and update. It is not an input: `create_page_functions` and `update_page_functions` refuse the key. |
| `dpOn` | `[{id, p:[…]}]` | TOOL | dependency ledger, computed on every write. **Never hand-write it.** See concepts/dependency-bookkeeping.md. |
| `parentId` | string | agent (optional) | id of the explorer folder the function sits in (`create_folders`); omit it for the top level. Folders are one level deep — see `concepts/folders.md`. |
| `runBehaviour` | `'manual'` \| `'automatic'` | agent (required on create) | when the function runs (see below). `create_page_functions` refuses a function without it; an absent value on a stored function behaves as automatic. |

Minimal illustrative entry (the live shape comes from the read tools):

```json
"func_iPZON": {
  "id": "func_iPZON",
  "name": "Mask_DOB",
  "createdTime": 1747645757997,
  "functionBody": "…return { \"maskDob\": dob };",
  "dataSourceIds": ["e_680e53d87df99b640811d327"],
  "dpOn": [{ "id": "var_gHQCb", "p": ["var_gHQCb['value']"] }]
}
```

## The `functionBody` contract

The body is a **script, not a declared function** — it runs top-to-bottom and
must end with a `return` statement. Whatever it returns becomes the function's
output value.

Two things share the body:
1. **Plain JavaScript.** You can declare helper functions, loops, etc.
2. **`{{ … }}` bindings, inline.** Live values are pulled in with the same
   binding syntax used everywhere else. Before the script runs, the braces are
   stripped and what was inside them runs as plain JavaScript, with the page's
   blocks, data sources and variables in scope by id. It is not resolved to a
   value first.
   Example from a real body:
   `const dob = maskDob({{ e_680…['data']['dob'] }}, {{ var_gHQCb['value'] }});`
   Those `{{ … }}` expressions are exactly what `dpOn` gets derived from.

   So a path through a missing key THROWS and the whole function fails (see
   **Errors** below), where the same path in a block binding only resolves to
   nothing. Bind the part that always exists and guard the rest in the script:
   `const start = {{ b_filters['state'] }}?.dateTimeFilter?.epoch?.startTime;`

Return an **object** to expose several named results at once — the common
pattern is `return { maskDob: dob };`. A bare
value works too; consumers just read `['value']` directly.

**Synchronous only.** The runtime evaluates the body synchronously and captures
the returned value — there is no `await` of the function itself.
Return a resolved
value; do not rely on the body awaiting async work.

**Errors** are caught: on a thrown error the function's `value` becomes
`undefined` and an `error: { message, stack }` is recorded instead.

**`window` is not the real window.** A page function sees the same restricted
`window` an `executeScript` sees, with no copy of `window.<name>` of its own. A
name is there only if a script on the page copied it first, and then it keeps
that first value. Read a browser global as `globalThis.<name>`, or hand a value
over through the DOM (a `data-` attribute read with `document.querySelector`).

## How other config reads the result

Reference the function **by its id, at the top level of a binding**, then
`['value']`, then (if the body returned an object) the key you want:

```
{{ func_iPZON['value']['maskDob'] }}
{{ func_32fth['value'] }}
```.
Note:

- Referenced by **id, not name**. Renaming a function does not change how
  consumers read it; consumers key off the `func…` id.
- `['value']` is the returned value; `['error']` holds the failure if it threw.
- `{{ __PAGE_FUNCTIONS__['func_…']['value'] }}` also resolves but is a
  wrapper alias —
  prefer the bare id.

## Automatic vs manual (`runBehaviour`)

- **Automatic** (default when `runBehaviour` is absent or `'automatic'`):
  the function is mounted and **re-runs by itself** whenever a value in its
  `dpOn` changes or its body is edited, debounced ~300ms; it waits for any
  automatic data sources it depends on to finish loading first.
  Every
  fixture function relies on this default (no `runBehaviour` set).
- **Manual** (`runBehaviour: 'manual'`): **not** auto-mounted; it only runs
  when something explicitly triggers it.
  The trigger is the `triggerFunction` action, whose payload is just
  `{ functionId }`.
  So a manual function needs a caller (a block event wired to `triggerFunction`)
  or it never runs.

`create_page_functions` needs `runBehaviour` on every function and refuses one
without it, so choose: `'manual'` when the function should run only when
something triggers it, `'automatic'` otherwise. An absent value on a function
that is already stored behaves as automatic.

## Page scope vs app/global scope

Everything above is **page scope** — functions on one page's
`page.properties.pageFunctions`, visible to that page only.

There is also an **app/global scope**: the same `JavaScriptFunction` shape,
available across pages. The global page is an ORDINARY page entity — see
`concepts/global-page.md` — with its own `properties.pageFunctions` map. The
interface record's `Interface.appFunctions` is never read or written; the
global page's `pageFunctions` is where app-level functions actually live.

**Our create/update/delete tools write whichever page's id you pass them.**
Point `apply_page_edits`' `pageId` at the global page's id
(`e_global_<interfaceId>`, from `get_app_overview`) to author an app-level
function — the same `create_page_functions` step, on that page instead of
one of its own.

**A public page cannot read app functions or app variables.** A page anyone
can open without signing in loads without the global page, so every
`func_<id>` and `var_<id>` declared there resolves to nothing on it, silently.
Anything a public page needs — its constants, its validator — is declared on
that page itself, even when a second public page repeats it.

## Write the body so a person can read it

A function body is code a person will open to debug the page, so format it
like code, whether it is manual or automatic:

- **one statement per line**, ending in `;`;
- **two-space indent** inside every `{ … }`, one level per nesting;
- a returned object spread over several lines, one key per line;
- no `\n` packed into one long line, no whole body on a single line.

```js
const email = ({{ var_email['value'] }} || '').trim();
const isValid = new RegExp({{ var_EMAIL_PATTERN['value'] }}).test(email);

return {
  email: {
    valid: isValid,
    error: isValid ? '' : {{ var_MSG_INVALID_EMAIL['value'] }},
  },
  canContinue: isValid,
};
```

**A function takes no arguments.** `triggerFunction` sends only the
function's id, so a body cannot be handed a value. It reads what it needs from
page state — variables, block values, data sources, page inputs — through
`{{ }}`, which is also what makes it re-runnable from any trigger.

**Prefer a page function to an inline script.** A body is stored once, read
back, re-run on demand, and its result is readable by every block. An
`executeScript` action, or logic written inline in a binding, is a last resort
for the case no block, action or page function covers —
`actions/execute-script.md` says when that is. `concepts/data-layer.md` shows
how one page's constants, validator and blocks fit together.

## What the tools do vs what the agent supplies

Three verbs exist and are registered:

- **create** — agent supplies `functionBody` (required), `runBehaviour` and
  optional `name`, `parentId`. Tool generates `id`, `createdTime`, resolves a
  unique `name`, and computes `dpOn` and `dataSourceIds` by scanning the body
  — `dataSourceIds` is never an input the agent passes.
- **update** — agent supplies `id` and a `set` of
  `{ name?, functionBody?, parentId?, runBehaviour? }`. Tool recomputes `dpOn`
  and `dataSourceIds` from the new body every time (full replace, never
  merged).
- **delete** — agent supplies `id`.

The agent's job is `name` and `functionBody`. `id`, `createdTime`, `dpOn` and
`dataSourceIds` are all tool-owned — see concepts/dependency-bookkeeping.md
for why the agent must never write any of those derivations by hand.

update and delete return a `danglingRefs` list — block/function ids whose text
still calls the old name after a rename, or references a deleted function. It is
a **report, not a refusal**: the write goes through; the agent should read the
list and fix stale references.

## Shaping data for a block: a manual function, bound by plain reference

When a block needs data reshaped — filtered, sorted, grouped, renamed,
totalled — do the work in a page function and bind the block to its result
with a plain reference. Never write the logic into the block's own binding:
no `filter`/`map`/`sort`/`reduce` chains, no arrow functions or `function`
bodies, nothing with more than one statement. A plain reference is one read —
`{{ func_<id>['value'] }}`, `{{ e_<dsId>['data'] }}`, `{{ var_<id>['value'] }}` —
and a short display expression (joining two fields, one ternary) is still fine.

**Why.** An expression in a block's binding is evaluated again every time
anything it reads changes, and once per ROW when the block sits inside a
Repeatable's row template — a filter-and-sort chain there runs for every row
on every keystroke. It is also unreadable in the block's config and cannot be
shared: a second block wanting the same list repeats it. A manual function
runs once per trigger, stores one result, and every block bound to it reads
that result.

The recipe, in order:

1. **Create the function with `runBehaviour: 'manual'`.** Its body reads its
   inputs through `{{ }}` and returns the shaped value. Take the record path
   from `get_data_source_output_schemas`; the one below is illustrative.

   ```js
   const rows = {{ e_<dsId>['data']['records'] }} || [];
   const term = ({{ b_<searchId>['value'] }} || '').toLowerCase();
   return rows
     .filter(function (row) { return String(row['name']).toLowerCase().includes(term); })
     .sort(function (left, right) { return String(left['name']).localeCompare(String(right['name'])); });
   ```

2. **Trigger it with `triggerFunction` (`{ functionId }`) at every point its
   inputs change** — wire it to each of these that applies:
   - the data source's own `onSuccess`, when the body reads a data source.
     `onPageLoad` fires before any page-load query has returned, so a function
     triggered only there reads an empty source (concepts/data-source-events.md);
   - the page's `onPageLoad`, when it reads only page variables, page inputs or
     storage;
   - the input that should re-run it — a search field's `onChange` (the field's
     own value is already updated when its `onChange` actions run), a filter's
     change, a tab change.
3. **Bind the block to the plain reference**, as one whole-string binding so a
   list stays a list: `content.data: "{{ func_<id>['value'] }}"`.

Until the first trigger the function's value is empty, so a block bound to it
renders empty — that is what the `onSuccess` / `onPageLoad` trigger is for. An
automatic function would also re-run on its own, but it re-runs whenever
anything its body reads changes; manual makes the run points the ones you
chose.

## Traps

- **Do not shape data inside a block's binding.** Filter/map/sort/reduce
  chains and function bodies belong in a manual page function, triggered on
  load or `onSuccess` and on the input that changes it; the block binds
  `{{ func_<id>['value'] }}`. See the section above.
- **Do not reference a function by name in bindings.** Consumers use the
  `func…` id (`func_x['value']…`). The `name` is a label only.
- **Do not hand-write `dpOn` or the `dataSourceIds` derivation.** dpOn is
  recomputed on every write; a hand value drifts and breaks reactivity.
- **`dataSourceIds` is derived, not an input.** The tool scans `functionBody`
  for automatic data sources it reads and recomputes this on every create and
  update, and both steps refuse the key if you send it. A data source the
  context could not read is dropped from the derivation with a warning, so a
  reference to it stays unlinked and the function will not re-run when that
  source refreshes.
- **End the body with `return`.** No return means the value is `undefined`.
- **Don't rely on async.** The body runs synchronously; return a resolved value.
- **A manual function with no trigger never runs.** If you set (or need)
  `runBehaviour: 'manual'`, something must call `triggerFunction`.
- **Empty `functionBody` is refused** by both create and update.

## See also

- `concepts/data-layer.md` — writing a page's rules once: constants, one
  validator function, and blocks that only read its result.
- `concepts/bindings.md` — the read forms, and why a block binding stays a
  plain reference.
- `concepts/global-page.md` — where app functions and app variables live, and
  why a public page cannot read them.
- `concepts/folders.md` — the one-level folders a function can sit in.
- `actions/trigger-function.md` — the action that runs a manual function.
- `actions/execute-script.md` — the inline script, and why it comes last.
- `concepts/dependency-bookkeeping.md` — `dpOn`, which the tools write.
=== blocks/stack ===
---
title: 'Stack — lay children out in a row or a column'
type: reference
surface: block
generatedFrom: packages/blocks/src/Stack/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Container, Card, Repeatable
---

# Stack — lay children out in a row or a column

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Stack` — builder label "Stack", category Layout.
- **Kind:** parent.
- **Not to be confused with:**
  - `Container` — the page-level layout box with its own responsive grid. Stack is the everyday flexbox; reach for Container when you need the grid.
  - `Card` — a Stack with framing — border, background, shadow, and an optional header/footer. If you are adding a border and a background to a Stack, you probably want a Card.
  - `Repeatable` — renders one template block once per row of data. A Stack holds a fixed, hand-placed list of children; a Repeatable generates them.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Container, and the most-used block on the platform.** `create_block` with
`componentType: "Stack"` gives you a column with `gap-md` between children and
no framing of its own — no border, no background, no shadow. Reach for Card
instead when you want the framing.

A Stack-like container takes MANY children in one `create_block` call through
`children[]`, each child node carrying its own `tempId`. That is the cheap way
to build a layout; creating the parent and then adding children one call at a time
costs a round trip each.

To put a block into a Stack that already exists, pass
`placement.insertPos` as an index string — `"0"` for first, `"2"` for third,
omitted to append. Reordering later is the same gesture: move the block to a new
index rather than rewriting `content.blockIds`, which is refused.

No slots, no methods of its own, and every event is wired by hand — nothing is
pre-attached.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Stack/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.blockIds` | list |  |  | The ordered children, and the one key here. It is parent-child WIRING rather than a value: `create_block` and `update_blocks` refuse a write to it, so children are added, moved and removed through placement instead. The list always ends with the sentinel `"__PLACEHOLDER__"`, which is the builder's trailing drop target and not a child — a Stack holding nothing stores exactly `["__PLACEHOLDER__"]`, and an appended child lands just before it. Order in this array IS render order. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.alignItems` | enum-closed: flex-start, flex-end, center, baseline, stretch |  |  | Alignment across the axis children are NOT laid along: on a `column` Stack it positions them horizontally, on a `row` Stack vertically. Flipping `direction` therefore swaps what this controls without changing the stored word. Seeded `stretch` on web, so children fill the cross axis unless you say otherwise, and `flex-start` on mobile. The panel offers flex-start, center, flex-end and stretch; `baseline` is stored-legal and passes through to CSS. |
| `appearance.customStyles` | any |  |  | A flat object of camelCase style properties, merged over the styles from `appearance.styles` — a property set here wins over the same one set there — and under `appearance.effects`, which wins over both. On a WEB app, WRITE IT HERE: nothing else fills this key in and nothing clears it, so a hand-written value is the only value it will ever have, and `additional.customCSS` will not reach it because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the key is a mirror of `additional.customCSS`, whoever put that string there — the next builder save regenerates it from that string and deletes it when the string is gone. So a Stack that arrives with this key already filled got it from its own `additional.customCSS`, and the way to change it is to edit that string at the block root, not this key. `linearGradient` and `blurConfig` in here are not style properties: they paint a gradient layer and a blur layer. `keyboardConfig` and `backgroundImagePosition` do something on mobile only — on a web app they are not stripped out, so they ride into the inline style as unknown CSS properties: no effect, but a stray property a reader may find there and not recognise. |
| `appearance.direction` | enum-closed: row, row-reverse, column, column-reverse |  |  | The main axis. `row` lays children left-to-right, `column` top-to-bottom; absent behaves as `column` at the CSS level, and every new Stack is seeded `column`. The two `-reverse` values are stored-legal and render on their own, but they are NOT how the builder expresses reversal — it stores a plain axis and flips `reverseOrder`. Prefer that, because the two settings do not compose: see the note on `reverseOrder`. |
| `appearance.effects` | list |  |  | Layered shadows and blurs, applied in array order. Each entry is `{ id, type, visible?, … }` where `type` is exactly one of `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`. The two shadows carry `x`, `y`, `blur`, `spread` and `color`; the two blurs carry `blur` alone. A stored drop shadow looks like `{ "id": "e1", "type": "drop-shadow", "x": 0, "y": 4, "blur": 4, "spread": 0, "color": { "custom": "#00000040" } }` — that object form is what the picker writes, and a bare hex string works too. `visible: false` keeps the row and stops it painting. A `layer-blur` or `background-blur` radius is HALVED before it reaches CSS, so write double what you want; a shadow's `blur` is used as written. A colour outside hex and the background palette silently becomes opaque black, and a number that does not resolve silently becomes 0. An empty array is the same as no key: the block renders down a separate effect-free path until at least one entry exists. The builder only shows this control on MOBILE app types, but nothing gates it at runtime — effects written into the JSON of a web page DO render. |
| `appearance.justifyContent` | enum-closed: flex-start, flex-end, center, space-between, space-around, space-evenly |  |  | Distribution along the axis children ARE laid along, so it too swaps meaning with `direction`. Seeded `flex-start`. The panel offers flex-start, center, flex-end and space-between; space-around and space-evenly are stored-legal and reach CSS unchanged. Spacing children evenly needs real free space on the main axis — inside a Stack sized to its content every value here looks identical. |
| `appearance.reverseOrder` | boolean |  |  | Reverses the child order along the current axis. Only a `direction` of exactly `row` stays horizontal when this is on — with `row-reverse`, or with no `direction` at all, you get a COLUMN in reverse. So pair it with a plain `row` or `column` and never with a `-reverse` value. Absent behaves as false. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Stack's own style panel offers padding, margin, gap, width, minWidth, maxWidth, height, minHeight, maxHeight, position, overflow, layout, borderRadius, borderColor, borderWidth, borderStyle, borderStroke, backgroundColor, backgroundImage, backgroundSize, backgroundRepeat, boxShadow, flexWrap and breakAfter. Read a key's legal values with `get_style_options` — each key decides its own shape, and a wrong token renders nothing without reporting anything. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.wrapContent` | boolean |  |  | True lets children flow onto another line when they overrun the main axis; false or absent keeps them on one line, where they shrink or overflow instead. It is applied as a class rather than through `styles`, so it wins over a `flexWrap` written into `appearance.styles`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A raw `{{ }}` boolean string is not a condition object and does nothing there.
- Events are stored at the block root as `block.events`, never under appearance. The builder renders its event editor inside the appearance panel and strips the `interactions` key back out on save, so an `appearance.interactions` written by hand is dropped. Wire events with `update_event_actions` and read the legal set with `get_interaction_options`.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** an ordered list. Children live at `content.blockIds`.
- **Addressing:** `placement.insertPos` is an index STRING — `"0"` puts the block first, `"2"` third, and omitting it appends. It is an index into the child list, not a slot name.
- **Accepts:** any block, at any depth.
- **How many:** unlimited.
- **Notes:** The list always carries a trailing `"__PLACEHOLDER__"` sentinel, which is the builder's drop target rather than a child, so an empty Stack still stores one entry. Appended children land just before it. Move a block to reorder; `content.blockIds` itself is refused.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks anywhere in the Stack, except on a Button, IconButton, Link, Checkbox, RadioButton or Toggle inside it: those mark their own click as handled and this event skips it, so a control inside a clickable Stack never also fires it. A nested Stack with its own `onClick` does not mark the click, so a click on it fires BOTH Stacks' `onClick`. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the Stack. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Stack writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.appearance.direction }}` reads
back the word you set; a key holding a `{{ }}` expression hands back that
expression's TEXT rather than its value, and to get the value you read the thing the
expression itself reads.

There is no user data in a Stack, so this is worth knowing mainly to avoid hunting
for a value it never holds — a Stack is a box, and what you want to read is almost
always on the block inside it.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Stack",
  "content": {
    "blockIds": [
      "__PLACEHOLDER__"
    ]
  },
  "appearance": {
    "direction": "column",
    "alignItems": "stretch",
    "justifyContent": "flex-start",
    "reverseOrder": false,
    "styles": {
      "gap": {
        "all": "gap-md"
      },
      "backgroundColor": "bg-transparent",
      "padding": {
        "all": "p-0"
      }
    },
    "wrapContent": false,
    "theme": "inherit"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Which axis a setting acts on is decided by `direction`, and the stored word does
not change.** On a `column` Stack, `alignItems` is horizontal and
`justifyContent` is vertical. On a `row` Stack it is the other way round. So
flipping `direction` silently re-points both of them, and a layout that was
centred horizontally is now centred vertically. Re-read both whenever you change
the axis.

**Reversal is a flag, not a direction.** Store `direction: "row"` with
`reverseOrder: true`. Storing `direction: "row-reverse"` AND
`reverseOrder: true` gives you a COLUMN, because the reader only treats the exact
string `row` as horizontal and sends everything else down the column branch.

**`justifyContent` needs free space to do anything.** A Stack sized to its
content has none, so `space-between` looks identical to `flex-start`. Give the
Stack a width or height through `appearance.styles` first — that is usually the
real fix when a distribution setting appears to be ignored.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.blockIds` — Writing or reordering `content.blockIds` directly. It is refused — reorder by moving a block with `placement.insertPos`, which takes an index string like `"0"`.
- `content.blockIds` — Counting `"__PLACEHOLDER__"` as a child, or binding to it. An empty Stack has one entry and no children.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Spacing children.** Gap between children is `appearance.styles.gap`, not a margin on each child. A new
Stack is seeded `{ "gap": { "all": "gap-md" } }`.

`gap` is a DIRECTIONAL style, so its value sits under a direction key rather than
at the key itself — `{ "all": "gap-md" }` applies to both axes. Call
`get_style_options(["gap"])` for the token list and a copy-ready example; the
same call answers `padding` and `margin`, which are directional too.

**Making a Stack scroll.** It needs `appearance.styles.overflow` set to scroll or auto AND a height it
cannot grow past. That height comes from the Stack's own `appearance.styles.height`
or `maxHeight`, or from its parent: inside a `column` Stack whose own height is
fixed, a scrolling child with no height of its own shrinks to the room its siblings
leave and scrolls the rest. A Stack with `overflow` whose parent grows with its
content has nothing to overflow and never scrolls, which is the usual reason a
scroll setting looks ignored.

**A full-height root that clips scrolls nothing.** A page root set to `height:
h-full` with `overflow` clip or hidden is exactly one screen tall and cuts off
whatever is below it. Content past the fold is then reachable only when a column
inside it scrolls: give that column `overflow: { "y": "overflow-y-auto" }`. Nothing
reports the clipped content, so check this on any long page built on such a root.

**Effects render on web, whatever the panel shows.** The builder only exposes the effects control on MOBILE app types, so a web Stack has
no UI for it. The runtime has no such gate — it routes any Stack with at least one
entry in `appearance.effects` down the effects render path regardless of app
type. Effects written into the JSON of a web page DO render.

An EMPTY array is not the same as a configured one: with no entries the block
takes a separate effect-free path, so `effects: []` costs nothing and shows
nothing.

**Events are all yours.** Nothing is pre-wired on a Stack, so every event on one is an event you added.

Making a whole section clickable is a normal use of `onClick` here, and the block
picks up a pointer cursor and a hover treatment once an `onClick` exists.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
=== blocks/loader ===
---
title: 'Loader — show that something is loading'
type: reference
surface: block
generatedFrom: packages/blocks/src/Loader/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Typography, Stack, Image
---

# Loader — show that something is loading

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Loader` — builder label "Loader", category Basic.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Typography` — a Loader has no text. If the wait needs a message beside it, that is a Typography next to the Loader, usually both inside one Stack with the same visibility condition.
  - `Stack` — what you put a Loader and the real content into so they can swap. The Loader is only the indicator; the swap is two visibility conditions on two siblings.
  - `Image` — if what you want is a static placeholder graphic rather than an animated one. A CONTENT loader always shimmers.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Loader"` gives you a spinning
arc at `md`, sized to fit its own content. No children, no slots, so everything
can be set on the create call.

Two decisions, in this order. `appearance.type` picks the indicator —
`DEFAULT` for the arc, `AI` for the animated mark, `CONTENT` for a skeleton
placeholder. Then `block.visibility` decides when it shows, and that is the only
thing that ever starts or stops it.

A `CONTENT` loader needs a real `appearance.styles.height` in the same call or
it draws nothing. `DEFAULT` and `AI` are fine as they come.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Loader/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content` | object |  |  | Loader stores nothing here, and a new one is seeded `{}`. There is no content panel at all — every setting is on `appearance`, and the block-level `visibility` is what turns the loader on and off. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.contentStyle` | enum-closed: dashed, solid |  |  | Which skeleton you get, read only while `appearance.type` is `CONTENT`. Only the exact value `solid` gives the single filled block; `dashed` and an absent key both give the rows of shimmer bars, and so would a third value, which is why one is refused here rather than left to render as bars under a name that promised something else. The two differ in what else they read: the solid one takes `appearance.styles.borderRadius` and rounds itself to `rounded-md` when you set none, while the bars keep a fixed rounding and ignore the radius. Both take `appearance.styles.backgroundColor`. On a `DEFAULT` or `AI` loader this key is stored and ignored. |
| `appearance.size` | any |  |  | How big the spinning arc is: xxs, xs, sm, md, lg, xl, giving diameters of 16, 20, 32, 48, 56 and 64 pixels. Read ONLY while `appearance.type` is `DEFAULT`; the AI mark and the skeleton ignore it entirely, and there is no way to resize the AI mark at all. Absent is not the same as the seeded value: a new loader is seeded `md` (48px), but a loader with the key removed falls back to `sm` (32px). A theme can replace this list with its own sizes, so a value outside it may be real on one app and leave the spinner at its natural size on another — which is why a name the stylesheet does not know is not refused. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object, and the only place a CONTENT loader can get the height it cannot render without. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The box around the indicator: `width`, `height`, `layout`, `margin`, `overflow`, `rotation` and `visibility` apply on every type, and `minHeight` is stored here too even though the builder does not offer it. Two keys are special and only reach the skeleton. `backgroundColor` is the shimmer colour and does nothing on `DEFAULT` or `AI` — it never paints the box either, so setting it on a spinner produces no colour anywhere. On a `CONTENT` loader always set it: left out, the skeleton takes the skeleton colour the theme sets, which in the default theme is a near-white grey that does not show on a white surface, so the loading state reads as a blank gap. A background token such as `bg-quaternary`, or `{ "custom": "#E9E9E9FF" }`, shows. `borderRadius` rounds the `solid` skeleton, is dropped by the `dashed` one and by `AI`, and lands on the spinner where a round arc has nothing to round. Resolve the value shapes with `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.type` | enum-closed: DEFAULT, AI, CONTENT |  |  | Which indicator you get, and it decides which of the other keys are read at all. `DEFAULT` is a spinning arc sized by `appearance.size`. `AI` is a fixed 24x24 animated mark that reads NOTHING else — not the size, not the skeleton colour, not the corner radius. `CONTENT` is a shimmering skeleton placeholder shaped by `appearance.contentStyle`. Absent gives `DEFAULT`. A fourth value is refused here, and the reason is that it would not LOOK wrong if it landed: anything the platform does not recognise renders as the spinner, so a loader meant to be a skeleton would quietly be a spinner instead. Switching an existing loader between `CONTENT` and the other two also changes what sizing it needs — see `appearance.styles`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` and takes a condition object — see `ai-editing/condition-objects.md`. On a Loader it is the whole runtime story: the block has no link to any loading flag and never hides itself, so it animates for as long as it is visible. Bind the condition to whatever is actually loading, and give the content it stands in for the opposite condition so the two swap. **`isLoading` EQUAL `true` on its own is not that condition, and it is the shape that goes dark in exactly the window this block exists for.** A data source has no `isLoading` at all until its request is queued, so before that the leaf is false and the Loader is invisible while the page has nothing to show. Cover the unasked window too — `OR` the loading leaf with a MISSING test on the response. The worked pair is in `ai-editing/condition-objects.md`; do not write the one-leaf version. A condition written at `appearance.visibility` does nothing; `appearance.styles.visibility` is a plain style toggle, not the gate.
- Loader takes no events and declares no methods of its own, so nothing can be wired to it. Neither half of its panel declares an event menu. The only thing readable off a Loader is its own STORED config, as written rather than as rendered — there is no `isLoading` on it, because that flag belongs to whatever is loading.
- Any string key at the appearance root that Loader does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. Only the `DEFAULT` spinner does this — the AI mark and both skeletons drop them — so carry an unfamiliar appearance key forward rather than stripping it.
- On native the skeleton reads `appearance.styles.backgroundColor` and `appearance.styles.borderRadius` too, with its own rules for which values it takes, given in `native/blocks/loader`. The type, the spinner size and the box styles apply there as well.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
— none
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
A Loader writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.appearance.type }}` reads back
the word you set; a key holding a `{{ }}` expression hands back that expression's
TEXT rather than its value, and to get the value you read the thing the expression
itself reads.

There is no `isLoading` on a Loader to read. The loading flag you want belongs to
whatever is loading, not to the indicator showing it.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Loader",
  "content": {},
  "appearance": {
    "type": "DEFAULT",
    "size": "md",
    "styles": {
      "width": "w-fit"
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**`appearance.type` decides which other keys mean anything, and the ones it
switches off are switched off silently.** Check this table before setting a key
you have used on a different type of loader.

| | `DEFAULT` | `AI` | `CONTENT` |
|---|---|---|---|
| `appearance.size` | sizes the arc | ignored | ignored |
| `appearance.contentStyle` | ignored | ignored | picks bars or block |
| `styles.backgroundColor` | paints nothing at all | paints nothing at all | the shimmer colour |
| `styles.borderRadius` | nothing an arc can show | ignored | rounds the `solid` one only |
| the other `styles` keys | size the box | size the box | size the box AND the skeleton |

The `AI` mark reads none of them — it is a fixed 24x24 and no setting changes
it.

**Changing the type of a loader that already exists means rewriting its size in
the same call.** The two shapes want opposite boxes: `CONTENT` wants
`styles.width: "w-full"` with `styles.height: { "custom": "68px" }` and
`styles.minHeight: { "custom": "12px" }`, while `DEFAULT` and `AI` want
`styles.width: "w-fit"` and no height. Leave the old sizing behind and you get
either a skeleton with nothing in it or a spinner floating in a 68px box.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content` — Writing anything under `content` — a message, a label, an `isLoading` flag. Loader has no content keys; the settings are on `appearance` and the on/off switch is `block.visibility`.
- `appearance.styles` — Setting `appearance.type: "CONTENT"` and leaving the sizing alone. A skeleton draws itself to the height the block actually occupies, and a loader seeded `width: "w-fit"` has none — so it renders NOTHING, silently. Give it `styles.width: "w-full"` and a real `styles.height` in the same call; the builder uses `{ "custom": "68px" }` with `minHeight` `{ "custom": "12px" }`.
- `appearance.styles` — Setting `styles.backgroundColor` on a `DEFAULT` or `AI` loader to give it a coloured panel. It paints nothing — not the indicator and not the box. Only the CONTENT skeleton reads it.
- `appearance.type` — Setting `appearance.size` on an `AI` or `CONTENT` loader. Only the `DEFAULT` spinner reads it — the AI mark is a fixed 24x24 and cannot be resized, and a skeleton takes its size from `appearance.styles`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a loader appear only while something loads.** Build it as a PAIR of siblings: the Loader and the real content, each with the
opposite `block.visibility` condition, so one replaces the other. A Loader is
not a wrapper — nothing renders in its place, and there is nothing to put inside
it.

Visibility SHOWS on true, so the Loader's condition describes the LOADING state
and the content's describes the loaded one. Both are ordinary condition objects;
the shape, the operator list and the traps are in
`ai-editing/condition-objects.md`.

Get the direction backwards and the page looks finished while it is still
fetching, then blanks when the data lands — which reads as a data problem rather
than a condition problem, so check the direction first.

**Choosing between the three types.** `DEFAULT` — the spinning arc. Use it for an action in progress: a button that
is submitting, a panel refreshing. Sized by `appearance.size` from 16px to 64px.

`CONTENT` — a skeleton the shape of what is coming. Use it when the layout is
known ahead of the data, so the page does not jump when it lands. `dashed` gives
rows of bars for text, `solid` gives one filled block for an image or a card.
Both need a real height on the block.

`AI` — the animated mark, for generation and assistant work. Fixed at 24x24 and
takes no settings at all.

**Sizing a skeleton to what it is standing in for.** The skeleton fills the block's box, so the box is the whole design. Set
`styles.width` and `styles.height` to the size of the content it replaces —
`{ "custom": "<px>" }` for an exact match, `"w-full"` where it should stretch.

`dashed` fits as many 12px bars as the height allows, with 16px between them,
and shortens the last one to about 70% width when there is more than one. So a
height under about 28px gives a single full-width bar, and a height that measures
zero gives none at all.

`solid` fills the whole box as one shape and rounds itself to `rounded-md`
unless `styles.borderRadius` says otherwise.

**Keys the platform writes and you do not.** `appearance.customStyles` is regenerated from `additional.customCSS` at the
block root every time the page loads, and Loader itself reads nothing from it.
Edit `additional.customCSS`; carry `customStyles` forward untouched.

`additional.htmlAttributes` is the other block-root escape hatch — its shape is
in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
=== blocks/typography ===
---
title: 'Typography — render text in one of four modes'
type: reference
surface: block
generatedFrom: packages/blocks/src/Typography/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: TextInput, TextArea, RichText, CopilotTypography
---

# Typography — render text in one of four modes

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Typography` — builder label "Text", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `TextInput` — a single-line form input the user types into.
  - `TextArea` — a multi-line form input the user types into.
  - `RichText` — a separate rich-text display block. For rich markup on a new page set Typography's content.type instead — "HTML" for the restyling path, "PLAIN_HTML" for raw markup.
  - `CopilotTypography` — renders copilot-authored content with citation parsing. Not a general text block.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Typography"` seeds a sample
greeting, not a blank: `content.value` comes out as
`"Hello  {{ userContext.name || 'world' }}!"`. Replace it. Set the text with
`update_blocks` on `content.value`, and the render mode on `content.type`.

`add_blocks` seeds nothing at all, so set `content.type`, `content.value` and
whichever of `variant` / `weight` / `color` you actually want.

No events and no methods of its own. It declares no state schema either, but its runtime
state mirrors its config, so its text IS readable from elsewhere — see Exposed
state. It has three slots, none of them in the slot menu: one appears on its own
when you set a config value and two you have to plant. The Notes say which.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Typography/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content` | object — only: addOns, permissions, type, value |  | yes | Typography stores its text in content.value and its mode in content.type. |
| `content.addOns` | object |  |  | Holds `truncation` and `tooltip`. Truncation only does anything while content.type is PLAIN_TEXT or MARKDOWN. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; setting its `type` is what mints the `tooltip` slot. |
| `content.addOns.truncation` | inert-if when `content.type` is `HTML` or `PLAIN_HTML` |  |  | Stored but ignored: nothing under truncation applies when content.type is HTML or PLAIN_HTML. It works on PLAIN_TEXT and MARKDOWN. |
| `content.addOns.truncation.enableTruncation` | boolean |  |  | The switch. With it false or absent, every other truncation key is dead config. |
| `content.addOns.truncation.maxNumberOfLines` | number |  |  | Lines before truncation, 1 or more. Truncation does nothing without it. Exactly 1 is the one case that also turns newline preservation off. |
| `content.addOns.truncation.showTooltipOnTextOverflow` | boolean |  |  | Read only on the ellipsis path; label truncation has its own affordance. |
| `content.addOns.truncation.tooltipPlacement` | enum-closed: top, top-start, top-end, bottom, bottom-start, bottom-end, left, left-start, left-end, right, right-start, right-end |  |  | Defaults to top. Placement of the overflow tooltip above. |
| `content.addOns.truncation.truncateWith` | enum-closed: ellipsis, label |  |  | Defaults to ellipsis. "label" renders the expand/collapse links out of the collapsedTypography and expandedTypography slots, which you have to plant yourself and which nothing lists — with them empty the text is clipped and there is no link at all, so read the Notes before choosing this. It is also WEB-ONLY: native ignores it and simply clips. |
| `content.permissions` | any |  |  | Accepted here, read by nothing: DO NOT SET IT. The Permissions control the builder shows in this block's Content section writes `block.permissions` at the block ROOT, and that is the only address the access check looks at — a map written here gates nobody and nothing refuses it. `concepts/permissions.md` has the real key, its shape, and the tool that resolves the group ids. The key is tolerated in this position only so config that already carries it is not refused. |
| `content.type` | enum-closed: PLAIN_TEXT, MARKDOWN, HTML, PLAIN_HTML |  | yes | the render mode; it decides how content.value is interpreted. |
| `content.value` | text |  |  | THE text, and it is translatable. Binding a non-string does not error: an object or array is pretty-printed as JSON and rendered, on every mode. Absent is not the same as empty — null or undefined is substituted with a non-breaking space and renders one blank line, while an empty string renders nothing at all. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.align` | enum-closed: left, center, right, justify |  |  |  |
| `appearance.color` | any +conditional |  |  | An unknown token is refused, and the refusal names the correction. A `text-*` design token, or `{ "custom": "<colour>" }` — Typography is one of the few blocks that takes a custom colour. The colour is a hex (#RGB, #RRGGBB or #RRGGBBAA) or a theme variable, `var(--name)` with or without a fallback. A theme variable here paints only on a WEB app: a MOBILE app draws the text in its default colour. For a colour that follows the theme, use a `text-*` token, which does on both; for a theme variable no token covers, put `color: var(--name)` in the block's custom CSS (`additional.customCSS`; on a MOBILE app it is JSON, see `ai-editing/native-custom-styles.md`), where both resolve it. Search the vocabulary with `get_color_tokens` rather than guessing. The everyday ones are text-primary, text-secondary, text-tertiary, text-white, and for status text-error-primary, text-success-primary and text-warning-primary. The brand family is NAMED, not numbered: text-brand-primary exists and text-brand-600 does not. |
| `appearance.customStyles` | any |  |  | A flat object of camelCase CSS properties, read on every render mode and merged into the text element's inline style, over `appearance.styles` and the colour. What to do with it depends on the app type. On a WEB app nothing fills it in for a Typography a maker placed on the page, so a value written here survives — though ordinary custom CSS still belongs at `additional.customCSS`, which a web page emits as a real stylesheet. On a MOBILE app do NOT write it: every builder save regenerates it from `additional.customCSS`, and a save without that string deletes it, so put the CSS there instead. Finding the key already present does not mean the text was styled: a Kanban seeds its card-title Typography with an empty `{}`. Properties here beat `fontFamily`, `fontStyle`, `textDecoration` and `textTransform` set at the appearance root, and lose to `lineHeight` and `letterSpacing`. |
| `appearance.fontFamily` | enum-closed: font-[family-name:var(--font-inter)], font-mono, font-[family-name:var(--font-source-serif-4)], font-[family-name:var(--font-spectral)] |  |  | The font, as one of the ids the font picker writes: `font-[family-name:var(--font-inter)]` (Inter), `font-mono` (Mono), `font-[family-name:var(--font-source-serif-4)]` (Source Serif 4), `font-[family-name:var(--font-spectral)]` (Spectral). Each id is a class name, not a font name, so a CSS font stack written here — `"Newsreader, Georgia, serif"` — sets no font and is refused. For any other font on a web app, put the stack in `appearance.customStyles.fontFamily`, which lands as an inline style and wins over this key, or change the font of the whole app (`concepts/interface-record/custom-code.md`). Set a picker font HERE, at the appearance root: one written at appearance.styles.fontFamily is discarded, so it renders until someone next edits the block and then disappears. |
| `appearance.fontStyle` | text |  |  | A CSS font-style, e.g. italic or normal. |
| `appearance.letterSpacing` | any |  |  | Letter spacing, always as `{ "custom": "0.5px" }` — px, rem or em, and a negative length is legal for tightening. Same UNIT escape as `lineHeight`, not a conditional value, and a bare string does nothing here either. |
| `appearance.lineHeight` | any |  |  | Line height, always as `{ "custom": "24px" }` — px, rem or em. There is no token form: a bare string is emitted as a CSS class name, matches nothing, and the line height silently stays at whatever `appearance.variant` gives. That `custom` object is a UNIT escape, not the conditional-value shape — only `color` takes a conditional here. It reaches every render mode, including markdown. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Typography's own style panel offers width, minWidth, maxWidth, height, minHeight, maxHeight, padding, margin, layout, overflow, backgroundColor, borderRadius, rotation and visibility. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.textDecoration` | text |  |  | A CSS text-decoration, e.g. underline, line-through or none. |
| `appearance.textTransform` | text |  |  | uppercase, lowercase, capitalize, or normal-case for "none". The reader maps normal-case to CSS text-transform: none so it can reset a transform inherited from a template. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | The text SIZE, despite the key being called variant. Resolve one with `get_typography_size_options`, which serves this same vocabulary for every typography-size key on the platform and returns the rung a maker reads ("Body 3") beside each id. The built-in ids are display-2xl, display-xl, display-lg, display-md, display-sm, display-xs, text-xl, text-lg, text-md, text-sm, text-xsm, text-xs, text-xxs, text-xxxs, text-code-xs, text-code-xxs, text-code-xxxs, para-md, para-xmd, para-sm, para-xs — the three `text-code-*` ones render inside a `<code>` element. A theme can add its own ids on top, so one outside this list may be real on a themed app. An id nothing recognises is not refused and does not fall back to a default: it emits no size class, so the text silently keeps whatever size it inherited. Markdown honours it only for text-md, text-xs and the four para-* sizes; every other id leaves the paragraph text at small, while headings inside the markdown keep their own scale. Five sizes — text-xl, text-lg, text-sm, text-xsm and text-xs — set `font-size` and `line-height` with `!important` in the platform stylesheet, so on those five a `font-size` or `line-height` in `additional.customCSS` stores cleanly and changes nothing unless it carries `!important` too, and an inline style loses the same way. For a size no id gives, write it as `[data-block-id='<id>'] { font-size: 15px !important; }`. |
| `appearance.weight` | text |  |  | How heavy the text is. The picker offers light, regular, medium, semi-bold, bold, and the text element also paints thin, extra-light, extra-bold, black. Anything outside those nine is not refused: it emits no weight class, so the text keeps whatever weight it inherited. `font-normal` sits in a few stored blocks and is one of those — it is a raw CSS class name that leaked into storage and does nothing, so replace it with `regular`, which is the id that paints the same thing. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, and takes a condition object — see `ai-editing/condition-objects.md`. The runtime reads only `block.visibility?.value`, so the `component.*` addresses the appearance panel suggests are silently ignored; `concepts/blocks.md` lists them.
- Unknown keys are refused on content but NOT on appearance. A theme that declares custom variant dimensions stores them as extra string keys at the appearance root, and the reader turns every unrecognised string key there into a `data-<key>` attribute — an appearance key-set check would refuse them.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.collapsedTypography` | — | The "...more" link, and you plant it: write the truncation config first, then create a small Typography here. `get_slot_options` does not list this slot. Leave it empty and the text is clipped with no way to expand it. |
| `component.slots.expandedTypography` | — | The "...less" link, planted and lost under the same rule. |
| `component.slots.tooltip` | — | The shared tooltip add-on slot, switched on by `content.addOns.tooltip.type`. See `concepts/add-on-slots.md`. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
— none
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Typography writes nothing into its own state, ever, so every path on it is a
CONFIG path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.type }}` and
`{{ <id>.appearance.variant }}` read back the words you set.

`content.value` is the key this bites on, because a Typography's text is so often
an expression. Read it back and you get the expression's TEXT,
`"Hello {{ userContext.name }}!"`, not the greeting on screen. To get the rendered
words, read the thing the expression itself reads. So reading another block's
Typography text is a normal thing to do, but only when that text is a literal.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Typography",
  "content": {
    "type": "PLAIN_TEXT",
    "value": "Hello  {{ userContext.name || 'world' }}!"
  },
  "appearance": {
    "weight": "regular",
    "variant": "text-md",
    "color": "text-primary",
    "align": "left"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Appearance keys are stored FLAT.** `weight`, `variant`, `color` and
`align` sit directly on `appearance`. There is no `appearance.typography`
object to nest them in.

**Unknown keys are refused under `content` but allowed under `appearance`.**
A theme may add its own variant dimensions as extra string keys at the appearance
root, and each becomes a `data-<key>` attribute on the rendered element. So
carry an unfamiliar appearance key forward rather than stripping it.

**`component.slots.tooltip` is driven by config, not created by you.** It comes
into existence when `content.addOns.tooltip.type` is set to `slot` and goes
away with it. Set the VALUE and read the slot back with `get_slot_options`,
which marks it `autoManaged` and names the value that drives it in
`drivenBy`.

**The other two are NOT.** `component.slots.collapsedTypography` and
`.expandedTypography` behave differently and the difference costs you the
feature: `get_slot_options` does not list them, nothing reports them as
`autoManaged`, and writing the truncation config does not bring them into
existence. Left empty they are not a missing decoration — label truncation with
nothing in them clips the text and draws no "...more", no "...less" and not even
an ellipsis, so there is no way to expand it and nothing says why.

So plant them yourself, in this order. Write all four of
`content.addOns.truncation.enableTruncation` true, `truncateWith: "label"`,
a `maxNumberOfLines`, and `content.type` of `PLAIN_TEXT` or `MARKDOWN`
FIRST. Then create a small Typography inside each, at the slot names
`collapsedTypography` and `expandedTypography` — conventionally reading
`"...more"` and `"...less"`. Written the other way round they do not survive:
whenever those four are not ALL true, the next person to open this block in the
builder deletes both, and whatever is inside them. The whole label path is
WEB-ONLY; native ignores it and clips the text instead.

**Prefer ellipsis.** Asked for "show more", set `truncateWith: "ellipsis"` with
a `maxNumberOfLines`. It needs no slots at all, nothing can delete it, and it
works on web and native.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.type` — Asked to render raw HTML, use PLAIN_HTML. "HTML" runs your markup through a rich-text pipeline that restyles it; "PLAIN_HTML" renders it as written.
- `content.type` — Omitting it and expecting markdown to render. With no type the block renders PLAIN TEXT, and the contract refuses the write without it.
- `content.value` — Binding an object and expecting one of its fields. The whole object is pretty-printed as JSON and rendered — bind the exact string path.
- `content.value` — Clearing it to hide the block. Removing the key renders one blank line rather than nothing, because the reader substitutes a non-breaking space. Use `block.visibility`.
- `content.value` — Shipping the seeded "Hello  {{ userContext.name || 'world' }}!" because it looked like a placeholder for empty text. It renders.
- `appearance.fontFamily` — Writing a font name or a CSS font stack here. It is emitted as class names and the text keeps the theme font — use `appearance.customStyles.fontFamily` for a font the picker does not offer.
- `appearance.lineHeight` — Writing a bare length like `"1.5rem"` and expecting it to apply. Only `{ "custom": "1.5rem" }` is read.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Truncating long text.** Each step needs the one above it.

1. `content.addOns.truncation.enableTruncation: true`
2. `maxNumberOfLines: <n>` — nothing truncates without it
3. `truncateWith: "ellipsis"` (the default) or `"label"`
4. ellipsis only: `showTooltipOnTextOverflow: true`, then `tooltipPlacement`

Write `"ellipsis"` unless the expand/collapse links are the point: `"label"`
needs two slot blocks you have to plant yourself, in the order the Notes give.
Nothing under `addOns` does anything unless `content.type` is
`PLAIN_TEXT` or `MARKDOWN`.

**Block-root escape hatches.** `additional.customCSS` and `additional.htmlAttributes` both sit at the
block root, outside `component`. Their shapes are in `concepts/blocks.md`.

**No events of its own.** There is no `onClick` to wire. For clickable text use a `Link` — clickable text
that goes to `content.url` and also fires an `onClick` — or a ghost Button, or wrap
the block in a pressable container.

**Text that ends in a link.** Pick the shape by what the link does.

- **It only opens a web address.** Keep one block: `content.type: "MARKDOWN"` with the
  link written into the sentence, `"Read the [terms](https://example.com/terms) first."`
  It flows and wraps with the words around it. A markdown link always opens in a NEW
  tab.
- **It runs an action, or must stay in this tab.** A `row` Stack holding this
  Typography and then a `Link` — its `content.label` the link words, its `onClick` or
  `content.url` the action — with `appearance.alignItems: "baseline"` and
  `appearance.wrapContent: true` on the Stack. Give the Link the same
  `appearance.variant` as the text so the two match.

A Stack sets blocks side by side; it never puts one inside another's line of text. So
the Link follows the last word only while the sentence and the Link fit on one line.
A longer sentence moves the Link onto its own line below the text with
`wrapContent: true`, or squeezes the text into a narrower column with the Link level
with its first line without it. Keep that sentence short, or use the markdown form.

**Native reads a smaller surface.** `fontFamily`, `fontStyle`, `textDecoration`, `textTransform`, `lineHeight` and
`letterSpacing` are web-only and do nothing on native. Markdown label truncation is web-only too. Plain-text label
truncation works on both.

**Markdown does not honour every size.** With `content.type: "MARKDOWN"`, `appearance.variant` reaches the paragraph text
only for `text-md`, `text-xs`, `para-md`, `para-xmd`, `para-sm` and `para-xs`.
Every other variant leaves the paragraph text at small. Headings written inside the
markdown keep their own scale either way.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/native-custom-styles.md`
- `blocks/link.md`
- `blocks/stack.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/interface-record/custom-code.md`
- `concepts/permissions.md`
<!-- /gen -->
=== actions/navigate-to-page ===
---
title: 'navigateToPage — go to another page of this app, named by its page id'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts
verified: 2026-08-09
instead: actions/navigate.md, actions/navigate-back.md, actions/set-url-parameters.md
---

# navigateToPage — go to another page of this app, named by its page id

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `navigateToPage` — write this string exactly.
- **Does:** go to another page of this app, named by its page id.
- **Not to be confused with:**
  - `navigate` — takes a raw path or an external URL, including `tel:` and `mailto:`. Use it for links out of the app; use this one for anything in it.
  - `navigateBack` — steps back through history without naming a destination. It can also go to a named page, but only with its own `navigateToSpecificPage` toggle on.
  - `setURLParameters` — rewrites the CURRENT page's query string without leaving the page. Reach for it when only the inputs change.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
`pageId` is the only key that must be there.

**Get the id from `get_app_overview`.** It is not the page's name and not its
path — both of those change, and the id does not. Standard pages such as login
count as destinations too, even though they will not show up in an ordinary list
of the app's own pages.

Then answer two questions about the destination, because they take different
keys and neither one is checked for you:

- does its address contain a `:param`? Fill every one through `pageParams`.
- does it declare inputs it reads on open? Pass those through `pageInputs`.

A tool answers each. `get_page_paths` gives every page its resolved address and
the `:param` names that address carries. `get_context_keys`, asked for
`pageInputs` with the DESTINATION page's id, gives the input names that page
declares. `get_app_overview` gives the id and the name and neither of these, so
it is the first call rather than the only one.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.pageId` → a page id from this app, from the component index `get_app_overview` returns. The nine standard pages are legal destinations too and that index lists none of them; their ids are `login`, `signup`, `public_login`, `update_password`, `mfa_verification`, `ua_governance_forgot_password`, `ua_governance_reset_password`, `ua-settings-user-activity` and `ua_settings_user_activity_matrix` — write the id, never the slug the page is addressed by. Fetch with `get_app_overview`. Wrong value: it navigates ANYWAY. An id that names no page is not a no-op — the app lands on a dead route built from whatever string you wrote.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.history` | enum-closed: push, replace | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so a `{{ }}` expression here is compared as literal text, matches neither value, and the action navigates nowhere at all. `push` adds a history entry, so Back returns here; `replace` swaps the current entry, so Back skips it. Absent behaves as `push`, and here that really is the default rather than a form pre-fill. The match is exact: any other non-empty string matches no branch and the action then resolves as a SUCCESS having navigated nowhere. |
| `payload.overridePageAnimation` | boolean |  |  | The switch for `pageTransitionBehavior`. With it absent or false that key is dropped and the destination page opens with its own transition (its Page Settings default, else a slide from the right), so setting a transition without ALSO setting this changes nothing. It only reaches anything in a MOBILE app — check `appType` with `get_app_overview`; a web app drops the transition whatever this says. |
| `payload.pageId` | text |  | yes | the destination page. Not free text — fetch a legal value with `get_app_overview`. The id, never a path and never the page name. Being wrong here is three different outcomes, not one: leave it out or leave it empty and the action stops before it resolves anything, silently; name a page that does not exist and the app navigates anyway, to a dead route built from the id you wrote; name a real page whose address carries a `:param` that `pageParams` does not fill and the whole action does nothing — while building the maker sees an error, but the published app is silent. The address is also mode-scoped, so testing this in the builder lands you on the builder's copy of the page rather than the deployed one. |
| `payload.pageInputs` | object |  |  | The values the destination page opens with, keyed by the input names THAT page declares. Read those names with `get_context_keys` — ask it for `pageInputs` with the id of the page you are navigating TO, not the one you are on. They travel on the address as a query string, so a value that is an object or a list arrives as JSON text rather than as structured data, and a null or undefined value is dropped rather than sent empty. A key the destination does not declare is carried and never read, so a page opening with a blank field is usually a name that does not match rather than a value that did not arrive. |
| `payload.pageParams` | list |  |  | Fills the `:param` segments of the destination page's ADDRESS — a record id, a slug. Not the same as `pageInputs`, which are values the page reads once it is open. Every `:param` must get a value: one left unresolved stops the navigation outright rather than sending the user to a half-built address. `get_page_paths` gives the destination page its resolved address and the params that address carries, so read which ones exist before writing this rather than inferring them from the page name. |
| `payload.pageTransitionBehavior` | enum-closed: default, none, slide_from_right, fade, fade_from_bottom, modal, adaptive_sheet, full_screen_modal, overlay |  |  | How the page change is animated, on MOBILE only. Read only while `overridePageAnimation` is true. Leaving it out while that switch is on is not an error — the page opens with its own transition. On the phone: `default` is the platform's own push; `none` switches with no animation; `slide_from_right`, `fade` and `fade_from_bottom` are pushes with that animation; `adaptive_sheet` opens the page as a sheet over the current one — the native page-sheet card on iOS, and on Android a bottom sheet at 90% of the screen height that does not drag taller; `full_screen_modal` covers the whole screen, sliding up from the bottom, and cannot be swiped away on iOS; `overlay` fades in as a modal over the current page but paints its own page background, so it hides what is below. An explicit `default` overrides a page whose own default is a sheet; leave the key out to keep the page's own transition. `modal` does nothing on the phone — nothing maps it, so the page opens with its own transition. For a page meant to open as a sheet and close with a cross, write `adaptive_sheet`. |
| `payload.target` | enum-closed: _self, _blank | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so only a literal `_blank` can ever open a new tab. Only the exact string `_blank` opens the page alongside the current one; `_self`, absent, or a typo all do an ordinary same-tab route change. `_blank` also leaves the current page standing, which is the one case where actions chained after this one run normally. Two things it does not do: inside an embedded or iframed app it navigates in the SAME tab instead of opening a window, and it does not make `history` irrelevant — `history` still picks the branch, and only the `push` branch runs the link through the app's URL processing. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the ordinary case — a same-tab jump to a static page**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1" }
}
```

**a detail page whose address is /order/:id, with a value it reads on open**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "pageParams": [{ "key": "id", "value": "{{ b_table1['selectedRow']['id'] }}" }],
    "pageInputs": { "tab": "summary" }
  }
}
```

**a redirect Back must not return to, such as the step after a login**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "login", "history": "replace" }
}
```

**opening the page alongside the current one, which keeps this page alive**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1", "target": "_blank" }
}
```

**a mobile app overriding the transition — both keys, or neither does anything**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "overridePageAnimation": true,
    "pageTransitionBehavior": "slide_from_right"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The app moves to the other page. The current page is torn down and anything
unsaved on it is gone — unless `target` is `_blank`, which opens the
destination alongside and leaves this page untouched.

The address is built for the mode you are in: a builder route while building, a
preview route in preview, the real route in the deployed app. Trying the action
in the editor lands you on the editor's copy of the destination, not the
deployed one.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**Do the work before the navigate, not after it.** A same-tab navigation ends the
current page, so an action chained after this one may start and never finish.
With `target: "_blank"` the current page stays put and follow-up actions run
normally.

The action reports success on every path it can take — including a page id that
matches nothing and a destination whose `:param` was never filled — so a chain
that carries on is not evidence that the navigation happened.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.history`, `payload.overridePageAnimation`, `payload.pageInputs`, `payload.pageParams`, `payload.pageTransitionBehavior`, `payload.target`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.pageId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check `pageId` is the id you meant rather than a name or a path.

To check the destination end, open the app in preview and confirm the address
bar: a filled `:param` shows the real value in the path, and `pageInputs`
show up as `?key=value`. A path that still shows a `:something` segment is the
case where the action does nothing at all.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Two different mistakes look alike from here, and they behave opposite ways.**
An id that names no page NAVIGATES, to an address built from the id you wrote. A
real page whose address still has a `:param` that `pageParams` did not fill
does NOTHING. So "the app did not move" points at the second one, and "the app
moved and the page is broken" points at the first — the row for each key says
what to do about it.

**`history` and `target` are the only two keys read exactly as stored.**
Everything else here goes through the binding engine. Put an expression at either
and it is compared as literal text, which is why the table marks them
`Binding: no`.

**`pageParams` and `pageInputs` are not interchangeable.** One fills the
destination's ADDRESS, the other is what the page reads once it is open. A page
can need both, and a value in the wrong one is a silent miss either way.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.history` — Binding this to an expression. The value is read raw, so the unresolved text lands in the payload, matches neither `push` nor `replace`, and the navigation is skipped entirely while the chain carries on as though it worked.
- `payload.overridePageAnimation` — Setting `pageTransitionBehavior` on its own and expecting the animation to change. It is only passed on when `overridePageAnimation` is true.
- `payload.pageId` — Assuming a mistyped, stale or deleted `pageId` is a harmless no-op. It is not — the user lands on a broken route, which is why a renamed page shows up as a dead end rather than as nothing happening.
- `payload.pageParams` — Naming a page whose address has `:param` segments and leaving `pageParams` short. The published app does nothing at all and nothing about the stored payload looks wrong — only the builder and preview show the maker an error.
- `payload.pageTransitionBehavior` — Writing `modal` to open a page as a modal on the phone. Nothing maps that value, so the page opens with its own default or an ordinary slide; use `adaptive_sheet` (a sheet) or `full_screen_modal` (a full-screen modal).
- `payload.target` — Writing `openInNewTab: true`. That is the name the builder puts on its own toggle, not a stored key — nothing reads it here. The stored key is `target`, and the value is `_blank`.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which keys the destination page decides.** Two of these keys are drilldowns off whichever `pageId` you picked, so
resolve them AFTER the id and against THAT page rather than the one you are on.

`pageParams` keys are exactly the `:param` segment names in the destination's
address — `id` for a page addressed `/order/:id`; `get_page_paths` returns
every page's address and the params it carries. `pageInputs` keys are the input
names that page declares; `get_context_keys` returns them when you ask for
`pageInputs` with the destination's id.

Neither is checked when you write the payload and neither is reported at runtime.
A wrong `pageInputs` key is carried along and ignored; a missing `pageParams`
key stops the navigation outright.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/navigate.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/pages/mobile-navigation-patterns.md`
<!-- /gen -->
=== blocks/button ===
---
title: 'Button — trigger an action when clicked'
type: reference
surface: block
generatedFrom: packages/blocks/src/Button/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: IconButton, Link, ButtonGroup
---

# Button — trigger an action when clicked

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Button` — builder label "Button", category Button.
- **Kind:** composite.
- **Not to be confused with:**
  - `IconButton` — a button whose whole face is an icon, with no text label. Reach for it when there is no room for words; a Button with a `startDecorator` still shows its label.
  - `Link` — navigates and renders as text. Use it for "go somewhere", and a Button for "do something" — a ghost Button is the usual middle ground.
  - `ButtonGroup` — a set of related buttons sharing one selection. Not a container you drop Buttons into.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
`create_block` with `componentType: "Button"` gives you a brand, solid,
medium button labelled "Button", sized `w-fit` so it hugs its text, and nothing
inside it. Set the real label on `content.value`.

Wire the click with `update_event_actions` — nothing is attached for you UNLESS
you are building a form button, where `content.type` plus `content.formBlockId`
does the wiring itself. Read the legal event list with `get_interaction_options`.

Its two slots are both config-driven: neither is created by hand. Set
`content.contentMode: "custom"` for a custom label, or
`content.addOns.tooltip.type: "slot"` for a rich tooltip, then read the slot back
with `get_slot_options`.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Button/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `reCaptcha` and `tooltip`, each independent of the other. |
| `content.addOns.reCaptcha.reCaptchaSiteKey` | text |  |  | The Google reCAPTCHA site key. Its PRESENCE is the switch: with a key set, the click is verified before onClick fires — only onClick is gated, onMouseEnter and long-press are not — and the block starts exposing `reCaptchaToken`. Remove the key and both the verification and that state go away. |
| `content.addOns.reCaptcha.reCaptchaVersion` | enum-closed: reCaptchaV3, reCaptchaV2 |  |  | `reCaptchaV3` scores the user invisibly; `reCaptchaV2` can interrupt them with a challenge. Read only when a site key is set. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; Button takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. This is where a NEW tooltip goes. |
| `content.contentMode` | enum-closed: text, custom |  |  | Where the label comes from. `text` (the default when absent) renders `content.value`. `custom` renders the `content` SLOT instead and `content.value` stops being displayed — so switching to `custom` without filling that slot gives you a button with nothing in it. Read the slot back with `get_slot_options` after setting this. |
| `content.formBlockId` | text |  |  | The id of the Form this button submits or resets. It is read ONLY while `content.type` is `submit` or `reset`; on a `default` button it is stored and ignored. A wrong id is silent — the runtime still attaches its click handler, the method call finds no block, and nothing happens. Find the real id with `get_blocks` before writing it. Anything that should run once the form has actually submitted goes on the FORM's own `onSubmit` event, not on this button: the button emits `onClick`, `onMouseEnter` and `onLongPress` and nothing else, so an `onSubmit` stored on it never fires. |
| `content.type` | enum-closed: default, submit, reset |  |  | What the button does, not how it looks. `default` is an ordinary button you wire yourself. `submit` and `reset` are the form pair: set one of them TOGETHER with `content.formBlockId` and the runtime attaches its own onClick that calls `submitForm` or `resetForm` on that form — nothing is written into `block.events`, so you will not see it there. Set either half alone and nothing happens at all. Absent behaves as `default`. |
| `content.value` | text |  | yes | the button label. The visible label, and it is translatable. The builder calls this field "Text", so a request naming a button by what it SAYS is asking about this key rather than the display name. A non-string binding is stringified rather than refused, by plain string interpolation — a number or a boolean reads fine, an object comes out as `[object Object]`. A button whose label is missing altogether, or null, still renders — as a non-breaking space — keeping its full shape while showing no words. That is not a state worth leaving behind, which is why the label is demanded up front rather than caught later. It is not rendered at all while `content.contentMode` is `custom`. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.className` | text |  |  | Raw class names appended to the button. Prefer `appearance.styles`, which is themed and survives a design-system change; reach for this only when a class already exists that you must attach. |
| `appearance.color` | text |  |  | The semantic role, not a palette token — `danger` is the destructive-action button, `brand` the primary one. Built in: brand, neutral, danger, success. Absent renders as `brand`. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares does NOT fall back to `brand` — the button loses its background, border and text colours outright. Colour and `variant` are styled as a pair, so an unrecognised value in either strips both. |
| `appearance.customStyles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the compiled output of the custom-CSS feature rather than a style key of its own. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Never write a new one; carry an existing value forward untouched. Reach for `appearance.styles` instead — it is themed and read on every platform. `additional.customCSS` is NOT the route to it on a web app: there it holds raw CSS text on a separate pipeline and nothing turns it into this key, so a JSON style object written there is not CSS and applies nothing. |
| `appearance.disabled` | any |  |  | Whether the button is dead to clicks. Write a condition object: `{ "type": "filter", "payload": <group> }` derives it from the page, `{ "type": "boolean", "payload": true }` pins it. TRUE disables; absent leaves the button live. A bare `true` and a `{{ }}` binding are ALSO read here — neither is ignored, and anything truthy disables, so a binding resolving to the STRING `"false"` disables too. Prefer the object anyway: it is the only form the builder panel can show or edit, so the other two read as an empty setting to whoever opens the block next. `appearance.loading` disables the button as well, so a dead button may be loading rather than disabled. See `ai-editing/condition-objects.md`. |
| `appearance.endDecorator` | icon name +conditional |  |  | An icon after the label, taking exactly the values `startDecorator` takes and failing the same ways. Use it for a chevron or an external-link mark; use `startDecorator` for the action glyph. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.loading` | any |  |  | Whether the button shows it is busy. Takes the same shapes `disabled` does — `{ "type": "filter", "payload": <group> }`, `{ "type": "boolean", "payload": true }`, or a bare `true` — even though its declared type says plain boolean; the builder writes the object and so should you. TRUE means loading, absent means not. While it is on, a spinner is drawn ON TOP of the label, which stays visible, and the button stops taking clicks — so there is no need to set `disabled` alongside it. The start and end decorators keep their places. |
| `appearance.size` | text |  |  | How big the button is. One name sets the padding, the corner radius, the font size, the gap between label and decorators, and the decorator glyph size together — there is no separate icon-size key. Built in: xs, sm, md, lg. Absent renders as `md`. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares takes all of those away at once: the button loses its padding and its rounded corners, and its text falls back to whatever size it inherits, which reads as a broken control rather than a wrongly-sized one. It also sets the HEIGHT. On a `solid`, `outline` or `soft` button each built-in size caps it — 24px at xs, 28px at sm, 32px at md, 48px at lg; `ghost` has no cap. A height written in `appearance.styles` or in `additional.customCSS` is cut back to that cap with nothing reported, because the cap is a max-height and a taller height does not lift it. For a taller button pick a bigger `size`. For a square control that shows only an icon, use the IconButton block. |
| `appearance.startDecorator` | icon name +conditional |  |  | An icon before the label, held as the registry NAME — not an object, not a slot. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action (the bin is found by "trash", never by "delete"). A name a `{{ }}` binding resolves to that the registry does not hold keeps the decorator in its place in the layout drawing nothing, so the button comes out subtly wrong rather than obviously broken. Leave the key out and no decorator element is rendered at all. A picture address ending `.png`, `.jpg`, `.jpeg`, `.gif` or `.webp` is drawn as an image, any other is fetched and inlined as SVG. Its `+conditional` grammar lets the glyph follow app state; every branch, `defaultValue` included, has to be a name that resolves. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object, read the same way for every block. Button's own style panel offers width with a min and max, flex layout, margin, border radius, visibility and rotation. `layout` is the flex-layout control: it decides how the button sizes and aligns ITSELF inside its parent's flex container — `flex-shrink-0` is Hug, `flex-shrink` Contain, `flex-grow` Fill, and the `self-*` values set its cross-axis alignment. That is the opposite of a Stack's `direction`, `justifyContent` and `alignItems`, which position a parent's children. Separately, a new Button is seeded `width: "w-fit"`, which sizes the box to its label. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | How much weight the button carries: `solid` is filled, `outline` bordered, `soft` tinted, `ghost` bare until hovered. Built in: solid, outline, soft, ghost. Absent renders as `solid`. `ghost` is also the one built-in variant given no minimum width, so it hugs its label however wide `size` would otherwise hold it. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Nothing is refused and nothing is reported. A name nothing declares strips the button's colours, exactly as an unrecognised `color` does. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. `appearance.visibility` is a declared key that nothing reads, so a condition written there leaves the button permanently visible.
- The form pair is the one cascade on this block: `content.type` of `submit` or `reset` PLUS `content.formBlockId` makes the runtime attach its own onClick calling `submitForm` or `resetForm`. That event is synthetic — it is prepended at render and never written to `block.events`, so reading the block back will not show it.
- `setDisabled` is the only method this block answers to. It writes `appearance.disabled` as `{ "type": "boolean", "payload": <value> }`, replacing whatever condition that key held until something sets it again — so a button whose disabled state is meant to follow a filter should not also be a `setDisabled` target.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Composite:** flagged composite, but no scaffold is registered here — see **Notes** for what a fresh block actually contains (a composite flag alone does not mean children are planted at create).
- **Notes:** nothing is planted at create. A slot is what brings children into a Button, and each of its two is switched on by a config value rather than by placing a block — so a fresh Button holds none and stays that way until `content.contentMode` or the tooltip add-on says otherwise.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.content` | — | The custom label. Read only while `content.contentMode` is `custom`, and it REPLACES `content.value` rather than sitting beside it. The builder fills it with a Stack holding a Typography seeded from the current label. |
| `component.slots.tooltip` | — | The hover tooltip body, switched on by setting `content.addOns.tooltip.type` to `slot`. See `concepts/add-on-slots.md`. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the button. This is the one you almost always want. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the button. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `setDisabled` | Set Disabled | `{ disabled: boolean }` | Turn the button on or off from an event. It writes appearance.disabled as a boolean condition object, so it overrides whatever condition that key already held until something sets it again. `disabled` — True disables the button, false re-enables it. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['content'] }}` | object | The button's own config, read back as STORED — as written, not as rendered. A key holding a {{ }} expression hands back the expression's text rather than its value. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
`{{ <id>.content.value }}` reads the label back as STORED — as written, not as
rendered — so a label bound to a `{{ }}` expression hands back that expression's
TEXT and not the words on the button. To get the words, read the thing the
expression itself reads. The same holds for every other `content` and
`appearance` key on this block.

`reCaptchaToken` is the exception, and the one key here that is a real runtime
value: the block writes it itself once the user passes verification. It only exists
once `content.addOns.reCaptcha.reCaptchaSiteKey` is set — the state schema is
built per block, so the key is absent until the site key is, and it holds null
until verification has actually passed.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Button",
  "content": {
    "value": "Button",
    "type": "default"
  },
  "appearance": {
    "color": "brand",
    "size": "md",
    "variant": "solid",
    "styles": {
      "width": "w-fit"
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Write `disabled` and `loading` as condition objects.**
`{ "type": "boolean", "payload": true }` for a fixed state, or
`{ "type": "filter", "payload": <group> }` to derive it from the page. A bare
`true` and a `{{ }}` binding are read here too and really do disable the button
— they are not ignored — but the builder panel cannot display either, so they
look like an empty setting to whoever opens the block next. `loading`'s declared
type says boolean; the builder writes the object and so should you.

**`color`, `size` and `variant` are not closed sets.** The built-in values are
listed on each key, but an app theme can declare its own dimension and replace
the list, so a name outside it may be valid on one app. Nothing is refused. What
happens where nothing declares the name is worse than a fallback: colour and
variant are styled as a pair with no default pair, so the button loses its
background, border and text colours outright, and an unrecognised `size` strips
its padding, corner radius and font size. Nothing is reported either way.

**A form button wires itself.** Set `content.type` to `"submit"` or `"reset"`
AND `content.formBlockId` to the Form's id, then stop. The runtime attaches the
`controlBlockMethod` click for you. It never appears in `block.events`, so
reading the block back looks like nothing is wired. Do not add your own: a write
that gives one button a second submit of the same form is refused.

The Form's own Submit Button is wired the other way. Its stored `onClick`
already runs the form's `submitForm`, so it needs neither key, and setting the
pair on it is refused for the same reason.

Setting only one of the two does nothing at all, in silence.

Anything that should run once the form has SUBMITTED belongs on the Form's own
`onSubmit` event. The button fires `onClick`, `onMouseEnter` and
`onLongPress` and nothing else, so an `onSubmit` stored on the button never
runs — and a click event on the button fires the moment it is pressed, whether
or not the form went through.

**Custom CSS targets the button itself.** On a web app the block's
`data-block-id` sits on the `<button>` element, so write
`[data-block-id='<id>'] { … }`. A rule for `[data-block-id='<id>'] button`
looks for a button inside the button, matches nothing, and is still stored as
valid CSS.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.type` — Hand-wiring a submitForm action on a button that already has `type: "submit"` and a `formBlockId`, or setting that pair on a button whose stored `onClick` already submits the form, as the Form's own Submit Button does. One click would submit the form twice, so the write is refused. Keep one of the two.
- `content.value` — Searching for a button by its display name ("button11") when the request names the label ("Download"). The label lives here.
- `appearance.disabled` — Reading a stored `appearance.disabled: true` as a no-op and leaving it in place. It genuinely disables the button — the panel just cannot show it, so the setting is invisible everywhere except in the config itself.
- `appearance.size` — Setting a height to make a button taller or square. The size caps the height of a solid, outline or soft button, so the height is cut back — choose a bigger `size`, or IconButton for a square icon control.
- `appearance.startDecorator` — Composing an icon name that looks plausible instead of resolving one. The decorator then occupies its place and draws nothing, which reads as a spacing bug rather than a wrong name.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Disabling a button from app state.** `appearance.disabled` takes a condition object, so it can read anything on the page:

```json
{
  "type": "filter",
  "payload": {
    "operator": "AND",
    "filters": [
      { "property": "{{ e_ds1['isLoading'] }}", "filter": { "operator": "EQUAL", "value": true } }
    ]
  }
}
```

For a fixed state use `{ "type": "boolean", "payload": true }`. TRUE disables.
The `setDisabled` method writes exactly that boolean form and replaces whatever
was there, so a button driven by a filter should not also be a `setDisabled`
target — the last writer wins and the filter never comes back.

**reCAPTCHA changes when the click fires.** Setting `content.addOns.reCaptcha.reCaptchaSiteKey` puts verification in front of the
button's CLICK, and only the click. The first click is swallowed — it starts the
challenge instead of firing — and `onClick` runs on its own once a token comes
back. `onMouseEnter` and `onLongPress` are untouched and fire straight away,
verified or not, so neither is a place to put the guarded work.

The hold happens once, not on every click. The token lives in the block's state,
and while it is there each later click fires `onClick` immediately with no
challenge. The key's PRESENCE is the switch; there is no separate enable flag.

It also adds `reCaptchaToken` to what the block exposes, which is what you send
to your backend to verify server-side. It is null until verification succeeds.

**A button with an icon and no words.** Use the IconButton block rather than a Button with an empty `content.value` and a
`startDecorator`. An empty label on a Button still reserves space and still
renders as a text button, so the result is a lopsided control rather than a
square one.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
=== concepts/add-on-slots ===
---
title: 'Add-on slots — slots a config value calls into existence, and the tooltip add-on that uses them'
type: reference
surface: concept
---

# Add-on slots — slots a config value calls into existence, and the tooltip add-on that uses them

Most slots are declared by a block's schema and offered in its slot menu
(`concepts/slots.md`). An **add-on slot** is different: no schema declares it,
and a CONFIG VALUE on the block calls it into existence. Set the value one way
and the slot exists; set it back and the slot is gone.

The tooltip add-on is the case that exists.

## The driving value

`component.content.addOns.tooltip.type` is either `'text'` or `'slot'`.

- **`'text'`** — the tooltip is the plain string at
  `content.addOns.tooltip.content`.
- **`'slot'`** — the tooltip is a real block subtree, reached through a slot on
  the block.

A stored tooltip with no `type` key at all is read as a plain text tooltip.
A Button can also
carry a tooltip at `content.addOns.buttonTooltip`.

## The remaining tooltip keys

All siblings of `type` under `content.addOns.tooltip`.
Grammar labels come from
`concepts/config-key-grammar.md`; `type` itself is `enum-closed`.

| Key                     | Grammar       | Values                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `content`               | `text`        | The tooltip string, used in `'text'` mode. Rendered as MARKDOWN. An empty `content` renders no tooltip at all.                                                                                                                                                                                   |
| `placementBehavior`     | `enum-closed` | `'auto'` or `'manual'`.                                                                                                                                                                                                                                                                          |
| `placementPosition`     | `enum-closed` | `top` · `top-start` · `top-end` · `bottom` · `bottom-start` · `bottom-end` · `left` · `left-start` · `left-end` · `right` · `right-start` · `right-end`. Read ONLY while `placementBehavior` is `'manual'`; under `'auto'` the position is computed and a stored `placementPosition` is ignored. |
| `appearance.offset`     | `number`      | Gap in px between the block and the tooltip popup. Read only in `'slot'` mode.                                                                                                                                                                                                                   |
| `appearance.visibility` | `object`      | A condition object gating the TOOLTIP, not the block. TRUE → tooltip SHOWS. Operators in `ai-editing/condition-objects.md`.                                                                                                                                                                      |

Switching the add-on on seeds
`{ type: 'text', content: '', placementBehavior: 'auto',
appearance: { visibility: { value: true } } }`.

The builder exposes `placementBehavior`, `placementPosition` and
`appearance.offset` only on the `'slot'` branch — all three sit behind
`if: { type: { const: 'slot' } }`. The
RUNTIME is wider: it passes the resolved placement to the text tooltip as
well. So a manual placement on a text
tooltip takes effect, while the property panel offers no control for it
and a maker editing that block sees nothing to change.

The add-on schema also emits `slotInfo` on the `'slot'` branch. It is
inspector scaffolding — a `TooltipSlotInfoField` that reads the slot's
occupant and offers a reset — and is NEVER stored, so do not emit it.

The stored `component.slots` entry itself — `blockId`, `wrappedInLayout`,
`targetId` — is in `concepts/slots.md`.

## The slot key

The block-level tooltip slot is keyed `tooltip` (`TOOLTIP_SLOT_ID`).

A ButtonGroup carries one tooltip per option instead, each at
`content.options.data[i].addOns.tooltip`, with its slot keyed
`<__id>_tooltip`. The prefix is
the option's `__id`, its stable identity, not the editable `id` a maker can
rename. An option that predates identity backfill has no `__id` and falls back
to `id`.

Both keys live in the ordinary block-level `component.slots` map, in the
ordinary stored shape — `concepts/slots.md` covers that map and how a slot is
filled.

## Blocks that carry a tooltip add-on

Block-level, at `content.addOns.tooltip`: **Button**, **Typography**,
**IconButton**, **Icon**, **Card**
— each passes `content.addOns?.tooltip?.type` and `TOOLTIP_SLOT_ID` to
`useTooltipSlotSync`.

Per option, at `content.options.data[i].addOns.tooltip`: **ButtonGroup**.

`get_slot_options` reports an add-on slot alongside the schema-declared ones for
any block, flagged `autoManaged: true` with a `drivenBy` naming the exact config
path that governs it.

## The subtree the slot is born with

Switching a tooltip to `'slot'` mints a Stack holding two Typography children:

```
Stack direction 'column', alignItems 'flex-start', justifyContent 'flex-start'
        styles: padding p-md · gap gap-xs · backgroundColor 'bg-solid-secondary' · borderRadius 8px
  Typography "Custom tooltip" text-sm · semi-bold · text-white
  Typography "Add blocks to customize accordingly" text-xs · regular · text-gray-mild
```

The two strings come from the English interfaces bundle.
The Stack's display name is `tooltip`.

## The value and the subtree move together

The two are kept in step in both directions:

- Setting `type` to `'slot'` creates the subtree.
- Setting `type` back to `'text'` deletes the subtree.
- Deleting the subtree resets `type` to `'text'`.

So the VALUE is the control surface. Write
`content.addOns.tooltip.type`, then read the slot back with `get_slot_options`
to learn the key and what now occupies it. Build inside the subtree the same way
as any other slot's content.

A tooltip left in `'slot'` mode with no block in its slot renders nothing at
all, which is why the two are bound together rather than tracked separately.

## See also

- `concepts/slots.md` — the `component.slots` map, the fill grammar, and the
  schema-declared menu these slots sit beside.
- `ai-editing/condition-objects.md` — the operator tree
  `appearance.visibility` stores.
=== concepts/icon-names ===
---
title: "Icon names — how to get a name that renders, for any key that takes one"
type: reference
surface: concept
---

# Icon names — how to get a name that renders, for any key that takes one

Many keys across many blocks hold an ICON NAME: an Icon block's
`content.icon`, a Button's `startDecorator`, a Tag's decorators, a
navigation item's `startDecorator`, a text field's `prefixIcon.name`, a
Rating's `ratingIcon`. They all draw from ONE generated registry, and they
all fail the same way. This sheet is the rule for every one of them; the
block and field sheets name their own key and point here.

## The value space

The registry holds roughly a thousand entries, each with an id, a human
label and one of 21 categories. Ids are PascalCase and
often `Svg`-prefixed — `SvgCheck`, `Trash01`, `Mail01`, `LinkExternal01`,
`AlertCircle`. The prefix is not predictable from the concept: `Home01` and
`SvgFileCheck02` are both real, and neither pattern generalises.

That is a SEARCH, not an enum. No sheet can list it, and it is not
something to recall from memory.

## Getting a name

`get_icon_options` serves it. Give it the terms for every icon you are
about to set, in one call; it returns matching ids with their labels and
categories, best first.

**Search the OBJECT the glyph depicts, not the action you want it to
perform.** Matching is a substring test over each icon's id and its label,
so a word that never appears in either finds nothing however well it
describes the intent. The bin is `trash`; `delete` matches nothing at all.
The exit door is `logout`. The pencil is `edit` or `pen`.

A term that matches nothing comes back in `notFound` naming NO icon,
because a word absent from every id and label does not indicate which icon
was meant. Recover by searching another word for the same object, or by
passing `category` alone to browse a category and choose from its labels.

## Confirming a name you already have

Pass the full name as the query. It comes back as `exactMatch` if it is
real, or lands in `notFound` if it is not. Do this for any name that came
from somewhere other than this tool — copied from another block, supplied
by the user, or carried in from an older config.

## Why it matters more than it looks

An unresolved icon name renders NOTHING — no placeholder, no error, no
console message the agent can see. The block still exists, still occupies layout,
still reports as created. That is why a name is resolved before it is written
rather than corrected afterwards.

Where a name genuinely cannot be confirmed, say so and ask. A plausible
name is a guess, and this is the failure mode that guessing produces.

## A write checks the name

A key whose Grammar cell reads `icon name`, and a nav item's `icon` and
`activeIcon` in `apply_navigation_edits`, refuse text the block cannot
draw. What it can draw is:

- an id the registry holds, exactly as `get_icon_options` returns it;
- a picture address — `/…`, `https://…` or `data:…`. An icon uploaded to
  the app or its theme is stored this way, as its file address, so it is
  accepted with no lookup. `http://…` is not a picture address;
- raw `<svg …>` markup, on the few keys whose note says so.

The refusal names the registry ids that contain the text you sent, so
`File03` comes back with nothing and `PLACEHOLDER` with `Placeholder`.

Two things are still not checked. A `{{ }}` binding is accepted as written,
because its value is known only when the page runs, so a binding that
resolves to an unknown name still draws nothing. And a key whose cell does
not read `icon name` stores any text; its own note says what an unknown
name does there.

## Some icons keep their own colours

A hit that `get_icon_options` marks `colored: true` is a multi-colour glyph.
It draws with its own fills and ignores the colour a block gives its icon,
so beside line icons that take the tint it comes out as a solid coloured
shape. When the icon should follow the block's colour, pick a hit without
the flag — the same object usually has a line version (`SvgFolder02`
rather than the colored `SvgFolder`).

## A conditional icon resolves per branch

Where a key accepts a conditional value, EVERY branch resolves
independently — each `propertyValue` and the `defaultValue` are separate
lookups, and one bad branch renders nothing only when its condition is the
one that fires. Confirm each name, not just the default.
`concepts/config-key-grammar.md` has the stored shape.

## Not every icon key is a bare name

Some keys wrap the name in an object or accept a URL instead. The wrapper
belongs to the key, so its own sheet states it — `blocks/text-input.md`'s
`{ name, visibility }`, `blocks/menu.md`'s `{ type, icon, imageUrl }`,
`blocks/icon.md`'s URL forms. The NAME inside any of them is resolved the
same way.

## See also

- `blocks/icon.md` — the Icon block, whose whole payload is one of these.
- `concepts/config-key-grammar.md` — what a key may hold, including the
  conditional form.
=== blocks/repeatable ===
---
title: 'Repeatable — repeat one template block once per row of a bound array'
type: reference
surface: block
generatedFrom: packages/blocks/src/Repeatable/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Table, Carousel, Stack, RepeatableGrid, RepeatableList
---

# Repeatable — repeat one template block once per row of a bound array

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Repeatable` — builder label "Repeatable", category Repeatables.
- **Kind:** composite.
- **Not to be confused with:**
  - `Table` — the right block for dense rows with columns, sorting, filtering and column-level cell types. A Repeatable gives you one free-form template per row instead — reach for it when the row is a CARD, not a row of cells.
  - `Carousel` — also repeats a template per row, but shows one slide at a time with paging controls instead of a list or grid.
  - `Stack` — lays out a FIXED set of children you author individually. A Repeatable renders one template N times, where N comes from data.
  - `RepeatableGrid` — a create-time shortcut, not a different block: creating one stores `componentType: "Repeatable"` with `appearance.layout` already `grid` and a richer sample template. Everything on this sheet applies to it.
  - `RepeatableList` — the same shortcut for the list layout, and it also stores as `componentType: "Repeatable"`.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** Create it name-only — `create_block` with
`componentType: "Repeatable"` and no props or children — and it arrives with a
working template: a Card holding a body Stack holding one Typography already bound
to `{{ <thisBlockId>['context']['item']['name'] }}`. It also arrives bound to
four rows of sample data. Both are placeholders. Set props afterwards with
`update_blocks`.

Two updates make it real, in this order:

1. `content.data` — one whole-string binding to the record array. Get the path
   from `get_data_source_output_schemas` first; the list is usually nested inside
   an envelope rather than at the top.
2. `content.primaryKey` — a field that uniquely identifies a row, from that same
   schema. Skipping it does not break anything visibly, which is exactly why it
   gets skipped: rows silently fall back to positional keys and drag-reorder,
   `selectNextItem` and `selectPreviousItem` stop working.

Then build the row inside the TEMPLATE, not inside the Repeatable. A Repeatable
dropped in as a `children[]` subtree node gets registry defaults and NO template,
so create it on its own if you want the scaffold.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Repeatable/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `page`, and nothing else. |
| `content.addOns.page` | object |  |  | Pagination. Write the whole object at once — `{ "type": "PAGE", "size": 30, "current": 0, "offset": 0, "total": "{{ … }}" }`. Its presence alone is what the platform treats as pagination being on, which is why it also forces `content.collectChildStates` off. |
| `content.addOns.page.current` | number |  |  | The starting page, zero-based, seeded 0. It is read once at load; the live page number afterwards is the block's own `pagination.currentPage` state, and nothing is written back here. |
| `content.addOns.page.initialPage` | number |  |  | Which page to open on, ONE-based — 1 is the first page. Applied once on mount, and only when `size` is also set. It applies under both modes, not just `PAGE`. |
| `content.addOns.page.offset` | number |  |  | The starting row offset, seeded 0. Read once at load, like `current`. The data source is what consumes the live value, by binding to the block's `pagination.offset` state. |
| `content.addOns.page.size` | number |  |  | Rows per page. The builder seeds 30. |
| `content.addOns.page.total` | any |  |  | How many rows exist in TOTAL — a binding to the source's own count, not a number you know in advance. Nothing fills it for you: switching pagination on writes the other four fields and leaves this one empty, which is why a `PAGE` list so often renders with no controls at all. Absent and `0` behave identically — the footer does not render, so the list looks un-paginated rather than broken. A count that is too SMALL is worse than missing: the page controls stop early and every row past the reported count becomes unreachable. Too large and the extra pages fetch nothing while the row counter keeps climbing over an empty list. |
| `content.addOns.page.type` | enum-closed: PAGE, INFINITE |  |  | Which mode. `PAGE` renders a footer with page controls; `INFINITE` renders no controls and loads the next page as the list reaches its end. Omitting it turns pagination OFF rather than defaulting to either mode — the list simply renders every row it was given. |
| `content.autoSelect` | enum-closed: none, firstItem, lastItem |  |  | Selects a row on load without anyone clicking. Absent behaves as `none`. It fires the SAME `onSelectItem` event a real click fires, with the same payload — so any chain wired there runs on mount, and there is no flag to tell the two apart. It only runs while nothing is selected, which means it runs AGAIN every time selection is cleared. Anything that is not `firstItem` and not `none` selects the LAST row. |
| `content.blockId` | any |  | yes | the id of the single block repeated per row; nothing renders without it. The ONE block to repeat. It is filled for you when the block is created, so read it back with `get_page_outlines` or `get_blocks` rather than writing it — an id that names nothing renders nothing, silently. The template block is not a child in the ordinary sense: it is referenced only from here and does not appear in any parent's child list. To repeat several blocks, wrap them in one Stack or Card and point this at the wrapper. |
| `content.bounces` | boolean |  |  | Whether the list rubber-bands past its top and bottom edge on a phone. `false` also turns off Android's edge glow, and it turns off iOS pull-to-refresh with it — on iOS the refresh control is revealed BY the overscroll, so a list with an `onPullDown` event and `bounces: false` can no longer be refreshed by the gesture. Android is unaffected on that count. Leave it out unless the bounce is actually unwanted. |
| `content.collectChildStates` | boolean |  |  | Makes each row's inner block state readable from outside, as `instances`. Off or absent, `instances` does not exist and a binding into it resolves to nothing. Turning it on is the only way to read what a user typed into a field inside a row. It CANNOT be combined with pagination: setting `content.addOns.page` in the builder rewrites this to false in the same edit, and a paginated list drops out-of-window rows anyway, so the aggregate would be partial. Writing both yourself stores a pair the builder would never produce. |
| `content.containerId` | text |  |  | Which ancestor does the scrolling, when the list should page as that ancestor scrolls rather than as the list itself does. TWO things must hold, and both fail silently. The named ancestor must be a Stack or Container that already has a HEIGHT, otherwise it never scrolls and the next page never loads. And the list itself must be free to GROW to its full content height — no height key of its own, and no fixed-height flex parent between it and the ancestor — otherwise the list scrolls inside itself, the ancestor never overflows, and the render window freezes. This key and `content.scrollable: true` name two different scroll owners: set one, never both. A Modal body usually clamps the list, so prefer `content.scrollable: true` there. Take the id from `get_page_outlines`, which gives every block's id and type so you can pick one — there is no picker that filters to eligible containers for you. A wrong or non-existent id is not reported: the list quietly scrolls itself instead. Read only while `content.addOns.page` is set, and ignored entirely while `content.sortable` is on. |
| `content.data` | text |  |  | The rows. Store ONE whole-string binding and nothing else — `"{{ e_<id>['data']['objects'] }}"`, never text with a binding inside it. A whole-string binding hands back the real value, so an array stays an array; the moment any literal character sits beside it the platform concatenates instead and you get a string, which is not an array and renders nothing. Resolve the path with `get_data_source_output_schemas` rather than guessing: the array you want is the RECORD LIST, which usually sits inside an envelope rather than at the top. Absent, a non-array, or a path that resolves to nothing all do the same thing — the block renders nothing at all, with no message and no placeholder. |
| `content.dragHandleBlockId` | text |  |  | Which block inside the template starts a drag. Omit it and the WHOLE row is draggable, which is the usual choice. Naming a block that is not inside the template is the silent failure: the row still looks draggable and simply never moves, with nothing reported. The id has to be a block in the template's own subtree — take it from `get_page_outlines` scoped to the template, which is the only place that lists it. Read only while `content.sortable` is on. |
| `content.primaryKey` | any |  | content.sortable is true | What makes a row identifiable. Four stored forms all work: a field mapping `{ "key": "id", "path": "id" }` (what the builder writes); the positional escape `{ "key": "__index__", "path": "__index__" }`; a bare path string `"id"` or `"properties.name"`; or an expression `"{{ dataItem.id }}-{{ dataItem.type }}"` for a composite key. Leave it out and rows are keyed by position instead. A key naming a field that does not exist is the dangerous case: it does not error and does not render empty — it silently falls back to position for that row, so identity looks fine until rows are reordered, inserted or removed. Get the real field names from `get_data_source_output_schemas` for the source `content.data` binds to. Setting it is also what makes `content.sortable`, `selectNextItem` and `selectPreviousItem` work at all. |
| `content.scrollable` | boolean |  |  | Whether the list scrolls inside itself instead of growing the page. The default differs by platform: absent means NOT scrolling on web, and scrolling on native. On web it only adds an overflow, so give the list a sized box too — a height key of its own, or a fixed-height parent it fills — or there is nothing to scroll. With both in place the list is the scroll owner the render window follows, which is the reliable setup for an endless list on web; never combine it with `content.containerId`, which names a different owner. On native it swaps the entire list implementation — with it off, the list is not virtualised and BOTH infinite pagination and pull-to-refresh stop working, because the non-scrolling renderer has nowhere to hang them. |
| `content.sortable` | boolean |  |  | Lets a user drag rows into a new order. Two things have to hold at RUNTIME and only one of them can be checked here: `content.primaryKey` must be set, which the contract enforces, and `content.data` must have resolved to an array, which it cannot. So a list whose data has not arrived, or has errored, or resolves to something that is not an array, silently stops being sortable and nothing is reported. Dragging is also off while the list holds fewer than two rows. The new order lands in the block's own `order` state and is NOT written back to config or to the data source; it is discarded when the block unmounts. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.columns` | number |  |  | How many columns the grid has — a FIXED count, not a minimum width, so it does not reflow on a narrow screen. Absent means 3, which is a real layout rather than a broken one, so a missing value is easy to miss. Does nothing while `layout` is `list`. |
| `appearance.customStyles` | any |  |  | Only the mobile renderer reads it, and it is derived: write `additional.customCSS` at the block root instead, because the next save on a mobile app regenerates this key from that string and deletes it when the string is gone. Carry an existing value forward untouched. |
| `appearance.direction` | enum-closed: vertical, horizontal |  |  | Which way rows flow. Absent means `vertical`. Does nothing while `layout` is `grid`. |
| `appearance.layout` | enum-closed: list, grid |  |  | Which shape the rows take, and it decides which other appearance keys are live. `list` (the default when absent) makes `direction` and `separator` live and ignores `columns`. `grid` makes `columns` live and ignores both of the others. |
| `appearance.separator` | object |  |  | The line between rows. Holds `enabled` and an `appearance`. Only read while `layout` is `list`. |
| `appearance.separator.appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the line itself, from a narrower menu than the block-level styles: backgroundColor, margin, height and width. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The line is drawn with a BACKGROUND, not a border, so its colour is `backgroundColor` and its thickness is `width` or `height` depending on which way the list runs. Only four keys are read here — `backgroundColor`, `margin`, `height` and `width` — and they do NOT all take the same shape: `margin` is the directional object, the other three are a token or `{ "custom": "<length>" }`. Writing `margin: "m-md"` flat does nothing. |
| `appearance.separator.enabled` | boolean |  |  | Whether the line is drawn. Absent or false means no line; the seeded value is false, so a new block has the separator object without the separator. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Repeatable's own style panel offers width, minWidth, maxWidth, height, minHeight, maxHeight, layout, margin, padding, gap, borderStroke, borderRadius, overflow, visibility, breakAfter and flexWrap. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Unusually for a block, this is where a Repeatable's own layout lives — height and overflow here are what give a long list somewhere to scroll. `gap` is the spacing BETWEEN rows, not padding inside the list. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Across keys.**

- `content.primaryKey` is required when `content.sortable` is `true`.

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` and takes a condition object — see `ai-editing/condition-objects.md`. It SHOWS the block when the condition is true. The `component.*` addresses the appearance panel suggests are silently ignored; `concepts/blocks.md` lists them.
- A Repeatable has no empty, loading or error state of its own, and no key anywhere adds one — an empty array renders no rows, with nothing in their place. A block in the `header` slot is not that: it renders whether or not there is data. The platform pattern is a SIBLING block beside the Repeatable whose own visibility reads the data source, so `ai-editing/condition-objects.md` carries the recipe; an empty array is the case to be careful with, because a MISSING check matches only null and undefined and an empty array slips straight through it.
- `evaluatedData`, `itemPrimaryKeys` and `itemKeyToIndex` appear in the block's runtime state and are written by the platform. They are never persisted and never read from config — do not write them.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** a single template at `content.blockId`.
- **Scaffolds at create:** `card` (a Card, seeded with `width: w-full`), `cardBody` (a Stack, seeded with `height: {"custom":"56px"}`), `cardDescription` (a Typography).
- **Addressing:** The template takes no `insertPos`. Place ONE block `inside` the Repeatable and it becomes the template; its id is stored at `content.blockId`. Blocks placed inside the TEMPLATE are addressed against the template, not against the Repeatable.
- **Accepts:** any single block. Wrap several in a Stack or a Card and point the Repeatable at that.
- **How many:** exactly one template, plus the optional `header` slot. A second block placed at the Repeatable itself replaces the template rather than joining it.
- **Notes:** The template is referenced only from `content.blockId` — it is NOT listed in any parent's child list, so it will not appear where you expect a child to be. Everything inside it renders once per row.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | A band above the list — a title, a filter control, a count. It renders ONCE, not per row, and it sits outside the row scope, so it cannot read `context.item`. Offered by the block itself; place a block into it by naming the slot. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onOrderChange` | On Order Change | a drag finishes on a DIFFERENT row. A cancelled drag or a drop back in place fires nothing. It carries no payload of its own — read the new order from the block's `order` state. It only ever fires while dragging is actually on, which needs `content.sortable` AND `content.primaryKey`. |
| `onSelectItem` | On Select Item | a row is clicked — anywhere on it, INCLUDING on a Button, Checkbox, Toggle or other control inside the row: the row does not check whether a control already handled the click, so nothing inside a row can stop it. A row that holds controls should carry its click on the template block's own `onClick` instead, which a control's click does not reach. It also fires on load when `content.autoSelect` picks a row, with an identical payload, so a chain wired here runs on mount. On web the click is wired whether or not you wire this event, so selection state updates either way. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `selectNextItem` | Select Next Item | — | Move the selection one row down, as though that row were clicked. It needs `content.primaryKey` — without one it does nothing at all. |
| `selectPreviousItem` | Select Previous Item | — | Move the selection one row up, under the same primary-key requirement. |
| `scrollTo` | Scroll To Item | `{ key: string,number }` | Bring one row into view. Takes either the row's primary key or its position; a key that matches no row scrolls nowhere and reports nothing. `key` — Primary key or index of the item to scroll to |
| `resetOrder` | Reset Order | — | Put the rows back into the order the data arrived in, discarding a drag-reorder. It does not touch the data source. |
| `goToPage` | Go to Page | `{ pageNumber: number }` | Jump to a page, one-based. Only works while page-based pagination is on and a page size is set. Bi-directional paging does not exist yet, so this loads everything from the first page up to the one asked for rather than that page alone. |
| `resetPageOffset` | Reset Page Offset | — | Send an infinitely-scrolling list back to the start — refetch from the first page and scroll to the top. Use it after a filter changes, so the list does not keep the old result set below the new one. |
| `resetInstances` | Reset Instances | — | Throw away the per-row state collected under `instances`, so every row returns to what the template starts with. Does nothing unless `content.collectChildStates` is on. |
| `clearSelection` | Clear Selection | — | Drop the current selection. Careful with `content.autoSelect`: it re-selects as soon as nothing is selected, so clearing while auto-select is on re-fires `onSelectItem` immediately. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['order'] }}` | array | The row keys in their current order after a drag. Empty until someone reorders, and discarded when the block unmounts — nothing persists it, so wire onOrderChange if the order has to survive. |
| `{{ b_<id>['currentData'] }}` | array | A snapshot of the rows currently rendered. Only populated for a list backed by a data source. |
| `{{ b_<id>['pagination'] }}` | object | Where the list is in its pages right now, as {pageSize, offset, currentPage, total}. This is the LIVE position — a paging data source binds its limit and offset to this, not to the numbers in content.addOns.page, which are only the starting values. |
| `{{ b_<id>['events'] }}` | object | What the On Select Item event hands to the actions wired on it, as `{ selectedItemKey, selectedItem, selectedItemIndex }` — the clicked row's key, the whole row, and its position in the CURRENT list, which moves when the data is re-sorted or filtered. Readable ONLY from inside one of those actions: it is built as the action's context and never written into block state, so it holds nothing before a click and nothing once the action has finished. A binding to it anywhere else on the page reads empty. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Three selection keys are live and NONE of them is declared, so the table above does
not list them: `{{ b_<id>['selectedItem'] }}` is the whole row object,
`{{ b_<id>['selectedItemKey'] }}` its primary key and
`{{ b_<id>['selectedItemIndex'] }}` its position. Selection is single-row;
there is no multi-select state anywhere on this block.

`instances` is also undeclared unless `content.collectChildStates` is on. Each
entry carries `currentIndex` and `currentPrimaryKey` plus one key per direct
child holding that child's own state, so
`{{ b_<id>['instances'][0][<childBlockId>] }}` resolves even though the child
ids cannot be listed in advance.

The keys above are real values. Every OTHER path is config, and config reads back as
STORED — as written, not as rendered.
`{{ b_<id>['content']['data'] }}` and `{{ b_<id>['appearance']['layout'] }}` do
read back, but a config key holding a `{{ }}` expression hands back that
expression's TEXT rather than its value. `content.data` is where this bites,
because a real list is almost always bound: reading it gives you the binding string,
not the rows. **For the rows, read `{{ b_<id>['currentData'] }}`** — the block
writes that one itself and it holds the resolved list. Two limits on it: it is
filled only when `content.data` points at a real data source, so a list built from
an inline array never gets one; and it is the list in data order, NOT the order a
user dragged rows into — that lives separately in `{{ b_<id>['order'] }}`, as
primary keys.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Repeatable",
  "content": {
    "data": "{{ [{\"id\":\"1\",\"name\":\"Item 1\"},{\"id\":\"2\",\"name\":\"Item 2\"}, {\"id\":\"3\",\"name\":\"Item 3\"}, {\"id\":\"4\",\"name\":\"Item 4\"}] }}",
    "blockId": "__PLACEHOLDER__",
    "autoSelect": "none",
    "scrollable": false,
    "primaryKey": {
      "key": "id",
      "path": "id"
    }
  },
  "appearance": {
    "layout": "list",
    "direction": "vertical",
    "separator": {
      "enabled": false,
      "appearance": {
        "styles": {
          "backgroundColor": "bg-quaternary",
          "width": {
            "custom": "1px"
          }
        }
      }
    },
    "styles": {
      "gap": {
        "all": "gap-lg"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Everything inside the template reads the row through the REPEATABLE's id.** Not
through the template's id, and not through the data source. Three reads exist and
these are all of them:

```
{{ <repeatableId>['context']['item']['<field>'] }}   the row object
{{ <repeatableId>['context']['index'] }}             its position, from 0
{{ <repeatableId>['context']['primaryKey'] }}        its key
```

Get this wrong and nothing tells you. A child binding its OWN id resolves to
nothing and renders blank. A child binding the data source directly resolves
perfectly — and shows the same record in every row. A block OUTSIDE the template
gets nothing from any of the three, because the row scope only exists inside.

**Dot notation works.** `{{ id.context.item.name }}` and
`{{ id['context']['item']['name'] }}` are the same expression — a binding is
compiled as JavaScript, so the two forms are indistinguishable by the time
anything reads them. Write whichever you find clearer; the single-quoted bracket
form is what the builder itself seeds.

**Put a per-row action on the TEMPLATE.** A Button or a Card `onClick` inside
the template can read `context.item` and act on that one row. The Repeatable's
own `onSelectItem` fires for every row too, but it names the row only through
the selection state, so a chain wired there has to read
`{{ b_<id>['selectedItem'] }}` to know what it is acting on.

**`onPullDown` exists even though the builder usually hides it.** The event list
only offers it on an infinitely-paginating list or a non-web app, and nothing
checks that at runtime — wire it on any Repeatable and it works. What it does
need is somewhere to scroll: a height plus an overflow on `appearance.styles`,
or `content.scrollable`. Without that the gesture has nothing to pull against
and the event never fires.

**A nested Repeatable works, and each level keeps its own id.** The inner list
binds `{{ <outerId>['context']['item']['<arrayField>'] }}` as its data, and
blocks inside the inner template can still reach the outer row by naming the outer
Repeatable's id. Nothing is shadowed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.page.total` — Setting `type: "PAGE"` and leaving `total` out. The footer renders nothing and the list looks un-paginated, with no error anywhere.
- `content.blockId` — Giving a Repeatable an ordered child list. There is no `content.blockIds` — a Repeatable holds exactly one template id here.
- `content.collectChildStates` — Storing this as true alongside `content.addOns.page`. The builder silently forces it false whenever both are set, so config carrying both is config the platform disagrees with.
- `content.containerId` — Setting this while something clamps the list's own height — a height key on the list, `content.scrollable: true`, or a fixed-height flex parent. The list then scrolls inside itself, the ancestor named here never scrolls, and the render window freezes: the blank spacer below the rows grows as the user scrolls while the same first rows stay rendered, in numbers the list's visible height divided by the row height. Nothing is reported; the fix is one scroll owner, not two.
- `content.data` — Binding the envelope object instead of the list inside it. It resolves, it is not an array, and the block renders nothing — no error, no empty state.
- `content.data` — Binding an array FIELD of one record (`tags`, attachments) when the user asked to repeat records. It renders one row per tag.
- `content.primaryKey` — Naming a field that is not on the row. Nothing is reported — rows quietly fall back to positional keys, and drag-reorder then reshuffles the wrong rows.
- `content.primaryKey` — Using the positional form on a list that can change. Insert or delete a row above and every key below it shifts, so selection and reorder follow the position rather than the record.
- `content.sortable` — Assuming a stored `true` means dragging is on. A page can carry it without a `content.primaryKey`, and those lists render completely static — no error, no warning, no visible difference from having left it off.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Turning on drag-reorder, in order.** Each step needs the one above it, and skipping one fails silently rather than loudly.

1. `content.primaryKey` — a real unique field. Positional keys reshuffle the
   wrong rows.
2. `content.sortable: true`.
3. `content.dragHandleBlockId` — optional. Omit it and the whole row drags,
   which is usually what you want.
4. Wire `onOrderChange` if something has to persist the order. Nothing persists
   it for you: the new order lives in the block's `order` state and is gone when
   the block unmounts.

Dragging is also off while the list holds fewer than two rows.

**Adding pagination.** Write the whole `content.addOns.page` object in one go. For page controls:

```json
{ "type": "PAGE", "size": 30, "current": 0, "offset": 0, "total": "{{ … }}" }
```

`total` is the one that gets forgotten. In `PAGE` mode, forgetting it renders no
controls while everything else looks right. In `INFINITE` mode, keep it bound to
the same data source as the rows; the runtime uses that count to decide whether
another page exists. The list then needs exactly ONE scroll
owner — `content.scrollable: true` with a sized box, or `content.containerId`
naming an ancestor that scrolls — and never both at once. Which owner to pick,
and how the wrong pick fails, is its own fact below.

The data source has to page too — it reads the live values from the block's own
`pagination.pageSize` and `pagination.offset` state, not from the config above.
Those names are Repeatable-only. A Table uses `content.page.size` and
`content.page.offset`; copying these Repeatable paths into a Table resolves to
nothing and leaves its paging inputs unchanged.

Setting this at all forces `content.collectChildStates` off. If you need per-row
state read from outside, you cannot also paginate.

**Making an endless list scroll on web.** Exactly ONE element may own the scrolling, and a frozen infinite list is a
list where the scroll listener sits on one element while another one scrolls.
The frozen window has a signature: the blank spacer below the rows grows as the
user scrolls while the same first rows stay rendered, and the rendered count is
the list's visible height divided by the row height.

The reliable owner on web is the list itself. Set `content.scrollable: true`
and give the list a sized box to fill — its own `height` on
`appearance.styles`, or a fixed-height parent. The runtime then scrolls inside
the list element and the render window follows. Give the list at most one
height key: whatever clamps it, that clamp is what sizes the window.

`content.containerId` is the OTHER owner, and mixing the two is what freezes
the window. It only works while the list itself is free to GROW to its full
spacer height, so that the named ancestor is the element that overflows. Any
clamp on the list — a height key of its own, or a fixed-height flex parent —
keeps the content inside the list, because the web renderer leaves
`overflow: auto` on the list element; the ancestor then never scrolls, and the
listener the virtualiser put on it never fires. A list inside a Modal body is
typically clamped this way, so prefer `scrollable: true` there.

A client-side array virtualises the same as a paging source — bind the whole
list and only the visible rows are in the DOM.

**Reading what a user typed inside a row.** Set `content.collectChildStates: true`. Each row's inner block state then appears
under `instances`, keyed by position:

```
{{ b_<id>['instances'][0][<childBlockId>] }}
{{ b_<id>['instances'][0]['currentPrimaryKey'] }}
```

Without the flag, `instances` does not exist and those bindings resolve to
nothing. It is incompatible with pagination — see above. It does NOT need
`content.primaryKey`: with none set, `currentPrimaryKey` is the row's position
as a string.

**Repeatable Grid and Repeatable List.** They are not separate blocks. Creating either one stores
`componentType: "Repeatable"` with `appearance.layout` already set and a
different sample template — so every rule on this sheet applies to them, and there
is no `componentType: "RepeatableGrid"` in stored config to look for.

If you already have a Repeatable, switch `appearance.layout` between `"list"`
and `"grid"` rather than replacing the block: the template, the data binding and
the primary key all carry over. Switching also changes which appearance keys do
anything — `list` reads `direction` and `separator`, `grid` reads
`columns` — and the keys for the other layout stay stored and stop applying.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/table.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-binding/runtime-blocks.md`
- `concepts/data-source-output-schema.md`
<!-- /gen -->
=== blocks/card ===
---
title: 'Card — frame content in a bordered, collapsible panel'
type: reference
surface: block
generatedFrom: packages/blocks/src/Card/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: Stack, Modal, Drawer
---

# Card — frame content in a bordered, collapsible panel

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Card` — builder label "Card", category Rich.
- **Kind:** composite.
- **Not to be confused with:**
  - `Stack` — the same job without framing — no border, background or shadow, and an ordered child list instead of named slots. If you are stripping a Card back to nothing, you want a Stack.
  - `Modal` — a framed panel that sits above the page and takes focus. A Card is part of the page flow.
  - `Drawer` — a framed panel that slides in from an edge. Also above the flow, unlike a Card.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** Create it name-only — `create_block` with
`componentType: "Card"` and no props or children — and the scaffold arrives with
it: a header Stack already holding a "Card Title" Typography, and an empty body
Stack. Set props afterwards with `update_blocks`.

A Card dropped in as a `children[]` subtree node instead gets registry defaults
and NO scaffold, so it comes bare. Create it on its own if you want the scaffold.

Content goes INTO a slot, never into the Card itself, and each slot holds exactly
one block. The scaffold already fills `header` and `body` with a Stack, so put
content inside those Stacks — the Children section names them. `footer` starts
empty: place one block there with `placement.insertPos: "footer"`, a Stack when it
needs several things. A placement with no `insertPos` is refused, because a Card
has no default slot.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Card/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `tooltip` and `draggable`, each independent of the other. |
| `content.addOns.draggable.data` | any |  |  | Makes the card draggable onto a **Calendar** block, and carries the payload that arrives with it. Its PRESENCE is the switch — there is no separate enable flag, and `{}` is enough to turn dragging on. Store an OBJECT: on drop it is spread into the calendar event, so a plain string arrives as its characters keyed by index, silently. A string `title` inside it becomes the dropped event's title; without one the event is titled "New Event". The Calendar adds the card's block id itself, so you do not need to write one, but put whatever else the drop handler has to act on — a record id, a status — in here. `draggable` with no `data` under it is NOT draggable. WEB only; on a mobile app this add-on does not exist. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; setting its `type` to `slot` is what mints the `tooltip` slot. |
| `content.collapsible` | any |  |  | Holds `enabled` and `isInitiallyExpanded`, both booleans. Seeded `{ "enabled": false, "isInitiallyExpanded": true }` on a new card. Leave it out, write `{}`, or write something that is not an object, and you get the same card either way: not collapsible, starting open, with no complaint. Setting `enabled` is what turns the feature on; `isInitiallyExpanded` on its own does nothing. |
| `content.collapsible.enabled` | boolean |  |  | Whether the card can be collapsed at all. False or absent means no toggle affordance and the three collapse events never fire, so wiring `onCollapse`, `onExpand` or `onToggle` while this is off leaves dead config. Turning it on makes the HEADER the toggle — which is why a collapsible card with an empty header cannot be collapsed by a user at all, only by a method. |
| `content.collapsible.isInitiallyExpanded` | boolean |  |  | The STARTING state, read once to seed the runtime `isCollapsed` as `!(isInitiallyExpanded ?? true)` — so absent means the card starts open. Only read while `collapsible.enabled` is true. It is not a live switch: changing it later does not move a card that is already on screen, and the runtime never writes back to it. To collapse a card at runtime, call the `collapse` method rather than editing this. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase style properties, set on the card as inline style over the ones computed from `appearance.styles` — a property set here wins over the same one set there. On a WEB app, WRITE IT HERE: nothing else fills this key in and nothing clears it, so a hand-written value is the only value it will ever have, and `additional.customCSS` will not reach it because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the next builder save regenerates it from `additional.customCSS`, and deletes it when that string is gone — put the JSON in `additional.customCSS` at the block root and let this key follow. A `linearGradient` or `blurConfig` written in here paints nothing on a Card. On mobile, `hideDefaultIcon: true` in here hides the collapsible card's built-in chevron and stops the header responding to taps. |
| `appearance.showDivider` | any |  |  | Draws the rules that separate header, body and footer. A new card is seeded `true`, but the key is not defaulted on read — leave it out and the card has NO dividers. At most two are drawn: one below the header, one above the footer, and each only where that slot holds a block, so a card with an empty footer shows no line above it however this is set. There is never a rule around the body on its own, and none at all while the card is collapsed. Store a BOOLEAN: the value is read as a plain truth test, so any non-empty string turns dividers ON. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Card's own style panel offers gap, padding, margin, width, minWidth, maxWidth, height, minHeight, maxHeight, overflow, layout, borderColor, borderWidth, borderStyle, borderRadius, backgroundColor, backgroundImage, backgroundSize, backgroundRepeat, boxShadow and visibility. This is where the framing lives, and a new card is seeded a full set — background, border, radius, shadow and a 360px minimum width. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, never under `component` — see `concepts/blocks.md`.
- A Card has NO ordered child list. Content goes in a named slot — `header`, `body` or `footer` — and each slot holds exactly ONE block, conventionally a Stack whose own `content.blockIds` carries the real content. Writing `content.blockIds` on a Card does nothing.
- The runtime `isCollapsed` state is derived, not stored: it is seeded from `content.collapsible.isInitiallyExpanded` and then moves on its own. There is no `isCollapsed` key to write in block config.
- On a WEB app a collapsed card removes its body and footer from the tree rather than hiding them; the header stays. So anything living only in the rendered view — a scroll position, an open menu — is lost when it reopens, and a Form inside clears its data unless that Form sets `content.resetFormWhenHidden` to false. On a mobile app nothing unmounts: the card animates its height and everything inside stays put.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Scaffolds at create:** `cardHeaderContainer` (a Stack, seeded with `width: w-full`, in slot `header`), `cardHeaderText` (a Typography, seeded with `width: w-full`), `cardBody` (a Stack, seeded with `width: w-full`, `minHeight: min-h-[200px]`, in slot `body`).
- **Slots the scaffold fills:** `header`, `body`. A slot holds one block, so a block placed straight into one of these is refused while the scaffold's block is there. Put content inside that block instead, or delete it first and then fill the slot. In the same `apply_page_edits` call name it by the composite's tempId and its key — `<tempId>.cardHeaderContainer`, `<tempId>.cardBody` — in `placement.parentBlockId` or `delete_blocks`; after that call, its id is under the same key in the reply's `blockIdsByKey`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | The top band, and the toggle target when the card is collapsible. It stays in the tree while the card is collapsed, which is what makes it the thing you can click to reopen. |
| `component.slots.body` | Stack | The main content. A new card already holds a Stack here, so content goes inside that Stack. On a web app it leaves the tree while the card is collapsed. |
| `component.slots.footer` | Stack | The bottom band, usually actions. On a web app it leaves the tree while the card is collapsed, like the body. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the card body, outside any control that handles the click itself. |
| `onMouseEnter` | On Mouse Enter | the pointer enters the card. Web desktop only — a mobile app type or a mobile/tablet layout offers onLongPress instead. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `toggleCollapse` | Toggle Collapse State | — | Flip the card between collapsed and expanded. Works while the card is off screen, and fires onToggle plus whichever of onCollapse/onExpand matches the new state. |
| `collapse` | Collapse Card | — | Collapse the card, or do nothing if it is already collapsed — the events only fire on a real change. |
| `expand` | Expand Card | — | Expand the card, or do nothing if it is already expanded. |
| `generatePreview` | Generate Preview | — | Snapshot the card into its `preview` state, which is empty until this runs. Use it when you need an image of what the card currently shows. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['preview'] }}` | string | A snapshot image of the card, empty until something calls the generatePreview method. |
| `{{ b_<id>['isCollapsed'] }}` | boolean | Whether the card is currently collapsed. Seeded from content.collapsible.isInitiallyExpanded and then moved by the user or by a method — it is never written back to config. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
`{{ <id>.isCollapsed }}` is the live open/closed flag — derived at runtime from
`content.collapsible.isInitiallyExpanded`, never stored back. `{{ <id>.preview }}`
holds a snapshot image of the card, and is empty until something calls the
`generatePreview` method. `appearance.isCollapsed` mirrors the
first one; always read the top-level key.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Card",
  "content": {
    "collapsible": {
      "enabled": false,
      "isInitiallyExpanded": true
    }
  },
  "appearance": {
    "showDivider": true,
    "styles": {
      "backgroundColor": "bg-primary",
      "margin": {
        "all": "m-0"
      },
      "borderColor": "border-tertiary",
      "borderRadius": {
        "all": "rounded-3xl"
      },
      "borderWidth": {
        "all": "border"
      },
      "width": "w-full",
      "minWidth": {
        "custom": "360px"
      },
      "boxShadow": "shadow-overflow-bottom"
    },
    "theme": "inherit"
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A Card has no ordered children.** There is no `content.blockIds` — everything
lives in a named slot, and each slot holds exactly ONE block. That is why the
scaffold puts a Stack in each one: the Stack is what gives you a list.

**On WEB, collapsing unmounts — it does not hide.** While a card is collapsed the
body and footer are gone from the tree; the header stays, which is what you click
to reopen it. A scroll position or an open menu inside them is therefore lost, and
a Form inside clears its data on the way out unless that Form sets
`content.resetFormWhenHidden` to false. A value a block keeps in its own state —
a TextInput's text, say — survives and comes back as it was.

**On a MOBILE app nothing unmounts.** The card animates its own height and the body
and footer stay in the tree the whole time, so none of the above applies there.

**A collapsible card with an empty header cannot be opened by a user.** The header
IS the toggle. If you make a card collapsible, put something in the header — or
accept that only the `toggleCollapse` / `expand` methods can move it.

**The starting state is config, the current state is not.** Set
`content.collapsible.isInitiallyExpanded` to choose how it first renders. After
that `isCollapsed` is runtime state; to change it live, call a method rather than
writing config.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.draggable.data` — Writing a plain string here because the panel field looks like a text box. It is spread as an object on drop, so `"order-42"` arrives as `{"0":"o","1":"r",…}` and the calendar event is titled "New Event". Write `{ "id": "order-42" }`.
- `appearance.showDivider` — Writing `showDivider: "false"` as a string to turn dividers off. Any non-empty string is truthy, so that turns them on. Write the boolean `false`, or leave the key out.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a card collapsible, in order.** 1. `content.collapsible.enabled: true` — without this the affordance and all three
   collapse events do not exist.
2. Put something in the `header` slot. It is the toggle; an empty header leaves
   the card stuck.
3. `content.collapsible.isInitiallyExpanded` — omit or `true` to start open,
   `false` to start closed.
4. Wire `onCollapse` / `onExpand`, or `onToggle` for both. Not both kinds —
   `onToggle` fires alongside the other two, so a handler on each runs twice.

**Moving a card from an event.** `toggleCollapse`, `collapse` and `expand` all work through
`controlBlockMethod` and take no payload. They work even while the card is off
screen, which is the way to reset a set of cards before showing them.

None of them writes back to `content.collapsible.isInitiallyExpanded` — that key
only ever describes the first render.

**Dragging a card onto a calendar.** Set `content.addOns.draggable.data` to an object and the card becomes draggable;
leave it absent and it does not. There is no separate enable flag — the presence
of the data IS the switch, and even `{}` turns dragging on.

The drop target is a **Calendar** block, and the object becomes the calendar
event that lands there. A string `title` inside it is what the new event is
called; without one it is called "New Event". Put whatever the drop handler needs
alongside it — the Calendar adds the card's own block id for you:

```json
{ "title": "{{ b_row['context']['item']['name'] }}", "id": "{{ b_row['context']['item']['id'] }}" }
```

Wire the receiving side on the Calendar's `onDropBlock`, not on the card. WEB
only — a mobile app does not offer this add-on at all.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/stack.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
=== actions/set-page-variable ===
---
title: 'setPageVariable — write a page variable'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts
verified: 2026-08-09
---

# setPageVariable — write a page variable

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `setPageVariable` — write this string exactly.
- **Does:** write a page variable.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Wire it to whatever fires it: a block's `onClick`, a data source's
`onSuccess`, a page's `onPageLoad`.

**Read the target variable's `type` before you write anything.** It decides
which operations do anything at all, and getting it wrong is invisible.
`get_page_outlines` returns a `variables` list for the page — id, name, type,
initialValue — and the id goes in `variableId` while the type picks the row in
*Beyond the keys*.

Declaring a variable is a `create_page_variables` STEP of `apply_page_edits`,
not a tool of its own; `update_page_variables` and `delete_page_variables` are
steps of the same tool. The create step's envelope returns the id and the type
together, which is both halves of what you need.

**One actionType covers page AND app-wide variables**, because an app-wide
variable is just a page variable declared on the global page. There is no second
action and no scope key. The write door checks `variableId` against the
variables declared on the page you are editing PLUS the global page's, mirroring
the runtime's own page → app fallback — so wiring an action on a normal page at a
global-page variable is accepted. `concepts/pages/page-variables.md` has the
scope rules.

**The write door refuses**, so these come straight back rather than failing
silently later: a missing or empty `variableId`; a `{{ }}` in `variableId`; an
id not declared on the target page (with a nearest-id hint); a missing or
non-object `operationDetails`; a missing `operationDetails.operation`; a
non-number `operationDetails.index`; and `REMOVE_AT` with no `index`.
Everything else this action gets wrong fails quietly.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
`operationDetails.operation` picks the operation, but which values are legal is decided by the TARGET variable's declared `type`, which `get_page_outlines` returns beside its id — never by anything in this payload. An operation from the wrong menu is a silent no-op. The menu is in this sheet's own *Beyond the keys* section, one row per declared type.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.variableId` → a page variable declared on this page — or on the global page, which is where an app-wide variable lives. Fetch with `get_page_outlines`. Wrong value: nothing happens on this page and nothing is logged, then the SAME action is retried in the enclosing scope — an outer page, then the app. So an id copied from another page lands on THAT page's variable if the id still exists there, and otherwise disappears without a trace.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.method` | any |  |  | Omit it. Nothing reads it on this action, so neither value does anything, and both are accepted. If you read a stored payload back and find `"trigger"` here, leave it — rewriting it changes nothing. |
| `payload.operationDetails` | object |  | yes | {operation, value?, index?}. The whole instruction, in one object: the operation plus whatever that operation operates on. Nothing here is nested any deeper. Leaving it out is the one mistake on this action that is NOT quiet: the runtime reads straight into it, so the step throws instead of finishing, and the error reaches the browser console and Pulse. A bare string or number here throws the same way. Both write doors refuse the payload before it can be stored, so this is something you meet in config that already exists rather than a failure you can wire around. |
| `payload.operationDetails.index` | number |  | payload.operationDetails.operation is "REMOVE_AT" | `REMOVE_AT` only, and 0-based. A non-number is refused at write time — the string `"2"` does not pass. Whether it is IN BOUNDS is only discovered at run time, and an index below 0 or at/past the array length leaves the array untouched. |
| `payload.operationDetails.operation` | any |  | yes | which operation to run. SCREAMING_SNAKE. Across all five variable types the complete set is SET, APPEND, PREPEND, INCREMENT_BY, DECREMENT_BY, TOGGLE, MERGE, REMOVE_PROPERTY, POP, SHIFT, REMOVE_AT, REMOVE_BY_VALUE — but only the subset belonging to the TARGET variable's declared type does anything, and the per-type menu is in this sheet. Nothing in this payload decides which subset applies. |
| `payload.operationDetails.value` | any |  |  | What the operation operates on. It is computed BEFORE the operation runs, and it is the RESULT that has to match what the operation expects — a binding resolving to the wrong type is rejected exactly like a literal of that type would be, and the per-operation contract is in this sheet. Undefined — omitted, or a binding that resolved to nothing — means different things per operation: `SET` clears the variable, `APPEND`/`PREPEND` on a STRING treat it as `""`, `MERGE` merges nothing, and every other operation that needs an operand rejects it and leaves the variable alone. `TOGGLE`, `POP` and `SHIFT` ignore this key entirely. |
| `payload.variableId` | text | no | yes | the page variable to write. A binding here is dead config — the runtime matches it as a raw string, so a templated id never resolves and the action dies silently; use the static var_ id. Not free text — fetch a legal value with `get_page_outlines`. |

**Across keys.**

- `payload.operationDetails.index` is required when `payload.operationDetails.operation` is `"REMOVE_AT"`.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**string — store a block's current value**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedAccount",
    "operationDetails": { "operation": "SET", "value": "{{ b_G4xDJ['value'] }}" }
  },
  "id": "act_set_account"
}
```

**number — bump a counter (`INCREMENT_BY` requires the operand)**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_cartCount",
    "operationDetails": { "operation": "INCREMENT_BY", "value": "{{ 1 }}" }
  }
}
```

**boolean — flip a flag; `TOGGLE` takes no `value` at all**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_showFilters",
    "operationDetails": { "operation": "TOGGLE" }
  }
}
```

**object — shallow overlay; nested objects are replaced, not deep-merged**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_draft",
    "operationDetails": {
      "operation": "MERGE",
      "value": "{{ { \"status\": \"saved\", \"savedBy\": userContext['email'] } }}"
    }
  }
}
```

**object — drop keys; `REMOVE_PROPERTY` takes one key or a list of keys**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_draft",
    "operationDetails": { "operation": "REMOVE_PROPERTY", "value": ["tempId", "dirty"] }
  }
}
```

**array — push ONE item; `APPEND` concatenates, so the item must be wrapped**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedIds",
    "operationDetails": {
      "operation": "APPEND",
      "value": "{{ [b_table1['selectedRow']['id']] }}"
    }
  }
}
```

**array — remove by position; `REMOVE_AT` reads `index`, never `value`**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_steps",
    "operationDetails": { "operation": "REMOVE_AT", "index": 0 }
  }
}
```

**any type — clear a variable; `SET` with no `value` is the only clear there is**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedAccount",
    "operationDetails": { "operation": "SET" }
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The variable's value in memory, and every binding that reads it recomputes and
re-renders.

**Nothing is persisted.** The live value never reaches the page JSON, so a reload
starts over from the declaration's `initialValue` — see
`concepts/pages/page-variables.md`. If the value has to outlive the session, this is
the wrong action: `setLocalStorage` is the durable one.

The write is in-memory and immediate, so a later action in the same chain reads
the NEW value.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

A rejected write is not an error to this action: the variable is left alone and the
step still finishes as a success. So `onSuccessActions` runs whether or not
anything was written, and there is no way to branch on "did the write land".

The write is synchronous, so a step sequenced after this one reads the new value.
There is nothing to wait for and nothing to poll.

The action is ungated by app type, so the same node works on web and native.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.operationDetails`, `payload.operationDetails.index`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.variableId`.

**Refused only if MISSING.** The key has to be there; whatever you put in it is accepted as written, so a wrong value lands and fails silently later: `payload.operationDetails.operation`.

**Nothing checks these.** A wrong value lands and the step quietly does nothing, so get them right the first time: `payload.method`, `payload.operationDetails.value`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
**Read the variable back. An `onSuccessActions` branch firing proves nothing** —
it fires on every rejected write too.

For the config, read it back with `get_page_outlines`. For the runtime value,
read the variable's own binding, `{{ var_<id>['value'] }}`.

A clean console is not evidence either. Only one of the three ways this fails
says anything at all — see Notes.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Almost everything here fails silently, and the silences are not equal.**

- An unknown `variableId` — nothing happens, nothing is logged, and the same
  action is retried in the enclosing scope: an outer page, then the app. An id
  copied from another page lands on THAT page's variable if it still exists
  there. Otherwise the action disappears without a trace.
- An operation the target type does not have, or a misspelled one — the variable
  keeps its value and nothing is logged anywhere.
- A matched operation given the wrong operand — the variable keeps its value, and
  this one IS reported: to the browser console, and to Pulse as an error carrying
  the variable id, the operation and the computed value.

None of the three refuses, none of them fires `onErrorActions`, and all three
finish as a success.

**Every operation initialises gracefully from an unset variable.** String
operations treat it as `""`, number as `0`, array as `[]`, object `MERGE` as
`{}`, and boolean `TOGGLE` turns it `true`. So you never have to seed a variable
before writing to it.

**A value is only rejected against the CURRENT state's shape, not the
declaration's.** If a `string` variable somehow holds a number, `APPEND` on it is
rejected rather than coerced. In practice this only bites after an `initialValue`
that did not parse to the declared type.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.method` — Copying `"method": "trigger"` into a new payload because the stored ones have it. It is left over from the builder's picker, not part of the instruction — leave the key out.
- `payload.operationDetails.operation` — Using an operation from another type's menu, or misspelling one. It is not refused and not logged — anywhere. The variable keeps its old value and the chain reports success.
- `payload.operationDetails.operation` — Omitting it and expecting a default. There is none at runtime: an absent operation takes the same do-nothing branch as a misspelled one.
- `payload.operationDetails.value` — Passing a bare item to an array `APPEND`/`PREPEND`. Both CONCATENATE, so the value must resolve to an array — wrap one item as `{{ [item] }}`. A bare item is rejected and the array is unchanged.
- `payload.operationDetails.value` — Passing a list of values to `REMOVE_BY_VALUE` expecting each to be removed. The whole value is deep-compared against each ELEMENT, so `{{ ["draft","sent"] }}` only removes an element that IS that two-item array. Remove them one operation at a time.
- `payload.variableId` — Binding it. A `{{ }}` here never resolves and never matches, and the action dies silently.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which operations a variable accepts.** The dispatch is on the variable DECLARATION's `type`, never on anything in the payload.
An operation from another type's menu falls through to a do-nothing branch: variable unchanged,
nothing logged, chain reports success.

| Declared type | Operations | what `value` must resolve to |
|---|---|---|
| `string` | `SET`, `APPEND`, `PREPEND` | a string. `APPEND`/`PREPEND` also accept nothing, treating both the current value and the operand as `""` |
| `number` | `SET`, `INCREMENT_BY`, `DECREMENT_BY` | put through `Number()`, so `"42"` works and `"abc"` is rejected. `INCREMENT_BY`/`DECREMENT_BY` REQUIRE an operand; `SET` alone may omit it |
| `boolean` | `SET`, `TOGGLE` | `SET` accepts anything and never rejects: `"true"`/`"false"` in any casing parse as booleans, everything else by truthiness — so the string `"0"` stores `true`. `TOGGLE` ignores `value` |
| `object` | `SET`, `MERGE`, `REMOVE_PROPERTY` | a plain object for the first two — not an array, not `null`. `MERGE` is SHALLOW, so a nested object replaces the old one wholesale. `REMOVE_PROPERTY` takes one key string or an array of key strings |
| `array` | `SET`, `APPEND`, `PREPEND`, `POP`, `SHIFT`, `REMOVE_AT`, `REMOVE_BY_VALUE` | an array for the first three — `SET` replaces the whole thing, and `APPEND`/`PREPEND` CONCATENATE, so wrap one item as `{{ [item] }}`. `POP`/`SHIFT` take no operand and no-op on an empty array without complaint. `REMOVE_AT` reads `index`, never `value`. `REMOVE_BY_VALUE` takes any value and removes every element deep-equal to the WHOLE of it |

`SET` with no `value` resets the variable to undefined, on every one of the five
types. That is the only clear there is — there is no CLEAR or RESET operation.

**Writing an object or a list.** `value` is stored as a string and computed before the operation runs, so a whole-string
`{{ }}` gives you the real JS value: `"{{ [1, 2] }}"` stores an array, `"{{ { \"a\": 1 } }}"`
stores an object. A JSON literal written directly into the key is legal too and is stored as-is.

What you cannot do is write an object as text and expect it to be parsed: `"{a: 1}"` is a plain
string, it fails the object check, and the variable is left alone.

The computation recurses, so bindings nested inside a literal resolve —
`"{{ { \"id\": b_table1['selectedRow']['id'] } }}"` builds the object from live state. A binding
that cannot resolve becomes undefined rather than throwing, which on `SET` silently clears the
variable.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `ai-editing/action-nodes.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->
=== blocks/text-input ===
---
title: 'TextInput — collect one line of text'
type: reference
surface: block
generatedFrom: packages/blocks/src/TextInput/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md
instead: TextArea, Form, SingleSelect
---

# TextInput — collect one line of text

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `TextInput` — builder label "Text Input", category Form.
- **Kind:** parent.
- **Not to be confused with:**
  - `TextArea` — the multi-line version of this block — a growing box with a row range and an optional character limit. Reach for it whenever the text is longer than a line.
  - `Form` — the block that owns validation, required fields and submission. A text field inside a Form has a name, validation rules and an error state, none of which exist on a standalone TextInput.
  - `SingleSelect` — picking one value from a known list. Use it rather than asking someone to type a value you already have the options for.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "TextInput"` seeds the
builder's defaults — placeholder "Enter Value" and a label add-on reading
"Label" — then `update_blocks` for everything else. Replace the seeded label
before shipping; it is a placeholder, not a default worth keeping.

The first update on almost every TextInput is the same three keys:
`content.addOns.label.value` for what it is called,
`content.placeholder` for the hint, and `content.defaultValue` if it
starts with something. Wire `onChange` with `update_event_actions` when
something else on the page has to react to what is typed.

To put a block at either end of the field — an icon, a badge, a button —
place it in the `start` or `end` slot with `get_slot_options` rather than
setting an icon add-on. The icon add-ons switch
both slots off.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/TextInput/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `label`, `caption`, `errorMessage`, `prefixIcon`, `suffixIcon` and `dictation`. Every one is optional and each is switched on by its own key being present. Absent means the field renders on its own with nothing around it. |
| `content.addOns.caption.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-tertiary. |
| `content.addOns.caption.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.caption.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.caption.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.caption.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.caption.value` | text |  |  | Secondary helper text. Where it renders depends on the device: above the field on desktop, below it on mobile and tablet. An empty string renders nothing. |
| `content.addOns.dictation` | object |  |  | Switches on a microphone button that types what the user says into the field. Write the empty object `{}` — the key's PRESENCE is the whole setting and nothing inside it is read. The button shows only while the field is empty, and disappears once there is text. Speech arrives by the same path as typing, so it DOES fire `onChange`. Setting an `end` slot switches dictation back off. |
| `content.addOns.errorMessage.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-error-primary. |
| `content.addOns.errorMessage.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.errorMessage.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.errorMessage.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.errorMessage.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.errorMessage.icon` | icon name |  |  | An icon name drawn before the error text, 14 points square, in the text's colour. Seeded `AlertCircle`; absent or an unknown name draws the text alone. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.errorMessage.value` | text |  |  | The error text, drawn under the field only while `appearance.error` is true; while it shows, the caption is hidden. An empty string draws nothing. |
| `content.addOns.label.appearance.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. Absent means text-primary. |
| `content.addOns.label.appearance.letterSpacing` | any |  |  | The space between letters; a negative value tightens. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent is the default spacing. |
| `content.addOns.label.appearance.lineHeight` | any |  |  | The height of this text's line box. Write it as `{ "custom": "<CSS length>" }`, for example `{ "custom": "22px" }`. Absent keeps the size step's own line height — `text-md` is 16/24 — so a design that sets 16/22 needs `{ "custom": "22px" }`. |
| `content.addOns.label.appearance.variant` | any |  |  | The size token for this text — text-sm, text-md, text-xs, para-md and the rest of the typography scale. The set comes from the interface theme, so a theme can add to it. |
| `content.addOns.label.appearance.weight` | any |  |  | One of regular, medium, semi-bold or bold; the picker also offers light. This is a different set from the typed-text weight — the font-* spellings are not understood here and render at the default. |
| `content.addOns.label.value` | text |  |  | The label text, rendered above the field. An EMPTY string renders nothing at all rather than an empty line, so clearing it is a real way to drop the label. |
| `content.addOns.prefixIcon.name` | icon name |  |  | An icon shown inside the field at the start. Search `get_icon_options` for the OBJECT the glyph depicts, not the action, so the bin is found by "trash" and never by "delete". An id a `{{ }}` binding resolves to that matches nothing renders nothing and nobody is told. Absent, and the start of the field is empty. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.prefixIcon.visibility` | object |  |  | Shows or hides this one icon without touching the rest of the field. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It SHOWS on true — the same direction as block visibility, the opposite of `appearance.disabled`. Absent means shown, and a condition object that fails to evaluate also falls back to shown. |
| `content.addOns.suffixIcon.name` | icon name |  |  | An icon shown inside the field at the end. Search `get_icon_options` for the OBJECT the glyph depicts, not the action, so the bin is found by "trash" and never by "delete". An id a `{{ }}` binding resolves to that matches nothing renders nothing and nobody is told. Absent, and the end of the field is empty. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.addOns.suffixIcon.visibility` | object |  |  | Shows or hides this one icon without touching the rest of the field. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It SHOWS on true — the same direction as block visibility, the opposite of `appearance.disabled`. Absent means shown, and a condition object that fails to evaluate also falls back to shown. |
| `content.defaultValue` | text |  |  | The text the field starts with. It is re-applied EVERY time its resolved value changes, replacing whatever the user has typed, and no `onChange` fires when it does — so a default bound to something that moves will keep overwriting the user. When the binding depends on a data source or a page function the field waits for that to finish loading before seeding. Absent, the field starts empty. |
| `content.inputType` | enum-closed: text, email, password, phone, number +conditional |  |  | The kind of value typed: `email`, `password` (masked), `phone` or `text`. The eye toggle on a password is a condition here: `defaultValue: "password"` with a `text` branch on the variable the eye button flips. Absent means a plain text field. |
| `content.placeholder` | text |  |  | Hint text shown while the field is empty. Absent, the field shows nothing. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.autoFocus` | object |  |  | Focuses the field when it appears. Takes `{ "value": true }`, `{ "value": false }`, or `{ "value": "conditions", "conditions": <condition object> }`. It FOCUSES on true. Absent means false — never auto-focus. It fires when the value goes from false to true, so it will not re-focus while it stays true. |
| `appearance.autoSelect` | object |  |  | Selects the text already in the field whenever the field takes focus — by click, by tab or by `autoFocus`. Same three shapes and same direction as `autoFocus`: it SELECTS on true, and absent means false. |
| `appearance.customStyles` | object |  |  | A style object keyed by the part it styles — `input` for the field box, `startIcon` and `endIcon` for the two icon positions, anything else for the block as a whole. Do NOT write it: it is filled in from `additional.customCSS` and is deleted again the next time the page loads without that key, so a hand-written value disappears. Carry an existing one forward and change `additional.customCSS` instead. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. DISABLES on true — the field becomes uneditable AND unfocusable, and its text cannot be selected. That is the opposite direction from block visibility, which SHOWS on true. Absent means enabled. Use `readOnly` instead when the text should stay selectable. |
| `appearance.error` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `error` position. Shows the field as invalid while true; it stays editable. The message is `content.addOns.errorMessage`, drawn under the field only while this is true. Absent means no error look. |
| `appearance.inputBox` | object |  |  | Padding INSIDE the field box, as `{ "padding": <style value> }`. Setting it takes the box off the named sizing that `appearance.size` drives, so the box is then sized entirely by this padding. Absent means the size preset decides. |
| `appearance.loading` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `loading` position. Shows a spinner at the end of the field on true. While it is true the spinner REPLACES whatever else sits at that end — the suffix icon, the dictation button and the `end` slot all disappear until it goes false. Absent means no spinner. It does not stop the user typing; pair it with `disabled` or `readOnly` if it should. |
| `appearance.placeholder` | object |  |  | How the PLACEHOLDER looks: `{ "weight": …, "color": …, "align": … }`. It has no size key — the placeholder always renders at the control's own scale. Absent means the theme's default placeholder styling. |
| `appearance.placeholder.align` | enum-closed: left, center, right |  |  | Which way the placeholder text is aligned inside the field. Omitted means left. It moves the PLACEHOLDER only — the text the user types is not re-aligned with it. |
| `appearance.placeholder.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. |
| `appearance.placeholder.weight` | any |  |  | One of regular, medium, semi-bold, bold or light — and ONLY those. Unlike the typed-text weight beside it, this key does not understand the font-normal / font-medium / font-semibold / font-bold / font-light spellings: one written here renders at the default weight and nobody is told. Omitted means regular. |
| `appearance.readOnly` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `readOnly` position. Makes the field read-only on true. Unlike `disabled`, a read-only field still takes focus and its text can still be selected and copied; the user simply cannot change it. Absent means editable. |
| `appearance.size` | text |  |  | Built in: sm and md. Omitted means `md`. It also sets the size of the loading spinner and the dictation button, and it is overridden for the field box itself the moment `appearance.inputBox.padding` is set. An app whose theme declares its own size dimension replaces that pair, so a value outside it can be real on one app and meaningless on another. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; TextInput's own style panel offers width, minWidth, maxWidth, layout, margin, padding, borderRadius, backgroundColor, rotation and visibility. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. These do not all land in the same place: `backgroundColor` and `borderRadius` are applied to the field box, and everything else to the block as a whole — so padding here spaces the label, field and caption group, not the inside of the field. For padding INSIDE the box use `appearance.inputBox.padding`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.value` | object |  |  | How the TYPED TEXT looks: `{ "variant": …, "weight": …, "color": … }`. The size lives at `variant`, not at a `size` key. Weight and colour apply straight away; the size waits until the field has text, so it never reaches the placeholder. |
| `appearance.value.color` | any |  |  | A `text-*` design token, or `{ "custom": "#RRGGBB" }`, or any raw CSS colour (a hex, an `rgb()`, a named colour). Search the token vocabulary with `get_color_tokens` rather than guessing — the everyday ones are text-primary, text-secondary, text-tertiary and text-white, and the brand family is NAMED (text-brand-primary), never numbered. A string that is neither a known token nor a valid CSS colour is written out as a class name that matches nothing, so the text keeps its inherited colour and nobody is told. |
| `appearance.value.variant` | any |  |  | The SIZE of the typed text, despite the key being called variant. Built-in ids are display-2xl, display-xl, display-lg, display-md, display-sm, display-xs, text-xl, text-lg, text-md, text-sm, text-xsm, text-xs, text-xxs, text-xxxs, para-md, para-xmd, para-sm and para-xs; a theme can change the set. Omitted means text-sm. It only takes effect once the field HAS text — an empty field keeps its default scale, so this size never enlarges the placeholder. An id outside the set is applied as a class that matches nothing and the text stays at its default size. |
| `appearance.value.weight` | any |  |  | One of regular, medium, semi-bold, bold or light. The font-normal / font-medium / font-semibold / font-bold / font-light spellings also render here, so config carrying one is not broken; write the bare word on anything new. A weight outside both sets renders at the default rather than being refused. Omitted means regular. |
| `appearance.variant` | text |  |  | Built in: ghost, outlined, solid. Omitted means `outlined`. `ghost` additionally removes the focus ring, which `outlined` and `solid` keep — on DESKTOP only, because on mobile and tablet the ring is dropped for every variant, so this key cannot be what puts one back. An app whose theme declares its own variant dimension replaces those three, so a value outside them can be real on one app and meaningless on another. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility`, and takes a condition object — see `ai-editing/condition-objects.md`. It SHOWS on true, which is the opposite direction from `appearance.disabled` on the same block.
- The two icon add-ons and the two slots are mutually exclusive, and the icons win. Writing a name at `content.addOns.prefixIcon.name` or `content.addOns.suffixIcon.name` makes the block ignore BOTH `component.slots.start` and `component.slots.end` — including a slot at the opposite end from the icon you set.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Addressing:** Two slots, `start` and `end`, one block each. Ask `get_slot_options` for them and place into the one you want rather than writing `component.slots` by hand.
- **Accepts:** Any block. In practice an Icon, an IconButton or a Tag — whatever sits inside the field at that end.
- **How many:** One block per slot.
- **Notes:** Both slots are ignored entirely while either icon add-on carries a name, and the `end` slot additionally switches dictation off.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.start` | Stack | A block rendered inside the field, before the text. Filling it plants a row Stack that ALREADY holds an Icon, plus an empty position beside it — so you get a working decorator to adjust rather than an empty container to fill. Ignored while either icon add-on carries a name. |
| `component.slots.end` | Stack | A block rendered inside the field, after the text. Same planted row Stack with an Icon in it as the start slot. Ignored while either icon add-on carries a name, hidden while `appearance.loading` is true, and it switches the dictation microphone off when set. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onChange` | On Change | the text changes because the USER changed it — every keystroke, and every insertion from dictation. It carries the new text as `value`. The setValue and resetTextInput methods and a changed `defaultValue` do NOT fire it. |
| `onSubmit` | On Submit | the user presses Enter in the field. Shift+Enter does not fire it. Nothing is submitted for you — this event is only the signal, and what happens next is whatever you wire to it. |
| `onFocus` | On Focus | the field takes focus, by click, by tab or by auto-focus. |
| `onBlur` | On Blur | the field loses focus. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `resetTextInput` | Reset | `{ resetToDefault: boolean }` | Puts the field back to a starting state without firing On Change. Which starting state depends on the payload. `resetToDefault` — true restores the field to its configured default value; false, or leaving the payload out, empties the field completely even when a default exists. |
| `setValue` | Set Value | `{ value: string }` | Writes a new value into the field, replacing whatever is there. It does NOT fire On Change, so anything that must happen afterwards has to be sequenced here rather than hung off that event. `value` — The text to store. Anything that is not already text is turned into text first, so an object lands as its text form rather than as an object. |
| `focusTextInput` | Focus | — | Moves focus into the field. It does nothing if the field already has focus, so it cannot be used to re-select text — use `appearance.autoSelect` for that. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['value'] }}` | string | The text currently in the field. Always text, never an object. Unlike the config keys, this is a REAL value rather than the stored text: a bound `content.defaultValue` lands here already resolved, on load and again whenever that resolved value changes — silently, with no On Change. So it is genuinely empty only when there is no default and the user has not typed. |
| `{{ b_<id>['isFocused'] }}` | boolean | Whether the field has focus right now. It flips on the same edges that fire On Focus and On Blur. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
The split here is per KEY, not per block, and it decides what you get back.

`value` and `isFocused` are real values — the block writes both itself. `value`
is not only what a person typed: a `content.defaultValue` holding a `{{ }}`
expression is RESOLVED first and the result is written here, on load and again
whenever that resolved value changes. So `value` is the resolved text either way,
whoever put it there.

Every other path is config, and config reads back as STORED — as written, not as
rendered. `{{ b_<id>['content']['placeholder'] }}` and
`{{ b_<id>['appearance']['size'] }}` do read back, but a config key holding a
`{{ }}` expression hands back that expression's TEXT rather than its value, so a
placeholder bound to a data source reads back as the binding. To get the value, read
the thing the expression itself reads.

`content.defaultValue` is the pair worth holding in mind: read it and you get the
expression, read `value` and you get what it resolved to.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "TextInput",
  "content": {
    "placeholder": "Enter Value",
    "addOns": {
      "label": {
        "value": "Label",
        "appearance": {
          "variant": "text-sm",
          "weight": "medium",
          "color": "text-secondary"
        }
      }
    }
  },
  "appearance": {
    "size": "md",
    "variant": "outlined",
    "styles": {
      "maxWidth": {
        "custom": "50%"
      }
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Nothing here validates anything.** This block has no required flag, no
validation rules, no error state and no field name. Whatever the user types is
accepted, and there is no length limit, no format check and no message to show.
If the value has to be checked before something happens, the check belongs to
whatever consumes it — a condition on the action you wire to `onSubmit`, or a
Form, which is the block that owns validation.

A Form's text field is a different thing from this block: it is a field inside
a form's data and submit flow, it carries its own name and its own validation
rules, and its value is read off the Form rather than off itself. Reach for
this block when you want one input sitting on a page with a value of its own,
and for a Form field when the input is part of something being submitted.

**A Form field's validation rule runs the opposite way round from the
condition keys here.** A validation rule PASSES when its condition is true, so
its message appears when the condition is FALSE — the condition describes the
VALID state. Every condition-valued key on THIS block reads the other way —
each one makes its own thing HAPPEN on true, with no exceptions:
`appearance.disabled` disables, `appearance.readOnly` locks,
`appearance.loading` shows the spinner, `appearance.autoFocus` focuses,
`appearance.autoSelect` selects, both icon `visibility` keys show their icon,
and `block.visibility` shows the block. Carrying a rule across from a form
field without inverting it produces a config that is shape-perfect and exactly
backwards, and nothing reports it.

**Icons and slots cannot both be used, and the icons win.** The moment either
`content.addOns.prefixIcon.name` or `content.addOns.suffixIcon.name` holds a
name, the block stops reading BOTH `component.slots.start` and
`component.slots.end` — so an icon at the start silently blanks a block you
placed at the end. The icon add-ons are still read on blocks that carry them; on anything you write, use the slots.

**Three ways to change the value, and only one of them fires `onChange`.**
Typing and dictation fire it. The `setValue` method, the `resetTextInput`
method and a `defaultValue` whose bound value changed all write the value
silently. Anything that must happen after a programmatic write has to be
sequenced there, not hung off `onChange`.

**Not under `component`.** The "Custom CSS" and "HTML attributes" panel
fields store at the BLOCK ROOT under `additional.customCSS` (raw CSS, scoped
by the builder to this block) and `additional.htmlAttributes`. Rarely needed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.caption.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.caption.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.addOns.errorMessage.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.errorMessage.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.addOns.label.appearance.letterSpacing` — Writing a bare `"-0.32px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "-0.32px" }`.
- `content.addOns.label.appearance.lineHeight` — Writing a bare `"22px"`. A bare string is treated as a class name and changes nothing; wrap it as `{ "custom": "22px" }`.
- `content.defaultValue` — Binding a default to a value the page keeps updating, and expecting the user to be able to type over it. Each new value overwrites the field silently.
- `appearance.autoFocus` — Writing a bare `true` here. This key takes the wrapped `{ "value": true }` form, and a bare boolean resolves to false — the field is never focused and nothing is reported.
- `appearance.value` — Writing the text size at `appearance.value.size`. The stored key is `appearance.value.variant`; a `size` key here is read by nothing and the text stays at its default scale.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The value is always a string.** `{{ b_<id>['value'] }}` is the text in the field. The `setValue` method turns whatever it is handed into text first, so passing it an object stores that object's text form rather than the object — bind the exact string you want.

**Email, password and phone fields.** `content.inputType` sets the HTML input type: `email`, `password` (masked), `phone` (`tel`), `number` (a decimal keyboard; the value stays a string) or `text`. For an eye toggle, make `content.inputType` a condition: `defaultValue: "password"` with a `text` branch on a boolean variable an end-slot button flips; while it holds the password shows as text.

**Method ids.** They are `resetTextInput`, `setValue` and `focusTextInput`. Bare `reset` and `focus` are not ids this block answers to.

**Clearing versus resetting.** `resetTextInput` with `{ "resetToDefault": true }` puts the field back to its `defaultValue`. With `false`, or with the payload left out, it empties the field completely even when a default exists — those are two different outcomes from one method.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `blocks/form/fields/string.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/icon-names.md`
- `concepts/slots.md`
<!-- /gen -->
=== blocks/single-select ===
---
title: 'SingleSelect — pick ONE option from a dropdown'
type: reference
surface: block
generatedFrom: packages/blocks/src/SingleSelect/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md, concepts/appearance-styles.md, concepts/dropdown-options.md
instead: blocks/form/fields/single-select-dropdown.md, ButtonGroup, Menu, Tabs
---

# SingleSelect — pick ONE option from a dropdown

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `SingleSelect` — builder label "Single Select", category Form.
- **Kind:** parent.
- **Not to be confused with:**
  - a Form's SINGLE_SELECT_DROPDOWN field — the same pick-one dropdown INSIDE a Form: it is submitted with the rest of `formData`, and its label, `required` and validation come from the field spec. This block stands alone, holds its value at `{{ b_<id>['value'] }}`, and nothing submits it.
  - `ButtonGroup` — a set of buttons drawn as a row, a dropdown menu or a segmented toggle, each firing its own action. Its toggle variant remembers which button is active, but it has no option list, no LOOKUP source and no placeholder; it is not an input.
  - `Menu` — a flat list of rows where each click fires an action and only the LAST clicked row is remembered. Reach for it to trigger things, not to hold a chosen value.
  - `Tabs` — a strip of tabs that switches which content block is shown. Picking a tab swaps a panel and reports it at `{{ b_<id>['activeTab']['value'] }}`; it is layout, not a form input with a placeholder and an option list.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "SingleSelect"` seeds the
builder's defaults — label "Single Select", placeholder "Select an option",
`optionsType: "STATIC"` and three sample options. Configure it with
`update_blocks`: replace `content.options` whole (arrays replace whole), set
the label and placeholder, and wire `onChange` with `update_event_actions`.

Replace the seeded `Option_1/2/3` before shipping. They are placeholders, not
defaults worth keeping.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/SingleSelect/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `content.options[].icon` → an icon in the platform's registry, drawn at the start of this option's row. Fetch with `get_icon_options`. Wrong value: refused when written. One a binding resolves to renders the label with no glyph and no gap left for one, and nothing is reported — so it is indistinguishable from an option that was never given an icon.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.defaultValue` | text |  |  | Matched against the option VALUES, not their labels. It is also read a second time uncomputed to decide a reset, so a binding here resolves for display while the raw string is what a reset restores. |
| `content.description` | text |  |  |  |
| `content.foreignKeyReference` | any |  | content.optionsType is "LOOKUP" | Shape defined in `concepts/dropdown-options.md` — the shared LOOKUP source, in both of its stored forms — the data-source object and the entity-type string. Live while `optionsType` is LOOKUP. Which of the two stored forms you write decides which dropdown you get: an OBJECT gives the data-source dropdown, a plain STRING gives the entity-lookup dropdown. Leaving it out under LOOKUP is worse than an empty list — NO CONTROL RENDERS AT ALL, just the label and help with a gap between them, and nothing is reported. An id that is well-formed but names nothing does render the control, and it comes up empty. |
| `content.help` | text |  |  |  |
| `content.label` | text |  |  |  |
| `content.lookupLabel` | text |  |  | Entity-lookup only: the entity FIELD to show as each option label. |
| `content.options` | list |  | content.optionsType is "STATIC" | Shape defined in `concepts/dropdown-options.md` — the shared option-list vocabulary, which owns the STATIC-versus-LOOKUP pair and one option's own keys. The inline list, live while `optionsType` is STATIC and read by nothing under LOOKUP. Options are stored FLAT — `{ "value": "…", "label": "…" }` — whatever nesting the option editor shows. Leaving it out under STATIC is not refused: the control still renders, with an empty list. |
| `content.options[].badgeColor` | any +conditional |  |  | The badge's colour, as a palette id — a plain name, not a design token and not a hex. The picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan, and the badge also renders indigo, rose, yellow, blueDark. The palette is semantic: red is `error` and green is `success`. Absent gives a gray badge; a name in neither list gives an uncoloured one, silently. It also takes a conditional value. Setting it does NOT draw a badge on its own — `badgeValue` is the switch, so a colour with no `badgeValue` renders nothing at all and the colour is simply never reached. |
| `content.options[].badgeValue` | text |  |  | Badge text, and the switch that actually draws the badge. `showBadge: true` with a colour but no `badgeValue` renders nothing at all, silently. |
| `content.options[].caption` | text |  |  | Secondary line under the label. |
| `content.options[].color` | text +conditional |  |  | The colour of the option's ICON in the open dropdown — NOT its text, which keeps the row's own colour. A palette id, not a design token and not a hex: the picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan and the renderer also honours indigo, rose, yellow, blueDark. The palette is semantic — red is `error`, green is `success`. Anything else paints nothing, silently. Setting it on an option with no `icon` does nothing at all. |
| `content.options[].const` | text |  |  | Builder-seeded leftover on SAMPLE options, alongside a duplicated `title` and a nested `content: { showBadge }`. None of the three is required — write the flat shape and never hand-copy these forward. |
| `content.options[].content` | object |  |  | Builder-seeded leftover on SAMPLE options that ship with an icon: a nested `{ "showBadge": false }`. Not required and not read — the live switch is the flat `showBadge` key above, and this nested one never reaches it. Never hand-copy it forward. |
| `content.options[].disabled` | any |  |  | Visible but not selectable, and it DISABLES when the condition is true. Store `{ "type": "boolean", "payload": true }` for a fixed one or `{ "type": "filter", "payload": <condition> }` for a conditional one; a bare `true` / `false` also works. Absent means selectable. |
| `content.options[].icon` | icon name +conditional |  |  | Not free text — fetch a legal value with `get_icon_options`. An id from a fixed registry of about a thousand icons, drawn at the start of the option row in the open dropdown (names and shape in `concepts/icon-names.md`). A name a `{{ }}` binding resolves to that is not in it renders NOTHING, with no error. Search the OBJECT the glyph depicts, not the action you want: the bin is found by "trash", never by "delete". Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options[].label` | text |  |  | The display text. An option with no label shows its value instead. |
| `content.options[].showBadge` | boolean |  |  | Turns the badge chip on. |
| `content.options[].title` | text |  |  | Builder-seeded leftover on SAMPLE options, duplicating `label` under the panel's own field name. Not required and not read — write `label` and never hand-copy `title` forward. |
| `content.options[].value` | text |  | yes | the stored identity; what defaultValue and bindings match on. Should be unique across the list — a duplicate makes selection ambiguous. An empty string counts as missing and is refused, so an "All" choice cannot be `{ "value": "", "label": "All" }`: give it a real value such as `"ALL"`, and have whatever reads the selection treat that value as no filter. |
| `content.options[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-option visibility condition. Whether the option appears at all. It SHOWS on true and REMOVES the option on false — hidden is gone from the list, not greyed; use `disabled` for greyed. Absent means visible. |
| `content.optionsAddOns` | object |  |  | The one add-on this vocabulary has. Present means a user may type a value outside the list; absent means only listed options are selectable. Store `{ "allowCustomValue": { "label": "Add a new team" } }` to rename the entry link, or `{ "allowCustomValue": {} }` to take the default wording. This is how free entry is switched on here — `content.enableFreeSolo` does nothing on this block. |
| `content.optionsType` | enum-closed: STATIC, LOOKUP |  | yes | where the options come from. The switch that decides which source is LIVE. The other source may still sit in the JSON — a LOOKUP host often keeps its seeded sample `options[]` — and that is harmless. |
| `content.placeholder` | text |  |  |  |
| `content.showOptionDivider` | boolean |  |  | Omitted means TRUE — the reader defaults it, so leaving it out shows dividers rather than hiding them. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | object |  |  | A flat object of camelCase style properties, merged over the styles from `appearance.styles` onto the outer field column — the label, the control and the help text together. Everything that styles the DROPDOWN goes one level down, under a `singleSelectField` key: `input`, `startDecoratorIcon`, `searchBar`, `optionLabel`, `optionCheckbox`, `selectedPill`, `dropdown`, `bottomSheet` and `groupedOptions`. Written flat at the top level those names do nothing. Of them, web reads only `input`, `listbox` and `startDecoratorIcon` (`variant: "fill"` draws the icon in a colour-token chip, otherwise `color` tints it — the same look as the phone); the rest are mobile-only. The nested half also needs `content.optionsType` to be `STATIC` — under `LOOKUP` or a data-source list it is ignored. On a WEB app, WRITE IT HERE: nothing fills this key in for a SingleSelect and nothing clears it, and `additional.customCSS` will not reach it, because on web that string is served as a real stylesheet instead. On a MOBILE app do NOT write it: the next builder save regenerates it from `additional.customCSS` and deletes it when that string is gone — put the JSON in `additional.customCSS` at the block root and let this key follow. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object, in its `disabled` position. DISABLES the select on true: it cannot be opened or changed. A plain `true`/`false`, a `{{ }}` binding resolving to one, or a condition object. Absent means enabled. |
| `appearance.options` | object |  |  | A one-key wrapper holding `container`. Nothing to do with `content.options` — that is the list, this is where the open dropdown is mounted on a phone. |
| `appearance.options.container` | enum-closed: BOTTOM_SHEET, DROPDOWN |  |  |  |
| `appearance.size` | enum-closed: sm, md |  |  | Omitted means `md`. |
| `appearance.startDecorator` | icon name |  |  | An icon shown inside the closed control, from the same registry as an option's `icon` (names and shape in `concepts/icon-names.md`); an unknown id a `{{ }}` binding resolves to renders nothing. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.styles` | object |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. This block offers six keys — width, minWidth, maxWidth, backgroundColor, borderStroke and borderRadius — and reads them at TWO different targets. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Six keys, and WHICH ONE you set decides what it lands on. `backgroundColor` and `borderRadius` style the dropdown control itself — the box the user clicks. `width`, `minWidth` and `maxWidth` size the whole field GROUP, which is the label, the control and the help text in one column, so widening a SingleSelect widens all three together. A BORDER lands with the group rather than on the control: a stroke is stored as `borderWidth` / `borderStyle` / `borderColor`, none of which this block routes to the input, so it draws a box around the label and help text as well. There is no way to put a border on the control alone from this key. A new block is seeded a `maxWidth` of 50% on desktop and a full width on mobile, which is why setting `width` alone can appear to do nothing until the seeded `maxWidth` is cleared. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | Styles the closed control — `outlined` (default), `ghost` or `solid`, the same value list as TextInput. The variant control writes the bare string at this key; the control fills in `outlined` when it is absent, and a themed app can swap its own value list in at the same key. |

**Across keys.**

- `content.options` is required when `content.optionsType` is `"STATIC"`.
- `content.foreignKeyReference` is required when `content.optionsType` is `"LOOKUP"`.

**Also enforced, and not visible in the table above.**

- component.slots.footer holds the footer block. A SingleSelect stores its slot on the COMPONENT, not under content, so content.slots is not read by anything.
- appearance.options.container is mobile-only; on web the dropdown always renders as a popover regardless of what it holds.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.footer` | Stack | Optional footer pinned to the bottom of the open dropdown. Stored on the COMPONENT, not under content. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onChange` | On Change | the USER picks an option. The setValue / resetDropdown methods and a dynamic defaultValue change do NOT fire it. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `setValue` | Set Value | `{ value: string }` | Sets the selection programmatically. Does NOT fire onChange. `value` — An option's VALUE, not its label. A value matching no option clears the selection rather than erroring. |
| `resetDropdown` | Reset | `{ resetToDefault: boolean }` | Clears the selection, or restores defaultValue when resetToDefault is true. Does NOT fire onChange. `resetToDefault` — true restores content.defaultValue; false or omitted clears the selection entirely. Only send true on a block that HAS a content.defaultValue — without one it stores the string "undefined" as the value rather than clearing it, and nothing reports that. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['value'] }}` | string | The selected option's VALUE — a plain string, never its label and never an object. Unlike the config keys, this is a REAL value rather than the stored text: a bound `content.defaultValue` lands here already resolved. It takes that default on load whether or not it matches an option, so a default matching nothing leaves the control showing nothing selected while this still reads as FILLED. It is genuinely empty only before any default applies and before the user picks. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "SingleSelect",
  "content": {
    "placeholder": "Select an option",
    "label": "Single Select",
    "options": [
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "SvgLightbulb02",
        "const": "Option_1",
        "title": "Option 1",
        "value": "Option_1",
        "label": "Option 1"
      },
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "Announcement03",
        "const": "Option_2",
        "title": "Option 2",
        "value": "Option_2",
        "label": "Option 2"
      },
      {
        "content": {
          "showBadge": false
        },
        "visibility": {
          "value": true
        },
        "icon": "SvgCalendar",
        "const": "Option_3",
        "title": "Option 3",
        "value": "Option_3",
        "label": "Option 3"
      }
    ],
    "optionsType": "STATIC"
  },
  "appearance": {
    "styles": {
      "maxWidth": {
        "custom": "50%"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The option list is an array; a binding goes INSIDE it, never in place of it.**
`content.options` holds the options themselves — the panel's options editor
writes an array back on every edit. The bindable part is a single option's
FIELDS, because the editor mounts them on expression inputs, so
`{"value": "{{ pageVars.code }}", "label": "…"}` is a normal option. Two bound
values are not treated as duplicates, because neither is resolved yet.

A computed list of KNOWN length is still an array, one object per slot:

```json
"options": [
  { "value": "{{ func_Ab12X['value'][0]['value'] }}",
    "label": "{{ func_Ab12X['value'][0]['label'] }}" },
  { "value": "{{ func_Ab12X['value'][1]['value'] }}",
    "label": "{{ func_Ab12X['value'][1]['label'] }}" }
]
```

When the LENGTH is dynamic too, the list is no longer authored — switch the
SOURCE to `optionsType: "LOOKUP"`, which is the key built for it. Both LOOKUP
shapes are in `concepts/dropdown-options.md`.

**`defaultValue` matching nothing is legal.** A default matching no option
value stores fine and renders as nothing selected. Nothing refuses it, so check
it after editing options. A dynamic `defaultValue` also RE-APPLIES whenever its
bound value changes, which can overwrite what the user picked.

**Duplicate option values are a real bug that nothing refuses.** Selection
becomes ambiguous. Check it yourself.

**Reading the picked value inside an `onChange` handler:** use the block's id,
`{{ b_<id>['value'] }}`, or bare `{{ value }}`, which the event sends with the
picked value. Not `{{ self['value'] }}`, `{{ this.value }}` or
`{{ actionContext.value }}` — none is in scope, each resolves to `undefined`,
and each silently clears whatever you write.

**No implicit events.** This block has no `use…PreConfiguredEvents` hook, so
nothing is wired behind your back. `onChange` is wired by you or by nobody.

**Not under `component`.** The "Custom CSS" and "HTML attributes" panel fields
store at the BLOCK ROOT under `additional.customCSS` (raw CSS, scoped by the
builder with `[data-block-id='<id>']` selectors) and
`additional.htmlAttributes`. Rarely needed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.options` — Option objects with made-up keys (`name` / `text` / `id`). They are `label` and `value`. A seeded option's nested `content: { showBadge }` and its `const` / `title` are not required either — write the flat shape.
- `content.options` — Replacing the whole array with one binding. The bindings go on an option's FIELDS, or the source becomes `optionsType: "LOOKUP"`.
- `content.options[].badgeColor` — Writing a design token like `--utility-blue-50`. That is the swatch the picker PAINTS with, not what it stores; the stored value is the plain id `blue`, and a token here leaves the badge uncoloured.
- `content.options[].disabled` — A half-written wrapper like `{ "type": "boolean", "payload": "yes" }`. It is not recognised, so it is left in place as an object — and every object is truthy, which disables the option permanently. `payload` on a `boolean` must be a real boolean.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**The componentType.** It is `SingleSelect`. There is no bare `Select` or `Dropdown` block to reach for.

**Method ids.** The reset method is `resetDropdown`. `reset` is not an id this block answers to.

**The value is a string.** `{{ b_<id>['value'] }}` is the picked option's value STRING, never an object — `id.value.value` resolves to nothing.

**Resetting to a default that is not there.** `resetDropdown` has two behaviours and only one of them is safe on a block with no
`content.defaultValue`.

`{ "resetToDefault": false }`, or no payload at all, CLEARS the selection —
`{{ b_<id>['value'] }}` goes empty. That is the one to wire when you just want the
field blank again.

`{ "resetToDefault": true }` on a block that has no `content.defaultValue` does not
clear it and does not leave it alone: it stores the four-character string
`"undefined"` as the value. Nothing is reported, the control shows nothing selected
because no option matches, and any condition testing the field for empty reads it as
FILLED. So only send `resetToDefault: true` on a block that actually has a
`content.defaultValue`; otherwise send `false`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/dropdown-options.md`
- `concepts/icon-names.md`
<!-- /gen -->
=== concepts/dropdown-options ===
---
title: 'Dropdown options — the shared option-list vocabulary'
type: reference
surface: concept
generatedFrom: packages/blocks/src/common/ai/dropdownOptions.ts
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md
---

# Dropdown options

Stored by: `SingleSelect`, `MultiSelect`, `Radio`, `Checkbox`, `KeyValueTags`, `TableTags`, `CurrencyInput`, `FilterSelect`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
**Flat on the host's `content`, not nested.** A SingleSelect stores
`content.optionsType` and `content.searchBy` directly beside `content.label`.
There is no `content.options.type` wrapper — the vocabulary's keys sit as
siblings of the host's own keys, which is why one host's contract table lists
both without distinction.

The one exception is `appearance`, a nested object this vocabulary declares and
several hosts ignore.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.appearance` | object |  |  | Options-panel appearance — `showOptionDivider` and `optionsDropdownStyles`. NOT every host reads it: SingleSelect stores `showOptionDivider` flat on content instead. |
| `content.enableFreeSolo` | boolean |  |  | Lets a user enter a value outside the list. Multi-pick and tag variants only — a single-pick host allows free entry through `optionsAddOns.allowCustomValue` instead. |
| `content.enableSelectAll` | boolean |  |  | Offers a "select all" control. Declared only for the multi-pick and tag variants. |
| `content.foreignKeyReference` | any |  |  | The LOOKUP source, in one of two shapes: an OBJECT bound to a data source (`dataSource` is a binding to the result ARRAY, `lookupOptions` maps record fields onto the option shape), or a plain STRING naming an entity type. An invented id binds to nothing and renders an empty dropdown silently. |
| `content.lookupLabel` | text |  |  | Entity-lookup only: the entity FIELD to show as each option label. |
| `content.multiple` | boolean |  |  | Whether more than one option may be picked. Defaults true and is READ-ONLY on MULTI_SELECT_DROPDOWN; single-pick hosts hard-code it false and ignore this key. |
| `content.options` | list |  |  | The inline list, live when `optionsType` is STATIC. It holds the options THEMSELVES: a binding goes inside an option field, never in place of the array. |
| `content.optionsAddOns` | object |  |  | Shared add-ons. `allowCustomValue: { label? }` present means a user may enter a value outside the list; absent means only listed options are selectable. |
| `content.optionsType` | enum-closed: STATIC, LOOKUP |  | yes | where the options come from. The switch that decides which source is LIVE. The other source may still sit in the JSON — a LOOKUP host often keeps its seeded sample `options[]` — and that is harmless. |
| `content.optionsValueType` | enum-closed: string, number |  |  | Declares how a host should interpret an option value. The option values themselves are untouched: `value` is a string either way. A host that DOES read it uses it to TYPE what the field stores — the Form field types re-type the field, or a multi-pick field's items, from it, and their own sheets say how. |
| `content.searchBy` | enum-closed: LABEL, LABEL_AND_VALUE |  |  | Which option field the search matches on. Default LABEL. |
| `content.searchPlaceholder` | text |  |  | Placeholder inside the search input. |
| `content.searchType` | enum-closed: ICONTAINS, STARTS_WITH |  |  | The match strategy. Default ICONTAINS. |
<!-- /gen -->

## content.options[]

<!-- gen:contract-element source=packages/blocks/src/common/ai/dropdownOptions.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.options[].badgeColor` | any +conditional |  |  | The badge's colour, as a palette id — a plain name, not a design token and not a hex. The picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan, and the badge also renders indigo, rose, yellow, blueDark. The palette is semantic: red is `error` and green is `success`. Absent gives a gray badge; a name in neither list gives an uncoloured one, silently. It also takes a conditional value. Setting it does NOT draw a badge on its own — `badgeValue` is the switch, so a colour with no `badgeValue` renders nothing at all and the colour is simply never reached. |
| `content.options[].badgeValue` | text |  |  | Badge text, and the switch that actually draws the badge. `showBadge: true` with a colour but no `badgeValue` renders nothing at all, silently. |
| `content.options[].caption` | text |  |  | Secondary line under the label. |
| `content.options[].color` | text +conditional |  |  | The colour of the option's ICON in the open dropdown — NOT its text, which keeps the row's own colour. A palette id, not a design token and not a hex: the picker offers brand, gray, pink, error, warning, success, lime, blue, violet, purple, fuchsia, cyan and the renderer also honours indigo, rose, yellow, blueDark. The palette is semantic — red is `error`, green is `success`. Anything else paints nothing, silently. Setting it on an option with no `icon` does nothing at all. |
| `content.options[].const` | text |  |  | Builder-seeded leftover on SAMPLE options, alongside a duplicated `title` and a nested `content: { showBadge }`. None of the three is required — write the flat shape and never hand-copy these forward. |
| `content.options[].content` | object |  |  | Builder-seeded leftover on SAMPLE options that ship with an icon: a nested `{ "showBadge": false }`. Not required and not read — the live switch is the flat `showBadge` key above, and this nested one never reaches it. Never hand-copy it forward. |
| `content.options[].disabled` | any |  |  | Visible but not selectable, and it DISABLES when the condition is true. Store `{ "type": "boolean", "payload": true }` for a fixed one or `{ "type": "filter", "payload": <condition> }` for a conditional one; a bare `true` / `false` also works. Absent means selectable. |
| `content.options[].icon` | icon name +conditional |  |  | Not free text — fetch a legal value with `get_icon_options`. An id from a fixed registry of about a thousand icons, drawn at the start of the option row in the open dropdown (names and shape in `concepts/icon-names.md`). A name a `{{ }}` binding resolves to that is not in it renders NOTHING, with no error. Search the OBJECT the glyph depicts, not the action you want: the bin is found by "trash", never by "delete". Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.options[].label` | text |  |  | The display text. An option with no label shows its value instead. |
| `content.options[].showBadge` | boolean |  |  | Turns the badge chip on. |
| `content.options[].title` | text |  |  | Builder-seeded leftover on SAMPLE options, duplicating `label` under the panel's own field name. Not required and not read — write `label` and never hand-copy `title` forward. |
| `content.options[].value` | text |  | yes | the stored identity; what defaultValue and bindings match on. Should be unique across the list — a duplicate makes selection ambiguous. An empty string counts as missing and is refused, so an "All" choice cannot be `{ "value": "", "label": "All" }`: give it a real value such as `"ALL"`, and have whatever reads the selection treat that value as no filter. |
| `content.options[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the per-option visibility condition. Whether the option appears at all. It SHOWS on true and REMOVES the option on false — hidden is gone from the list, not greyed; use `disabled` for greyed. Absent means visible. |
<!-- /gen -->

## Where the options come from

<!-- gen:authored-where-the-options-come-from source=knowledge.prose.ts -->
`optionsType` is the switch, and it decides which source is LIVE. The other may
still sit in the JSON — a LOOKUP host often keeps its seeded sample
`options[]` — and that is harmless.

**Shape A — bound to a data source.** `foreignKeyReference` is an OBJECT:

```json
"foreignKeyReference": {
  "dataSource": "{{ e_<dataSourceId>['data']['res'] }}",
  "lookupOptions": {
    "mappedLabel": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" },
    "mappedValue": { "path": "language", "key": "language",
                     "originalPath": "language", "originalKey": "language" }
  }
}
```

`dataSource` is a binding to the source's result ARRAY — a LIST of records, not
a single record; match the binding's top-level type or the dropdown renders
empty (`concepts/data-source-output-schema.md`). Each `lookupOptions` entry is a
`MappedProperty`: four strings, `{ path, key, originalPath, originalKey }`,
usually the same field name repeated. `mappedLabel` and `mappedValue` are the
two that matter; `mappedColor`, `mappedIcon`, `mappedDisabled` and
`mappedVisible` are optional cosmetics.

**Shape B — bound to an entity.** `foreignKeyReference` is a plain STRING (the
entity type), paired with `lookupLabel` naming the field to display.

**Never author a LOOKUP without confirming the real data-source id and field
names.** An invented id binds to nothing and renders an empty dropdown SILENTLY
— no error, no empty state, just a control with nothing in it.

Wiring a data-source LOOKUP also maintains the block-level dependency arrays
(`dataSourceIds`, `dpOn`, `dP`). The tools compute those from the binding; never
hand-write them (`concepts/dependency-bookkeeping.md`).
<!-- /gen -->

## Stored but dead

<!-- gen:authored-stored-but-dead source=knowledge.prose.ts -->
One panel serves eight variants, so a host stores keys it never reads. A key is
in one of three states on any given host:

1. **live** — the host reads it.
2. **inert** — the host stores it and never reads it. Writing it LANDS and
   returns a warning, not a refusal: refusing would break pages that already
   store it, and silence would let you believe the knob worked.
3. **absent** — that variant's panel never offers it.

Verified on SingleSelect: it hands its dropdown the option list, the
placeholder, the size, the mobile container, the leading decorator and the
footer slot — and nothing about search, so `searchType`, `searchBy` and
`searchPlaceholder` never leave storage and the widget searches on its own
defaults. It also hard-codes single-pick, so `multiple`, `enableSelectAll` and
`enableFreeSolo` are inert there too; free entry on that host is
`optionsAddOns.allowCustomValue`.

Read the host's own **Config rules** table rather than assuming a key here is
live everywhere.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**The list is an array; a binding goes INSIDE it.** Replacing the whole
`options` array with a single binding is the most common mistake in this
vocabulary. The bindable part is a single option's FIELDS. When the list's
LENGTH is dynamic, the answer is `optionsType: "LOOKUP"`, not a bound array.

**`color` and `badgeColor` store a plain palette ID, not a design token.**
"Blue" stores `blue`. `--utility-blue-50` is the swatch the picker paints
ITSELF with and is never what lands in your config — write it and the colour
matches no palette entry and paints nothing. The palette is also SEMANTIC: there
is no `red` (it is `error`) and no `green` (it is `success`).

**`color` colours the option's ICON, not its text.** The label keeps the row's
own colour whatever you set here, so `color` on an option with no `icon`
changes nothing you can see.

**The badge renders, and `badgeValue` is what switches it on.** Followed end to
end on SingleSelect: an option's extra keys ride along beside its value and
label, and the row renderer draws the pill only when `showBadge` AND
`badgeValue` are both set. So `showBadge: true` with a colour and no
`badgeValue` renders NOTHING, silently. It draws at the end of the open dropdown
row, never on the closed control.

Proven for SingleSelect only. A host that routes options through a different
widget needs its own check before relying on this.

**Seeded options carry junk.** A builder-seeded sample option has a DUPLICATED
nested `content: { showBadge }` beside the flat `showBadge`, plus leftover
`const` / `title`. None is required — write the minimal flat shape and never
hand-copy those forward.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/data-source-output-schema.md`
- `concepts/dependency-bookkeeping.md`
- `concepts/icon-names.md`
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.options[].badgeColor` — Writing a design token like `--utility-blue-50`. That is the swatch the picker PAINTS with, not what it stores; the stored value is the plain id `blue`, and a token here leaves the badge uncoloured.
- `content.options[].disabled` — A half-written wrapper like `{ "type": "boolean", "payload": "yes" }`. It is not recognised, so it is left in place as an object — and every object is truthy, which disables the option permanently. `payload` on a `boolean` must be a real boolean.
<!-- /gen -->
=== blocks/icon ===
---
title: 'Icon — show one glyph from the icon library'
type: reference
surface: block
generatedFrom: packages/blocks/src/Icon/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: IconButton, Image, Avatar, Button
---

# Icon — show one glyph from the icon library

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Icon` — builder label "Icon", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `IconButton` — a pressable icon control with button styling, disabled and loading states, and its own methods. Reach for it whenever the icon is a CONTROL rather than decoration — and always on mobile, where an Icon's onClick does not fire.
  - `Image` — renders a picture from a URL. Icon renders a glyph from a fixed registry; pasting an image URL into `content.icon` happens to work for a few prefixes, but Image is the block for it.
  - `Avatar` — a person or entity marker — a photo, initials, a status ring. Not a general-purpose glyph.
  - `Button` — a labelled button that can carry an icon before or after its text. If the icon needs a label beside it, that is a Button, not an Icon plus a Typography.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Icon"` gives you a plus sign at
size `md` on the transparent variant — one glyph is the whole block, so there
are no children to plant and everything can be set on the create call.

The first update is almost always `content.icon`. Resolve the name with
`get_icon_options` and write its `id` back verbatim; a name that is not in the
registry makes the block disappear rather than fall back. Then pick the look:
`appearance.variant` of `transparent` for a bare tinted glyph, `featured` for
a filled shape, and set the colour key that matches — `transparent.color` or
`featured.color`. There is no flat `appearance.color`.

No methods of its own, and nothing is pre-wired. `onClick` is the only event Icon takes;
add it with `update_event_actions`. Its one slot holds a custom tooltip and you
never create it yourself — see the Notes.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Icon/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `tooltip` and `badge`, each independent of the other. BOTH are web-only: a native app drops the whole `addOns` object, so an icon carrying a tooltip and a badge renders as a bare glyph there. |
| `content.addOns.badge.color` | any |  |  | Which status colour the badge takes. The complete built-in set is error, success, warning, info, and `error` when absent. Watch `info`: it renders GRAY, not blue — the pill underneath has no blue, so `info` is mapped onto the neutral one. A theme can declare its own badge-colour dimension and replace this list. A name outside it is not refused and not dropped: the badge still draws, falls back to the pill's own gray, and carries the name you wrote as a `data-badgeColor` attribute, which is how theme CSS colours a custom one. |
| `content.addOns.badge.size` | enum-closed: sm, md, lg |  |  | How big the badge is: sm, md or lg, and `sm` when absent. It sizes the pill only — the icon under it keeps `appearance.size`. |
| `content.addOns.badge.text` | text |  |  | The label inside a `text` badge, and it is translatable. Empty or absent renders NOTHING AT ALL — not an empty pill, no badge — which is exactly what the builder seeds when someone switches the badge on, so a badge that was turned on and never filled in looks like the feature did not work. Ignored on a `dot` badge. |
| `content.addOns.badge.type` | enum-closed: text, dot |  |  | What the badge IS. `text` (the default when absent) shows a small pill carrying `text`; `dot` shows a coloured dot and ignores `text` entirely. Reach for `dot` when the badge only has to signal "something here" — it needs no text and so cannot come out blank. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; Icon takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. This is where a NEW tooltip goes. Icon also recognises a flat shape of its own: `{ text, placement, width }`. On read the text becomes the tooltip content, the placement carries over, `top` fills in for a missing placement, and `width` is dropped because nothing reads it. Never write the flat shape and never remove one that is already there; write new tooltips in the shape above. |
| `content.icon` | icon name +conditional |  | yes | the glyph; with no icon the block renders nothing at all. The glyph, and the whole payload of this block. Search `get_icon_options` for the OBJECT the glyph depicts rather than the action you want it to perform: the bin is found by "trash" and never by "delete". A name a `{{ }}` binding resolves to that the registry does not hold renders NOTHING — the whole block disappears, silently, with only a console line. It also takes a conditional value, so the glyph can follow app state; every branch has to be a real name, because a branch that misses makes the block vanish rather than fall back. A picture address ending .png .jpg .jpeg .gif .webp renders through an `<img>`, where the colour keys no longer reach it. `http://` is not a picture address. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | A flat object of camelCase CSS properties that lands on the glyph as an inline style, over anything `appearance.styles` set. On a MOBILE app leave it alone: every builder save re-derives it from `additional.customCSS` at the block root and DELETES it when that string is gone — put the styles in `additional.customCSS` as a JSON object instead. On a WEB app nothing writes it and nothing clears it, and `additional.customCSS` there is plain CSS text that never becomes this key — so writing this key by hand is a real way to style the glyph, alongside plain CSS in `additional.customCSS`. |
| `appearance.featured` | object |  |  | One key, `color`. Read on the `featured` variant. |
| `appearance.featured.color` | text +conditional |  |  | The background scheme on the `featured` variant, not a palette token — it names a whole treatment, so `error` gives the error-tinted disc rather than an error-coloured glyph. The picker offers brand, gray, error, success, warning, white, clear, blue-light, blue, indigo, purple, fuchsia, cyan, lime, and the filled shape also styles violet, pink, orange, transparent — all eighteen render. Absent gives `white`, which is also what a new Icon is seeded. A theme can declare its own colour dimension and replace the picker's list, so a name outside it may be real on one app. A name that is in NEITHER list renders a bordered box with no fill and no tint — nothing is reported. It also takes a conditional value. It is read only while `appearance.variant` is `featured`; on `transparent` it is stored and ignored. |
| `appearance.size` | any |  |  | How big the glyph is: xs, sm, md, lg, xl, seeded `md`. A theme can replace this list with its own sizes, so a value outside it may be real on one app and leave the icon at its natural size on another. On the `transparent` variant the five built-in steps draw the glyph at 12, 16, 20, 24 and 32px (the `size-lg` to `size-4xl` classes). On the `featured` variant it also sizes the surrounding shape — a 24, 32, 40, 48 or 56px chip — and it doubles as the badge's positioning scale — changing the size moves the badge with it. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Icon's own panel offers layout, padding, margin, borderRadius, visibility and rotation; the block hands the whole object to the shared style processor, so a key outside that list is applied too rather than dropped. Note that the GLYPH is sized by `appearance.size` — a `height` or `width` written here sizes the box around it, not the icon. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.transparent` | object |  |  | One key, `color`. Read on the `transparent` variant. |
| `appearance.transparent.color` | any +conditional |  |  | Only the two stored forms are accepted: a plain string, or `{ "custom": "<css colour>" }`. The glyph tint on the `transparent` variant. A `text-*` design token is the normal value — search them with `get_color_tokens`, and the everyday ones are text-primary (the seeded value), text-secondary, text-tertiary, text-white, text-brand-primary and the status trio text-error-primary, text-warning-primary, text-success-primary. A theme can replace that list with its own, so a token outside it may be real on one app. Raw CSS also reaches the glyph: a hex, an `rgb()`, a named colour or a `var(--token)` is applied as an inline style, and `{ "custom": "#RRGGBB" }` is applied the same way. Anything else is treated as a CSS class name — so a token that does not exist paints nothing and reports nothing. It is read UNCONDITIONALLY, not only on the transparent variant: under `featured` the token form is dropped but a raw-CSS value here still tints the glyph over the featured background, which is the usual reason a featured icon comes out the wrong colour. |
| `appearance.variant` | enum-closed: transparent, featured |  |  | Which of the two looks you get, and which colour key is read. `transparent` is the bare glyph tinted by `appearance.transparent.color`; `featured` wraps it in a filled shape whose scheme comes from `appearance.featured.color`. Only the exact value `transparent` gives the bare glyph. Anything else, INCLUDING leaving the key out, renders the filled featured shape — so an Icon with no variant is a filled badge, not a plain icon. The builder shows this control in the Content section and labels the two "Default" and "Fill", but it is stored on `appearance`. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the icon permanently visible, and the `visibility` inside `content.addOns.tooltip.appearance` is a different key that gates only the tooltip.
- Icon takes exactly one event, `onClick`, stored at the block root as `block.events`. It is never pre-wired — nothing fires until you add it — and attaching one is also what gives the icon a pointer cursor. There is no `onMouseEnter` and no `onLongPress`. Wire it with `update_event_actions`. If the Events section above is empty, that is the collector, not the block: the event menu only exists on an Icon that already carries an event.
- Icon declares no methods of its own. To change what an icon shows at runtime, bind `content.icon` to a variable and write the variable instead.
- A native app renders the glyph and nothing around it. The tooltip and the badge are both dropped, and `onClick` never fires there — the native renderer emits no events at all, so an action wired to an Icon works on web and is dead on mobile. `appearance.styles`, both colour keys and `additional.customCSS` all apply on native. `appearance.size` applies too, EXCEPT on a `transparent` icon that also carries an onClick: there the size is dropped and the glyph comes out at its natural size, so a mobile page that needs both is better off on the `featured` variant, where the size applies either way.
- Any string key at the appearance root that Icon does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. So carry an unfamiliar appearance key forward rather than stripping it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.tooltip` | — | Holds a custom block shown inside the tooltip. Switched on by setting `content.addOns.tooltip.type` to `slot`; a `text` tooltip needs no slot. Created and destroyed by that value, never by you. See `concepts/add-on-slots.md`. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
— none
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Icon writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.icon }}` and
`{{ <id>.appearance.variant }}` read back what you set; a key holding a `{{ }}`
expression or a conditional-value object hands back that expression or object rather
than the glyph it settled on.

Because the block writes nothing, the settled glyph is not on state anywhere — to
know which one it picked, read the thing the expression itself reads. An Icon holds
no user data of its own.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Icon",
  "content": {
    "icon": "Plus"
  },
  "appearance": {
    "variant": "transparent",
    "featured": {
      "color": "white"
    },
    "transparent": {
      "color": "text-primary"
    },
    "size": "md"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**The colour key you set depends on the variant, and the two are not cleanly
separated.** `appearance.transparent.color` is read on EVERY render, whichever
variant is active. On `featured` its token form is dropped, but a raw CSS value
left there — a hex, an `rgb()`, a named colour — still paints the glyph on top
of the featured background. So a featured icon coming out the wrong colour is
usually a stale hex in `transparent.color`, not a problem with
`featured.color`.

**A colour that is not a real token fails as silence.** The reader treats a
token-shaped string as a CSS class name and hands anything else to the browser as
a raw colour. A misspelt token is therefore a class that does not exist: no
colour, no warning, no fallback. Search the real ones with `get_color_tokens`.

**Its one slot is driven by config, not created by you.**
`component.slots.tooltip` comes into existence when
`content.addOns.tooltip.type` is set to `slot`, and goes away with it, taking
whatever is inside it. Set the VALUE and read the slot back with
`get_slot_options`, which marks it `autoManaged` and names the value that
drives it in `drivenBy`. A plain text tooltip needs no slot at all.

**Three of Icon's features do nothing in a native app**: the tooltip, the badge
and `onClick`. The native renderer drops the whole `addOns` object and emits no
events, so an action wired to an Icon is web-only. If a mobile app needs a
pressable glyph, use an IconButton.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.badge.text` — Switching the badge on and leaving `text` empty. A `text` badge with no text renders nothing; give it text or set `type: "dot"`.
- `content.addOns.tooltip` — Writing a tooltip as `{ text, placement, width }`. That shape still renders, but `width` does nothing and the current keys are different.
- `content.icon` — Guessing an icon name because it sounds right. An unknown name is refused — confirm the name with `get_icon_options` first, which returns it as `exactMatch` if it is real.
- `content.icon` — Searching the registry for the ACTION instead of the object. "delete" matches nothing; the bin glyph is found by "trash".
- `appearance.customStyles` — Setting `color` in this object on web while `appearance.transparent.color` holds a plain CSS colour such as `fuchsia`. A colour like that becomes an inline style that is merged AFTER this object, so it wins and the `color` written here does nothing. A theme token id does not do this — it becomes a class instead. This applies on the `featured` variant too, because the colour is read from `appearance.transparent.color` either way.
- `appearance.transparent.color` — Reaching for a flat `appearance.color`. Icon has no such key — the colour lives under `appearance.transparent.color` or `appearance.featured.color`, and you set the one matching the active variant.
- `appearance.variant` — Leaving `appearance.variant` out and expecting the plain glyph. Absent renders through the FEATURED path — the filled shape — not the transparent one.
- `appearance.variant` — Storing `variant` under `content` because the builder shows it in the Content section. It is stored at `appearance.variant`.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Getting a real icon name.** `get_icon_options` takes several search terms in one call, so ask for every icon you
are about to set at once. Search the OBJECT the glyph depicts rather than the
action you want it to perform — the bin is found by "trash" and never by
"delete", the exit door by "logout", the pencil by "edit" or "pen". Passing a
full name you already have is how you confirm it exists: it comes back under
`exactMatch`, or the term lands in `notFound`. A term that matches nothing
returns no approximate icon, so recover by searching a different word for the
same object, or browse by `category` alone.

Write the `id` back exactly as returned. The full rule, shared with every
icon-taking key on the platform, is `concepts/icon-names.md`.

**Making one icon change with the data.** `content.icon` takes a conditional value, so the glyph can follow app state — an
open/closed eye, a tick that becomes a cross. A plain `{{ }}` binding works too.

Whatever it resolves to has to be a real registry name on EVERY branch, including
the default. A branch that resolves to nothing does not fall back to the default
glyph: the block renders nothing at all until the state changes back. Confirm
each branch's name with `get_icon_options` before writing the condition.

**The corner badge.** `content.addOns.badge` puts a small pill or dot at the top corner of the glyph —
a notification count, an unread mark. Two things catch people out.

A `text` badge with no text renders NOTHING, and empty text is exactly what the
builder seeds when someone switches the badge on, so a badge can look broken when
it is simply blank. Give it text, or use `type: "dot"`, which needs none.

Badge colour `info` renders GRAY. There is no blue in the underlying pill, so
`info` is mapped onto the neutral colour. Use `error`, `success` or
`warning` when the colour has to carry meaning.

The badge is web-only.

**Making an icon clickable.** Add an `onClick` with `update_event_actions`; nothing is pre-wired and there is
no other event. The icon picks up a pointer cursor once an event exists, which is
the only affordance it gets — no hover fill, no pressed state, no disabled or
loading state.

If the icon is a real control, use an IconButton instead. It has the states, it
exposes methods, and its click works in a native app — an Icon's does not.

**Custom CSS on an icon.** `appearance.customStyles` is a flat object of camelCase CSS properties, and Icon
reads it into the glyph's inline style — over anything `appearance.styles` set.

Where you write depends on the app. On a MOBILE app write `additional.customCSS`
at the block root and leave `appearance.customStyles` alone: every save re-derives
it from that string, and DELETES it when the string is gone. On a WEB app nothing
derives it, so what you write stays put — and `additional.customCSS` on web is
plain CSS text that never turns into this key. Both routes work on web.

`additional.htmlAttributes` is the other block-root key you set by hand — its
shape is in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/add-on-slots.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
=== blocks/tag ===
---
title: 'Tag — show one short coloured label — a status, a category, a count'
type: reference
surface: block
generatedFrom: packages/blocks/src/Tag/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: ai-editing/condition-objects.md
instead: Typography, Button, Alert, Icon
---

# Tag — show one short coloured label — a status, a category, a count

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Tag` — builder label "Tag", category Basic.
- **Kind:** leaf.
- **Not to be confused with:**
  - `Typography` — plain text with no pill around it. Reach for a Tag only when the text needs a coloured container carrying a status; a label that is just words is a Typography.
  - `Button` — a labelled control with hover, pressed, disabled and loading states, and its own methods. A Tag can carry an onClick, but it is a marker that happens to be clickable, not a control.
  - `Alert` — a full-width message banner with a title, a description and its own actions. A Tag is a word or two; anything that has to explain itself is an Alert.
  - `Icon` — one glyph with no text and no pill. If the marker is purely a symbol, that is an Icon — a Tag with an empty label is a blank chip, not a bare icon.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Tag"` gives you a solid brand
pill reading "Tag", size `sm`, fully rounded — one pill is the whole block, so
there are no children to plant and everything can be set on the create call.

The first update is `content.label`. After that the look is four independent
keys: `appearance.color` for the colour, `appearance.variant` for how that
colour is painted, `appearance.size` for the height and `appearance.shape`
for the corners. Read the shape note before writing it — the three stored words
do not mean what they look like.

No methods of its own, and nothing is pre-wired. `onClick` and `onDismiss` are the only
two events; add them with `update_event_actions`. Tag has no slots and no
`appearance.styles`, so there is nothing else to create.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Tag/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.label` | text |  | yes | the text in the pill; a tag with no label renders as a bare coloured chip. The text in the pill, and it is translatable. It is the one key that changes which render path the block takes: with a label you get the normal pill, and with an EMPTY one — which is what a binding that resolves to nothing leaves behind — you get a bare coloured chip that keeps the status dot, the start icon and the dismiss button but silently loses `content.tooltip` and the end icon. So a tag whose label binding resolves to nothing does not disappear — it becomes a small blank chip. A non-string value is turned into text rather than refused: a number or a boolean prints as itself, and an object prints as `[object Object]`, so bind the exact string path rather than the record. The label is always clipped to a single line; cap its width with `appearance.maxWidth`. |
| `content.tooltip` | text |  |  | Hover text for the whole pill, and it is translatable. This is a plain string, NOT the shared tooltip add-on other blocks take, so there is no placement, no width and no slot — Tag cannot hold a custom block inside its tooltip. It is read only while `content.label` is non-empty: on an empty label the pill renders through a path that never wraps it, so the tooltip is stored and never shown. Absent or empty means no tooltip. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | any |  |  | The colour, in one of three stored forms. **A name** — built in: gray, brand, error, warning, success, blue, purple, fuchsia, cyan, lime, pink, violet, indigo, rose, yellow — which `appearance.variant` then paints as a fill, a tint or a border. Absent gives `gray`. **A fine-tuned object** `{ "baseColor": "<token id>", "backgroundColor": "<token id>", "borderColor": "<token id>", "textColor": "<token id>" }` for per-channel control; each id is a background colour token, which `get_style_options` serves under the key `backgroundColor`, and `textColor` also colours the status dot. `baseColor` is what MARKS the object as fine-tuned — leave it out and the whole object is ignored, the tag falls back to the plain grey look, and nothing is reported. A token id the palette does not hold leaves that one channel unpainted, silently. **A conditional value** so the colour follows the data: `{ "conditionalValueFilters": [{ "propertyValue": "<name or fine-tuned object>", "conditions": <condition object> }], "defaultValue": "<name or fine-tuned object>" }` — the FIRST branch whose condition evaluates true wins, and `defaultValue` is used when none does. Omit `defaultValue` and an unmatched tag comes out grey. A theme can replace the built-in names with its own. |
| `appearance.decorators` | object |  |  | Holds the four extras: `statusDot`, `startDecorator`, `endDecorator` and `dismissible`. This is where all four go. |
| `appearance.decorators.dismissible` | boolean |  |  | Puts an X button at the end of the pill. It does NOT remove the tag on its own — nothing is hidden and no block is deleted; pressing it only fires `onDismiss`, and what happens next is whatever you wire there. So the two halves are separate and each is useless alone: with no `onDismiss` wired the X renders and does nothing, and with an `onDismiss` wired but this off there is no X to press. A disabled tag renders the X greyed and fires nothing. |
| `appearance.decorators.endDecorator` | icon name +conditional |  |  | An icon after the label. Same rules as the start icon. It is dropped entirely when `content.label` is empty, because the no-label pill renders only the start side. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.decorators.startDecorator` | icon name +conditional |  |  | An icon before the label. A name a `{{ }}` binding resolves to that the registry does not hold renders NOTHING, with no error and no placeholder, so the tag simply comes out without its icon. It also takes a conditional value, and every branch has to resolve to a real name. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `appearance.decorators.statusDot` | boolean |  |  | A small dot before the label, taking the tag's text colour — or the fine-tuned `textColor` when the colour is written that way. Use it for a status marker beside a word ("Active", "Failed"). It sits alongside the start icon rather than replacing it. Absent means no dot. |
| `appearance.disabled` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — the shared condition object; Tag stores the two-key `{ type, payload }` form here, where `type` is `boolean` for a pinned value and `filter` for a condition group. Greys the tag out and makes it inert. Direction: when the condition evaluates TRUE the tag is DISABLED — it drops to half opacity, `onClick` and `onDismiss` both stop firing, and the pointer cursor goes even if a click is wired. False or absent leaves it fully interactive. It is NOT a bare boolean and NOT a `{{ }}` string: to pin it write `{ "type": "boolean", "payload": true }`, and to drive it from data write `{ "type": "filter", "payload": <condition group> }`. |
| `appearance.isDot` | boolean |  |  | Replaces the start icon with a coloured dot taking the tag's own colour. The properties panel has no control for this — `appearance.decorators.statusDot` is the one it offers, and that dot sits BEFORE the label without costing you the start icon. Reach for `statusDot` for a status marker; `isDot` is worth setting only when the dot is meant to be the sole decoration. Setting both leaves two dots. Absent means no dot. |
| `appearance.maxWidth` | number |  |  | A pixel number capping how wide the pill may grow before the label is cut off. Write the number alone — `120`, not `"120px"`. Absent means no cap of its own: the pill still shrinks to fit its text and still cannot exceed its parent, and the label is still clipped to one line, so this only matters when a long label would otherwise stretch the row. |
| `appearance.shape` | any |  |  | How round the corners are, and the three stored words do NOT mean what they look like. `rounded` is the FULLY ROUND pill — the shape a new tag is seeded with. `square` is the gently rounded one, about 6px. `sharp` is the boxy one, about 2px. Pick by the picture you want, not by the word: for square corners write `sharp`. Leaving the key out gives `square`, the 6px one, not the pill. A theme can replace this list with its own shapes. |
| `appearance.size` | any |  |  | How tall the pill is and how big its text is: xs, sm, md. Absent gives `sm`. The label size follows it — `md` reads at small-text size, `sm` at extra-small, `xs` smaller again — and `md` is also the only size that keeps its padding when the tag has no label. A theme can replace this list with its own sizes. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | any |  |  | Which look the colour is painted as. Built in: `soft` (tinted background with a matching border), `clear` (transparent with a plain border), `solid` (filled, white text), `subtle` (tinted background, no border), `ghost` (dashed border), `outlined` (solid border and coloured text, no fill). Leaving it out gives `clear` — the transparent one — NOT the filled look a new tag is seeded with, so a tag that loses this key changes appearance. A theme can declare its own variant dimension and replace this list, so a name outside it may be real on one app. Not every colour is painted under every variant; a pair the theme does not style falls back to the plain bordered look rather than being refused. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. A condition written at `appearance.visibility` leaves the tag permanently visible. `appearance.disabled` is a different key with a different job: it greys the tag out rather than removing it.
- Tag takes TWO events, `onClick` and `onDismiss`, stored at the block root as `block.events`. The Events section above lists only `onClick`, because `onDismiss` is offered once `appearance.decorators.dismissible` is on or a dismiss chain is already wired — that is the collector, not the block. Neither is pre-wired, and `onDismiss` can only fire once dismissal is on. Wire them with `update_event_actions`. Attaching an `onClick` is also what gives the pill a pointer cursor and a hover effect. There is no `onMouseEnter` and no `onLongPress`.
- Tag adds no methods of its own, so the only ones a `controlBlockMethod` can aim at it are the ones every block carries. To change what a tag shows at runtime, bind `content.label` or `appearance.color` to a variable and write the variable instead.
- Tag has NO `appearance.styles` object — it is one of the few blocks without one. Its box is sized by `appearance.size` and capped by `appearance.maxWidth`, and there is nowhere to set padding, margin, background or border radius directly; the radius comes from `appearance.shape` and the colours from `appearance.color`. To place a tag inside a layout, style the Stack around it.
- Any string key at the appearance root that Tag does not recognise is passed through to the rendered element as a `data-<key>` attribute, which is how a theme adds its own variant dimensions. So carry an unfamiliar appearance key forward rather than stripping it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
— none
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the pill. Never pre-wired; attaching one is also what gives the tag a pointer cursor and a hover effect. It does not fire while the tag is disabled. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
This block declares no methods of its own.

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Tag writes nothing into its own state, ever, so every path on it is a CONFIG
path and they all behave the same way.

A config path — anything under `content` or `appearance` — hands back what is
STORED, as written rather than as rendered. `{{ <id>.content.label }}` and
`{{ <id>.appearance.color }}` read back what you set; a key holding a `{{ }}`
expression or a conditional-value object hands back that expression or object rather
than the label or colour the tag settled on.

Because the block writes nothing, the settled value is not on state anywhere — to
read what a data-driven tag ended up showing, read the thing the expression itself
reads.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Tag",
  "content": {
    "label": "Tag"
  },
  "appearance": {
    "color": "brand",
    "size": "sm",
    "variant": "solid",
    "shape": "rounded"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**An empty label is not an empty tag.** With no label the pill renders through a
different path: you get a small blank chip that still shows the status dot, the
start icon and the dismiss X — but `content.tooltip` and the end icon are both
gone, because neither exists on that path. So a label bound to a field that
comes back empty does not hide the tag, it produces a stray coloured blob with a
dead tooltip. Hide a tag with `block.visibility`, never by clearing its label.

**Dismissing does not dismiss anything.** The X button fires `onDismiss` and
stops there — the tag is not hidden, nothing is removed, and the next render
looks identical. Whatever should happen is an action you wire: set a page
variable and hang the tag's `block.visibility` off it, or write the removal
back through a data source. And the X only exists while
`appearance.decorators.dismissible` is on, so the flag and the event are two
halves that are each useless alone.

**Colour and variant are one decision, not two.** `appearance.color` names a
colour and `appearance.variant` decides whether that colour becomes a fill, a
tint or just a border. The same `error` reads as a red pill under `solid` and
as a thin red outline under `outlined`. Two different failures look similar here.
A colour the theme does not paint under the active variant leaves the plain
bordered look; a fine-tuned colour object written without its `baseColor` key
is not recognised as a colour at all and comes out grey. Neither is refused and
neither is reported.

**Tag has no `appearance.styles`.** Unlike most blocks there is no padding,
margin, width or background to set on it. Its size comes from
`appearance.size`, its corners from `appearance.shape`, its cap from
`appearance.maxWidth`, and anything else is styling on the Stack around it.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.label` — Clearing the label to hide the tag. An empty label renders a small blank chip, not nothing, and it takes the tooltip and the end icon with it. Use `block.visibility`.
- `content.label` — Binding a whole record and expecting one of its fields. The object is turned into text and the pill reads `[object Object]` — bind the exact string path.
- `appearance.color` — Writing a fine-tuned colour without `baseColor`. Without that key the object is not recognised as a colour at all: the tag renders plain grey and nothing is reported.
- `appearance.decorators.dismissible` — Wiring `onDismiss` and expecting the tag to disappear. Dismissing fires the event and nothing else — the tag stays until an action you wire hides it.
- `appearance.decorators.startDecorator` — Guessing an icon name because it sounds right. An unknown name is refused — confirm it with `get_icon_options`, and search the OBJECT the glyph depicts rather than the action, so the bin is found by "trash" and never by "delete".
- `appearance.disabled` — Writing `appearance.disabled: true`. A bare boolean is not the stored shape — write `{ "type": "boolean", "payload": true }`.
- `appearance.shape` — Writing `shape: "square"` for square corners. `square` is the gently rounded one — the boxy corner is `sharp`, and `rounded` is the full pill.
- `appearance.variant` — Leaving `variant` out and expecting the filled tag a new one starts as. Absent renders `clear` — transparent with a border.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Picking the shape you actually want.** The three stored shape words are each one step off the corner they produce, and this
is the mistake that gets written most often.

`rounded` is the FULL pill, fully round on both ends — and it is what a new tag
starts as. `square` is the gently rounded rectangle, about 6px. `sharp` is
the boxy one, about 2px.

So for square corners write `sharp`. Writing the word that matches your mental
picture gives you the wrong corner every time, and nothing warns you. Leaving the
key out gives `square`, the 6px one — not the pill.

**Making one tag change colour with the data.** `appearance.color` takes a conditional value, which is how a status pill recolours
itself — green while approved, red while rejected, grey otherwise:

```json
{
  "conditionalValueFilters": [
    { "propertyValue": "success", "conditions": { "type": "filter", "payload": "<condition group>" } },
    { "propertyValue": "error",   "conditions": { "type": "filter", "payload": "<condition group>" } }
  ],
  "defaultValue": "gray"
}
```

The FIRST branch whose condition evaluates true wins; when none does,
`defaultValue` is used. Leave `defaultValue` out and an unmatched tag comes
out grey, so write it even when you think every case is covered. Each
`propertyValue` can also be a fine-tuned colour object rather than a name.

The condition group is the shared shape in `ai-editing/condition-objects.md`.

**Colouring one channel at a time.** Beyond the named colours, `appearance.color` takes a fine-tuned object that sets the
background, border and text separately:

```json
{
  "baseColor": "bg-utility-blue-500",
  "backgroundColor": "bg-utility-blue-50",
  "borderColor": "bg-utility-blue-200",
  "textColor": "bg-utility-blue-700"
}
```

All four values are background colour tokens — `get_style_options` serves the
list under the key `backgroundColor`. `textColor` colours the label AND the
status dot.

Two ways this fails quietly. `baseColor` is what marks the object as
fine-tuned: without it the object is not recognised as a colour at all, and the
tag renders plain grey. And a token id the palette does not hold leaves that one
channel unpainted while the others work, so a tag can come out with the right
text on no background.

**Icons on a tag.** A tag takes one icon at each end, at
`appearance.decorators.startDecorator` and `appearance.decorators.endDecorator`.
Resolve each name with `get_icon_options` and write the `id` back verbatim —
an unknown name renders nothing at all, with no error, so the tag just comes out
without its icon. Search the OBJECT the glyph depicts rather than the action:
the bin is found by "trash" and never by "delete".

Some tags store these two at the appearance ROOT instead. Both positions still
render and the nested one wins, so leave an existing root value alone and write
new icons to `appearance.decorators.*`.

The end icon is dropped when the label is empty. The start icon survives, but
`appearance.isDot` replaces it with a dot.

**Two dots that are not the same dot.** `appearance.decorators.statusDot` puts a small dot BEFORE the label and keeps the
start icon. It takes the tag's text colour, so a fine-tuned `textColor` moves
it too. This is the one the properties panel offers and the one to reach for.

`appearance.isDot` is different: it REPLACES the start icon with a dot coloured
by the variant. It is live and still read, but the panel has no control for it,
so it mostly turns up where the root pair is already set. Setting both leaves two dots side by side.

**How to restyle a tag beyond its own keys.** Write `additional.customCSS` at the block root. On a web app that string is
served as real CSS, scoped to this block, and it is the only route in — Tag has
no `appearance.styles`, so the colour, variant, size and shape keys are all the
styling the block itself offers.

Do not reach for `appearance.customStyles`. Some blocks read that key; Tag does
not, on web or on mobile, so a value there is stored and then ignored. It can
still turn up on a tag inside a mobile app, because the builder fills it in from
`additional.customCSS` there — leave it alone if you find one.

`additional.htmlAttributes` is the other block-root escape hatch — its shape is
in `concepts/blocks.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/icon-names.md`
- `concepts/permissions.md`
<!-- /gen -->
=== blocks/image ===
---
title: 'Image — show one picture, from a web address or an uploaded file'
type: reference
surface: block
generatedFrom: packages/blocks/src/Image/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Avatar, Icon, Carousel, FileUpload
---

# Image — show one picture, from a web address or an uploaded file

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Image` — builder label "Image", category Basic.
- **Kind:** parent.
- **Not to be confused with:**
  - `Avatar` — a small round picture of a person, with initials and a status dot when there is no picture. Reach for it for profile pictures rather than styling an Image into a circle.
  - `Icon` — a glyph from the platform icon set, sized and coloured by tokens. An Image is a real picture from an address; an icon is a name from a registry.
  - `Carousel` — several slides the user pages through. An Image shows exactly one picture.
  - `FileUpload` — lets the person using the page upload a file at runtime. Image only DISPLAYS a picture — its own upload path is a builder-time control for the maker.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "Image"` seeds a real picture, not
a blank: a stock gradient wallpaper at 460×300, with the alt text `"placeholder"`.
Replace both.

One `update_blocks` sets the source, and it is three keys together:

```
content.data.type = "URL"
content.data.src  = "https://…"
content.data.alt  = "what the picture shows"
```

`content.data.type` is not optional bookkeeping — it is the branch the reader
takes, so a `src` without it is never looked at.

Then `appearance.objectFit` for how it fills its box, and
`appearance.styles.width` / `.height` for the box itself. One slot (`fallback`),
one event (`onClick`), one method (`openInMediaViewer`), and nothing is wired
for you.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Image/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content` | object — only: addOns, alt, data, permissions, src |  | yes | Image stores its source under content.data. |
| `content.addOns` | object |  |  | Holds `tooltip` and nothing else on this block. |
| `content.addOns.tooltip` | object — only: placement, text, width |  |  | A hover tooltip over the picture, stored in full as `{ "text": "Company logo", "placement": "top", "width": { "custom": "240px" } }`. This is the block's own tooltip shape, not the shared add-on: there is no `type` to switch and no slot to fill. |
| `content.addOns.tooltip.placement` | enum-closed: top, top-start, top-end, bottom, bottom-start, bottom-end, left, left-start, left-end, right, right-start, right-end |  |  | Which side of the picture the tooltip sits on. Defaults to `top`. |
| `content.addOns.tooltip.text` | text |  |  | The tooltip string, and the switch. The tooltip is wrapped around the picture only when `text` is a non-empty string, so an empty or absent `text` means no tooltip at all and `placement` and `width` do nothing — with nothing reported either way. Line breaks in the string are preserved. |
| `content.addOns.tooltip.width` | any |  |  | How wide the tooltip may be, as a width style value — a listed width token, or `{ "custom": "240px" }` for a raw length. Absent lets it size itself to the text, and so does an unlisted token, silently. Read `get_style_options(["width"])` for the token list. |
| `content.data` | object |  |  | A `content.data` object with no `type` is refused: that one value routes the read, and a missing one silently sends it down the upload branch. Where the picture comes from, and the shape to WRITE: `{ "type": "URL", "src": "https://…", "alt": "…" }`. Write it whole: `type` routes the read, and the key beside it carries the address. |
| `content.data.alt` | text |  |  | The picture's description, for screen readers and for what a browser shows in place of a picture that will not load. Translatable. A new Image is seeded the literal word `placeholder`, which is worth replacing — it reads out loud. |
| `content.data.src` | text |  |  | A data: URI is stored inline in the page body, and one over 20,000 characters is refused. Point the address at a real https URL instead, or upload the file with `upload_public_file` and point `content.data.src` at the `file.url` it answers. The picture's web address, read only while `content.data.type` is `"URL"`. Bindable, and the everyday use is one string field off a record — `"{{ ds_x['data']['logoUrl'] }}"`. Bind ONE string: a binding that lands on an object or a list is not an address and no picture appears. An address that fails to load is handled — see the note on the `fallback` slot — but an ABSENT one is not: at runtime the browser is given no address, never reports an error, and the block renders as empty space with the fallback slot untouched. |
| `content.data.type` | enum-closed: URL, UPLOAD |  |  | Which of the two sources is used. `"URL"` takes the address from `content.data.src`; `"UPLOAD"` takes it from `content.data.uploadDetails.url`. Exact upper case, both of them. Switching an existing block from UPLOAD to URL does not clear the old `uploadDetails`, and does not need to — it simply stops being read. |
| `content.data.uploadDetails` | object |  |  | The record of a real file upload, read only while `content.data.type` is `"UPLOAD"`. Where a file upload tool is offered, compose it from that upload's reply: `{ "type": "FILE", "url": file.url, "name": file.fileName, "extension": file.fileExtension, "size": file.size, "isUploaded": true }` — the reader only looks at `url` for the address and at `name`/`extension`/`url` for the file type, so `id` and `sourceType` are not needed. Where no file upload tool is offered, add the image as `type: "URL"` with a real https address instead; ask for a URL if you were given a file. Carry an existing value forward untouched. |
| `content.permissions` | any |  |  | Accepted here, read by nothing: DO NOT SET IT. The Permissions control the builder shows in this block's Content section writes `block.permissions` at the block ROOT, and that is the only address the access check looks at — a map written here gates nobody and nothing refuses it. Write `block.permissions` instead, and read its own row for the shape. The key is tolerated in this position only so config that already carries it is not refused. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.customStyles` | any |  |  | Only the mobile renderer reads it, and it is derived: write `additional.customCSS` at the block root instead, because the next save on a mobile app regenerates this key from that string and deletes it when the string is gone. Carry an existing value forward untouched. |
| `appearance.objectFit` | enum-closed: object-contain, object-cover, object-fill, object-none, object-scale-down |  |  | How the picture fills its box, which always clips. A new Image is seeded `object-cover`, which fills the box and CROPS the overflow; `object-contain` shows the whole picture and leaves empty space; `object-fill` stretches it out of proportion; `object-none` and `object-scale-down` show it at natural size (the second shrinks it if it does not fit). Absent is NOT the same on both runtimes: web applies the value verbatim as a CSS class, so with no value the browser default stretches the picture, while native falls back to contain. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; the Image panel offers width, minWidth, maxWidth, height, minHeight, maxHeight, layout, margin, padding, visibility, borderStroke, borderRadius and rotation, and the block hands the whole object to the shared style processor. A new Image is sized `460px` by `300px` on desktop and `w-full` on mobile, so give it a real size before expecting a fit setting to show any difference. Read a key's legal values with `get_style_options`. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. It is a different key from `appearance.styles.visibility`, which is a plain CSS show/hide token with no condition in it.
- Events are stored at the block root as `block.events`, never under content. `onClick` is the ONLY event this block declares, and the write verb enforces the declared set, so an attempt to wire `onMouseEnter` or `onLongPress` on an Image is refused rather than quietly stored. Nothing would fire it either way: the block emits `onClick` and nothing else.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Addressing:** `placement.insertPos` is the slot name `"fallback"`. There is no other place inside an Image — it is not a container, and a block placed here is only ever shown when the picture fails to load.
- **Accepts:** any block, and the slot mints a Stack when you fill it without naming a type.
- **How many:** exactly one block in the one slot.
- **Notes:** A new Image stores `slots: {}` — the slot is offered, not pre-made. Fill it by creating a block with `insertPos: "fallback"`; read the current state with `get_slot_options`.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.fallback` | Stack | Shown INSTEAD of the picture once the browser reports the address failed to load, and never at any other time. Leave it empty and a failed address shows the fallback image of the app's theme, picked under the theme's Image component; a theme that picks none, or whose picture fails to load too, shows a stock gradient wallpaper the platform ships, which is rarely what anyone wants. So either fill this slot or accept the theme's picture. Filling it without naming a block type mints a Stack. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user clicks the picture. The block picks up a pointer cursor and keyboard activation as soon as an onClick exists, and nothing at all before that. It is the only event Image declares — `onMouseEnter` and `onLongPress` are refused here, unlike on Stack or Card. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `openInMediaViewer` | Open In Media Viewer | — | Open the picture full screen in an overlay the viewer closes themselves. Takes no payload. It is NOT wired for you: a new Image does nothing on click until you add an onClick whose action is `controlBlockMethod` with this method. With no resolved source the overlay still opens, empty. Web only — the native runtime registers no control methods for Image, so the same wiring does nothing in a mobile app. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
— none declared; runtime state mirrors stored config, see below
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Image declares no state schema, but its runtime state mirrors its RESOLVED config plus
one real flag. `{{ <id>.content.data.src }}` is the address AFTER any binding was
evaluated — the usual way to reuse whatever picture an Image ended up showing — and
`{{ <id>.content.data.type }}`, `{{ <id>.content.data.alt }}` and
`{{ <id>.appearance.objectFit }}` are live the same way.
`{{ <id>.state.isOpenInMediaViewer }}` is the only value the block writes itself:
false until `openInMediaViewer` runs, false again when the viewer is closed.
Nothing exposes whether the picture actually loaded.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Image",
  "content": {
    "data": {
      "type": "URL",
      "alt": "placeholder",
      "src": "https://assets.unifyapps.com/interface/migrated/2d-graphic-wallpaper-with-colorful-grainy-gradients.jpg"
    }
  },
  "appearance": {
    "objectFit": "object-cover",
    "styles": {
      "layout": "flex-shrink-0",
      "width": {
        "custom": "460px"
      },
      "height": {
        "custom": "300px"
      }
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**An uploaded picture is not something you can write.**
`content.data.uploadDetails` is the record of a file that exists in the
platform's storage, complete with its stored URL and id. There is no tool here
that uploads a file or lists what has already been uploaded, so asked for "an
uploaded image", write `type: "URL"` with a real address instead. If a block
already has `uploadDetails`, leave it exactly as found.

**A missing source and a broken source are different failures, and only one of
them uses the fallback slot.** A source that fails to LOAD is reported by the
browser, and the block swaps in the fallback slot. With that slot empty it shows
the theme's fallback image, or the platform's stock gradient wallpaper when the
theme picks none or its picture fails to load too.
A source that is simply ABSENT is reported by nobody: the browser is handed no
address, so it never fires the error the fallback path listens for, and the
block renders as empty space the size of `appearance.styles`. Nothing is
logged, no event fires and no state changes in either case. Native behaves the
other way round — there, an absent source and a failed one both render the
fallback slot, and there is no stock picture.

**The dashed "add an image" box is builder-only.** With `type: "URL"` and no
`src` the builder canvas shows a placeholder, and with `type: "UPLOAD"` it shows
a drop target. Neither exists on the running page, so a source that resolves to
nothing at runtime looks fine while you are building it and blank afterwards.

**Sizing decides whether a fit setting is visible at all.** The box always clips.
A new Image is `460px` by `300px` on desktop and `w-full` on mobile, so give it
the size you want first and then choose `objectFit`.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.data.src` — Clearing the source to hide the picture. It leaves an empty box the size of `appearance.styles`, not nothing. Hide the block with `block.visibility`.
- `content.data.type` — Setting `"UPLOAD"` because the picture is meant to be a file you supply. There is no way to write a working `uploadDetails` by hand, so an agent-built Image is always `"URL"`: a file you supply goes up with `upload_public_file`, and its `file.url` is the `src`.
- `content.data.uploadDetails` — Setting `type: "UPLOAD"` with `uploadDetails` missing or half-written. It is not refused and it is not cleaned up: in the builder that block shows an upload placeholder instead of a picture, and at runtime it renders as empty space with nothing reported. Use `type: "URL"`, or an `uploadDetails.url` from a real upload where a file upload tool is offered.
- `appearance.objectFit` — Writing a bare word like `cover` or `contain`. The stored value carries the `object-` prefix; anything else reaches the web renderer as a class name that matches nothing and the picture stretches instead.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making the picture open full screen.** Nothing about a click is automatic. Add an `onClick` on the Image whose action is
`controlBlockMethod` with `{ "blockId": "<this block>", "methodName": "openInMediaViewer" }`
— the block is its own target. Wire it with `update_event_actions`.

The overlay is closed by the person viewing it; there is no method to close it,
and no way to open it on load. Web only: the native runtime registers no control
methods for Image at all, so the tap does nothing in a mobile app and nothing
says so.

**Binding the source to data.** `content.data.src` takes a binding, and the useful shape is ONE string field off a
record — `"{{ ds_orders['data']['imageUrl'] }}"`. Confirm the field is a string
with `get_data_source_output_schemas` before binding: a binding that lands on a
record or a list is not an address and no picture appears.

Inside a Repeatable the binding is per row, so one Image renders a different
picture per record. Rows whose field is empty render as empty space, not as a
gap you can see, so bind the row's visibility too if a missing picture should
collapse.

**Offline caching only sees static addresses.** The platform pre-caches a block's assets for offline use by reading the stored
address. A literal `https://…` is registered; a `{{ }}` binding is not, because
there is nothing to register until the page runs. A bound picture therefore
always fetches live, which matters on a mobile app and not at all on the web.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/permissions.md`
- `concepts/slots.md`
<!-- /gen -->
=== ai-editing/action-nodes ===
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
=== concepts/appearance-styles ===
---
title: "Appearance styles — the style-key universe and how it stores"
type: reference
surface: concept
---

# Appearance styles — the style-key universe and how it stores

Code paths below are relative to
 unless
noted otherwise.

## What `appearance.styles` is, and how to use this sheet

A block's visual styling lives at `appearance.styles`: a flat map of
style KEY → value (`{ "padding": {...}, "backgroundColor": "bg-workspace",...
}`).

You are blind to the valid VALUES. This sheet gives you two things: the
KEY UNIVERSE (which keys exist, and what KIND of value each one takes)
and the CAVEATS (the shapes and traps). It does NOT list the valid
values themselves.

- Pick the KEY(S) you need from this sheet.
- Call `get_style_options(keys[], applicationType?)` for the actual valid
  values of those keys.
- A value that is on the key's option list is applied as that Tailwind
  class. Any other value is written straight into CSS as that property's
  value. So a real CSS value such as `"18px"` lands exactly as typed,
  while a class id that is not on the list becomes an invalid declaration
  and the browser drops it — silently, with no error.
- The preset list is therefore a shortlist, not the whole grammar. When
  the size you need is not on it, reach for the CSS value, never for a
  class id of your own construction. `get_style_options` returns
  `acceptsCustomValue` per key, which says whether the panel offers that
  free-text value beside its presets.

The key list and value-KINDS are in this sheet. The value LIST comes from
the tool. See the Fetch map at the bottom.

## The KEY UNIVERSE

Every key below comes from `getStyleItemConfig` (the authoritative panel
map). Each key is tagged with its
value-KIND (defined in the next section). Fixture column is what real
stored values look like.

**Spacing**
- `padding` — directional (all, x, y, t, r, b, l)
- `margin` — directional (all, x, y, t, r, b, l)
- `gap` — directional (all, x, y)
- `gapSecondary` — directional (all, x, y). Marked "TODO: Remove" in
  code; prefer `gap`.
- `legendsPadding` — directional (Chart-specific; uses the padding config)
- `tableCellPadding` — directional (all, t, r, b, l); its preset ids are
  themselves raw px strings (Table-specific)

**Border** — `borderWidth`, `borderStyle` and `borderColor` are edited
through one `borderStroke` control, which wraps each in a direction (see
Caveats). `borderRadius` has its own control.
- `borderWidth` — directional (all, t, r, b, l); values are CSS lengths
- `borderStyle` — static-enum (per-side custom also allowed)
- `borderColor` — color-token (per-side custom t, r, b, l also allowed)
- `borderRadius` — directional (all, tl, tr, bl, br)
- `borderStroke` — SPLITTER, never stored as-is (see Caveats)

**Outline**
- `outlineWidth` — enum+custom-unit (px)
- `outlineStyle` — static-enum
- `outlineColor` — color-token
- `outlineOffset` — enum+custom-unit (px)

**Sizing**
- `width`, `height` — enum+custom-unit (px, %)
- `minWidth`, `minHeight`, `maxWidth`, `maxHeight` — enum+custom-unit (px, %)
- `dividerWidth`, `dividerHeight` — enum+custom-unit (px, %) (Divider-specific)

**Color**
- `backgroundColor` — color-token
- `color` — color-token (CSS `color`; e.g. icon/text foreground)
- `chartHoverColor`, `chartActiveColor` — color-token (Chart-specific)

**Layout / flex**
- `layout` — static-enum
- `flexWrap`, `flexDirection`, `justifyContent`, `alignItems` — static-enum
- `display` — static-enum
- `overflow` — directional (`all`, `x`, `y`; no per-side custom)
- `breakAfter` — static-enum

**Background**
- `backgroundImage` — image URL (custom object; see Caveats)
- `backgroundSize`, `backgroundRepeat` — static-enum
- `boxShadow` — static-enum (distinct from `effects`, see Caveats)

**Position**
- `position` — static-enum
- `top`, `left` — enum+custom-unit (px, %)
- `offsetX`, `offsetY` — enum+custom-unit (px, %)

**Typography-ish**
- `fontFamily` — static-enum
- `textDecoration` — static-enum
- `lineHeight`, `letterSpacing` — enum+custom-unit (rem, px, em)

**Misc**
- `visibility` — static-enum (`visible` / `invisible`)
- `rotation` — input string, stored `{custom: "0deg"}`
- `opacity` — input number 0–100 (stored as the number string; renderer
  divides by 100)

## WHERE a value sits vs WHAT a value is — two separate questions

Every key answers both, and the answers are independent. Read WHERE off
`isDirectional`, which `get_style_options` returns for every key.

- **Directional** (`padding`, `margin`, `gap`, `gapSecondary`,
  `borderWidth`, `borderRadius`, `overflow`, `legendsPadding`,
  `tableCellPadding`) — the value sits under a direction key.
  `{ all: <value> }` puts one value on every side;
  `{ custom: { t: <value>, r: <value> } }` sets sides separately, keyed by
  `customDirectionKeys`. `borderStyle` and `borderColor` join them when
  written through the stroke control (see Caveats).
- **Every other key** — the value sits DIRECTLY at
  `appearance.styles.<key>`, with no wrapper. That is 41 of the 51 keys:
  every colour key, every sizing key, every flex key.

```
"padding": { "all": "p-xl" } directional → under a direction
"backgroundColor": { "custom": "#FF0000FF" } otherwise → at the key
"backgroundColor": "bg-workspace" a listed token, same place
```

One style object commonly holds both shapes, because the shape follows the
key rather than the block. `isDirectional` is the whole rule, and
`get_style_options` also returns `storedExample` — a copy-ready stored
value for that key, built from its own option list.

The `all` / `x` / `y` names inside `get_style_options`' `options` group the
PRESET LIST by which side a preset applies to. They describe that list, not
the stored value.

**A direction slot resolves as a border colour when it holds an object.**
The renderer walks a style value's direction keys, and any slot holding an
object is passed to the border-colour resolver, which emits `borderColor` /
`border<Side>Color` without reading the style key.

On a colour key that is the intended result, so `borderColor` legitimately
stores `{ all: { custom: "var(--border-tertiary)" } }` — a colour on every
side. On every other key it is not: a `{ custom: … }` leaf there belongs at
the value root (`{ custom: <value> }`) or under a per-side `custom` map
(`{ custom: { t: <value> } }`). The write tools refuse the shapes this
misroutes, and the refusal carries the correct one.

## Value-kind contracts (the stored shapes)

**static-enum** — a single Tailwind class id STRING.
```
"backgroundSize": "bg-contain"
"boxShadow": "shadow-none"
"visibility": "visible"
```
The valid id list per key comes from `get_style_options`.

**enum+custom-unit** — a preset id STRING, OR a custom object
`{ "custom": "150px" }`. The custom string is a number plus one of the
key's own units: `^\d+(\.\d+)?(px|%)$`, or rem/px/em for lineHeight &
letterSpacing.
```
"height": { "custom": "56px" }
"minHeight": "min-h-[200px]"
"maxWidth": { "custom": "440px" }
```
Several preset ids are themselves square-bracket Tailwind classes, like
the `min-h-[200px]` above. They work because they are ON the list; the
`{ custom }` object is how a size the list does not carry is expressed.

**color-token** — a token id STRING, a hex string, an rgba string, or a
`{ custom }` object. Color fields are DELIBERATELY unconstrained in the
schema — any of these shapes validates. All non-directional, so no `all` wrapper.

A CUSTOM colour is always stored 8-digit uppercase — `{ custom:
"#FF0000FF" }`, the trailing `FF` being full opacity. That is what the
builder's own picker commits, and the picker's label reads the alpha out
of digits 7-9, so a 6-digit value shows as `NaN%` in the panel. The write
tools normalize a 6-digit, lowercase, or named colour to this form for
you.
```
"backgroundColor": "bg-workspace"
"color": "text-primary"
"borderColor": "border-tertiary"
```
Still fetch the token ids from `get_style_options` — an unknown token id
resolves to nothing even though the schema won't reject it.

**directional** — a plain STRING (applies to `all`), a per-axis object
`{ "all"|"x"|"y"|"t"|"r"|"b"|"l": id }`, or a custom object
`{ "custom": { <axis>: id,... } }`. The axis keys differ per key:
- `gap`, `gapSecondary` → `x`, `y`
- `padding`, `margin`, `legendsPadding` → `t`, `r`, `b`, `l` (plus `x`, `y`)
- `borderWidth`, `borderColor`, `borderStyle` → `t`, `r`, `b`, `l`
- `borderRadius` → `tl`, `tr`, `bl`, `br`
- `overflow` → `all`, `x` or `y`, one per value, and no custom object.
  An axis takes only the ids listed under it: `{ "x": "overflow-x-auto" }`
  scrolls sideways on web. An id from the `all` list under `x`
  (`{ "x": "overflow-auto" }`) is written out as CSS and does nothing.
```
"borderRadius": { "all": "rounded-none" }
"borderWidth": { "t": "border-t" }
"margin": { "custom": { "t": "mt-0", "r": "me-4xl", "b": "mb-0", "l": "ms-0" } }
```

A directional key also takes a CSS value the preset list does not carry,
and it holds that value BARE in the same slot an id would occupy — there
is no `custom` wrapper around it. `{ all: "5px" }` puts a 5px border on
every side; `{ custom: { t: "5px", b: "2px" } }` sets sides separately.
The directional keys that accept this are `padding`, `margin`, `gap`,
`gapSecondary`, `legendsPadding`, `tableCellPadding`, `borderWidth` and
`borderRadius`; `overflow` takes listed ids only. Two non-directional
keys accept one too, in their own `{ custom }` wrapper: `borderStyle` and
`boxShadow`. `get_style_options` answers this per key as
`acceptsCustomValue`, and hands back a `typed` example beside the listed
one.
```
"borderWidth": { "all": "5px" }
"padding": { "custom": { "t": "18px", "b": "18px" } }
```

**input** — `rotation` and `opacity` use a free input, not an id list.
`rotation` stores `{ "custom": "0deg" }`; `opacity` stores a bare number
0–100.

## CAVEATS (the traps)

**A fixed `height` inside a column Stack can shrink.** A Stack's children are
flex items that may shrink, and the page body `root_id` is a column with
`height: h-full`. Once its children are taller than the screen, a child's
`height` is only a starting size: a Chart or Loader written at 320px can draw
at 70px while `get_blocks` still reads 320px. Write `minHeight` with the same
value beside it, or `layout: "flex-shrink-0"`, whenever the block must keep its
height.

**`borderStroke` splits into three stored keys.** The panel's combined
border control is `borderStroke`, but writing it produces `borderWidth` +
`borderStyle` + `borderColor`. No `borderStroke` key is ever stored. Set
those three keys directly.

That control is also the ONLY editor those three keys have, and it wraps
each of them in a direction — including `borderStyle` and `borderColor`,
whose own entries are not directional. One stroke edit stores:
```
"borderWidth": { "all": "1px" }
"borderStyle": { "all": "border-solid" }
"borderColor": { "all": { "custom": "var(--border-secondary)" } }
```
A plain value is accepted on these keys either flat or wrapped, and the
wrapped one is what an existing page holds — so match it when you edit a
border rather than flattening it. A CONDITION goes inside the direction,
because that is where the value it replaces sits. Width is a CSS length:
`{ all: "5px" }` is a 5px
border on every side. A palette colour is stored as its CSS variable, so
`border-tertiary` becomes `{ custom: "var(--border-tertiary)" }`; call
`get_style_options(['borderStroke'])` for the token list and the exact
stored shape of each of the three.

**Device variants — a value may be a device ARRAY.** Instead of a single
value, a key may hold `[base, tablet, mobile]`, where each slot is the
SAME value-kind and `0` marks "no override at this breakpoint". Index 0
is the base (desktop) value. This is extremely common in real pages.
```
"minHeight": ["min-h-[200px]", 0, 0]
"padding": [{ "all": "p-0" }, 0, 0]
"backgroundColor": ["bg-transparent", "bg-secondary"]
```
Read the existing value's shape before writing: if it is an array, keep
the array form; a scalar write onto an array key drops the breakpoint
overrides.

**Conditional styles — a condition stands in for a VALUE, so it sits where
the value sits.** A condition object is
`{ conditionalValueFilters: [ { propertyValue, conditions }, … ], defaultValue?: <value> }`,
and it replaces the value in that value's own slot. Which slot that is comes
from `storedContainer` in `get_style_options`:

- `at-key` — the value sits at the key, so the condition does too.
  ```json
  "backgroundColor": {
    "conditionalValueFilters": [ { "propertyValue": "bg-error-solid", "conditions": { … } } ],
    "defaultValue": "bg-primary"
  }
  ```
- `direction-map` — the value sits under a direction, so the condition goes
  inside the direction.
  ```json
  "borderColor": {
    "all": {
      "conditionalValueFilters": [ { "propertyValue": { "custom": "var(--border-error)" }, "conditions": { … } } ],
      "defaultValue": { "custom": "var(--border-secondary)" }
    }
  }
  ```

`propertyValue` and `defaultValue` carry the SAME shape as the value they
stand in for. Under a stroke-written `borderColor` that is
`{ "custom": "var(--border-…)" }`; on a key that holds a bare token id it is
that id. Condition bookkeeping paths (`cP` / `dP`) name the slot too, so on a
`direction-map` key they carry the `.all.` segment.

Whether the property panel can EDIT a condition on a key is a separate fact,
served as `conditional.editable`. The panel mounts a condition editor on the
colour keys; on every other key it offers a plain value. A condition written
where there is no editor resolves and paints correctly, and afterwards no
control in the builder can open or change it — so it is reachable only from
here. Prefer a plain value unless the condition is the point.

Do not overwrite a conditional value with a flat value unless you mean to drop
the conditions.

**`effects` is a SEPARATE array from `boxShadow`.** `appearance.effects`
sits beside `appearance.styles`, NOT inside it, and is Stack-only.
 It is
a Figma-style layer list; each entry is:
- drop-shadow / inner-shadow → `{ id, type, visible?, x, y, blur, spread, color }`
- layer-blur / background-blur → `{ id, type, visible?, blur }`

 The four `type`
values are `drop-shadow`, `inner-shadow`, `layer-blur`, `background-blur`.
Numeric axes are px numbers. `color` is a hex object `{ custom: "#00000040" }`
or a BACKGROUND color token id — NOT a Tailwind border id (a bare class id
poisons the CSS declaration).
Rendering works on web and native Stack; the builder exposes the effects
EDITOR on the mobile Stack panel only.

**`applicationType` (web/mobile) changes some option lists — pass it.**
Mobile drops `position: fixed` and `position: sticky`, and adds
safe-area inset options (`p-safe`, `px-safe`, …) to padding/margin;
width/height/overflow lists also differ. So
pass `applicationType` to `get_style_options` when you know the surface.

**On a mobile interface `overflow` scrolls a Stack and nothing else.** React
Native has no `overflow: auto` and no `overflow: scroll`, so the phone turns
the token into scrolling on one block only. A **Stack** whose `overflow` is
`overflow-y-scroll`, `overflow-y-auto`, `overflow-scroll` or `overflow-auto`
puts its children in a vertical scroll view, and one whose `overflow` is
`overflow-x-scroll` or `overflow-x-auto` in a horizontal one. On any other
block, and with any other token, a box clips what runs past its edge. The page
body itself is a plain bounded View, so content taller than the screen is CUT
OFF rather than scrolled unless something inside it scrolls: such a Stack, a
**Scrollable** block, or a **Repeatable** with `content.scrollable` (a
Repeatable's own `overflow` never scrolls it). The same `overflow` value
scrolls ANY block on web, so a page that scrolls fine in the web builder can
still render a clipped screen on mobile when the block carrying it is not a
Stack. See `native/blocks/stack` for the scrolling Stack's own rules.

**Panels show a subset; JSON writes are NOT block-gated.** A block's
appearance panel only surfaces the keys that make sense for it, but the
JSON accepts ANY style key on ANY block. Some keys are only meaningful on
one block, though: `dividerWidth`/`dividerHeight` → Divider,
`chartHoverColor`/`chartActiveColor`/`legendsPadding` → Chart,
`tableCellPadding` → Table.

**Stored keys outside the panel map.** Real JSONs also carry
`hoverColor` and `activeColor` (state-variant color, stored as a
state-prefixed Tailwind class like `"hover:text-brand-secondary"`); these
are not in `getStyleItemConfig`. The schema also lists a `textColor`
color-field alongside `color`. Treat them as color-token when you
meet them; don't add them speculatively.

## `appearance.customStyles` — not a style key, and the write rule is PER APP TYPE

`appearance.customStyles` is absent from `getStyleItemConfig` and from
`STYLE_SCHEMA_PROPS` — it is not panel-editable, and this sheet's style
vocabulary above does not cover it. Whether you may write it depends on the
app type, not on this sheet:

- **On a WEB app, each block's own sheet says whether to write `appearance.customStyles`.**
  Nothing else fills this key in or clears it there, so a value written here
  is the only value it will ever have — `additional.customCSS` does not reach
  it, because on web that string is served as a real stylesheet instead.
  Several blocks read a hand-written value (Stack, Card, Icon, Typography and
  others), some say never to write a new one (Button, Drawer, Modal), and a
  few declare it `inert` (RichText has no custom-styles hook wired in).
- **On a MOBILE app, write `additional.customCSS` instead of `appearance.customStyles`: the platform rebuilds `appearance.customStyles` from it.**
  Every builder save re-parses `additional.customCSS` into this key, and a
  save with no `additional.customCSS` DELETES it — so a hand-written value
  does not survive a reload. Write the JSON object into
  `additional.customCSS` as text, and let this key follow.

Block sheets document the shape and point back here rather than re-explaining
the vocabulary; read the block's own sheet for whether it is `inert` on this
key before relying on either branch above.

## Custom CSS and HTML attributes — writable (T12, shipped 2026-07-20)

`additional.htmlAttributes` and `additional.customCSS` are real stored
fields, writable through `create_block`'s `props` and `update_blocks`'
`ops[].path` (`'additional.htmlAttributes'` / `'additional.customCSS'`).
Everything
else under `additional` (`isRootBlock`, `isSlotRoot`, `slotName`,
`isCustomCSSValid`) stays platform-managed and refused.

**`additional.htmlAttributes`** — an array of `{key, value}` pairs
(NOT a flat map). Set the
WHOLE array on every write, same as the real builder's own field —
there's no per-key upsert. Diffs per device exactly like content/
appearance (pass `device` on the edit to target a variant). Values
containing `{{binding}}` expressions ARE evaluated at render time and
DO feed the dependency graph on write — this is real platform behavior,
though it's an
emergent property of a generic scanner, not a documented/tested
feature — treat it as real but unofficial.

**`additional.customCSS`** — a raw CSS string. **No per-device
variant exists on this platform** — the real builder's own CSS field
always writes one shared value across all devices; a `device` on the
edit is silently ignored for this one path (matches the platform's
own lack of a per-device affordance here, not a tool limitation).
**No dynamic bindings** — `{{...}}` inside `customCSS` is never
evaluated (confirmed: the write path skips dependency recompute for
it, and the render path reads the raw block data straight into a
`<style>` tag, never the evaluated state). Write only literal, static
CSS.

**A theme colour in custom CSS is its CSS variable.** Write the same
`var(--…)` string a colour style key stores — the `value` of each colour
`get_style_options` returns for that key, such as
`var(--border-secondary)` for a border or `var(--palette-brand-600)` — not a
hex. The variable follows the app theme; a hex freezes one shade.

**The selector convention (web) — this is the part an agent must get
right for the CSS to do anything:** there is no auto-scoping. Every
top-level rule must carry `[data-block-id='<this block's own id>']`
as its selector, exactly like the platform's own "add custom CSS"
button seeds:
```css
[data-block-id='b_Abc123'] {
  /* rules here */
}
```
A wrong or missing selector doesn't error — it silently targets the
wrong block or nothing. The tool WARNS (doesn't refuse) on this and on
invalid CSS syntax, and auto-computes `isCustomCSSValid` for you —
read the warning and fix the CSS text, don't ignore it.

**The stored text is always pretty-printed, not whatever you sent
verbatim** — minified/single-line CSS you write
comes back 2-space-indented, one declaration per line, one blank line
between rules. Cosmetic only, the rules themselves aren't rewritten.
Read the write's response back rather than assuming your original
formatting survived. **One exception:** the platform's pretty-printer
strips the quotes off an attribute selector when it re-serializes the
stored text — `[data-block-id='b_Abc123']` comes back as
`[data-block-id=b_Abc123]`. Functionally identical (both match the same
element), but don't diff the read-back text against what you sent
character-for-character and treat a quote difference as a real change.

**Mobile apps are a different feature entirely.** On `applicationType:
MOBILE`, "Custom CSS" is relabeled "Custom Styles" in the builder and
is JSON (a React Native inline style object), not CSS — no selector,
no `data-block-id`. Check the app's `appType` (via `get_app_overview`)
before writing `additional.customCSS` — CSS syntax is a web-only
convention.

**No built-in transition/animation exists.** There is no declarative
transition/animation key anywhere in the style panel system [checked
 for `transition`/`animation` — zero hits] — custom
CSS is the only route to any kind of animation on this platform.

## Fetch map

Options for ANY key on this sheet come from one tool:
`get_style_options(keys[], applicationType?)`. This sheet is the KEY list
and the value-KINDS; the tool is the value list.

