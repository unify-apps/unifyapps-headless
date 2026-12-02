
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

