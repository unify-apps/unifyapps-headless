
---
title: 'SLOT field — the hole you put any block into, in a field position'
type: reference
surface: field
generatedFrom: packages/blocks/src/common/ai/formFields/types/slot.ts
partOf: Form
requires: blocks/form/fields/common.md
---

# SLOT field

Stored by: `Form`.

Where this page and a host's own sheet disagree, **the host sheet wins** — it
was verified against that host's reader.

## How it is stored

<!-- gen:authored-shape source=knowledge.prose.ts -->
One entry of a Form block's `fields` list, with `type` set to `SLOT` — and it is not
a field. It is a HOLE in the form's running order, at a field's position, where a block is drawn
instead of an input. Use it for the things a form needs that are not questions: a heading between
two sections, an explanation, an image, a button, a summary of what the user has picked so far.

It has no knobs of its own. The whole entry is wrapper keys:

```json
{
  "type": "SLOT",
  "key": "fieldSummary",
  "label": "Order summary",
  "width": "100%"
}
```

Writing that field brings a Stack block into being inside the form and points the slot at it, on
the same call — the call reports the new block's id, so put the content in by creating blocks
inside that Stack. `get_slot_options` lists this slot alongside the form's own header and footer
slots and names the block filling it, which is how you find it again later.

Removing the field takes the block away with it, and everything inside the block, on the same call.
The two directions are kept in step for you; never write the form's `slots` entry by hand.

`type`, `key`, `label`, `width`, `visibility` and the rest of the shared wrapper are
documented in `blocks/form/fields/common.md`. Two of them are worth knowing here: `width` sizes a slot the
same way it sizes an input, so a slot can sit at 50% beside one, and a `visibility` condition
that resolves false takes the field out of the form — the block inside it with it.
<!-- /gen -->

## Every key

<!-- gen:contract source=packages/blocks/src/common/ai/formFields/types/slot.ts -->
— none
<!-- /gen -->

## What it stores

<!-- gen:authored-what-it-stores source=knowledge.prose.ts -->
**Nothing, unless you write a `default` on it.** Every other entry in
`fields` puts what the user did into the form's data. This one has no input to read, so
`{{ b_<formId>['data']['fieldSummary'] }}` stays empty however the block inside it is used:

```json
{ }
```

The exception is real and worth knowing, because it is not obvious. A `default` written on a SLOT
is copied onto the field exactly the way it is on every other type, and the form fills its data from
those defaults the moment it appears. So a SLOT carrying `"default": "Order summary"` submits
`{ "fieldSummary": "Order summary" }` — that literal value, sitting in the submission for good,
because nothing on screen can ever change it and nothing shows it either. Only text gets that far:
a number or a boolean arrives as its own text, so `5` submits as `"5"`, and an object or a list
is dropped on the way in, leaving the key absent as though nothing had been written. Leave
`default` off a SLOT.

A slot holding an input-like block does NOT smuggle that block's value into the submission. The
block keeps its own state and is read by its own id — `{{ b_<blockId>['value'] }}` and the rest
of what that block exposes — completely separately from the form. If the value has to be part of
what the form submits, it needs a real field of the matching type; a slot cannot stand in for one.
What the form's data does hold is `blocks/form.md`.
<!-- /gen -->

## Traps

<!-- gen:authored-traps source=knowledge.prose.ts -->
**A required SLOT locks the form shut.** The key goes into the form's required list like
any other field's, nothing on screen can write a value for it, and so the form refuses to submit
for good — complaining about a field the user cannot see, let alone fill. Never mark one required.
A `default` is the only thing that would satisfy it, and writing one to get past this puts a
value in the submission that nobody asked for.

**The key has to start with `field` or `F`.** That prefix is how the builder recognises a slot
field and finds the block behind it. Writing anything else is refused by name up front, which is
the kind outcome; a key that gets stored without the prefix some other way looks orphaned to the
builder, and the field is dropped from the form the next time the builder opens that page. Omit
`key` entirely and a legal one is minted.

**The label is stored and never drawn.** The form turns the label off for any field that draws
something of its own, and a slot is one — so what appears on the page is the block, with nothing
above it. Put the heading inside the slot as a Typography block. `label` is still required by
the writer, so give it something a maker will recognise in the field list.

**Deleting the field deletes the whole subtree.** Whatever was built inside that Stack goes with
it, immediately, with nothing to confirm and nothing to undo. To move content out of a slot, move
the blocks first and remove the field after.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
— none
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `blocks/form.md`
- `blocks/form/fields/common.md`
<!-- /gen -->
