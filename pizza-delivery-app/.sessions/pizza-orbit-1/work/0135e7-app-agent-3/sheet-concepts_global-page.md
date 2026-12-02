
---
title: "The global page — the app-level page holding app-wide variables, functions and data sources"
type: reference
surface: concept
---

# The global page — the app-level page holding app-wide variables, functions and data sources

What an app owns app-wide lives on one page: the **global page**. App-level
variables, app-level functions and app-level data sources are all held there,
and every page can read them.

It holds `blocks` too, because it is an ordinary page entity — but those blocks
are never rendered. See "Its blocks render NOWHERE" below before putting
anything in them.

## Its id

`e_global_<interfaceId>`.
The id is derived from the
app id, so it can be built without a lookup.

Its slug is `global-page-of-<interfaceId>`,
and its `properties.name` is that same
string.

## It is an ordinary page entity

Same entity type, same properties, same everything:

- `entityType: 'e_component'`
- `properties.componentType: 'PAGE'`
- `properties.layout` with `header`, `body` and `footer`
- real blocks in `properties.blocks`
- `properties.pageVariables`, `properties.pageFunctions`, `properties.folders`
- a slug

There is no separate "app variables" entity and no separate app-config shape to
learn. Anything true of a page is true of this page.

The id is derived, but the page itself is created lazily: a freshly created app
does not have one yet. Membership in the app record's page maps is the
authoritative signal that it exists.

## Its blocks render NOWHERE

The global page carries app-level **variables, functions and data sources**. Its
`blocks` are not app-wide chrome and are never drawn on any screen.

One hook merges its blocks with the active page's — `useAppBaseDeviceBlocks`
[CODE `packages/carbon/src/no-code/stores/InterfaceStore/hooks.ts:114-121`] — and
every consumer of it is builder bookkeeping, never a renderer: name-uniqueness
validation (`useGetValidateEntityName`), the developer tool that renames
duplicates (`useMakeEntityNamesUnique`), and the two that feed variable
autocomplete (`useEntityNameIdMap`, `useEntityCompletionIconMap`). Its blocks
exist so a block name is unique across the app and so autocomplete can offer it —
that is the whole of it.

So a header, nav or footer placed here is dead config: it stores cleanly, the
builder shows it, and no visitor ever sees it. **Shared chrome is not built on
this page.** A layout repeated across pages is built per page, or embedded as a
MODULE (`create_modules`), which is the platform's mechanism for one thing
appearing in many places.

What DOES appear on every screen is the app's navigation, which lives in the
interface record's `navigation`, not here.

## Every page verb addresses it by id

`get_page_outlines` reads it; `apply_page_edits` writes it; every step that works
on a page works on this one, unchanged.

`get_app_overview` lists the global page flagged `global: true`, and reports its
variables and functions as `appVariables` / `appFunctions`.

## Data-source scope is the same fact

A data source is app-scoped exactly when its `properties.interfacePageId` is the
global page id. There is no separate scope flag on the entity.

`get_data_sources` labels each source `scope: 'app' | 'page'`, and a page's list
includes the app-level ones alongside that page's own. `create_data_sources`
takes `scope: 'page' | 'app'` and points `interfacePageId` at the right page.

## A public page cannot read any of it

A page anyone can open without signing in is loaded without the global page.
So on a public page every app variable, app function and app-level data source
resolves to nothing — no error, the binding is just empty.

Declare what a public page needs on that page itself: its constants, its
validator, its data sources. When two public pages need the same constant,
each declares its own copy. Only an app whose pages all need a signed-in
person can share constants through the global page
(`concepts/data-layer.md`).

## Where app-level variables are NOT

The app record's type carries `Interface.appVariables` and
`Interface.appFunctions`.
The builder neither
reads nor writes app-level variables and functions there. The global page's
`pageVariables` and `pageFunctions` are where they live.

## See also

- `concepts/pages/page-variables.md` — the declaration shape, and the reachability
  fence that decides which bindings can read a global-page variable.
- `concepts/functions.md` — the same for functions.
- `concepts/data-layer.md` — where a page's constants and validator go, and
  why a public page keeps its own.
- `concepts/data-sources.md` — the entity whose `interfacePageId` decides its
  scope.
- `concepts/folders.md` — the `folders` map this page carries like any other.
- `concepts/interface-record/app-settings.md` — the app record itself, the
  entity this page is NOT.
