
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
