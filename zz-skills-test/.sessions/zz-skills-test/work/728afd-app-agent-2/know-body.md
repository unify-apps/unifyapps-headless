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
=== blocks/icon-button ===
---
title: 'IconButton — trigger an action when pressed, with an icon and no words'
type: reference
surface: block
generatedFrom: packages/blocks/src/IconButton/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, concepts/add-on-slots.md
instead: Button, Icon
---

# IconButton — trigger an action when pressed, with an icon and no words

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `IconButton` — builder label "Icon Button", category Button.
- **Kind:** parent.
- **Not to be confused with:**
  - `Button` — shows words. Use Button whenever there is room for a label, and IconButton only when the glyph has to stand alone — a Button with a `startDecorator` gives you an icon AND text, which is the safer default.
  - `Icon` — a glyph that is not pressable. It has no button chrome, no colour/variant/size vocabulary from the button family, and no press events. Reach for it for a status mark or a decorative symbol.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Leaf.** `create_block` with `componentType: "IconButton"` gives you a brand,
solid, medium button showing a `Clock` — a placeholder, not a suggestion. Set
the real glyph on `content.icon`, resolving the name with `get_icon_options`
first.

Then do two more things before moving on. Wire the press with
`update_event_actions`; nothing is attached for you and there is no form-button
shortcut like Button's. And give it a tooltip at
`content.addOns.tooltip.content`, because with no text label that string is both
what a hovering user reads and what a screen reader announces.

Its one slot is config-driven and is never created by hand: set
`content.addOns.tooltip.type` to `"slot"` for a rich tooltip, then read the slot
back with `get_slot_options`.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/IconButton/ai/validate.ts -->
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
| `content.addOns` | object |  |  | Holds `tooltip`, and nothing else. IconButton has no other add-on. |
| `content.addOns.tooltip` | any |  |  | Shape defined in `concepts/add-on-slots.md` — the shared block tooltip add-on; IconButton takes the full slot-capable form, so setting its `type` to `slot` is what mints the `tooltip` slot. A tooltip matters more here than on most blocks: with no text label, the tooltip is usually the only thing that names what the button does. Its `content` is ALSO the screen-reader label for the whole button, and it is the raw stored text that is used — never the slot, so a `slot` tooltip with no `content` leaves the button announced by its icon NAME ("DotsVertical"), and one whose icon is a URL is announced by the whole URL string. Set `content` even when the visible tooltip is a slot. Setting it to an EMPTY string is worse than leaving it out: an empty string counts as a label, so it wins over the icon-name fallback and the button ships announced by nothing at all. Some icon buttons store `{ content, tooltipPlacement }` instead; that `tooltipPlacement` is read and mapped to a manual placement, so leave it where you find it and write new placements as `placementBehavior` plus `placementPosition`. |
| `content.icon` | icon name +conditional |  | yes | the glyph the button shows; without it there is no block on the page. The entire face of the button — there is no text label anywhere on this block. Holds a NAME, never an object of its own and never a slot. A picture address ending `.png`, `.jpg`, `.jpeg`, `.gif` or `.webp` is drawn as an image, any other is fetched and inlined as SVG — and a `data:` URI has no file ending to match on, so a raster one takes the SVG path and draws nothing. Its `+conditional` grammar lets the glyph follow app state, and a `{{ }}` binding works too. Have a binding resolve to a WRONG name and you still get a button: correctly sized, still clickable, with nothing drawn inside it — the miss goes to the browser console and nowhere a maker will look. The key is required, but that only catches an UPDATE that CLEARS it, which is refused whole. Naming no icon when you CREATE the block is not caught: the new button inherits the placeholder `Clock`, so what ships is a working button wearing the wrong glyph and nothing says so — always set the real name in the same breath as the create. A block stored with an empty icon renders nothing at all, so the button is gone from the layout rather than sitting there blank. It doubles as the screen-reader label whenever the tooltip carries no text. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored, or raw `<svg …>` markup. Any other text is refused, and the refusal names the icon ids that contain it. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.color` | text +conditional |  |  | The semantic role, not a palette token — `danger` is the destructive-action button, `brand` the primary one. Built in: brand, neutral, danger, success. Absent renders as `brand`. Its `+conditional` grammar lets the colour follow app state, and a `{{ }}` binding works too. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares does NOT fall back to `brand` — the button gets no background and no border, and its glyph drops to whatever text colour surrounds it. Colour and `variant` are styled as a pair, so an unrecognised value in either strips both. |
| `appearance.customStyles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the compiled output of the custom-CSS feature rather than a style key of its own. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Never write a new one; carry an existing value forward untouched. It is generated from the custom CSS on the block, so the way to reach it is `additional.customCSS` — or `appearance.styles`, which is themed and the better answer for anything a style key can express. |
| `appearance.disabled` | any |  |  | Whether the button is dead to presses. Write a condition object: `{ "type": "boolean", "payload": true }` to fix it, or `{ "type": "filter", "payload": <group> }` to derive it from the page. TRUE disables; absent leaves it live. A bare `true` and a `{{ }}` binding are ALSO read here — neither is ignored, and anything truthy disables, so a binding resolving to the STRING `"false"` disables too. What this key does NOT accept is the `{ conditionalValueFilters, defaultValue }` wrapper that `content.icon` and `appearance.color` take: it is never collapsed here, so it arrives as an object, and the button comes out dead on every branch. Prefer the condition object anyway: it is the only form the builder panel can show or edit. There is no `setDisabled` method on this block, unlike Button, so config is the only way to disable an IconButton. See `ai-editing/condition-objects.md`. |
| `appearance.loading` | any |  |  | Whether the button shows it is busy. Swaps the glyph for a spinner — here it REPLACES the icon rather than sitting over it — and blocks the press on its own, so there is no need to set `disabled` alongside it. Takes the same shapes `disabled` does: `{ "type": "boolean", "payload": true }`, `{ "type": "filter", "payload": <group> }`, or a bare `true`. It also collapses the `{ conditionalValueFilters, defaultValue }` wrapper, which `disabled` does not. TRUE means loading, absent means not. To follow a data source's loading flag, put that flag inside a `filter` condition — the panel has no other input for this key, so a binding written here is invisible to whoever opens the block next. |
| `appearance.size` | text |  |  | Sizes the button box AND the glyph inside it together — there is no separate icon-size key. Built in: xs, sm, md, lg, giving a 24, 28, 32 or 48px square. Absent renders as `md`. Write a plain NAME: unlike `color`, this key is never collapsed, so a `{ conditionalValueFilters, defaultValue }` wrapper written here reaches the styling as an object and matches no size. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares leaves the button with no box size at all, so it collapses onto its glyph — and the glyph loses its own size class with it, because the fallback to `md` catches an absent value and not an unrecognised one. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. The builder panel offers only layout, margin, visibility, position and rotation here, but nothing narrows what is STORED and the style processor handles every key generically — real pages carry `borderRadius: { "all": "rounded-full" }`, which is how a circular icon button is made. Resolve any key with `get_style_options` and carry forward whatever an existing block already holds. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |
| `appearance.variant` | text |  |  | How much weight the button carries: `solid` is filled, `outline` bordered, `soft` tinted, `ghost` bare until hovered. `ghost` is the usual choice for an icon button sitting in a toolbar or a card header. Built in: solid, outline, soft, ghost. Absent renders as `solid`. Write a plain NAME here too: like `size`, this key is never collapsed, so a `{ conditionalValueFilters, defaultValue }` wrapper reaches the styling as an object and matches no variant. NOT a closed set: an app theme can declare its own dimension and REPLACE this list, so a name outside it may be real on one app. Where nothing declares it, nothing is refused and nothing is reported. A name nothing declares strips the button's chrome, exactly as an unrecognised `color` does. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` — see `concepts/blocks.md`. Nothing reads a visibility key under `appearance`: the builder shows a Visibility field in its appearance panel, and that field writes to the block root.
- Any appearance key outside `color`, `size`, `variant`, `styles`, `disabled` and `loading` whose value is a STRING is emitted onto the rendered element as `data-<key>`. That is how a theme's own variant dimensions reach CSS, and it is why creating the block spreads extra dimension defaults flat onto `appearance` for an app that declares them. Only strings travel: a number, a boolean or an object at such a key is skipped and reaches nothing.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** named slots. Children live at `component.slots.<name>`.
- **Addressing:** One slot, `tooltip`, and it is never created by hand: set `content.addOns.tooltip.type` to `"slot"` and read the slot back with `get_slot_options`, which reports it as managed by that value.
- **Accepts:** A Stack, minted for you the moment the tooltip type becomes `slot` and already holding a title and a subtitle Typography. Build the tooltip body by EDITING that Stack and adding children to it: the slot arrives occupied, so a create call aimed at the slot itself is refused while the Stack is there. Nothing restricts which type may sit in the slot, but putting a different one there means deleting the minted Stack first.
- **How many:** One block, and the slot is full from the moment it exists. There is nowhere else inside an IconButton for a child to go.
- **Notes:** The button face itself is NOT a child — `content.icon` is a name, never a slot, so there is no way to place a block where the glyph goes. Switching the tooltip back off destroys the slot along with whatever is inside it, and the block announces itself by the tooltip `content` either way, so set that as well as the slot.
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onClick` | On Click | the user presses the button. This is the one you almost always want. |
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
IconButton declares NO state schema, so it exposes no named binding keys of its own,
and it never writes to its own state after the first render. What a binding can
read is the snapshot every block carries: `id`, `componentType`, `content` and
`appearance`, plus the block's own `visibility` and `additional`. So
`{{ b_<id>['content']['icon'] }}` reads the configured icon name back, and
nothing reports whether the button has been pressed. If you need that, have the
click write it somewhere yourself.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "IconButton",
  "content": {
    "icon": "Clock"
  },
  "appearance": {
    "color": "brand",
    "size": "md",
    "variant": "solid"
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A wrong icon name and a missing one fail in opposite directions.** A name the
registry does not hold is refused when you write it, but one a `{{ }}` binding
resolves to leaves a real button — right size, right colour, still clickable —
with nothing drawn in it, and the only trace is one line in the browser console.
Creating the block without naming an icon is not refused: it inherits the
placeholder `Clock`, so a button that looks finished ships wearing the wrong
glyph. The key is required, but that only catches an UPDATE that CLEARS it,
which is refused whole; and a block stored with an empty icon renders nothing
at all, so the button is gone from the layout rather than sitting there empty. Resolve every name with `get_icon_options`,
write the `id` verbatim, and set it in the same breath as the create.

**The tooltip is this block's label.** With no words on the button,
`content.addOns.tooltip.content` is what a hovering user reads AND what a screen
reader announces, so it is the difference between a named control and an
anonymous one — a user hearing "DotsVertical" is the failure. A slot tooltip does
not cover for it: the slot supplies what is DISPLAYED and never what is
announced, so set `content` in slot mode too. Give it real words rather than an
empty string, which counts as a label and leaves the button announced by nothing
at all.

**Write `disabled` and `loading` as condition objects.**
`{ "type": "boolean", "payload": true }` for a fixed state, or
`{ "type": "filter", "payload": <group> }` to derive it from the page. TRUE
disables, and TRUE means loading. A bare `true` and a `{{ }}` binding are read
here too and really do take effect — they are not ignored — but the builder panel
cannot display either, so they look like an empty setting to whoever opens the
block next.

**It declares no methods of its own.** A `controlBlockMethod` action can still
name an IconButton, because every block carries the common methods — Export
Block and Scroll Into View — but there is no `setDisabled` and nothing that
changes how the button looks or behaves. So its state comes from config alone,
which is why `appearance.disabled` and `appearance.loading` are worth binding
rather than driving from an action.

**`onLongPress` exists, on touch layouts only.** Alongside `onClick`, this block
offers a long-press event, and it is offered and attached ONLY on the mobile and
tablet layouts — on desktop the handler is never attached, so wiring it there is
inert. It is also attached only when the event is actually wired. When a long
press fires, the click that follows it is swallowed, so one touch fires one
event and never both.

**`color`, `size` and `variant` are not closed sets.** The built-in values are
listed on each key, but an app theme can declare its own dimension and replace
them, so a name outside the list may be valid on one app. Nothing is refused, and
what happens where nothing declares the name is worse than a fallback: colour and
variant are styled as a pair with no default pair, so the button gets no
background and no border and its glyph drops to the surrounding text colour, and
an unrecognised `size` leaves it with no box size and collapses it onto its
glyph. Nothing is reported either way.

**Putting one inside a clickable container changes what that container does.**
An IconButton marks every press as handled by a block, whether or not anything is
wired to it. Containers that read that mark — a Card's own click and its collapse
toggle, a Stack's click — therefore never fire from a press on an icon button
sitting inside them, and there is no setting on either side that restores it.
Wiring `onClick` does one thing more: it stops the click bubbling at all, which
is what keeps a Repeatable row from being selected, because a Repeatable's row
click reads no mark. So adding an action to an icon button inside a Repeatable
silently takes that row-selection away, and dropping any icon button into a Card
header takes the card's own click away before you wire anything.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.tooltip` — Shipping an icon button with no tooltip at all. Nothing breaks and nothing is reported, but the control has no visible or announced name — the icon is the whole interface.
- `content.icon` — Composing an icon name that looks plausible instead of resolving one. A name the registry does not hold is refused; one a binding resolves to leaves a button with an empty face — it does not fail, and it does not disappear, so nothing signals the mistake. Resolve every name through `get_icon_options` first, searching the OBJECT the glyph depicts rather than the action: the bin is found by "trash", never by "delete".
- `appearance.disabled` — Reading a stored `appearance.disabled: true` as a no-op and leaving it in place. It genuinely disables the button — the panel just cannot show it, so the setting is invisible everywhere except in the config itself.
- `appearance.disabled` — Carrying the `{ conditionalValueFilters, defaultValue }` wrapper across from `content.icon` or `appearance.color` to switch the button off by rule. It is not collapsed at this key, so what arrives is an object rather than a true or a false, and the button is dead on every branch including the default one. Derive the state with `{ "type": "filter", "payload": <group> }` instead.
- `appearance.loading` — Binding `loading` straight to a data source flag with `{{ }}`. It works, but the panel cannot show it, so the next person to open the block sees an empty Loading field. Put the flag inside a `filter` condition instead.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Making a round icon button.** `appearance.styles.borderRadius` is what does it, even though the builder panel for
this block does not offer that key:

```json
{ "borderRadius": { "all": "rounded-full" } }
```

Nothing narrows what `appearance.styles` may store, and the style processor
handles every key generically, so a value the panel cannot produce still renders.
Resolve any style key's exact stored shape with `get_style_options`.

**Changing the glyph with app state.** `content.icon` accepts a conditional value, so one button can show two glyphs — the
show/hide eye being the usual case:

```json
{
  "conditionalValueFilters": [
    {
      "propertyValue": "SvgEyeOff",
      "conditions": {
        "type": "filter",
        "payload": {
          "operator": "AND",
          "filters": [
            { "property": "{{ var_hidden['value'] }}", "filter": { "operator": "EQUAL", "value": true } }
          ]
        }
      }
    }
  ],
  "defaultValue": "SvgEye"
}
```

Every branch has to resolve to a real registry name, `defaultValue` included —
a branch that misses gives an empty button on that branch only, which is the
hardest version of this mistake to spot. A plain `{{ }}` binding works here too,
under the same requirement.

**Disabling it while something is in flight.** There is no method to call, so this has to come from config, and the condition object is
the form to write it in:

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

Put that on `appearance.disabled` to grey it out, or on `appearance.loading` to
swap the glyph for a spinner while it is blocked. `loading` is the better choice
while an action is running, because it says WHY the button is not responding.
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
=== concepts/pages/loading-states ===
---
title: 'Loading states — the skeleton a page shows in place of its body while a placement of that page is loading'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageLoadingStates/ai/validate.ts
instead: blocks/loader.md, blocks/template-component.md, concepts/data-binding.md
---

# Loading states — the skeleton a page shows in place of its body while a placement of that page is loading

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Loading states.
- **What it is:** the skeleton a page shows in place of its body while a placement of that page is loading.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `blocks/loader.md`, `blocks/template-component.md`, `concepts/data-binding.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
One key, `properties.loader`, holding a single block id. Not a collection, not a
list — a page has at most one.

```
properties.loader = "loader_root_id"
```

`loader_root_id` is a fixed name rather than a minted id: every skeleton generated today pins the
root to that exact string, which is how you recognise this feature in an outline. A page built
before that was pinned can still carry some other id here, so read the value rather than assuming
it.

**The blocks it names live in the ordinary `properties.blocks` map**, alongside the page's real
blocks. What separates them is that the root is stored with no parent and marked as a root block,
so nothing under `layout` reaches it — which is why the subtree never appears in the page's own
view, and why `get_page_outlines`'s tree view returns it under `unreferenced` rather than in the
tree. A block belongs to the skeleton only by sitting inside that subtree; there is no per-block
flag saying so.

**In a flat page export the key sits at the ROOT**, as `loader`, with no `properties` in front
of it. Comparing a live page against an export means looking at two addresses for one thing.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**There is no call here that creates one, and this is a real gap rather than a
verb nobody has got to yet.** The skeleton is built by copying the page's body and replacing each
piece of real content with a placeholder sized to match — measured against the page as it is
actually drawn on a screen. Nothing reachable from here has a drawn page to measure, so no call
can produce the subtree, and the pointer is worthless without it.

What you CAN do:

- **Read it.** `get_page_outlines` with `view: "settings"` returns `loader` verbatim. With
  `view: "tree"` the subtree comes back under `unreferenced`, which is where you see how big it
  is and what is in it.
- **Edit the skeleton once it exists.** Its blocks are ordinary blocks in the page's block map, so
  `apply_page_edits` reaches them by id like any other — `update_blocks` to restyle a
  placeholder, `create_block` into the subtree to add one.
- **Leave the pointer alone.** Do not write it, do not clear it, do not repoint it.

If a page needs a skeleton it does not have, that is a request for a person in the builder, not a
call. Say so rather than writing the key.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageLoadingStates/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `loader` | text | no |  | A binding here is dead config — page properties are read exactly as stored — no expression pass runs over them, so a `{{ }}` written here is kept as that text and matched against block ids, where it names nothing. Not free text — fetch a legal value with `get_page_outlines`. Points at the root of a skeleton subtree that lives on this same page, beside the body rather than inside it. It does something in exactly ONE situation: this page is embedded elsewhere as a template component, and that placement's `content.loading` condition is true — then the placement draws this subtree instead of the page body. Nothing on this page can switch it on, and on a page nobody embeds, nothing reads the key at all. Leave it out (or store an empty string, or `null` — all three behave the same) and a loading placement simply keeps showing the real body, which is a legitimate choice and looks like nothing happened. Never write it by hand: the id and the blocks it names are produced together from the page as it is actually drawn on screen, so no call available here can make one. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
The id itself is read exactly as stored. It is not computed, not resolved
through anything, and not converted — which is also why a `{{ … }}` expression written here is
kept as that literal text and matches no block.

**One conversion does happen during the loading window, and it decides what the skeleton reads.**
While a placement is loading, the values it passes into this page are substituted, so nothing in
the skeleton breaks on data that has not arrived:

| the input | what the page reads while loading |
|---|---|
| one the placement mapped, currently holding a real value | that value, unchanged |
| one the placement mapped, currently empty (nothing, or an empty string) | the input's declared `default` |
| the same, with no declared `default` | a stand-in for its declared type: `"Loading..."` for a string, `0` for a number or integer, `false` for a boolean, `[]` for an array, `{}` for an object |
| the same, with no declared type at all | `null` |
| one the placement never mapped | left alone entirely — the page's own default still applies |

So a `{{ pageInputs.customerName }}` inside the skeleton shows the words `Loading...` rather
than nothing, and a count shows `0` rather than blank. Those are stand-ins, not real data.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
Setting it changes nothing about this page. It changes what a PLACEMENT of this
page draws while it is loading — the skeleton instead of the body — and only that.

**Two things have to line up before anything shows.** This page must be embedded elsewhere as a
template component, and the placement's own loading condition must be true. Miss either and the
placement keeps rendering the real body, silently. Meet both while this key names a block that is
not on the page and the placement renders nothing at all instead — the body is not a fallback once
the key is set.

**The placement's own skeleton wins.** A placement can carry a skeleton of its own, generated from
what that particular placement renders. When it has one, this key is never consulted. The order is:
the placement's own skeleton, then this one, then the real body.

**This skeleton does not cover the first part of the wait.** It only becomes reachable after the
component's definition has arrived, so during the earlier stretch — while the placement is still
fetching what it is supposed to draw — the placement shows nothing at all. Only a placement's own
skeleton covers that window.

**Clearing the pointer destroys the subtree.** Those blocks are reachable only through this key, so
the moment it stops naming them they count as orphaned and the next save deletes every one of them.
Nothing warns and nothing is recoverable from here.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
| Key | Points at | Fetch it with | When it is wrong |
|---|---|---|---|
| `loader` | the root block of a skeleton subtree stored on THIS page, outside the page body — the shimmer shown in place of the body | `get_page_outlines` | nothing refuses it and nothing reports it. A placement of this page renders NOTHING at all for as long as it is loading — a non-empty id wins the loading branch whether or not it resolves, so there is no fall back to the body |
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**How it sits on the page — a pointer, and the subtree it keeps alive**

```
"properties": {
  "loader": "loader_root_id",
  "layout": { "body": "b_body_1" },
  "blocks": {
    "b_body_1": { "id": "b_body_1", "component": { "componentType": "Stack" } },
    "loader_root_id": {
      "id": "loader_root_id",
      "component": { "componentType": "Stack" },
      "additional": { "isRootBlock": true }
    }
  }
}
```

**Reading it back — the pointer, and the subtree it names**

```
get_page_outlines { pageIds: ["<this page>"], view: "settings" }
  -> settings.loader === "loader_root_id"

get_page_outlines { pageIds: ["<this page>"], view: "tree" }
  -> the subtree comes back under `unreferenced`, not under `tree`,
     because no block on the page points at it
```

**What a NORMAL page wants instead — a Loader block on the data source it waits for**

```
apply_page_edits {
  steps: [
    { tool: "create_block", args: {
        componentType: "Loader",
        placement: { parentBlockId: "b_body_1" },
        props: [
          { path: "appearance.type", value: "CONTENT" },
          { path: "appearance.styles.height", value: "120px" }
        ]
    } }
  ]
}

then give the two siblings opposite conditions over the same source:
  the Loader's visibility  -> true while {{ e_<dataSourceId>['data'] }} is MISSING
                              AND {{ e_<dataSourceId>['error'] }} is MISSING
  the real content's       -> true once the data says it succeeded,
                              e.g. {{ e_<dataSourceId>['data']['result'] }} EQUAL found
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Three different things are called "loading", and only one of them is this.** A reader
sent here by the word alone almost always wants one of the other two.

| what you want | what to write |
|---|---|
| a skeleton of this whole page, shown while something EMBEDS it and waits | this key — and it is generated, not written |
| something to show while a DATA SOURCE is still fetching | a `Loader` block that is visible while the source has neither `data` nor `error`, beside the real content that shows once the data arrives — see *Beyond the keys* |
| a spinner inside one control while its own action runs | that control's own `appearance.loading` — but ONLY these carry it: Button, IconButton, TextInput, TemplateComponent, each option of a ButtonGroup and each save/toolbar action of a Table. On any other block the key is stored and silently ignored |
| a dropdown or picker whose options have not arrived | nothing — there is no loading key for an option panel on any field type. Gate the field's own `disabled` on the source and say so in its `placeholder`. A list that is merely slow looks identical to one with no records and one that errored: the control opens empty for all three |

They are not layers of one feature. A page-level skeleton says nothing about any data source, a
data source's loading state never reaches this key, and `appearance.loading` is one control's
busy state and nothing wider.

**Nobody is ever told anything.** A key naming a missing block, a page that is not embedded
anywhere, a loading condition with no skeleton to show — all three are silent. There is no warning,
no message and no refusal, so the only evidence is what renders.

**The skeleton is a snapshot, not a mirror.** It is copied from the body as it stood when it was
generated, with the values the page held at that moment baked in rather than left live. Change the
body afterwards and the skeleton keeps showing the old shape until someone regenerates it in the
builder — which is not something a call here can do.

**Pop-up content is deliberately left out.** Modals, dialogs, drawers and bottom sheets are not part
of what a visitor sees on arrival, so they are skipped when the skeleton is built. A skeleton that
seems to be missing a region is usually one of these.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `loader` — Setting `loader` to make a normal page show a spinner while its own data loads. Nothing outside a template-component placement ever reads this key, so on an ordinary page it is inert config. For a page's own slow data, add a `Loader` block that is visible while the data source has neither `data` nor `error`, beside the real content that shows once the data arrives.
- `loader` — Writing an id here that no block on the page carries. It is not ignored and it is not refused: it beats the fall back to the body and blanks the placement for the whole loading window, which reads as a broken component rather than a broken pointer. Read the value that is already there with `get_page_outlines` and leave it as it is.
- `loader` — Clearing the key to "turn the skeleton off" and leaving the blocks behind. The pointer is the only thing keeping that subtree reachable, so the next save deletes every block in it, permanently and without a warning.
- `loader` — Confusing this with the `content.loader` on a TemplateComponent block. That one is a per-placement skeleton whose blocks live on the CONSUMER page, and it wins over this one whenever both exist. Same word, different entity, different owner.
- `Loading states` — Reaching for this because a page feels slow. Nothing outside a template-component placement reads it, so on an ordinary page it is inert config no matter how it is set — the page still shows whatever it would have shown.
- `Loading states` — Treating a loading condition as enough. A placement whose loading condition is true and which has no skeleton anywhere simply keeps rendering its body, so the condition looks broken when what is missing is the skeleton.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**For a normal page's own slow data, the recipe is two siblings and one
rule.** Put a `Loader` block and the real content in the same Stack. The Loader is visible while
the source has neither `data` nor `error`; the content is visible once the data says it
succeeded. A `CONTENT` Loader needs a real `appearance.styles.height` or it draws nothing. There
is no page-level key for this: `loader` is the only loading-state key a page stores, and it is not
this one.

**What a re-run does to the source depends on how it runs.** A source with `runBehaviour:
"manual"` starts every run empty — the page-load run, a `controlDataSource` trigger, a Retry
button: `data` is gone and `isLoading` is true until the new answer arrives, so everything bound
to it goes back to its loading state. A source that runs automatically keeps its last `data` while
it refetches; only `isFetching` goes true. So a first-load skeleton on a manual source also shows
on every re-run, and a "refreshing" spinner belongs on an automatic source's `isFetching`.

**Decide loading from `data` and `error`, never from `isLoading` alone.** The flag only exists
once the source has been queued, so before that it is MISSING — a Loader whose visibility tests it
for `true` is dark in exactly the stretch it exists for, and the real content beside it shows with
nothing in it. How long that stretch lasts is the source's own run settings: one render for a source
with `runQueryOnPageLoad` on, a render plus its block's mount for one with the flag off, and
open-ended for a manual source nobody has triggered or one shut by its own `disabled` condition.
"No data and no error yet" covers that stretch and every re-run with one rule; the condition shapes
are written out in `ai-editing/condition-objects.md`. Give EVERY block bound to the same source the
same rule, so they all swap in the same render instead of one at a time.

**On the phone: load without flicker.** A mobile page is drawn in stages, and each stage is a
chance for the screen to jump. Build for the stages:

- **The header block appears first, the body a moment later.** Until the body arrives the screen
  shows the app theme's workspace colour, so a page whose body is dark flashes light for an instant.
  No page setting changes that colour.
- **Split what is static from what comes from data.** Anything not read from a data source — page
  chrome, fixed buttons, quick-action tiles, static text — renders at once; keep it out of every
  loading condition. On a private page `userContext` is always present, because the app signs the
  person out without it, so a greeting reads `{{ userContext['name'] }}` and never waits. A data
  source needs no parameter carrying who the user is: the automation behind it receives the
  signed-in user itself, and a user value sent from the page could be swapped for someone else's.
  Only the regions fed by data get a skeleton.
- **Design the skeleton light and loose, not as a copy.** One group of `CONTENT` Loaders with
  `contentStyle: "solid"` — a short title bar, two or three rounded card shapes, a larger block —
  that only vaguely echoes the content's shapes. Every shape gets the same light fill one step off
  the surface (for example `#F2F2F2FF` on white) and the same radius; give each a width AND a
  height. Put them in one Stack with the one loading rule on the Stack, not on each shape.
- **Hidden blocks take no space.** A section that appears pushes everything below it down, so the
  skeleton should fill roughly the first screen the content will fill. Small differences further
  down are fine.
- **Give every data-bound image a fixed box.** The phone draws nothing until the picture arrives,
  and an image with only one dimension set starts at a 16:9 guess and resizes when it loads. Set
  both width and height, and give the container a neutral background so the empty box and the
  loaded picture are the same size.
- **Measuring blocks are empty for their first frame.** A `CONTENT` Loader and a circle or gauge
  progress draw nothing until they have measured their box; inside a parent of fixed size that is
  invisible, inside a parent that sizes to its content it is a collapse and then a jump.

**Checking your work.** Read `get_page_outlines` — `settings.loader` for the pointer and the
`unreferenced` list for the subtree. If the pointer names an id that is not in the block map, that
is the case that blanks a placement, and it cannot be fixed from here: the pointer and the blocks
are only ever made together.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `ai-editing/condition-objects.md`
- `blocks/loader.md`
- `blocks/template-component.md`
- `concepts/data-binding.md`
- `concepts/pages/page-settings.md`
- `concepts/template-components.md`
<!-- /gen -->
=== concepts/pages/creating-a-page ===
---
title: 'Creating a page — making a new page, what one call settles, and which of those choices are permanent'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageCreation/ai/validate.ts
instead: concepts/pages/page-templates.md, concepts/pages/page-folders.md, concepts/pages/page-settings.md
---

# Creating a page — making a new page, what one call settles, and which of those choices are permanent

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Creating a page.
- **What it is:** making a new page, what one call settles, and which of those choices are permanent.
- **Shape:** It stores no config of its own. What matters is the sequence of calls, and the order they have to happen in.
- **Not to be confused with:** `concepts/pages/page-templates.md`, `concepts/pages/page-folders.md`, `concepts/pages/page-settings.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
**A page is stored in two places at once, and only one of them is the page.**

The page itself is its own entity — `entityType: 'e_component'` — and everything under
`properties` on it is what the page IS: its `name`, its `componentType`, its `blocks`, its
`layout`, later its `pageVariables` and `dataSources`. There is no flat root anywhere that these
appear at; every one of them hangs off `properties`.

**Where the page LIVES is stored on the app, not on the page.** The app's interface record carries
both halves of the address:

| what | where on the interface record |
|---|---|
| the folder chain an address is built from | `properties.paths` — a flat map of nodes keyed by node id, rooted at one node, each node holding `children` |
| the page's own last segment | `properties.entityDetailsMap[pageId]` = `{ slug, type, isPublic }` |
| a second copy of the slug | `properties.interfacePageIdVsSlugMap` — written only on a record that already keeps one, and read only as a fallback |

Two consequences a reader hits immediately. **A page's slug is not in the path tree** — the tree
holds folders, and a node's `children` list mixes folder ids and page ids together. And **the page
entity holds a `slug` of its own as well**, which the address is NOT resolved from; the record's
`entityDetailsMap` is what the runtime reads.

That split is why `create_pages` writes the page and the app in one call rather than two, and why
there is nothing to place afterwards.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**One call makes a page.** `create_pages` takes `pages`, a list of 1-20 entries, and each entry is
the whole thing:

| argument | required | what it settles |
|---|---|---|
| `name` | yes | what the builder calls the page. App-wide unique — see the adjustment below |
| `path` | one of `path`/`slug` | the WHOLE address, e.g. `/orders/:orderId/details`. Everything before the last segment is a folder; the last segment is the page's slug |
| `slug` | one of `path`/`slug` | the last segment alone, for a page at the top level. Ignored entirely when `path` is given |
| `isPublic` | no, defaults `false` | whether the page is reachable without signing in. Changeable later with `update_pages` |
| `componentType` | no, defaults `PAGE` | exactly one of `PAGE`, `WALKTHROUGH`, `FORM`, `FIELD`. `MODULE` and `TEMPLATE_COMPONENT` are not offered here — both are embedded, never visited, so they have no address: a module is made with `create_modules`, and a template component with `create_template_component`, which makes the template's own app. **Permanent: no call changes a page's kind afterwards** |
| `templateId` | no, blank page | a page template of the app's gallery, from `get_page_template_options`. The page is then the platform's own COPY of that template — its blocks, layout, page variables, functions and its own data sources — instead of an empty one. The id is resolved against the gallery before anything is written, so an id it does not offer refuses the whole call with nothing created |

Nothing else is an argument — no navigation argument and no folder-id argument; folders come from the
`path`, and the rest is below.

**The sequence, and what each step settles.**

1. **Look at the app's addresses first — `get_page_paths`.** It gives every existing page's resolved
   address, the folder tree with its node ids, and `legacyFlatMode`, which tells you whether the app
   has a tree at all yet. Two things you are about to be refused for are visible here: a slug already
   taken at the address you want, and a folder segment already spelled the way you were going to
   spell it.
2. **Call `create_pages`.** Give the whole address in `path`. **Missing folder segments are created
   for you and existing ones are reused**, so placing `/orders/:orderId/details` and then
   `/orders/:orderId/edit` builds one `orders` and one `:orderId` shared by both. You never create
   folders first, read their ids back and pass them in.
3. **Read the answer.** `created` holds the new page entities with their REAL ids, and the warnings
   name each page's resolved address as the tree now serves it — which is not always the address you
   asked for, and that is exactly why it is reported. **The id is minted by the platform, not by
   you**, so it does not exist until the call returns and nothing in the same call can reference it.
4. **Put something in it, in a SECOND call — unless it came from a template.** A page created
   without `templateId` arrives with an empty body, and blocks go in with `apply_page_edits`,
   aimed at the parent block id `root_id`. One created FROM a template already holds the
   template's blocks, its page variables and functions and its own data sources, so read it first
   (`get_page_outlines`) and edit it rather than building over it. The copy carries no link back:
   editing the template afterwards changes nothing here.
5. **Everything else is its own call afterwards** — variables, parameters, a data source, the page's
   settings. None of them can ride on the create.

**What each entry cannot be, and what happens instead.**

| you wrote | what happens |
|---|---|
| a name another page already uses | **adjusted, not refused.** It becomes `Orders 2`, `Orders 3`, … and a warning says so. Only the SLUG is refused on a clash |
| a slug a sibling page already holds | refused, naming the page that has it. A second page at one address is simply never reached |
| two entries in the same batch at one address | refused. The batch is planned in full before the first write, so nothing is created |
| a dynamic last segment, `/orders/:orderId` as the page's own slug | refused. A page is never a param: `:orderId` there is a FOLDER holding a page. Inside the page the value arrives as `pageParams['orderId']`, always as text |
| a segment with a space, `/`, `?` or `#` in it | refused. Use a hyphenated form — the value would store intact and then never match |
| `':'` on its own | refused. Write `':orderId'`; that name is how the page reads the value |
| `componentType: 'MODULE'` or `'TEMPLATE_COMPONENT'` | refused, pointing at `create_modules` |
| a slug equal to a sibling FOLDER's segment | allowed. They are matched in different positions and never compete |
| a static segment beside an existing dynamic one, `/orders/new` next to `/orders/:orderId` | allowed, and **warned**: the static branch always wins, so `new` is taken away from the param forever |
| more than 20 entries, or none | refused |

Two whole-app refusals, before any entry is looked at: an app with no interface record (a page keeps
its address there, so there is nowhere to put it), and a **copilot app**, whose new pages are built
from a chat layout this tooling does not carry — make that one in the builder and edit it here.

**Creating from a template is a different route and this verb is not it.** `create_pages` always
writes the blank page. Copying a saved template — with its blocks and its data sources — is a
builder flow, and `concepts/pages/page-templates.md` owns it.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageCreation/ai/validate.ts -->
— none
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Two arguments are transformed on the way in; the rest are stored as given.

**`path` is split, not stored.** `/orders/:orderId/details` becomes a folder chain
`['orders', ':orderId']` plus the slug `details`, and the two halves land in different places —
the chain as nodes on the app's `properties.paths`, the slug in
`entityDetailsMap[pageId].slug`. Nothing stores the joined string you passed; the address you read
back is reassembled from the tree by the same code the runtime uses. Leading and trailing slashes
are dropped, and a `path` that names no segment at all is refused rather than treated as the root.
The root serves the app's default page, which is no page's address: give a home page a slug such as
`/home` and make it the default with `apply_navigation_edits` `{op:'setDefaultPage', pageId}`
(`concepts/interface-record/app-navigation`). A path never ends in a `:param` either — end a detail
page with a name, as `/cases/:caseId/detail`.

**`slug` is compared case-insensitively and stored as typed.** `Orders` and `orders` collide with
each other, and whichever you wrote is what is kept.

**`name` is trimmed, and then possibly renamed** — `Orders` becomes `Orders 2` if the app already
has an `Orders`. The suffix is ` 2`, with a space.

**`isPublic` is stored on the app, not the page**, as `entityDetailsMap[pageId].isPublic`, and
omitting it stores `false` rather than leaving it absent.

**`componentType` is stored twice on purpose** — as `properties.componentType` on the page and as
`type` in the page's `entityDetailsMap` row. Both are written by the one call; they are never
written separately.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
**The new page arrives already holding three blocks, not none.** Its `layout` names them —
`{ header, body, footer }` — and each is a Stack flagged as a root block:

| region | block id | starts | lays its children out | what it is for |
|---|---|---|---|---|
| header | `header_id` | **hidden**; **visible** on a MOBILE page | in a **row** | page chrome above the body; switch it on later |
| body | `root_id` | **visible** | in a column | the only place blocks go. Every `create_block` aims at this parent |
| footer | `footer_id` | **hidden** | in a **row** | page chrome below the body |

So a brand-new page renders as an empty body, and the header and footer exist but show nothing.
Hidden is not the same as absent, and this is the practical difference: you do not create the
header, you make the existing `header_id` visible and put blocks inside it. All three carry the
single stored placeholder `'__PLACEHOLDER__'` in their child list — that is the empty drop target,
not a gap.

**A MOBILE page is the exception for the header.** Its `header_id` starts visible and holds a
`PageHeader` Stack: a row of three Stacks, `Leading` (a `BackButton` Pressable whose `onPress`
runs `navigateBack`), `Center` (a `PageTitle` Typography holding the fixed text `"Page title"`,
grown to fill the row by `customCSS` `{ "flex": 1, "minWidth": 0 }`) and `Trailing` (empty). Each of
the four Stacks and the `BackButton` end with the `'__PLACEHOLDER__'` drop target, like a new block. Set the title's
`content.value` and edit those blocks rather than building a second header. The header takes the top safe area, so `root_id` is padded
only on the other three sides. A mobile MODULE or template component keeps the hidden, empty header.

The header and footer are stored with `appearance.direction: 'row'` and no wrapping, so two blocks
placed in `header_id` sit side by side. To stack them — an accent strip above a top bar — set
`appearance.direction` to `'column'` on `header_id` (or `footer_id`) in the same edit that
makes it visible.

**The page's chrome is shaped by the app, not by your call.** A mobile app's page keeps clear of the
notch and the home indicator, and its header starts at the platform's own height; a module has no
padding of its own because it sits inside a host that already has some. There is no argument for any
of it.

**The page starts empty of everything else.** No variables, no parameters, no events, no data
sources, no custom code. Every one of those is a later call.

**The app's address tree grows.** Any folder segment in the `path` that did not exist now does, and
existing ones are shared rather than duplicated — so a second page under `/orders/:orderId` reuses
that exact param folder, and renaming it later moves both pages at once.

**The FIRST create on a flat app flips the whole app into tree mode, and nothing says so.** An app
whose pages are all single slugs has no path tree at all, and every URL is matched straight off the
slug list. The moment a tree exists, matching goes through the tree ONLY. Any `create_pages` builds
that tree — a nested `path` obviously, but a top-level `slug` too, so there is no way to add a page
and stay in flat mode. The switch adopts every page the app already has as a child of the root, so
nothing breaks and no address changes. What changes is afterwards: the app's addresses are now a
structure you maintain, and `update_page_paths` is what shapes it. `get_page_paths` tells you which
mode you are in, as `legacyFlatMode` — check it BEFORE the create if you want to know, because
neither the transition nor the fact it happened appears in the warnings.

**What creating a page does NOT do**, each of which people expect it to:

- **No menu entry.** The page is reachable at its address and appears in no navigation. Nothing here
  adds one — that is a human in the app's navigation settings.
- **No per-page permission entry.** The app records exactly three things about the new page —
  `slug`, kind and `isPublic` — and nothing else. Restricting a page to a permission group is a
  separate job.
- **Nothing is published.** The page exists on your working copy of the app. Visitors see it when
  the app is published.
- **Nothing is opened.** There is no "current page" to inherit; the next call names the page by the
  id that came back.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
This is a sequence, not a set of keys. The verbs are in *Working with it*; nothing has to be resolved before you start.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**One page at the top level**

```
{
  "tool": "create_pages",
  "pages": [ { "name": "Orders", "slug": "orders" } ]
}
```

**A page under folders that do not exist yet — the folders are created for you**

```
{
  "tool": "create_pages",
  "pages": [ { "name": "Order details", "path": "/orders/:orderId/details" } ]
}
```

**Several at once — one call, and one bad entry creates none of them**

```
{
  "tool": "create_pages",
  "pages": [
    { "name": "Orders",       "path": "/orders" },
    { "name": "Order detail", "path": "/orders/:orderId/details" },
    { "name": "New order",    "path": "/orders/new", "isPublic": false }
  ]
}
```

**What comes back — the id is minted by the platform, so read it from the answer**

```
{
  "created": [ { "id": "e_page_7Kq2", "entityType": "e_component", "properties": { … } } ],
  "warnings": [
    "'Order details' (e_page_7Kq2) is at /orders/:orderId/details",
    "folder ':orderId' was created at '/orders/:orderId' — nothing reads it yet; a page under it takes the value as pageParams['orderId']"
  ]
}
```

**The body every later block goes into — a first block, in the call after the create**

```
{
  "tool": "apply_page_edits",
  "pageId": "e_page_7Kq2",
  "steps": [
    {
      "tool": "create_block",
      "args": {
        "componentType": "Typography",
        "placement": { "parentBlockId": "root_id" }
      }
    }
  ]
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**The page's kind is permanent.** `componentType` is written once and nothing changes it —
not `update_pages`, not `update_page_paths`, and no control in the builder either. A module you
wish were a page has to be built again as a page. It defaults to `PAGE`, which is almost always
what you want; the other four you can pass (`TEMPLATE_COMPONENT`, `WALKTHROUGH`, `FORM`, `FIELD`)
each have their own screen in the builder, and all this call gives any of them is the same blank
header/body/footer page wearing that label.

**Of the four things this call settles, `update_pages` can revisit three** — it takes
`{ name, slug, path, isPublic }` on 1-20 pages at a time, and the kind is the one it cannot touch.
(Other page settings — the browser-tab title, custom code, permissions — are their own subject; see
`concepts/pages/page-settings.md`.) Moving a page with `path` or `slug`
changes a live URL and anything linking to the old one stops resolving; that is warned about, not
refused. A folder left empty by the move is named and **left in place**, because moving out is not
consent to delete it.

One thing to know if you move a page later: the address the app serves comes from the app record,
and the page's own stored copy of its slug is not resynced by that call, so read a page's real
address from `get_page_paths` rather than from its settings. `concepts/pages/routing-and-urls.md`
covers that.

**A slug clash is refused and a name clash is not.** They look like the same kind of mistake and
behave oppositely — the slug is an address and two pages at one address means one is never reached,
while a name is a label, so a repeat is silently renamed with a warning. Read the warnings: the page
you get back may not be called what you asked for.

**A page created at `login` is not a login page.** The builder's six auth and system templates pin
their own name, slug and internal identity so the platform can find them. Creating a page here at
one of those addresses writes an ordinary page wearing the address, which is not the same thing.
Make a sign-in page with `create_auth_pages` instead: it copies the platform's template under the
identity the sign-in service looks for, at the fixed address.

**Deleting is reversible.** `delete_pages` exists, and `restore_interface_version` puts one
page back with the SAME id, so links and references into it work again; the app's version history
also rolls the WHOLE app back, which overwrites any edit made since. And the folders a create
brought into being are left behind when the page goes; removing an empty folder is a deliberate
`update_page_paths` call.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `Creating a page` — Assuming the new page is blank. It already holds three root blocks — `header_id`, `root_id`, `footer_id` — and blocks go INSIDE `root_id`. Creating your own root Stack leaves a second body nothing renders.
- `Creating a page` — Trying to build a header by creating one. The header block already exists and is stored hidden; make `header_id` visible and add blocks inside it instead. On a MOBILE page it is already visible and holds a `PageHeader` Stack: edit that.
- `Creating a page` — Referencing the new page id inside the same call. The platform mints it during the write, so it does not exist until the call returns — create first, read the id out of `created`, then use it.
- `Creating a page` — Passing `slug` alongside `path`. `slug` is ignored whenever `path` is given, so a page you expected at `/orders/summary` silently lands at whatever `path` said.
- `Creating a page` — Writing the address as the page's own dynamic segment — `path: "/orders/:orderId"` for a detail page. That creates a FOLDER `:orderId` with your page inside it, which is what you wanted; asking for a page whose own slug is `:orderId` is refused outright.
- `Creating a page` — Picking a `componentType` other than `PAGE` to "make a form" or "make a walkthrough". All you get is the same blank page wearing that label, and the label is the one thing no later call can change.
- `Creating a page` — Expecting a page created at slug `login` to be the app's sign-in page. The six auth and system pages are pinned by the builder's own templates; a page made here just happens to sit at that address. Make login, signup, mfa-verification, forgot-password and update-password with `create_auth_pages`.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**A batch is one plan and many writes.** Every entry is validated before the first byte is
written, so a bad fifth entry creates nothing. The writes themselves happen one at a time and in
order, because the platform mints each page's id and substitutes it across the app record — so page
two is placed on the record page one came back with. What that means for you: if a batch fails
part-way you can be left with pages the app record does not point at. Those are invisible and
harmless, and `get_page_paths` will not list them; re-running the create for the missing addresses
is the fix, not a cleanup call.

**Placing several related pages in one call is worth it** for exactly the folder-sharing reason:
`/orders`, `/orders/new` and `/orders/:orderId/details` in one batch build the tree once, and the
static-beats-dynamic warning arrives while you can still act on it.

**A module is created differently, not just refused differently.** `create_modules` takes no address
at all — it takes a CONTRACT, the `inputs`, `outputs`, `events` and `inboundEvents` an embedding
Module block keys against. Declaring nothing is legal and leaves nothing to bind to, so declare it
at creation rather than discovering later that the block has no keys.

**Copying an existing page is a builder gesture**, not a verb here: the page's own ⋮ menu has
**Clone**. To reuse a page in a different app, it has to become a template first — see
`concepts/pages/page-templates.md`.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `concepts/pages/block-hierarchy.md`
- `concepts/pages/page-folders.md`
- `concepts/pages/page-layout.md`
- `concepts/pages/page-lifecycle.md`
- `concepts/pages/page-parameters.md`
- `concepts/pages/page-settings.md`
- `concepts/pages/page-templates.md`
- `concepts/pages/routing-and-urls.md`
<!-- /gen -->
=== concepts/interface-record/app-navigation ===
---
title: "App navigation — the menu, the home page, and the routing maps that must agree"
type: reference
surface: concept
---

# App navigation on the interface record

> **On a MOBILE app, read `concepts/interface-record/mobile-navigation` first.** The phone reads
> only `appearance.SM`, has one navigator (bottom tabs, drawer or none), and ignores most of what
> this sheet says about menus and appearance. The item grammar below still applies.

`properties.navigation` is the app's menu plus the page it opens on. It lives
only on the interface record — no page carries any of it.

```json
"navigation": {
  "primary": [],
  "secondary": [],
  "defaultPageId": "e_6a566c9caa47c9644b0d47a7",
  "appearance": { "SM": {...}, "MD": {...}, "LG": {...}, "XL": {...} }
}
```

| Key | Shape | Notes |
|---|---|---|
| `primary` | `NavItem[]`, REQUIRED | the main menu |
| `secondary` | `NavItem[]?` | the secondary strip (this is where a user menu lives) |
| `defaultPageId` | value-or-condition over a page id | the app's home page for signed-in visitors |
| `defaultPublicPageId` | value-or-condition over a page id | the home page for public visitors |
| `pageTransition` | `SLIDE_HORIZONTAL` · `FADE` | web only, one value for the whole app; written by `set_navigation_style` |
| `appearance` | per-breakpoint map, `XL` `LG` `MD` `SM` | a DERIVED shadow, see below |
| `basePath` | string | never write it here; the live one is `properties.basePath` |

`defaultPageId` and `defaultPublicPageId` are the ONLY home-page setting
anywhere. Either holds a plain page id, or a RULE object that picks the home
page per visitor:

```json
{
  "conditionalValueFilters": [
    { "propertyValue": "<page id for admins>",
      "conditions": { "type": "filter", "payload": { … } } }
  ],
  "defaultValue": "<page id for everyone else>"
}
```

Read it first-true-wins: the branches are evaluated in order and the first
whose condition holds gives the page; `defaultValue` is the otherwise page, and
it is REQUIRED — a visitor no branch matches opens no page at all without it, so
`apply_navigation_edits` refuses a rule that leaves it out. Each branch is
`{propertyValue: <page id>, conditions: <condition object>}`, and a branch of
any other shape resolves to nothing, so it is refused too. A branch's
`conditions` is the same condition object as everywhere else
(`ai-editing/condition-objects`), evaluated against the visitor's context, so a
rule keyed on `{{ userContext… }}` is how an app lands admins on one page and
everyone else on another. Every page id the rule names — each branch's
`propertyValue` and the `defaultValue` — must be a page of this app, and the
builder only offers pages with a static address as a default page.

`primary` is required and is read unguarded by the sync helpers. A record
that has never had navigation configured can carry `navigation` with no
`primary` array, and the path sync throws on it rather than returning an
empty result.
Check the shape before writing.

## The nav item grammar

Every item is a discriminated union on `type`, and every variant shares
`{id, name, permissions?, breakpointVisibility?, showNestedDetails?}`.

| `type` | Its own fields | Notes |
|---|---|---|
| `PAGE` | `pageId`, `slug`, `path?`, `pageParams?`, `pageInputs?`, `icon`, `activeIcon?` | `slug` and `path` are DERIVED from the linked page; `path` is left out when it equals the slug (a page at the root) |
| `URL` | `url`, `openInNewTab?`, `icon`, `activeIcon?` | external or absolute link |
| `MODULE` | `moduleId`, `slug`, `pageInputs?`, `icon`, `activeIcon?` | also writes `entityDetailsMap`, see below |
| `GROUP` | `items: NavItem[]`, `icon`, `activeIcon?` | nests, recursively |
| `USER_MENU` | `profilePage?`, `menuItems?` | `menuItems` may be URL, PAGE, BUTTON, LANGUAGE_SWITCHER or COLOR_SCHEME_SWITCHER items |
| `ACTION` | `action?: 'showNotifications' \| 'showHelp'`, `icon`, `activeIcon?` | a built-in behavior, not a link |
| `BUTTON` | `interactions?: {events?}`, `icon` | runs actions on click |
| `COLOR_SCHEME_SWITCHER` | — | light/dark toggle |
| `LANGUAGE_SWITCHER` | — | needs `locale.supportedLocales` to be non-empty to do anything |

The fields the edit form actually keeps per type are narrower than the union
in one place worth knowing: a `BUTTON` item keeps no `activeIcon`, and a
`USER_MENU` item keeps no `icon` or `permissions`.

Required fields, per the edit form's own schema: every item needs `type`,
`name` and `icon`; a `PAGE` item also needs `pageId`; a `URL` item needs
`url`; a `MODULE` item needs `moduleId` AND `slug`; a group needs `name` and
`icon`.

## Working with it through the tools

Read with `get_navigation`. It returns `primary`, `secondary`, `defaultPageId`
and `defaultPublicPageId` as stored, and one `destinations[<pageId|moduleId>]`
entry per PAGE or MODULE item: the destination's address (`path`, e.g.
`/orders/:orderId/details`), its `:` segment names (`params`), and the
`inputs` it declares. Those two lists are the ONLY legal keys for
`pageParams` and `pageInputs` on that item. It also returns `navigationBar`
per breakpoint and `modules`, this app's MODULE pages. The rest of
`appearance` is not returned.

Write with `apply_navigation_edits`, a batch of ops in order: `addItem`,
`updateItem`, `removeItem`, `moveItem`, `setDefaultPage`,
`setDefaultPublicPage`. `setDefaultPage`'s `pageId` and
`setDefaultPublicPage`'s take a plain page id OR the rule object above — so
`{op:'setDefaultPage', pageId:{conditionalValueFilters:[…], defaultValue:'…'}}`
is how the home page depends on a condition. `setDefaultPublicPage` also takes
`pageId: null` to clear it. Nothing is written if any op is refused.

What the tool does for you:

- gives every new item its id, nested items included: a `nav_` id, or the
  builder's fixed id for the one-of-a-kind items (see Reserved item ids);
  re-derives `slug` and `path` of EVERY PAGE item in the
  menu from where its page lives now (values you send for either are
  ignored), and re-derives `appearance` once over the finished tree. `path` is
  left out when it equals the slug, as the builder stores a page at the root;
  the link opens `path`, else `slug`;
- refuses an `icon` or `activeIcon` that is neither a name in the icon
  registry nor a picture address (`/…`, `https://…`, `data:…`): the menu would
  draw nothing for it. The refusal lists the icon names that contain what you
  sent; resolve names with `get_icon_options`;
- refuses a `pageId` outside this app, or a page the host cannot read — a
  default page's rule included, where EVERY page id it names is checked. So a
  menu entry comes AFTER its page: create the page with `create_pages` first,
  then add the item that opens it;
- checks `pageInputs` against the destination's `inputs`: an undeclared name
  or a literal of the wrong type is refused; a required input you leave out
  is a warning, because the page may default it;
- checks `pageParams` against the destination's `params`: every `:` segment
  needs one non-empty literal `{key, value}` row, and an unknown or repeated
  key is refused. A PAGE whose address has segments cannot be added without
  them — an unresolved segment renders the item as an invalid link;
- refuses `pageParams` on a MODULE item. Module navigation reads only `slug`
  and `pageInputs`.

Both values are substituted LITERALLY at render time — `pageParams` into the
address, `pageInputs` into the query string. The builder's picker offers a
`{{ }}` binding for them, but navigation never evaluates one: the binding text
itself becomes the value. The tool refuses a binding in either.

In an `updateItem` patch, `pageInputs: null` and `pageParams: null` clear the
value. Re-pointing an item at another page checks its old `pageParams`
against the NEW address, so clear them in the same patch.

Example — a nav item into an order page whose address is
`/orders/:orderId/details` and which declares a `tab` input:

```json
{ "op": "addItem", "item": {
  "type": "PAGE", "name": "Latest order", "icon": "SvgPackage",
  "pageId": "e_6a5…", "pageParams": [{ "key": "orderId", "value": "42" }],
  "pageInputs": { "tab": "summary" } } }
```

What `pageInputs` and `pageParams` mean on the receiving page is in
`concepts/data-binding/page-inputs` and `concepts/pages/page-parameters`.

## Reserved item ids

Three ids are magic and are matched by STRING, independent of `type`. Never
invent a second item with one of these ids, and never rename an existing
one's id. `apply_navigation_edits` gives them for you: a `USER_MENU` is always
`userMenu` and the `showNotifications` ACTION is always `notifications`, and
a `LANGUAGE_SWITCHER` or `COLOR_SCHEME_SWITCHER` takes its type name as its
id, as the builder's add menu does. Send no id for these.

| id | Meaning |
|---|---|
| `userMenu` | the user menu is found by this id, and is force-sorted last |
| `notifications` | force-sorted second-to-last, just before `userMenu` |
| `BRAND_NAVIGATION` | the brand/logo item at the head of `primary`; its name and logo are read off the record, not off the item |

## New items are scaffolded, not hand-written

A new nav item id is `nav_` plus a 5-character generated suffix.

A new PAGE item is seeded as
`{type:'PAGE', id, name:'<the panel's item label> N+1', icon/activeIcon: a
random matched icon pair, pageId: the app's default page, slug: that page's
slug, url:''}`, and a new group as
`{type:'GROUP', id, name:'Nav Group N+1', icon/activeIcon, items:[]}`, where N
counts the existing non-group items or groups respectively.

That seeding, the id generation and the icon pairing are the builder panel's.
Through `apply_navigation_edits` the agent supplies `type`, `name`, `icon`
and the target (`pageId`, `moduleId` plus `slug`, or `url`); the id, a PAGE
item's `slug` and `path`, and the `appearance` entry are the tool's.

## `appearance` is a derived shadow — except its `navigationBar`

`primary` and `secondary` are canonical. `appearance` mirrors them per
breakpoint (`XL`, `LG`, `MD`, `SM`)
so each size can hide,
reorder and restyle the same items. A real record's per-breakpoint entry
carries `{primary, secondary, navigationItem, navigationBar, styles}`.

`navigationBar` is the one part that is NOT a mirror. It holds where the bar
sits (`position`), its Position Type (`type`: `fixed`, or `floating` with the
`floatingOffset` it draws at) and what draws it (`navigatorType`,
`navigatorModuleId`) — settings in their own right, derived from nothing,
written by `set_navigation_style` and read back by `get_navigation`. A
`floating` bar is legal wherever the bar sits: the panel offers it at `top` on
XL and at every position on MD and LG, and the container draws it there. The
tool writes the same inset, border and padding the builder adds on that
change. The rest of the entry is rebuilt on every content save, so nothing
read there is a fact to act on.

The page transition is not per breakpoint: `pageTransition` sits at the top of
`navigation`, one value for the whole app, and `set_navigation_style` writes it
the same way. Neither it nor `type` exists on a mobile app, whose bar is drawn
by the drawer or the bottom tabs.

The builder re-derives `appearance` through `syncNavigationAppearance` after
EVERY navigation-content change: it drops appearance entries whose ids no
longer exist, appends entries for new items, keeps a user's manual reorder
where one was recorded, force-sorts `notifications` and `userMenu` last, and
drops `appearance.userMenu` entirely when the USER_MENU item is removed from
`secondary`.

Editing `primary` or `secondary` WITHOUT that re-derivation leaves dangling
ids and missing entries in `appearance`, and the new item is then invisible
at every breakpoint. This is tool-side: whatever writes nav items must run
the same sync.

## A module can draw the bar instead of the platform

`set_navigation_style` picks, per breakpoint, whether the platform's own bar
draws the navigation (`standard`) or a MODULE of the app does (`custom`). The
module replaces the CHROME, not the menu: items still live in `primary` and
`secondary`, and the module reads them through
`interfaceRecord['navigation']`.

Two shapes, because the runtime checks two different things:

| Where | What makes it custom |
|---|---|
| web `XL` `LG` `MD` | `navigatorType: 'Custom'` |
| `SM`, and a mobile app anywhere | `navigatorModuleId` being set, whatever the type says |

So going back to `standard` has to DELETE `navigatorModuleId`: writing
`navigatorType: 'Standard'` over it leaves the phone still custom. And a
mobile app is never given `navigatorType: 'Custom'` — that would wipe the
Drawer or Bottom-tabs choice the attached module was built for.

`custom` with no module is refused. On web it switches the platform's bar off
and leaves nothing drawing it: a blank strip, no error. For the same reason
`get_navigation` warns when an attached module no longer exists.

A `createModule` seeds a working bar for the position the breakpoint already
uses — a side rail, a top bar and a bottom bar are three different designs —
and attaches it in the same write, so a module is never created-but-attached-
to-nothing. Asking for one across breakpoints whose bars sit in different
places is refused: one seed cannot be two designs.

## Menu links follow their page

When a page's slug or folder changes, `syncNavigationPagePaths` rewrites
`slug` and `path` on every PAGE item in `primary` and `secondary`, inside
`GROUP.items` and inside a `USER_MENU` item's `menuItems`. Page creates,
`update_pages`, `update_page_paths` and every `apply_navigation_edits` save
run it.

A PAGE item can still hold an old address if something wrote the page's
address without it. `get_navigation` names such an item in `warnings`; any
`apply_navigation_edits` save repairs it.

## MODULE items write a second place

Saving a nav item of `type: 'MODULE'` writes the module's slug in TWO places
in the same operation: the item's own `slug`, and
`entityDetailsMap[moduleId] = {slug, type: 'MODULE'}`. If the item's
`moduleId` changed, the OLD module's entry is deleted first.

The slug rule: switching an existing item's type TO `MODULE` seeds
`slug = <the nav item's own id>`; otherwise `slug = <the form's slug> ||
<the nav item's id>`.

Deleting a MODULE item has to clean its `entityDetailsMap` entry up too. The
builder does that automatically on every navigation-content edit: it keeps
every PAGE entry unconditionally and drops any MODULE entry whose module is
no longer referenced anywhere in `primary` or `secondary` (recursing into
groups).

## One nav item reaches outside `navigation` entirely

An `ACTION` item with `action: 'showNotifications'` also writes
`properties.notifications.tags` on the record in the same save.
Editing that item is a two-key change, not a menu-only change.

A PUBLIC app drops that item at render time, next to `userMenu`:
notifications are a per-user inbox, so an anonymous visitor has none to
open. The same holds for one nested inside a group, at any depth; a group
left with no items is dropped with it. Writing it for a public app is not
an error — the entry and its tags stay saved — but nothing of it shows
until the app is private again.

## The routing maps and the drift guard

Four maps on the record index the app's pages. `entityDetailsMap` is the
canonical one:

```json
"entityDetailsMap": {
  "e_6a566c9caa47c9644b0d47a7": { "slug": "homepage", "isPublic": false, "type": "PAGE" }
},
"interfacePageIdVsSlugMap": { "e_6a566c9caa47c9644b0d47a7": "homepage" },
"publicPageIds": [],
"paths": { "f_root": { "id": "f_root", "segment": "", "children": [...], "path": "/" } }
```

`interfacePageIdVsSlugMap` and `publicPageIds` are mirrors of
`entityDetailsMap`, and are still written on every page-settings
save. Read
`entityDetailsMap`; do not read that pair.

But the SAVE-TIME GUARD still reads `interfacePageIdVsSlugMap`. Before the record is
persisted, the builder compares every live page's slug against
`interfacePageIdVsSlugMap` and treats a missing entry, an empty entry or a
stale entry as drift.

On drift it does NOT immediately block. It first REPAIRS: it rebuilds
`interfacePageIdVsSlugMap` from the live page list and rebuilds the PAGE
entries of `entityDetailsMap`, preserving every non-PAGE entry.
Only if drift SURVIVES the repair — which happens exactly when some page has
a genuinely empty slug — does it show an error and abandon the save.

Two consequences:

1. The repair lives in the builder's own save path. A write that reaches the
   record by another route does not get it for free. Whatever writes a page
   slug or `entityDetailsMap` has to write the maps together in one
   operation, or run the same repair.
2. An empty page slug is the one thing that hard-blocks. Everything else
   self-heals on the next builder save.

The page half of this — which settings land on the page and which on the
record, and the whole-form-overwrite trap — is in `ai-editing/page-settings`.

## Common mistakes

- **Adding an item to `primary` and stopping there.** `appearance` must be
  re-derived or the item shows up nowhere.
- **Hand-writing a nav item id.** Ids are generated with the `nav_` prefix.
- **Hand-setting `slug` or `path` on a PAGE item.** Both come from the page;
  the write tool stamps them and ignores what you send.
- **Reading a PAGE item with no `path` as broken.** A page at the root is
  stored with only its slug. A stale address is the one `get_navigation`
  names in `warnings`.
- **Guessing a `pageInputs` key or a `pageParams` key.** Read them off
  `get_navigation.destinations`; a name the destination does not declare is
  refused, and a `{{ }}` in either value is stored as text, never evaluated.
- **Reusing `userMenu`, `notifications` or `BRAND_NAVIGATION` as an id.**
- **Adding a MODULE item without its `entityDetailsMap` entry**, or removing
  one without cleaning it up.
- **Reading `interfacePageIdVsSlugMap` or `publicPageIds` as the truth.**
  They are mirrors; `entityDetailsMap` is canonical. The save-time
  drift check is the one thing that still reads that map.
- **Looking for the home page on a page.** It is `navigation.defaultPageId`.
- **Building a `LANGUAGE_SWITCHER` item on an app with one locale.** It
  renders nothing useful — see `concepts/interface-record/app-settings`.

## See also

- `concepts/interface-record/mobile-navigation` — tabs, drawer, the navigator module on a MOBILE app

- `concepts/interface-record/app-settings` — the record overview, the
  ownership split, and the locale set a language switcher depends on.
- `concepts/interface-record/identity-and-type` — `entityDetailsMap[].type`
  and its three lookalike enums.
- `ai-editing/page-settings` — the page half of every routing write.
- `concepts/data-binding/page-inputs` — what a `pageInputs` value becomes on
  the destination page.
- `concepts/pages/page-parameters` — `:segment` values versus query inputs.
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

