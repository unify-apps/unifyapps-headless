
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
