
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
