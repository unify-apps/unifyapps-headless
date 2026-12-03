
---
title: 'What a binding can reach — the index of every bare name in scope'
type: reference
surface: concept
---

# Context entities — the index of every bare name a binding reaches

Outside an event's actions, everything a `{{ … }}` can see is one of two kinds. An **entity** is reached by
its id (`var_…`, `func_…`, `b_…`, `e_…`). A **context entity** is reached by a
bare name, and the set of those names is fixed by the platform.

This sheet is the index of the second kind. It lists every bare name and points
at that name's own sheet. The sheet is where the name's contents live: which
members it has, when each one is filled, and what a read gives back when it is
not. None of that is repeated here. Find the name in the table, then read its
sheet.

The grammar itself lives in `concepts/data-binding.md`. That sheet covers how
the braces evaluate, why an entity is reached by id, and what happens to a
value's type. Read that one for the syntax and this one to find the name you
want.

## The list is fixed, and the platform owns it

The names come from one fixed list the platform owns, and they are assembled
into the single object a `{{ … }}` is evaluated against. A name outside this
list and outside the entity ids is not in scope, and reading it gives back
nothing, silently.

Being on the list means the name is known and reserved. It does not promise
that the context you are binding in carries a value for it. Which contexts fill
a name, and what a read gives back before it is filled, are on that name's own
sheet.

| Name                  | What it holds                                                                                        | Its sheet                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `pageInputs`          | The values a page was opened with, under the names that page itself declares                           | `concepts/data-binding/page-inputs.md`       |
| `pageParams`          | The named segments of the page's own address, as text                                                  | `concepts/data-binding/page-params.md`       |
| `userContext`         | The signed-in user's record, plus a second view of the device state                                    | `concepts/data-binding/user-context.md`      |
| `deviceContext`       | The machine the page is running on, with a different member set on a mobile app than on the web        | `concepts/data-binding/device-context.md`    |
| `interfaceRecord`     | The app the page belongs to, as a small fixed projection of its record                                 | `concepts/data-binding/interface-record.md`  |
| `location`            | The URL of the page being viewed, split into its parts                                                 | `concepts/data-binding/location.md`          |
| `localStorage`        | Values that survive a reload, scoped to this app and shared by every tab of it                         | `concepts/data-binding/local-storage.md`     |
| `sessionStorage`      | Values that last the session and no longer, scoped to this app and private to one tab of it            | `concepts/data-binding/session-storage.md`   |
| `envVariables`        | The environment's own configuration, as text, under names the environment declares                     | `concepts/data-binding/env-variables.md`     |
| `utils`               | The helper functions a binding can call, and nothing else                                              | `concepts/data-binding/utils.md`             |
| `mediaUploads`        | The files taken on this page, filed under the block that took them                                     | `concepts/data-binding/media-uploads.md`     |
| `dataSourcesMeta`     | What the platform learned about a data source, keyed by that source's id, never its result             | `concepts/data-binding/data-sources-meta.md` |
| `runtimeBlocks`       | The state of the per-row block copies a repeated list has generated, keyed by row instance id          | `concepts/data-binding/runtime-blocks.md`    |
| `theme`               | The active appearance, as three members and nothing else                                               | `concepts/data-binding/theme.md`             |
| `walkthrough`         | Where a running product tour has got to, and nothing at all when no tour is running                    | `concepts/data-binding/walkthrough.md`       |
| `queryMeta`           | The backend origin this app calls and the URL prefix it is served under                                | `concepts/data-binding/query-meta.md`        |
| `appsAndIntegrations` | What the two integration flows handed back, and nothing else                                           | `concepts/data-binding/apps-and-integrations.md` |
| `actions`             | Five platform actions an expression can fire as it runs, present only where the binding may act        | `concepts/data-binding/actions.md`           |
| `serverUtils`         | A reserved name no context carries. The helpers it hints at are served under `utils`                   | `concepts/data-binding/server-utils.md`      |

Three more names sit on the same list and are wrapper aliases. They have no
sheet of their own, and they are below.

## The three wrapper aliases

Three names are namespace wrappers around entities that are also reachable at the
root. `__PAGE_VARS__` wraps the page-variable map,
`__PAGE_FUNCTIONS__` wraps the page-function map, and `__SESSION_STORAGE__`
wraps session storage. All three are still assembled into the context, so a page
that carries one keeps working.

They are the three names the expression editor hides from autocomplete, and each
has a root form that reads the same value, which is the one to write.

| Alias                                            | The current form                |
| ------------------------------------------------ | ------------------------------- |
| `{{ __PAGE_VARS__['var_<id>']['value'] }}`       | `{{ var_<id>['value'] }}`       |
| `{{ __PAGE_FUNCTIONS__['func_<id>']['value'] }}` | `{{ func_<id>['value'] }}`      |
| `{{ __SESSION_STORAGE__['data']['<key>'] }}`     | `{{ sessionStorage['<key>'] }}` |

The current forms work because every page variable, page function and data
source is spread at the root of the context under its own id. New work is
written in the id form. The aliases are read only when an existing page already
carries one.

## Every one of these names is reserved for entity naming

The platform refuses an entity name that collides with a context entity, matched
case-insensitively. So no variable, function or block can be named
`userContext`, `location`, `theme`, `actions` or any other name in the set, and
the same list also reserves the per-entity state members `value`, `instances`,
`context` and `item`. A read of a bare name is therefore never ambiguous. It is
always the context entity, except inside an event's actions: there the values
the event sent, such as `value` or `formData`, are bare names too (see
`concepts/data-binding.md`).

## See also

- `concepts/data-binding.md` carries the `{{ … }}` grammar, and why every other
  entity is reached by its id.
- `concepts/pages/page-variables.md` and `concepts/functions.md` carry the two
  entities the map aliases wrap.
</content>
