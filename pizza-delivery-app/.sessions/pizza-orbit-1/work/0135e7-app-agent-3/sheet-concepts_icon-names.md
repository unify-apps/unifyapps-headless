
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

