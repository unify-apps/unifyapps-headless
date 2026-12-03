
---
title: 'Routing and URLs — the address a page answers on, and who is allowed to open it'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageRouting/ai/validate.ts
instead: concepts/data-binding/page-params.md, concepts/pages/page-parameters.md, concepts/permissions.md
---

# Routing and URLs — the address a page answers on, and who is allowed to open it

## Identity

<!-- gen:identity source=sheet input -->

- **Feature:** Routing and URLs.
- **What it is:** the address a page answers on, and who is allowed to open it.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `concepts/data-binding/page-params.md`, `concepts/pages/page-parameters.md`, `concepts/permissions.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
**One address, two entities.** The page stores the last segment and nothing else.
Everything in front of it is a folder on the APP record.

| the piece | where it is stored |
|---|---|
| the last segment | the page's own `properties.slug` |
| the last segment, again | the app record's `properties.entityDetailsMap[<pageId>].slug` — this is the copy the runtime resolves against |
| the last segment, a third time | the app record's `properties.interfacePageIdVsSlugMap[<pageId>]` — a mirror still written and still read |
| every segment before it | the app record's `properties.paths`, one entry per segment |
| whether it needs a sign-in | the page's `properties.publicAccess`, mirrored onto the record's `entityDetailsMap[<pageId>].isPublic`. A page id sitting in the record's `publicPageIds` array counts as public as well, so a page made PRIVATE while its id is still listed there serves without a sign-in. `create_pages`, `update_pages` and `set_pages_visibility` add and remove the id for you |
| which permission it needs | the app record's `properties.pagePermissions[<pageId>]` — never the page |

The two slug maps are merged before anything is matched, with `entityDetailsMap` winning, and only
entries whose `type` is `PAGE` survive the merge. That last filter is why an embedded module never
answers on a nested address however it is placed.

**The folder tree.** `properties.paths` is a flat map of node id to one node, rooted at the node
whose id is `f_root`. A folder id starts `f_`; a page id starts `e_`.

| field | required | what it is, and who reads it |
|---|---|---|
| `id` | yes | the handle. `update_page_paths` takes these; read them from `get_page_paths` |
| `segment` | yes | the text of this one segment. A leading `:` is what makes it dynamic, and the name after the colon is the name the value arrives under |
| `parentId` | yes (may be `null` at the root) | a back-pointer. **Nothing that resolves or builds an address reads it** — both walk `children` — so a `parentId` that disagrees with its parent shows up as no symptom at all. `get_page_paths` reports the disagreement, and it is the only thing that will |
| `children` | no | **holds child folder ids AND page ids in one array**, told apart by the prefix. This is what decides membership: a page is placed by its id being in here, not by anything written on the page |
| `path` | yes | this node's own full address, written out. Nothing on the matching path reads it — it is rebuilt by walking — but it is required, so a writer has to keep it in step. The verbs do |
| `builderValue` | no | a stand-in value the builder previews a dynamic segment with. Read only for a `:` segment, and only by the builder's preview |
| `redirect` | no | `{ pageId, params? }`. Sends anyone who lands on this exact address to that page instead. See Beyond the keys |

**Reading it back gives you three different views and none of them is the storage.**
`get_page_paths` gives the tree and every page's resolved address. `get_page_outlines` with
`view: 'settings'` hands the page's own keys back under `settings` — `slug` and `publicAccess`
are there — and its `tree` view omits them entirely. Nothing serves the app record's per-page
permission map at all, so a page that shows no permission may still be gated.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
Four verbs, and between them they settle every one of those addresses. You never
write a folder id, a slug map or a path node by hand.

- **`create_pages`** — `{ name, path?, slug?, isPublic?, componentType? }`, 1–20 at a time.
  `path` is the whole address and is what you almost always want: every missing folder in it is
  created and every existing one is REUSED, so placing `/orders/:orderId/details` and then
  `/orders/:orderId/edit` builds one `orders` and one `:orderId` shared by both. `slug`
  alone puts the page at the top level. `componentType` defaults to `PAGE`; a module has no
  address and is made with `create_modules` instead.
- **`update_pages`** — `{ pageId, set: { name?, path?, slug? } }`. `slug` alone renames the
  last segment and KEEPS the folders, so it is the one to use to rename a page in place.
  `path` is the WHOLE address and re-places the page — every folder it does not name is left
  behind, and the call warns with the old and the new address as the only sign. Use
  `set_pages_visibility` for a privacy change.
- **`update_page_paths`** — reshapes the folders themselves, 1–20 edits, each an `op`. The seven
  op names are exact: `create` `{path}`, `rename` `{nodeId, segment}`, `move`
  `{nodeId, parentNodeId | parentPath}`, `delete` `{nodeId}`, `set_dynamic`
  `{nodeId, dynamic, name?}`, `set_builder_value` `{nodeId, value}`,
  `set_redirect` `{nodeId, pageId | null, params?}`. Edits apply in order and
  later ones see earlier ones; one refusal anywhere leaves the whole tree untouched. Read the ids
  from `get_page_paths` first.
- **`get_page_paths`** — the tree, every page's resolved address and its params, and a
  `problems` list. That list is the point: every fault in it is one the runtime declines to
  report and that presents as an ordinary 404.

**What is refused, so you cannot store it.** Two sibling pages with the same slug, or two sibling
folders with the same segment — the runtime finds the first and the second is never reached, so
both are refused, including two in the same batch. A segment or slug carrying whitespace, `/`,
`?` or `#`. A `:` with nothing after it. A `:` segment as a page's own slug. Moving a folder
into its own descendant. Deleting the root. Giving a module an address. Setting a builder value on
a static segment. An empty page name.

**What is allowed and warned about**, because the call is yours: a rename or a move that changes a
live URL, a folder left holding nothing, a page name already taken (adjusted, and the warning says
what it became), and a static segment placed beside a dynamic sibling.

**Page publicity has its own complete write.** Call `set_pages_visibility` on the app MCP
with the app id and `edits` of `{pageId, visibility}`, where visibility is `PUBLIC` or
`PRIVATE`. For each page it writes the page's `publicAccess`
and the app record's `entityDetailsMap[<pageId>].isPublic` together, then reads both back. Publish the app to make
the saved change live. The `isPublic` option on `create_pages` / `update_pages` writes the
same places: the page's `publicAccess`, the record entry and the record's `publicPageIds`. It
does not read them back.

**Page permissions have their own deterministic write.** Use the `update_page_settings` step of
`apply_page_edits` with `permissions.requirements[]`. Each requirement names a permission group
by exact id or name and its permissions by exact internal name or display name. The step resolves
those references against the live catalogue and writes the stored id-and-name map on the app
record. It refuses missing, duplicate or ambiguous references before writing. Pass
`permissions: null` to remove the page's requirement. Do not send the stored map yourself.
This contract is PAGE-only. A MODULE request is refused because embedded module rendering does not
enforce that per-page map; module public/private security is a separate module setting.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageRouting/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `permissions` | object |  |  | **Nothing reads this page key.** The real requirement lives on the APP RECORD against the page id. Write it with the `update_page_settings` step of `apply_page_edits`: send `permissions.requirements[]` using exact group ids or names and permission internal names or display names. The step resolves those references from the live catalogue and writes `{ <permission group id>: [<permission name>, …] }` at the enforced address. Pass `permissions: null` to clear it. Never write the stored map or this page key yourself. |
| `publicAccess` | boolean | no |  | A binding here is dead config — it is read as a plain boolean by every consumer, with no expression pass, so a `{{ … }}` here is truthy text and reads as TRUE whatever it resolves to. Whether the page is served to someone who is not signed in. Absent reads as FALSE everywhere — a page is private unless something says otherwise. **This key is not what decides the door, though.** The check that redirects an anonymous visitor to the sign-in page reads the APP RECORD's list of public pages, and this key is the page's own copy of the same answer. Set it with `set_pages_visibility`, which writes this page key and both app-record mirrors together. The `isPublic` option on `create_pages` or `update_pages` writes the same three places. What this key alone changes at runtime is narrower: while it is true, every data source on the page calls the session-free endpoints instead of the signed-in ones, which is the difference between a public page loading its data and returning nothing. That switch is forced OFF in the builder and in preview, so a public page's data only behaves like a public page's data once the app is published. |
| `slug` | text | no |  | A binding here is dead config — the URL is matched by exact text before there is any page to compute against, so an expression here is stored as the address itself and answers no request. The LAST segment of the page's address, and only the last one — everything before it is a folder on the app's own address tree, not on the page. So a page at `/orders/:orderId/details` holds the slug `details` and stores nothing at all about `orders` or `:orderId`. A page with no slug has no address and cannot be opened; that is the normal state for a module, which is embedded rather than visited. Set it through `create_pages` or `update_pages`, which place the page and settle the app's maps in the same call — writing this key alone changes no URL, because the runtime resolves an address through those maps and not through the page. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
**A slug is cleaned up differently depending on who wrote it, and that split
is the fact.**

| written by | what `Order's List` becomes |
|---|---|
| a maker typing in the page settings panel | `orders-list` — lowercased, accents flattened, apostrophes deleted rather than replaced (so `row's` becomes `rows`, not `row-s`), every other run of non-alphanumeric characters collapsed to a single `-`, leading and trailing dashes trimmed. A `/` is not an error there either: only the part after the last one is kept |
| `create_pages` or `update_pages` | nothing. It is REFUSED for carrying whitespace, and the message asks for a hyphenated form |

So a verb never silently reshapes a slug: what you send is either stored exactly or refused. Send
the already-clean form. The consequence worth holding on to is the reverse one — a slug the panel
produced is always lowercase and hyphenated, so a slug in an app that reads any other way was
written by a tool, not by a person.

**Two more conversions, both small and both surprising once:**

- `set_dynamic` takes `name` with or without the colon and stores exactly one. Passing
  `':orderId'` does not give you `::orderId`.
- `publicAccess` absent is FALSE, everywhere, in every reader. There is no third state, and
  nothing treats "unset" as open.

Everything else on this sheet is read exactly as stored. A folder `segment` is matched by exact
text — no case folding, no trimming — so `Orders` and `orders` are two different folders that
both resolve.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->

**Placing a page creates the folders it needs and shares the ones it can.** That
is one call and there is nothing to clean up afterwards, but two of its consequences are worth
knowing before you make it.

**A static segment always beats a dynamic sibling.** The runtime tries every static sibling at a
level before any dynamic one. So adding `/orders/new` beside `/orders/:orderId` means
`/orders/new` stops reaching the dynamic page and reaches the new one instead. Usually that is
exactly what you wanted. Occasionally it is a page that just became unreachable. The warning names
the pair; the call is yours.

**A page slug MAY equal a sibling folder's segment**, and this is fine. Folder segments are matched
over every position except the last, and the slug over the last one, so the two never compete —
`/orders/details` (a page) and `/orders/details/lines` (a page under a `details` folder) both
resolve.

**Renaming or moving anything changes a live URL, and nothing is rewritten for you.** Links, nav
entries and navigate-to-page actions on other pages keep pointing where they pointed. A DELETE at
least scans the other pages and names what still references the page it removed; a rename or a move
does not scan at all, so no list of broken links is produced. Warn the user rather than assuming
the app still hangs together.

**Deleting a folder never destroys what is inside it.** Its direct children — folders and pages
alike — are lifted up to its own parent and named back to you, so every address under it gets one
segment shorter. This is deliberately unlike the builder, which deletes downward. If you wanted the
pages gone, remove them with `delete_pages`.

**A folder left holding nothing is left alone.** Moving the last page out does not delete it; the
warning says so, and `update_page_paths` with `delete` removes it if you meant to.

**Deleting a page unplaces it completely** — off the tree, out of the navigation, out of both slug
maps, out of the public-page list, out of the app's per-page permission map, and any redirect
aimed at it is cleared. The app's DEFAULT page is refused, because nothing rewrites that pointer.

<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->

No key here points at another entity, so there is no id to fetch first.

<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**What the page itself stores about its address**

```
"slug": "details",
"publicAccess": false
```

**The rest of `/orders/:orderId/details`, on the app record**

```
properties.paths = {
  "f_root":  { "id": "f_root",  "segment": "",          "parentId": null,     "path": "/",                 "children": ["f_9Kd2p", "e_home"] },
  "f_9Kd2p": { "id": "f_9Kd2p", "segment": "orders",    "parentId": "f_root", "path": "/orders",           "children": ["f_Lm4Qb"] },
  "f_Lm4Qb": { "id": "f_Lm4Qb", "segment": ":orderId",  "parentId": "f_9Kd2p", "path": "/orders/:orderId", "children": ["e_detailsPage"], "builderValue": "42" }
}

properties.entityDetailsMap = {
  "e_detailsPage": { "slug": "details", "isPublic": false, "type": "PAGE" }
}
```

**Placing that page — one call, no folder ids to fetch first**

```
create_pages: { "pages": [
  { "name": "Order details", "path": "/orders/:orderId/details" }
] }
```

**Renaming it in place — `slug` alone keeps the folders**

```
update_pages: { "edits": [
  { "pageId": "e_detailsPage", "set": { "slug": "summary" } }
] }
```

**Moving it — `path` is the whole address and re-places the page**

```
update_pages: { "edits": [
  { "pageId": "e_detailsPage", "set": { "path": "/archive/summary" } }
] }
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Turning publicity on is not the same as it being on.** The check that redirects a
signed-out visitor reads the app record's public-page list, and that list is the UNION of two
sources the record keeps — anything in either one counts. Clearing one leaves the page open, with
nothing reported. Set the page's own `publicAccess` with `set_pages_visibility`, which writes
the page key and both app-record mirrors together and reads them back. `create_pages` and
`update_pages` with `isPublic` write the same places without reading them back.

**Public does not mean unguarded.** A page can be public AND carry a permission requirement, and
they are checked in series: the sign-in redirect first, then the permission. An anonymous visitor
holds no permissions at all, so a public page with any permission set shows them a no-access panel
instead of the page — a real 200 response with a lock on it, not a 404 and not a redirect. Public
plus permissioned is almost always a mistake.

**A permission that names a group nobody has locks everyone out, silently.** The rules are worth
knowing exactly, because three of the four look alike and only one refuses anybody: no requirement
at all lets everyone in; an empty requirement lets everyone in; a group mapped to an EMPTY list
requires nothing from that group, even if the group does not exist; and a group the visitor does
not hold at all fails. Every group must pass and every name within a group must be held, so adding
a second group only ever NARROWS access.

**Five slugs are public whether or not anyone said so** — `login`, `signup`,
`mfa-verification`, `reset-password` and `forgot-password`. `update-password` is
deliberately excluded and stays private. A separate and DIFFERENT list of six greys the address and
privacy fields out in the builder: `login`, `signup`, `mfa-verification`,
`forgot-password`, `update-password` and `ua_platform_native_notifications`. Neither list
contains the other. The verbs enforce neither, so a tool can rename a sign-in page's slug and break
the app's whole authentication flow with nothing refusing it — never change the slug of a page
holding one of those without asking first.

**A URL that matches nothing renders a not-found page.** No fallback, no nearest match, no partial
resolve. The app's ROOT address is the exception: it redirects to the app's default page, and to a
different default for signed-out visitors when one is configured, so the same link can land two
people in two places.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `permissions` — Writing this to lock a page down. It gates nothing. Worse, it LOOKS right in a read-back, so the page reads as protected while being open to every signed-in visitor. Use `update_page_settings` so the requirement is resolved and written to the app record.
- `permissions` — Reading a page's real permission requirement from the page. It is not there. It sits on the app record keyed by page id, alongside the app's page-to-slug map and its public-page list, and `get_page_outlines` does not serve any of those — a page whose settings show no `permissions` may still be gated.
- `publicAccess` — Turning a public page private by clearing one flag. Publicity is the UNION of two lists the app record keeps, and the union is deliberate — anything in either one is public. Clearing the page's own copy, or one of the two lists, leaves the page open with nothing reported. Use `set_pages_visibility` with `PRIVATE`, then read back both the page and app record.
- `publicAccess` — Setting it on a sign-in page. Five slugs are treated as public whatever this key says — `login`, `signup`, `mfa-verification`, `reset-password` and `forgot-password` — so the flag changes nothing there. `update-password` is deliberately NOT one of them and stays private.
- `slug` — Writing a `:` segment as a page's slug to make the page dynamic. A page is never a param — the values are collected while walking the FOLDERS above it — so `:orderId` as a slug matches the literal text `:orderId` and nothing else. It is refused outright, and the fix is a dynamic folder: `/orders/:orderId/details`.
- `Routing and URLs` — Treating the address as something stored on the page. Only the last segment is, and even that copy is not the one the runtime resolves against. A page moved to a new address by hand, without the verbs, still answers on the old one.
- `Routing and URLs` — Using the builder-tree folders to change a URL. A page has two unrelated kinds of folder around it: the grouping in the builder's left-hand tree, which decides only where something is DRAWN, and the address tree on the app record, which is this sheet. Setting a parent in the first one changes no URL at all.
- `Routing and URLs` — Reading a page's address off `get_page_outlines`. Its `settings` view carries the page's own `slug`, which is the last segment only and can be stale. The address is `get_page_paths`.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Reading a `:` segment's value inside the page** is a different subject and has
its own sheet — the values arrive under `pageParams`, always as text, keyed by the name after the
colon. See `concepts/data-binding/page-params.md`. The only fact worth repeating here is the one
that decides how you build the address in the first place: only a FOLDER can be dynamic, so a page
"that takes an id" is a page sitting inside a `:` folder, and it stores nothing about that id
itself.

**An app with no address tree at all.** An app whose pages are all one flat slug has no
`paths`. In that state nested addresses do not resolve — they 404 rather than falling back to the
last segment — and `get_page_paths` reports `legacyFlatMode` with an empty tree and no problem
list. **Any address write at all** builds the root and adopts every page that already has a slug
onto it, keeping the address it had; a page with no slug is left off, because it has no address to
keep. Not just a nested one — a plain top-level page with nothing but a slug moves the whole app
out of flat mode too, because the root is ensured before the write is even looked at.
`update_page_paths` announces the transition in a warning. `create_pages` performs the same
transition and says nothing, so check `get_page_paths` for `legacyFlatMode` before adding any
page to an unfamiliar app.

**Redirects.** A folder node can carry a redirect naming a page. It fires only when the whole URL
matches that node as a folder chain AND no page matched first, so it is a way to keep an old
address alive, not a way to override a live one. The target is resolved to its CURRENT address
every time, so renaming the target does not break the redirect — but deleting the target drops the
redirect silently and the old address goes back to 404ing. Where the target's own address has `:`
segments, the redirect has to carry a value for every one of them or the request 404s.
`update_page_paths` sets one with `{op: 'set_redirect', nodeId, pageId, params?}`, passing a value
per ':' segment of the target's address, and `pageId: null` clears it. `get_page_paths` shows the
redirect on the node that carries it.

**Only a page gets an address.** A module and a template component are embedded rather than
visited and are refused one outright. A walkthrough, a form and a reusable field can be given a
slug and a place on the tree by the verbs, and it will never resolve — the slug map keeps only
entries typed `PAGE`. So a tree placement for one of those is wasted config that nothing reports.

**Checking your work.** Two reads, and you need both. `get_page_paths` gives the address the
runtime really serves, resolved through the runtime's own assembler, plus a `problems` list of
faults that all present as a plain 404 — duplicate sibling segments, duplicate sibling slugs, a
back-pointer that disagrees with its parent, a segment the root cannot reach, a page holding a
slug that no folder holds, and a page a folder holds that the app record has no slug for (it is
listed in `pages` with `address: null`). `get_page_outlines` with `view: 'settings'` gives the page's own
`slug` and `publicAccess`. When those two disagree about the slug, the address is not settled
and a later builder save will pick the page's answer.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `actions/navigate-to-page.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/modules.md`
- `concepts/pages/page-parameters.md`
- `concepts/permissions.md`
<!-- /gen -->
