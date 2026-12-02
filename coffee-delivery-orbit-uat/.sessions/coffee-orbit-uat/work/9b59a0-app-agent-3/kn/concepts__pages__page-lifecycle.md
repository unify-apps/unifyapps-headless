
---
title: 'Page lifecycle — the order a page runs in when it opens, and what is thrown away when it closes'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageLifecycle/ai/validate.ts
instead: concepts/pages/page-variables.md, concepts/pages/page-parameters.md, concepts/pages/loading-states.md
---

# Page lifecycle — the order a page runs in when it opens, and what is thrown away when it closes

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page lifecycle.
- **What it is:** the order a page runs in when it opens, and what is thrown away when it closes.
- **Shape:** It stores no config of its own. What matters is the sequence of calls, and the order they have to happen in.
- **Not to be confused with:** `concepts/pages/page-variables.md`, `concepts/pages/page-parameters.md`, `concepts/pages/loading-states.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
**The order itself is stored nowhere.** There is no lifecycle setting on a page and no key
that says what runs when — the sequence below is what the platform does, identically for every
page, and it cannot be reordered or opted out of.

What the page stores about it is one list: its trigger entries, at `properties.interactions.events`,
one entry per wired chain, each tagged with an `eventType`. Three of those types are lifecycle
triggers — `onPageLoad`, `onPageFocus` and `onPageBack` — and `update_event_actions` assembles
the entry, so treat that path as somewhere to READ back, never to write by hand. The same list also
carries the MQTT and walkthrough entries; the verb accepts those three lifecycle triggers and the
three MQTT and walkthrough ones, and refuses any other name, suggesting the nearest one.

Everything else that changes what happens during the sequence is stored on something other than
the page, and each is written through its own verb:

| what you want to change | where it is stored | what writes it |
|---|---|---|
| whether a data source runs when the page opens | the data source's `advancedOptions.timing.runQueryOnPageLoad` and `advancedOptions.runBehaviour` | `create_data_sources` / `update_data_sources`, as `settings.timing.runQueryOnPageLoad` and `settings.runBehaviour` |
| whether it refreshes when the visitor comes back | the data source's `advancedOptions.refetchOnWindowFocus` | the same verbs, as `settings.timing.refetchOnWindowFocus` |
| what a variable starts at | the page's own `pageVariables` map | `create_page_variables` / `update_page_variables` |
| whether an embedded module restarts when it is hidden | the Module block's `content.rememberStateWhenHidden` | `apply_page_edits` |
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**The order, once, when a page opens.** Steps 3, 4 and 5 are one synchronous setup — nothing
runs between them, and none of the three ever happens again for the life of the page.

1. **The page's definition arrives.** Nothing below exists until the interface record, the page,
   its namespaces and its custom blocks have all loaded. This is the only whole-page wait there is
   and it covers DEFINITIONS only — no data-source result is ever waited on, at any point, by
   anything. A page that sits on its loader forever could not be loaded at all: wrong address,
   deleted page, no access. A slow query never looks like that.
2. **Page inputs and page params are resolved**, before any page state exists. That ordering is
   what lets a variable's starting value read an input, and it does not work the other way round.
   An input is filled from the query string (only names declared in the page's input schema are
   read out of it), from a single-parameter blob, and from whatever handed the page its
   inputs directly — a module's inputs, an embedding block — and that direct value wins over the
   URL. **The input schema's defaults are layered underneath all of that in the builder and in
   preview, and NOT in the published app**, so an input that is always filled while you are working
   can arrive empty once the page ships. Page params are settled separately and earlier: they are the
   values in the page's own address, worked out from the path before the page is built, and they
   are never read out of the query string.
3. **Every block's starting state is built** from the page's stored blocks.
4. **Page variables are evaluated — once, and never again.** A starting value can read blocks, page
   inputs, page params and the app-level state. It can read no data source, none of this page's
   other variables, no page function and no method at all: those are all empty at this moment by
   construction. A variable seeded from a data source is therefore empty FOREVER, not empty until
   the query returns. Set it from an action on the data source's `onSuccess` instead.
5. **Page functions are registered and the page-load queue is seeded.** A data source joins the
   queue when its `settings.timing.runQueryOnPageLoad` is true AND its `settings.runBehaviour` is
   `automatic` or was never set. One marked `manual` with the same flag is held aside instead,
   waiting for an action to trigger it — so `runBehaviour` on its own does not tell you whether
   something runs on load.
6. **Every block is mounted, and each one asks for the sources IT reads.** A block carries the
   set of sources referenced in its own config — its bindings, not its event handlers — and on
   mount it queues every one of those that is not `manual`, whether or not that source has
   `runQueryOnPageLoad` on. So the queue from step 5 is not the whole story: this is a second,
   later wave, and for a source whose flag is off it is the ONLY wave.
   The page is now built and on screen with no data in it: a table shows its empty state, a chart
   no series, a bound text block a blank. There is no way to hold the page back until data is
   ready.
7. **`onPageLoad` fires**, from a plain mount effect with nothing awaited. **No page-load data
   source has returned**, so any expression in that chain that reads a data source resolves to
   nothing. Use it only for work that needs no data.
8. **The queue drains in tiers.** A source is released once everything it depends on has finished,
   so a feeder runs before its dependant; each block re-renders as its own result lands. While a
   source is refetching, its previous result stays on screen rather than blanking.

**`onPageFocus` is the other trigger, and it is not part of opening.** It arms a tenth of a second
after the page mounts and then fires when the browser tab or window regains focus — on a native
app, when the screen is re-focused in the navigation stack. Tabbing back can produce two of them
for one gesture, so keep its chain safe to run twice.

**`onPageBack` is the device back press, and it is not part of opening either.** It fires on a
native app when the person presses the Android back button while this page is the one on screen;
on the web, and on iOS, it never fires. Wiring it changes what back does: the press no longer
closes the page, and the person stays where they are unless the chain itself navigates — end it
with `navigateBack` to let them leave after the work, or with nothing to keep them on the page.

**When the visitor leaves.** Navigating to another page unmounts this one, and that is the whole
teardown. There is nothing to configure and nothing that persists:

- **The page's state goes with it** — page variables, block state, every data-source result. Coming
  back gives you starting values again.
- **Everything it was listening to is unhooked**, including its inbound-event channel: anything
  holding "send an event to this page" stops reaching it.
- **A request already sent is not called off.** It finishes at the server and its result is
  discarded, because there is no longer a page to put it in. So a save fired on the way out may
  well land — you just cannot make anything depend on it.
- **There is no leave event.** Nothing fires on the way out. Work that must happen before someone
  leaves hangs off the thing that takes them away — the button, the navigate action — never off the
  page. The one exception is the Android back button: `onPageBack` runs INSTEAD of the leave, so
  its chain must do the work and then navigate itself. The iOS back swipe and the header's back
  arrow are not covered by it.

**Where to hook in.**

| what you want | the call |
|---|---|
| something to run when the page opens | `update_event_actions`, target `{kind:'page', id}`, event `onPageLoad` — as a step inside `apply_page_edits` when the page is the one you are already editing |
| something to run after a query lands | `update_event_actions`, target `{kind:'data_source', id}`, event `onSuccess` or `onFailure` — as a step inside `apply_page_edits` when this page owns the source; a source owned by the app (the global page) or by another page is refused there, so wire it with the STANDALONE tool |
| a query to run as the page opens | `update_data_sources` (or `create_data_sources`) with `settings.timing.runQueryOnPageLoad: true` and `settings.runBehaviour: 'automatic'` |
| something to run when the person presses the Android back button, in place of leaving | `update_event_actions`, target `{kind:'page', id}`, event `onPageBack` — end the chain with `navigateBack` unless the page must keep them |
| to know what is already wired to a trigger | `get_interaction_options` for `{kind:'page', id}` — it returns every page trigger and how many chains each already has |
| to know which queries run on load | `get_data_sources` in detail mode; `settings.timing.runQueryOnPageLoad` is on each one. The list mode returns `runBehaviour` only, which does not answer it |
| to know the order the queue drains in | `get_dependency_graph` — an edge A→B means A depends on B, so B is released first |
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageLifecycle/ai/validate.ts -->
— none
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Nothing on this sheet is converted, because nothing on it is stored. The two conversions that
happen DURING the sequence belong to the things being converted: a query-string value is parsed
into the type the input schema declares at step 2, and a variable's starting text is coerced to
its declared type at step 4. Both are written up where those values live —
`concepts/pages/page-parameters.md` and `concepts/pages/page-variables.md`.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
**Wiring a chain to `onPageLoad` adds one entry to the page's trigger list and changes nothing
else.** No block starts behaving differently, no query is added to the queue, and the page does not
wait for the chain — it is fired and forgotten. Removing the chain removes the entry; anything it
had already done to the page's state stays done.

**Turning `runQueryOnPageLoad` on moves that source into the queue**, which means it now runs at
step 8 of every load, in its dependency tier, **whether or not any block is reading it** — that
last part is the whole point of the flag, and the only thing it buys you.

Turning it off does not mean the source sits idle. Any block that READS it queues it on mount
anyway (step 6), so for the ordinary case — a table bound to a source — the rows arrive either
way. The flag changes WHEN, not WHETHER: on, it is asked before the blocks mount; off, it is asked
after the block that needs it appears. A source no block reads is the real difference: with the
flag off, only an action or a block method ever runs it.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
This is a sequence, not a set of keys. The verbs are in *Working with it*; nothing has to be resolved before you start.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**Run something the moment the page opens — a step inside apply_page_edits**

```
{
  "step": "update_event_actions",
  "edits": [
    {
      "target": { "kind": "page", "id": "e_page_orders" },
      "event": "onPageLoad",
      "mode": "append",
      "actions": [ /* the chain */ ]
    }
  ]
}
```

**Run something AFTER a data source lands — the standalone tool, which takes any source; inside apply_page_edits only a source this page owns is accepted**

```
{
  "tool": "update_event_actions",
  "edits": [
    {
      "target": { "kind": "data_source", "id": "ds_orders" },
      "event": "onSuccess",
      "mode": "append",
      "actions": [ /* the chain */ ]
    }
  ]
}
```

**Put a data source in the page-load queue**

```
update_data_sources({
  "edits": [
    {
      "id": "ds_orders",
      "set": {
        "settings": {
          "runBehaviour": "automatic",
          "timing": { "runQueryOnPageLoad": true }
        }
      },
      "pageIds": []
    }
  ]
})
```

**What a wired trigger looks like when you read the page back**

```
"interactions": {
  "events": [
    { "id": "evt_9fK2p", "eventType": "onPageLoad", "action": { "id": "act_Q7x1m", … } }
  ]
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**On the canvas the event fires and the actions do not.** This is the single most common "my page
load does nothing". Interactive mode is off by default on the builder canvas and every action
dispatched by the load chain is dropped on the floor — the event itself still fires and its
conditions still evaluate, so nothing looks wrong. Preview and the published app always run them.

**Changing a query parameter does NOT rebuild the page.** The inputs update in place: any binding
that reads the input recomputes, and a data source whose payload carries it re-runs on its own
because its request changed, keeping the old result visible until the new one lands. What does NOT
happen is a fresh load — page variables keep whatever they currently hold rather than going back to
their starting values, and `onPageLoad` does not fire again. If you wanted a full reset you have to
do it yourself.

**On the web, coming back to a page always re-hits the network.** Every data source refetches when
it mounts, cache or no cache, so nobody is ever shown a previous visit's data. So does merely
returning to the browser tab: a source refreshes on window focus unless its
`settings.timing.refetchOnWindowFocus` is explicitly `false`. That is on by default, and it is a
second reason a chain on `onSuccess` can appear to run out of nowhere.

**In the published app, a page that throws while rendering rebuilds itself.** That is a fresh load
— fresh variables, a fresh `onPageLoad` — and it happens for the same error at most twice before
the failure is left on screen. The builder canvas and preview do not do this, so an error that
looks self-healing in the app looks fatal while you are building it.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `Page lifecycle` — Attaching data-dependent work to `onPageLoad`. It fires while every page-load query is still outstanding, so any expression in that chain that reads a data source’s result resolves to nothing. Attach it to the data source’s own `onSuccess` instead.
- `Page lifecycle` — Looking for a leave, unload or before-leave trigger to save unsaved work. There is no such event: unsaved form input is lost silently when someone navigates away. Put the save on the action that navigates. `onPageBack` is not one — it covers only the Android back button, and it replaces the leave rather than running before it.
- `Page lifecycle` — Wiring `onPageBack` with a chain that never navigates, on a page that is not meant to hold the person. The Android back button then does nothing on that page, and on the first page of the app it no longer leaves the app either.
- `Page lifecycle` — Assuming a page-load data source has a guaranteed position. The queue drains in dependency tiers, and two sources that depend on nothing are released together — if one genuinely needs the other to finish, wire the second to the first’s `onSuccess` rather than hoping.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**A module runs the whole sequence again, inside its host.** Every module placed on a page is a
page in miniature: its own starting block state, its own variables evaluated once, its own queue,
and its own `onPageLoad`. A page with three modules on it fires four load events, and each chain
sees only its own page. The module's fires LATER than the host's, once its definition has resolved,
so there is no way to order one against the other. Two blocks pointing at the same module are two
instances and two events.

- A module's inputs are what its inner page's variables get to read at step 4, in place of a URL.
- Modules used on the page are fetched ahead of time as the host loads, so opening one is quick.
  While a module is still resolving it renders as blank space, not as a spinner.
- Setting the Module block's `content.rememberStateWhenHidden` keeps its state alive while it is
  hidden, so showing it again does not restart any of this. With the flag off it restarts — but a
  hide/show faster than about a fifth of a second reuses the old state anyway, so "it did not
  re-run" is not proof the flag is set.

**Mobile apps do not tear the page down.** A native screen stays alive in the navigation stack when
you navigate away, so coming back re-runs nothing: state is exactly as you left it and data is
exactly as stale. The one thing that can refresh is a data source whose
`settings.timing.refetchOnWindowFocus` is explicitly `true` — the polarity is inverted from the
web, where the same key is an opt-OUT and refreshing is the default.

**Nothing else is different across the three surfaces.** The builder canvas, preview and the
published app run the same order, fire the same events and evaluate variables the same once. What
differs is only what an action is allowed to do (the canvas swallow), whether input defaults are
filled (builder and preview yes, published no), and whether a render error rebuilds the page
(published only).
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `concepts/pages/loading-states.md`
- `concepts/pages/mobile-appearance.md`
- `concepts/pages/page-parameters.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->