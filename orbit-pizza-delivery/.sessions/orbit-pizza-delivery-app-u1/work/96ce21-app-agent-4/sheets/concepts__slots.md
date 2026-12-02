
---
title: "Slots — the named regions of a block, each holding exactly one child block"
type: reference
surface: concept
---

# Slots — the named regions of a block, each holding exactly one child block

A **slot** is a named region of a block that holds exactly one child block. A
Card's `header`, a Form's `footer`, a Table's `emptyState` are slots. The name
is the key; the value is a pointer to a block living in the same page's `blocks`
map.

This sheet has three parts:

- **Part A** — the slots ordinary blocks carry. Their names come from the block
  registry and the block's own current config.
- **Part B** — declaring a slot on a template component with the `SlotOutlet`
  block, where the author of a component opens an area for a consumer to fill.
- **Part C** — filling those author-declared slots on a placement.

Slots that a CONFIG VALUE calls into existence rather than the schema declaring
them are covered in `concepts/add-on-slots.md`; the storage and the fill grammar
below are the same for those.

---

## Part A — a block's own slots

### The slot menu belongs to the block instance, not to the block type

A block's content uiSchema carries its slot menu at `slots['ua:options'].slots`
as a `SlotConfig[]`, and the builder's slot panel reads it straight off the
registry for the block in hand.
The registry answers against that block's CURRENT config, so two blocks of the
same type can offer different menus, and one block's menu changes as its config
changes.

Menus read off the real web registry:

| Block | Slots it declares |
|---|---|
| Card | `header`, `body`, `footer` |
| Form | `header`, `footer` |
| Repeatable | `header` |
| Table | `emptyState`, `detailPanel` |
| Button with `content.contentMode: 'custom'` | `content` |
| Button, Typography in their default configs | none |

A Form additionally declares a slot pair per field that supports one; those are
per-target slots, described below.

### Reading the menu

`get_slot_options` takes a `pageId` and up to 10 `blockIds` and asks the
registry the same question the builder's slot panel asks. Each entry carries:

| Field | What it is |
|---|---|
| `insertPos` | The token to pass as `placement.insertPos` to fill this slot. |
| `label` | The human label the slot shows in the builder. |
| `mints` | The block type the slot creates when `componentType` is omitted. |
| `filled` | Whether the slot already holds a real block. |
| `filledBy` | The block id occupying it, when filled. |
| `storedAs` | The key the slot is actually stored under, when that differs from `insertPos`. |
| `targetId` | The sub-entity that owns the slot, for per-target slots. |

### Stored shape

```
block.component.slots["<key>"] = { "blockId": "<a block on this page>", "wrappedInLayout": true }
```

`targetId` rides along on the entry for a per-target slot.
The map is block-level, a sibling of `component.content` and
`component.appearance`, never nested under `content`. A block that has never
had a slot filled carries no `slots` key at all; the map is created on the first
fill.

### Filling a slot

`create_block` with `placement.insertPos` set to the slot's `insertPos`.

- **Omit `componentType`** and the slot mints the block it declares, carrying
  that slot's own layout seed and scaffold. This is what the builder's own
  "add slot" button does.
- **Name a `componentType`** and exactly that block goes in instead, with the
  registry defaults for its type.

One slot holds one block. To put several things in a slot, fill it with a Stack
and build inside that.

### Per-target slots

A slot belonging to a sub-entity — a form field, a table column — is stored
under a MINTED key: the slot's `idPrefix` plus a fresh random suffix, with the
entry's `targetId` naming the owner.
That is why several fields can each own a `footer` slot on the same Form without
colliding: `footer` is the slot's id, `field_footer_<suffix>` is its key.

A second key shape for the same slot is also readable —
`<targetKey>_field_<kind>`, built by `getLegacyTargetedSlotKey` in the same file
— and a lookup accepts the declared id, the minted key, or that one.

### Slots a field layout declares

A field of type `SLOT` declares a slot on its Form, keyed by that field's own
KEY. The declaration is the field's layout entry carrying
`'ui:field': 'BlockRendererField'`, and that renderer reads the block held at
`slots[<the field's key>]`.

So adding a `SLOT` field to a Form adds a slot to that Form, and the field's key
is a valid `create_block` `placement.insertPos` on the Form.
A Form keeps its field layout
at `content.schema.layout`; a block that lays fields out directly keeps it at
`content.layout`, and the same rule applies to both.

### Deleting a slot's block

Deleting the block that sits in a slot removes the slot ENTRY as well, so the
slot returns to the block's addable menu. The builder empties the pointer, then
`_omit`s the key.

Index sockets and item sockets behave differently: their entry stays and the
pointer resets to `__PLACEHOLDER__`.

Moving a block OUT of a slot is a detach, not a delete: the entry stays and the
slot keeps its place in the panel.

### A block with no slots

A block whose registry entry declares no slots, and which holds children in no
other shape (`content.blockIds`, `content.blockId`, `content.items`), cannot
take one. `get_slot_options` returns an empty `slots` list for it.

**A TemplateComponent is read differently.** It declares its slots nowhere in
the registry — the properties panel derives them from the source page while it
renders — so `get_slot_options` reads that page too and lists one slot per
`SlotOutlet` on it. When the page cannot be read, the entry carries
`slotsUnknown` with the reason and an empty `slots` list; that list then means
"not read", never "no slots".

---

## Part B — declaring a slot on a template component (the `SlotOutlet` block)

Part A's slots are named by the platform. A template component's author opens
their own areas by dropping `SlotOutlet` blocks where consumer content should
appear. Those names are minted per block, so they differ for every component,
and they cross an entity boundary: the name is declared on the SOURCE page and
used as a key on the CONSUMER page. See `concepts/template-components.md` for
the rest of that feature.

`componentType` is the string `'SlotOutlet'`. In the block picker it is named
**Slot** and sits in the **Layout** category. It is a composite block, and the
picker hides it whenever an ancestor is already a SlotOutlet — slots cannot be
nested directly inside slots.

`content` keys:

| Key | Type | Meaning |
|---|---|---|
| `slotName` | string, required | The slot KEY. This is the string a consumer must use verbatim. Pattern-guarded to `^[a-zA-Z0-9_-]+$` because the name is packed into a separator-joined lookup key at runtime. |
| `slotLabel` | string, required | The human label a consumer sees for this area. |
| `slotDescription` | string | Optional hint about what belongs here. |
| `blockIds` | `string[]`, required | The author's default children, living in the SOURCE page's blocks map. Authoring-canvas only — see the render rule below. |
| `contextSchema` | `SchemaAndLayout` | Declares the data this slot publishes to whatever a consumer places in it. |
| `contextValue` | unknown | The author's values matching `contextSchema`. Leaf values are binding expressions, evaluated against the component's own compute context. |

A SlotOutlet has **no appearance and no block-level visibility condition**,
deliberately, since the slot itself is always present and styling belongs to the
block placed in it.

### `slotName` is minted, not chosen

When a Slot block is created, the builder stamps
`content.slotName = 'slot_' + <the block's own id>` and
`content.slotLabel = <the block's display name>`.
A fresh Slot's initial form
data has all three name fields empty and one placeholder child.
The type file's comment naming
the seed `slot1`, `slot2`, … predates that code; the minted value is
`slot_<blockId>`.

Two consequences. Slot names are **not guessable** — they must be read off the
source component. And a slot name is **permanent**: consumers key their filled
content by it, so changing it after placements exist orphans their content.
`slotLabel` and `slotDescription` are safe to rename any time.

### Reading a component's slots

A component's slots are derived by walking its page's block tree depth-first
from `layout.body`, collecting every `SlotOutlet` and reading its `slotName`,
`slotLabel`, `slotDescription`, its default-child count, and its `contextSchema`.
The
walk descends through every child shape — Stack `blockIds`, Repeatable
`blockId`, Card-style `slots`, Tabs `items` — so a SlotOutlet nested inside any
composite is still found.

That derived list is the authoritative set of legal keys for a placement's
`component.slots` map.

`get_template_component_options` does that walk for you. Its `slots` — each with
`slotName`, `label`, `description`, `hasContextSchema` and `defaultBlockCount` —
is the list. Once a placement points at the template, `get_slot_options`
lists the same slots for it.

---

## Part C — filling an author-declared slot on a placement

A consumer fills a slot on the TemplateComponent block's block-level `slots`
map, in the same stored shape as Part A. `create_block` with
`placement: { parentBlockId: <the placement>, insertPos: <slotName> }` and no
`componentType` does it the way the builder does: it creates a Stack stamped
`additional.isSlotRoot` and `additional.slotName`, holding copies of the blocks
the author put in that `SlotOutlet` (an empty Stack when there are none), and a
slot name the template does not declare is refused with the list it does:

```
block.component.slots["<slotName>"] = { blockId: "<a block on the consumer page>", wrappedInLayout: true }
```

The filled block lives in the **consumer** page's `blocks` map and keeps the
consumer page's bindings.

### The slot-name foreign key

The key in `component.slots` must equal, character for character, a
`content.slotName` on a `SlotOutlet` block inside the source component's page.
At render time the block builds a bridge keyed by exactly those strings
 and each
SlotOutlet looks itself up by its own `slotName`.

A key with no matching `slotName` is legal JSON. The SlotOutlet takes the "no
entry" branch and renders `null`; the consumer's block sits in the consumer
page's blocks map, unreferenced and invisible, and nothing warns.
Read the source component's real slot names,
then write the map.

### An unfilled slot renders nothing

The render rule is bridge-keyed and has exactly three branches:

1. The bridge has an entry for this `slotName` → render the consumer's block
   subtree.
2. Inside a template component with no entry → render **nothing**. No
   placeholder, no reserved space.
3. Outside any template component, in builder mode → render the authoring
   canvas (this is what the author sees while designing).

The author's `content.blockIds` default children are rendered only on branch 3.
They are not cloned into a placement and not shown when a slot is left empty;
the consumer-facing count is labelled in-source as a panel hint, not the content.
Design a
component's layout so it still reads well with every slot empty.

A Slot block placed on an ordinary page, outside any template component, also
renders nothing in the running app — branch 2 covers every non-builder mode.

### Slot context — what the component hands to the content you place

When a slot declares a `contextSchema`, the TemplateComponent block publishes
that slot's values as block state, and blocks placed in the slot read them with:

```
{{ <templateComponentBlockId>.slots.<slotName>.context.<field> }}
```

The namespace exists only for slots whose `contextSchema` is a NON-EMPTY schema.
The gate is `isEmptyJsonSchema`, not mere presence, so a slot carrying an empty
`{}` schema publishes nothing, exactly like a slot with no `contextSchema` at
all, and the binding resolves to `undefined` in both cases.

When a template component instance sits inside a repeating block, the content
placed in its slots renders once per item, each copy scoped to its own item.

### Nesting depth

Slots can carry content that contains further template components. The depth cap
is **16** and only TemplateComponent increments it.
Past
the cap the deepest instance renders an error placeholder. This is also what
stops a component that contains itself.

## Common mistakes

- **Writing the slot map under `content`.** The block's inspector shows a Slots
  panel inside Content, but the stored key is block-level `component.slots`; the
  content transformer strips `slots` before writing content.
- **Reading a slot menu off the block TYPE.** The menu is per block instance;
  `get_slot_options` is the reading, a TemplateComponent included — its slots
  are read off the template page.
- **Inventing a readable slot name** like `footer` or `body` for an
  author-declared slot. Those names are minted as `slot_<blockId>`.
- **Putting several blocks in one slot.** A slot pointer holds exactly one
  `blockId`; wrap them in a Stack.
- **Nesting a Slot directly inside another Slot.** The builder hides the option,
  and the shape is ambiguous by construction.
- **Binding to a slot's context when the slot declares no `contextSchema`.** The
  namespace is not published and the binding resolves to `undefined`.

## See also

- `concepts/add-on-slots.md` — slots a config value calls into existence, and
  the tooltip add-on that uses them.
- `concepts/template-components.md` — the source page and the instance block
  Parts B and C hang off.
- `ai-editing/creating-blocks.md` — the full placement grammar and the
  scaffolds composite types are born with.
- `concepts/component-overrides.md` — the other per-placement customization
  channel.

