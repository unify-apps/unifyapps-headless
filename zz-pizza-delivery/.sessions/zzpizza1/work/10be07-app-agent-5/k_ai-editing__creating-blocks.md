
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
