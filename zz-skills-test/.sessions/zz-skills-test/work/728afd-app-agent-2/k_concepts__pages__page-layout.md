
---
title: 'Page layout — the three regions a page''s own content is laid out in'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageLayout/ai/validate.ts
instead: concepts/pages/export-layout.md, concepts/pages/custom-code.md, concepts/pages/mobile-appearance.md, concepts/pages/loading-states.md
---

# Page layout — the three regions a page's own content is laid out in

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page layout.
- **What it is:** the three regions a page's own content is laid out in.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `concepts/pages/export-layout.md`, `concepts/pages/custom-code.md`, `concepts/pages/mobile-appearance.md`, `concepts/pages/loading-states.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
The three sockets live at `properties.layout` on the page, as one flat object with at
most three keys — `header`, `body`, `footer` — each holding a single block id string.

```
properties.layout = { header: "header_id", body: "root_id", footer: "footer_id" }
```

**The blocks themselves are not stored here.** A socket holds only an id; the block it names sits in
the page's one `properties.blocks` map beside every other block on the page. So there is no second
store and no special placement step — putting a block in the header is an ordinary `create_block`
with `parentBlockId: "header_id"`.

**There is exactly one layout per page.** It cannot vary by device: a page's device overrides carry
block changes only, so the regions are the same on every screen size.

**Reading it back gives you a different address from the one you write.** You write
`properties.layout`; `get_page_outlines` with `view: "settings"` hands it back under `settings`,
as `settings.layout`. The `tree` view does not show the sockets at all — it uses them to work out
which blocks are roots and then prints the tree — so a reader that looked at the tree has not seen
this config.

`exportLayout` stores the *same three keys*, in the same shape, one level up at
`properties.exportLayout`. They are two entirely separate pairs of subtrees and neither reads the
other. See `concepts/pages/export-layout.md`.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**You do not write this config. `create_pages` writes it, and it is the only thing
that does.**

Creating a page stamps all three sockets with their fixed ids and creates the three `Stack` blocks
they name, in one call. From then on there is no verb that edits `properties.layout`: `update_pages`
changes a page's name, slug and address and nothing else, and no `apply_page_edits` step targets
the sockets. So the sequence for laying out a page is not "write the layout" — it is:

1. **`create_pages`** — the three regions come into existence, wired and ready.
2. **`create_block` with `parentBlockId`** — `"root_id"` for main content, `"header_id"` or
   `"footer_id"` for the bands. This is the whole job; how the tree beneath a root is built is
   `concepts/pages/block-hierarchy.md`.
3. **turn the band on.** The header and footer roots are created with their visibility set to
   `false`, so filling one is not enough to make it show. Set the header or footer BLOCK's
   visibility to true — that is a change to the block, not to the socket, which is already correct.
   Both bands also start as a ROW (`appearance.direction: 'row'`), so blocks in one sit side by
   side; set `direction: 'column'` on the band in the same edit when they should stack.

**The three roots are protected.** `delete_blocks`, `move_blocks`, `rename_blocks` and
`duplicate_blocks` all refuse `header_id`, `root_id` and `footer_id` by name. You can fill them,
style them and change their visibility; you cannot restructure them away. That refusal is the
tooling keeping the page renderable, and there is no flag that overrides it.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageLayout/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `layout.body` | text | no | yes | a page with no body renders no content region at all — only the header and footer bands, which collapse too when their own roots are empty. A binding here is dead config — the id is handed straight to the renderer with no expression pass, so a `{{ … }}` here is looked up as a block id spelled `{{ … }}` and finds nothing. The root block id of the page's main content — the socket that matters. In practice it is always the fixed string `root_id`, a Stack that `create_pages` writes for you along with the socket, and everything a maker builds hangs beneath it. Unlike the header and footer this one has no emptiness check and no hidden default: a body root with no children renders as an empty content area rather than disappearing, and it ships visible. Leave the socket empty and the page has no content region whatsoever, published and in the builder alike, with no message anywhere. |
| `layout.footer` | text | no |  | A binding here is dead config — the id is handed straight to the renderer with no expression pass, so a `{{ … }}` here is looked up as a block id spelled `{{ … }}` and finds nothing. The root block id of the band BELOW the body. In practice it is always the fixed string `footer_id`. It behaves exactly like `header` in every respect — same empty forms, same starts-hidden-and-empty default on a new page, same collapse-when-childless rule that the builder does not apply, same ordinary place in the block map — and it is likewise independent of the export layout's footer. |
| `layout.header` | text | no |  | A binding here is dead config — the id is handed straight to the renderer with no expression pass, so a `{{ … }}` here is looked up as a block id spelled `{{ … }}` and finds nothing. The root block id of the band ABOVE the body. In practice it is always the fixed string `header_id` — the platform mints no id for it, and the block it names is an ordinary Stack sitting in the page's normal block map, so you fill it with `create_block` using `parentBlockId: "header_id"`. **Wiring it is not the same as having a header.** A page made by `create_pages` already has this socket set, and still shows no header, because the block it points at starts hidden (`visibility.value` is `false`) and starts empty. A MOBILE page is the exception: its header starts visible, holding a `PageHeader` Stack. Leave the socket out, or set it to `null`, the string `"null"`, or the new-block placeholder, and there is no header band at all. It is entirely separate from the export layout's header: editing one never touches the other. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Each of the three ids goes through one emptiness test before anything is
rendered, and it treats **four** written forms as "no region here":

| what you wrote | what it becomes |
|---|---|
| the key omitted entirely | no region |
| `null` | no region |
| the STRING `"null"` | no region — this is the one that surprises people, because it looks like a value |
| the placeholder string `"__PLACEHOLDER__"` | no region. This is the value the platform parks in a socket whose block went away, so you will meet it on real pages |
| any other non-empty string | used as-is, handed to the renderer as a top-level block with no parent |

Those are the complete set that the emptiness test itself catches. The empty string `""` is not one
of them, and still produces no region — it is simply falsy where the renderer branches, so it drops
out one step later with the same outcome.

Nothing else is converted, and nothing here is resolved as an expression: a `{{ … }}` written at a
socket is looked up as a block id spelled `{{ … }}` and matches nothing.

**"Used as-is" is not the same as "works", and the three sockets fail differently.** An id that
survives this test but names no block in the page's block map takes the third gate below at the
header and footer — the band collapses on the published page exactly as an unfilled one would, so
the symptom does not point at the id. At the `body` there is no such gate, so the content region is
built and renders blank instead. Neither produces an error, a warning or a console line.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
**A wired socket is only the first of three gates between the config and a visible
region, and the other two are not in this config at all.**

| gate | where it lives | what fails it |
|---|---|---|
| the socket holds a usable id | here | omitted, `null`, `"null"`, `"__PLACEHOLDER__"`, or `""` |
| the root block is visible | on the BLOCK, not the layout | a new page ships `header_id` and `footer_id` hidden, and only `root_id` visible; a new MOBILE page also ships `header_id` visible, holding a `PageHeader` Stack |
| the root block has children | on the BLOCK, header and footer only | an empty header or footer band is dropped from the published page — **and so is one whose id names no block at all**, because a block that does not exist has no children |

The third gate is a **builder-versus-published split, and the stored JSON looks identical either
way.** The childless check is skipped entirely while a page is being built, so an empty header band
shows on the canvas and is absent for every visitor of the published page. Nothing in the config
records the difference. There is no equivalent check for the body: an empty body root renders as an
empty content area rather than disappearing.

**Deleting a block that a socket points at does not clear the socket — it parks it.** Where
`delete_blocks` removes a parentless block that the layout names, it sets that socket to the
new-block placeholder rather than dropping the key, and the placeholder is one of the values that
reads as empty. So the region quietly stops rendering while `properties.layout` still has three
keys. (This can only happen to a socket pointing somewhere unusual; the three standard roots are
refused for deletion outright.)

**Nothing here is what makes a page mobile-friendly, printable, or slow-loading.** The mobile system
bars, the printed header and footer, and the loading skeleton are three separate page keys with
their own sheets, all linked below.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
No key here points at another entity, so there is no id to fetch first.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**A page layout, exactly as every page the platform makes stores it**

```
"layout": {
  "header": "header_id",
  "body": "root_id",
  "footer": "footer_id"
}
```

**The three roots it names, in the page's ordinary block map**

```
"blocks": {
  "header_id": {
    "id": "header_id",
    "displayName": "header",
    "additional": { "isRootBlock": true },
    "component": { "componentType": "Stack", "content": { "blockIds": ["__PLACEHOLDER__"] } },
    "visibility": { "value": false }
  },
  "root_id": {
    "id": "root_id",
    "displayName": "body",
    "additional": { "isRootBlock": true },
    "component": { "componentType": "Stack", "content": { "blockIds": ["__PLACEHOLDER__"] } },
    "visibility": { "value": true }
  },
  "footer_id": { "id": "footer_id", "displayName": "footer", "visibility": { "value": false } }
}
```

**Putting something in the header — an ordinary placement, no special step**

```
create_block { "pageId": "<page>", "parentBlockId": "header_id", "componentType": "Text" }
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A block with no parent is not a root — the socket is what makes it one.** This is the
failure worth guarding against, because it produces a page that reads as complete in storage and
renders nothing. Building content as top-level blocks and never pointing `body` at one of them
leaves every block unreachable; the renderer has no route to them and reports nothing.

**`header`, `body` and `footer` are the whole vocabulary.** There is no fourth region, no sidebar
socket, and no way to add one — the type has exactly three optional keys and the renderer emits
exactly three areas, in that order, top to bottom.

**The three ids are literals, not a naming convention you follow.** `header_id`, `root_id` and
`footer_id` are fixed strings that every page in the platform carries. Nothing mints a variant of
them, and there is no reason to write a different id into a socket.

**The body root is one screen tall.** `root_id` is born a column Stack with `height: h-full` and
`flexWrap: flex-nowrap`. Two things follow when its content is taller than the screen. A background
colour on it ends one screen down: to cover the whole scroll, write `minHeight: min-h-full` and
`layout: flex-shrink-0` on it and unset `height`. And its children shrink: a child's fixed
`height` is only a starting size, so give a child that must keep its height a `minHeight` of the
same value, or `layout: flex-shrink-0`, as the platform's own loader blocks do.

**A page's own layout is not the app's chrome.** These three regions belong to one page. Navigation
and furniture shared across pages are a different feature and do not appear in this config.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `layout.body` — Building a page's content as top-level blocks and never wiring this socket. Blocks with no parent are not roots — the socket is what makes a block a root. Nothing renders, nothing is reported, and the page reads as a working tree in storage. Point `body` at the block you meant, or let `create_pages` set it up.
- `layout.body` — Pointing it at a block id that is not in the page's block map. Unlike the header and footer, the body has no emptiness check to fall back on, so the content region is built and renders BLANK rather than collapsing — a full-height empty page, in the builder and published alike, with nothing naming the id as the cause. Point it at `root_id`, or read the page back and confirm the block exists.
- `layout.footer` — Pointing it at a block id that is not in the page's block map. Same two-faced outcome as the header: no footer at all on the published page, an empty band on the builder canvas, and nothing naming the id as the cause.
- `layout.header` — Reading the builder canvas as proof the published page has a header. An empty header root collapses the whole band when the page is published, and does NOT collapse in the builder — the canvas shows the band unconditionally. So a header holding no children looks present while you are building and is absent for every visitor. Put a real block inside it, and turn the header root's visibility on, before believing it.
- `layout.header` — Pointing it at a block id that is not in the page's block map. It fails as "empty band" rather than as a broken reference, so the published page shows no header at all while the builder canvas shows an empty one — the same two-faced symptom as a header you simply never filled, and no message telling you the id was the problem. Point it at `header_id`, or read the page back and confirm the block exists.
- `Page layout` — Writing `head` on the page — `metaTags`, `stylesheets`, `scripts` — to add meta tags or load a stylesheet. **The page entity has no `head` key and nothing reads one.** Those names appear in exactly one stale JSON Schema file in our codebase that no code imports, and whose own idea of a page body contradicts the live one. Anything written there is inert config that will never load anything. For code that must ship with the page, use the page's custom-code slots instead — `concepts/pages/custom-code.md`.
- `Page layout` — Writing a `layouts.drawer` variant, expecting a separate arrangement for when the page is shown as a drawer. **There is no `layouts` key on the page either** — same stale schema, same result. A page has exactly one layout. For a drawer inside a page, place a Drawer block on the canvas; that is an ordinary block and an overlay on the same page, which leaves the page underneath mounted and its variables untouched.
- `Page layout` — Treating `layout` and `exportLayout` as one setting because they store the same three keys. They are separate pairs of subtrees: editing the on-screen header never changes what prints, and the printed header is not shown on screen at all.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Checking your work.** Read the sockets back with `get_page_outlines` at
`view: "settings"` and look at `settings.layout`. Then read the `tree` view: the blocks it prints
as roots are the ones the sockets resolved to, so a root you expected and cannot find means the
socket is empty or names nothing. A block that shows up under `unreferenced` is one nothing can
reach — for a block you meant to be the page's content, that is the missing-socket failure above.

**Debugging "my header does not show".** Walk the three gates in order and stop at the first that
fails: is `settings.layout.header` a real id; is that block's visibility true; does it have
children. Three different causes, one identical symptom, and only the first is visible in this
config.

**A module and a template component use the same three sockets.** They are pages too, created the
same way with the same triple. What differs is the chrome the roots ship with — a module's roots
carry no padding of their own, because a module renders inside whatever page embeds it — and none of
that is stored in the layout.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `concepts/pages/block-hierarchy.md`
- `concepts/pages/custom-code.md`
- `concepts/pages/export-layout.md`
- `concepts/pages/loading-states.md`
- `concepts/pages/mobile-appearance.md`
- `concepts/pages/page-parameters.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->

