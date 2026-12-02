=== concepts/pages/page-settings ===
---
title: 'Page settings — a page or module''s own identity keys, and the save that writes them all at once'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageSettings/ai/validate.ts
instead: concepts/pages/custom-code.md, concepts/pages/page-parameters.md, concepts/pages/page-events.md
---

# Page settings — a page or module's own identity keys, and the save that writes them all at once

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Page settings.
- **What it is:** a page or module's own identity keys, and the save that writes them all at once.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `concepts/pages/custom-code.md`, `concepts/pages/page-parameters.md`, `concepts/pages/page-events.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
Every key on this sheet hangs directly off `properties` on the page entity — `properties.name`,
`properties.documentTitle`, `properties.description`, `properties.eligibleOverrides`,
`properties.flags.shouldUseBuiltDependencies`. There is no `settings` object in storage.

**"Page settings" is the name of a PANEL, not of a stored shape**, and that is the single most
useful thing to know before looking for it. The panel writes fifteen things and twelve of them
are somebody else's subject:

| what the panel calls it | where it really lives |
|---|---|
| URL, privacy, permissions | the page's address and access — a routing subject, and permissions are not on the page at all |
| inputs, outputs, output values | `concepts/pages/page-parameters.md` |
| events, inbound events, interactions | `concepts/pages/page-events.md` — except the keyboard shortcuts arm of `interactions`, which is its own subject |
| custom code | `concepts/pages/custom-code.md` |
| parent folder | the page's place on the folder tree — and this one is on the form type and read by nobody |
| transition behaviour | the app record, not the page — see below |
| name, document title, overridable blocks | this sheet |

Three more keys are on this sheet and on no panel at all: `description`, `pageTitle` and
`flags`.

**A save crosses TWO entities.** The page gets `name`, `documentTitle`, `customCode`,
`interactions`, `events`, `inboundEvents`, `inputSchema`, `outputSchema`, `output`,
`slug`, `publicAccess` and `eligibleOverrides`. The APP RECORD gets the page's permissions,
its public flag, its slug again, its transition behaviour and a refreshed navigation menu, each
keyed by the page's id. So a setting that is missing from the page is not necessarily unset — it
may simply live on the app record, and permissions are the case that catches everyone: there is
no readable permissions key on a page, ever.

**Reading it back gives you a different address from the one you write.** You write
`properties.<key>`; `get_page_outlines` with `view: "settings"` hands the whole bag back under
`settings` — every page-level key, verbatim, including keys nothing documents. Two things move
on the way out. `componentType` is served separately as `kind`, and the two schemas are served
separately inside `declares`, while both ALSO stay in `settings` in their raw form. And the
page's name is served at the top of the answer as `pageName`, taken from the entity wrapper when
it has one and from `properties.name` only otherwise — so a page can report one name and store
another.

**`view: "tree"` returns no settings at all.** A reader that asked for the tree and saw no
`documentTitle` has not learned that the page has none.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
Use the narrow write that owns each setting. Do not rebuild the settings form.

- **update_pages** — `{ pageId, set: { name } }` renames a page and touches nothing else. It is
  the name-and-address verb. Pass `path` or `slug` in the same `set` to move the page instead;
  the two are independent.
- **update_page_settings**, as a step of `apply_page_edits`, sets `documentTitle` and
  `description` on a page or module. Omit a field to preserve it. Pass `null` to clear it. The
  step trims a title and updates its dependency data in the same write; never send dependency data
  yourself. A module stores the title and its dependencies, but an embedded module does not own the
  browser tab, so its title does not replace the host page's title.
- **create_pages** mints `name` and `flags.shouldUseBuiltDependencies: true` and writes none of
  the others, so a brand-new page has no document title, no description and no overridable-block
  list.
- **update_page_contracts** writes `eligibleOverrides` on a template component's own page, refusing
  any id that is not an overridable child of that page.
- **Nothing writes `flags`.** A person still sets them in the builder.

**Reading is fully served.** `get_page_outlines` with `view: "settings"` returns every
page-level key exactly as stored, known or not, except that a very long string comes back as
`{length, sha256, head}` until you name its path in `fullValues`. That is how you check what a
page holds today, and on this sheet it is the whole evidence available — none of these keys shows
up on the canvas.

**What a rename actually gives you back.** Page names are unique across the app and nothing
stores that fact, so the verb reads every page's name before it writes. An empty name is refused.
A name already taken is **adjusted rather than refused**, and the adjustment comes back as a
warning — so read the result instead of assuming the name you asked for is the name you got.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageSettings/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `description` | text |  |  | Free text about the page. Set it with `update_page_settings`; pass null to remove it. On an ORDINARY page nothing reads it. On a WALKTHROUGH page it is live: it is the description shown in the walkthrough's identity settings. Treat it as a note to other makers on a page, and as a real field on a walkthrough. |
| `documentTitle` | text |  |  | The browser tab's text for this page. It accepts a `{{ … }}` binding, so a detail page can title itself from whatever it loaded. This is the only tab-title key there is. It is stored TRIMMED, and an absent title is stored as the empty string rather than left out — so `""` is what "no title" looks like on a saved page, and a page that has never been saved from the settings panel simply has no key at all. The two are not distinguishable by anything that reads it. Set or clear it with the `update_page_settings` step of `apply_page_edits`. The step trims the title, derives every dependency a binding needs, and removes the old dependency when the title is cleared. Read it back with `get_page_outlines` at `view: "settings"`. |
| `eligibleOverrides` | list |  |  | A list of block ids on a TEMPLATE COMPONENT page that its author is willing to let a consumer restyle. It means nothing on an ordinary page. Each id must be a block on this page's base device and must not be the page's root block; anything else in the list is DROPPED, silently, the next time the settings panel is saved — including ids for blocks that have since been deleted. This is the set a consuming TemplateComponent block is allowed to key its own overrides against. Write it with `update_page_contracts` `eligibleOverrides`, which refuses an id that is not an overridable child of the page. `get_template_component_options` returns this list per template as `eligibleOverrides`, each with the child's exact type, and leaves out an entry for a block that no longer exists. It is always written on a settings save, never omitted — an author who has designated nothing gets an empty list stored rather than an absent key. |
| `flags.shouldUseBuiltDependencies` | boolean |  |  | Says that this page's saved list of what-depends-on-what is complete and can be trusted, so the app uses it instead of working the dependencies out again while the page runs. **Every page created by the builder or by `create_pages` is created with this `true`**, and it should stay that way — it is a performance switch, not a feature. Turning it off, or leaving it out, sends the app back to computing dependencies at runtime. The page still works; it just does more work on every load. The only place a person can change it is the builder's developer options, and no verb writes it. |
| `name` | text | no | yes | A binding here is dead config — the name is read straight off the stored page by the builder tree and by the rename verb, with no expression pass, so a `{{ … }}` is stored and shown as its own literal text. What the page is CALLED in the builder — the page switcher, the layers tree, the settings header. It is not the browser tab (`documentTitle`), not the address (the slug), and nothing a visitor ever sees. Rename it with `update_pages` and pass only `name`; the address is untouched. Page names are unique across the whole app, and nothing stores that fact — the rename verb reads every page in the app to enforce it. **A name already taken is not refused; it is ADJUSTED**, and the adjusted name comes back as a warning, so the name you asked for is not always the name you got. Read the result rather than assuming. An empty or whitespace-only name IS refused. Reading it back gives you a slightly different answer from the one you wrote. A page read serves the name from the entity WRAPPER when it has one and falls back to `properties.name` otherwise, so a page can report one name while storing another. The stored one is what the rename writes. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
Two of these keys are converted on the way in. The shared page-settings edit
owns the document-title conversion. The builder also uses it.

| key | what the stored value becomes |
|---|---|
| `documentTitle` | trimmed. Passing `null` stores `""` and removes the title's old dependency entry. A `{{ … }}` inside it survives the trim and is resolved when the page runs |
| `eligibleOverrides` | filtered against the page's real blocks. Any id that is not a block on the base device, and the page's root block, are removed; an absent list becomes `[]` |
| `name` | uniqued against every other page name in the app, then written as given. Only the rename verb does this — a name arriving any other way is stored untouched, duplicate or not |
| `description`, `pageTitle`, `flags.*` | nothing. Read exactly as stored |

**The same save also converts keys this sheet does not own**, because it writes the whole form
every time. A person who changes only the page's name still causes the document title to be
trimmed, both parameter envelopes to be rebuilt into their fixed shape with their dynamic flag
forced off, the overridable-block list to be re-filtered, and an empty permissions entry to be
created on the app record. So "only the name changed" is never a safe thing to report after
someone has used that panel.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
**A rename changes what the builder calls the page and nothing else.** Not the address, not
any link, not the browser tab. Every binding, every navigation target and every stored reference
keeps working, because none of them addresses a page by its name.

**A document title changes the browser tab, and it also changes what the page WATCHES.** When the
title holds a binding, the page stores what that binding reads so it knows when to recompute.
`update_page_settings` derives that data. Clearing the title removes its old entry.

**Turning on the built-dependencies flag changes nothing you can see and a lot you cannot.** It
tells the app to trust the page's saved list of what-depends-on-what instead of working it out
again on every load. On a page the verbs built, that list is correct and the flag is pure speed.
On a page assembled by hand it is a claim with nothing behind it, and the app will stop
recomputing bindings that should still update.

**Saving the settings panel changes the APP RECORD too**, and two of those changes are worth
knowing about because nothing shows them:

- the page gets an entry in the app's per-page permissions map whether or not anyone configured
  permissions — an empty object is what "no permissions" looks like once a page has been saved;
- the entity's entry in the app's component directory keeps its real kind. Saving a module keeps
  `MODULE`; saving a page keeps `PAGE`.

`update_page_settings` can write the permissions entry and resolves its names from the live
permission-group catalogue first, but only for a PAGE. A module's embedded runtime does not enforce
the module record's per-page permission map, so the step refuses `permissions` for a MODULE
instead of storing a rule that does nothing. Module public/private security is a separate setting.
It also writes a MOBILE page's transition behaviour (`pageTransitionBehavior`), and refuses it on
a module or on an app that is not MOBILE, where nothing would read it.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->

No key here points at another entity, so there is no id to fetch first.

<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->

**The identity keys, as they sit on a saved page**

```
"properties": {
  "name": "Order details",
  "documentTitle": "Order {{ ds_orders['data']['id'] }}",
  "flags": { "shouldUseBuiltDependencies": true }
}
```

**What a page saved from the settings panel looks like with nothing filled in**

```
"properties": {
  "name": "Untitled page",
  "documentTitle": "",
  "eligibleOverrides": []
}
```

**Renaming — the one setting a verb can change**

```
update_pages { edits: [ { pageId: "<pageId>", set: { name: "Order details" } } ] }
```

<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**You will meet a key in a settings read-back that you must never write.** `pageTitle` is
declared on the stored page and appears in a settings read; no panel offers it, no save writes it
and nothing reads it. The live browser-tab key is `documentTitle`. If you find `pageTitle` on a
page, leave it exactly where it is and set `documentTitle` instead.

**The builder's settings save overwrites; the tool patches.** Whatever the panel hands its save is
written to every one of the twelve page keys. The `update_page_settings` step does not call that
whole-form save. It applies only the fields present in the request through shared edit functions,
so omitted fields remain unchanged. The same patch path accepts a page or a module and never changes
its `componentType`.

**Transition behaviour is stored on the app record and only when it is not the default.** Choosing
Default REMOVES the page's entry rather than storing the word "Default", so an absent entry and a
deliberate default look identical — which they are. `update_page_settings` behaves the same way:
`pageTransitionBehavior: "default"` or `null` removes the entry. What each value looks like on the
phone, and how it combines with a navigation's own transition, is in
`concepts/pages/mobile-navigation-patterns.md`.

**A description does nothing on an ordinary page and something on a walkthrough.** Set or clear it
with `update_page_settings`. The only thing that reads it back is a walkthrough's identity settings.
On an ordinary page, treat it as a note to other makers.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `description` — Writing a description to explain a page to whoever visits it. It never reaches a visitor and never reaches the tab, the address bar or any search engine. For the tab use `documentTitle`.
- `documentTitle` — Writing the stored dependency entry yourself. Pass only the title to `update_page_settings`; it derives or removes the dependency in the same write.
- `eligibleOverrides` — Adding an id here and expecting a consumer to be able to override it right away. The list is filtered against the live block tree on every save, so an id that does not name a real non-root block on this page is gone by the time anyone looks, and nothing reports the drop.
- `flags.shouldUseBuiltDependencies` — Setting it `true` on a page you assembled by hand outside the verbs. The flag is a CLAIM that the saved dependency list is complete; it does not build one. On a page whose list is missing or stale, the app trusts the claim and stops recomputing, so bindings that should update simply stop updating and nothing is reported.
- `name` — Renaming a page to change its URL. The name and the address are completely separate — a rename leaves every link working and changes only what the builder calls the page. To move a page, pass `path` or `slug` to the same verb instead.
- `Page settings` — Looking for a page's permissions on the page. There is a `permissions` key on the stored page type and nothing has ever written it — permissions live on the APP RECORD, keyed by page id. Reading the page, finding nothing and concluding the page is unrestricted is wrong in both directions.
- `Page settings` — Treating "page settings" as one writable thing. It is a panel spanning six subjects. Use update_pages for a page name and address, and the update_page_settings step for documentTitle, description and customCode on a page or module. Permission requirements are PAGE-only.
- `Page settings` — Reporting that only one setting changed after a person saved the settings panel. That save rewrites all twelve page keys and touches the app record as well, so the document title gets trimmed, both parameter envelopes get rebuilt, the overridable-block list gets re-filtered and a permissions entry appears — none of which anyone asked for.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Checking your work.** Read the page back with `get_page_outlines` and
`view: "settings"`. Nothing on this sheet appears on the canvas, in the layers tree, or in the
tree view of the outline — the read-back is the only evidence there is. If you asked for a rename,
compare the name you asked for against the one that came back, because a collision is adjusted
silently apart from the warning.

**Telling a person what to do, when no verb can do it.** `flags` still need a hand-off. A useful
hand-off names the panel field and exact value.

**Why the panel and this sheet disagree about what a "page setting" is.** The panel groups things
by where a maker expects to find them; storage groups them by what reads them. A reader looking
for the URL, the permissions, the inputs, the events or the custom code is in the right panel and
the wrong sheet — the sheets that own those keys own their conversions too, and they are the ones
to trust when the two differ.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `concepts/interface-record/identity-and-type.md`
- `concepts/pages/custom-code.md`
- `concepts/pages/mobile-appearance.md`
- `concepts/pages/mobile-navigation-patterns.md`
- `concepts/pages/page-events.md`
- `concepts/pages/page-parameters.md`
- `concepts/pages/page-templates.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->
=== concepts/data-sources/run-behavior-and-triggering ===
---
title: "Data-source run behavior — when and how a source fetches"
type: reference
surface: concept
---

# Data-source run behavior — when and how a source fetches

A data source does NOT hold data until it RUNS. Before you bind to a
source or chain steps after triggering it, know what makes it run and
whether its data exists yet. Two independent settings decide this, both
under `properties.advancedOptions`.

## Axis 1 — `runBehaviour`: the decider

`properties.advancedOptions.runBehaviour` is the single key that says
whether a source runs on its own or only when told to.

| Value | Meaning | Runs on its own? |
|---|---|---|
| `"automatic"` | Reactive source | Yes — see "when automatic runs" below |
| `"manual"` | Trigger-only source | No — only via `controlDataSource` / `{{ ds.trigger() }}` |
| *(key absent)* | — | Treated like automatic for running|

Enum values are exactly `manual` / `automatic` — lowercase.

## Axis 2 — `timing.runQueryOnPageLoad`: run at page load?

`properties.advancedOptions.timing.runQueryOnPageLoad` (boolean,
default `false`) decides whether the source is fired when the page first
loads.

This axis is SEPARATE from `runBehaviour`. Their combination is the
whole story:

- automatic + `runQueryOnPageLoad:true` → runs at page load, and again
  on every reactive trigger below.
- automatic + `runQueryOnPageLoad:false` → does NOT run just from page
  load; runs when a rendered block references it, or on input change.
- manual + `runQueryOnPageLoad:false` → runs ONLY on explicit trigger.
- manual + `runQueryOnPageLoad:true` → runs ONCE at page load (it is
  seeded as an initial manual trigger), then only on explicit trigger.
  It still never reacts to input changes.

## When an AUTOMATIC source runs (the key absent counts as automatic)

Any of these fires it:

1. **Page load** — only if `runQueryOnPageLoad:true`.
2. **A consumer renders** — when a block OR a page function that
   references the source (through its `dataSourceIds`) mounts, the
   source is staged and run, even with `runQueryOnPageLoad:false`. A
   page function's own data-source reads subscribe it the same way a
   rendered block does — it does not need to be bound by any block on
   the screen. This is why most automatic sources fetch without any
   page-load flag: something reading them, a block or a function, does.
3. **Its inputs change** — see reactive re-run below.
4. **Window refocus** — a source that has already loaded refetches when
   the user returns to the tab, unless turned off (see `refetchOnWindowFocus`).
5. **On a timer** — if `runQueryPeriodically` is on (see polling).
6. **A `controlDataSource` trigger** — for an already-loaded automatic
   source this is a cache invalidation + refetch, not a fresh call. Full
   branch table lives in `actions/control-data-source.md`; do not
   restate it.

## When a MANUAL source runs — and the trap

A manual source runs ONLY when triggered: a `controlDataSource` action
with `method:"trigger"`, or the script method `{{ myDs.trigger() }}`.
 See
`actions/control-data-source.md` for the trigger payload.

The trap: a manual source referenced by a block returns NOTHING until
triggered. Binding a block to a manual source and expecting data to
appear on load is a silent empty render. If the user wants data on the
screen without a button press, the source must be automatic (or manual
with `runQueryOnPageLoad:true`) — confirm which, don't assume.

## Reactive re-run on input change

Only automatic sources, and sources with the key absent, form the reactive dependency graph;
manual sources are excluded. So when
an automatic source's resolved inputs change — because a value it binds
to (another source's data, a block value, `pageInputs`) changed — it
re-runs by itself. A manual source with the same binding does NOT
re-run; its old result stays until the next explicit trigger. The
`dpOn` / `dataSourceIds` wiring that drives this is bookkept
automatically — see `concepts/dependency-bookkeeping.md`.

## The run-behavior keys (all under `advancedOptions`)

| Key | Type | Effect |
|---|---|---|
| `runBehaviour` | `"automatic"` / `"manual"` | The decider above. Absent behaves like automatic. |
| `timing.runQueryOnPageLoad` | boolean (def false) | Run at page load. |
| `timing.runQueryPeriodically` | boolean (def false) | Poll on an interval. |
| `timing.runQueryPeriodInterval` | number (ms) | Poll period; used only when `runQueryPeriodically` is true and > 0. |
| `refetchOnWindowFocus` | boolean (def true) | Refetch an already-loaded source when the tab regains focus. |
| `queryDisabled` | condition object | When it evaluates truthy the source does NOT fire (run gate). |
| `queryDisabledMessage` | string | Snackbar shown while `queryDisabled` blocks the run. |
| `retryEnabled` | boolean | Turn retry-on-failure on/off explicitly. |
| `retryCount` / `retryDelay` / `retryBackoffFactor` | number | Custom retry shape (only when `retryEnabled:true`). |
| `useDirectApi` | boolean (def false) | Call the source straight from the client. |

`queryEnabled` also exists but is internal-only (entity data sources
forward a block's visibility condition through it) — do not write it by
hand.

## Caching, refetch, polling, retry (how the keys land)

Under the hood a run is a react-query fetch; these keys become its query
options:

- **Caching / refetch:** a result is cached. Re-triggering an
  already-loaded automatic source invalidates the cache and refetches
  (detail in `actions/control-data-source.md`). When an automatic
  source's inputs change back to values it fetched a few seconds ago,
  the cached result is shown with no call — and `onSuccess` still fires
  for it, so `onSuccess` means "a result for these inputs is shown".
- **Window focus:** `refetchOnWindowFocus` defaults true on web; only an
  explicit `false` disables it. (Native mobile defaults it OFF and
  refetches only sources that opt in with `true`.)
- **Polling:** `runQueryPeriodically:true` + `runQueryPeriodInterval>0`
  → refetch every N ms, even when the tab is inactive.
- **Retry:** if `retryEnabled` is unset, the default depends on type —
  automatic sources retry once (delay ~1500 ms, backoff ×2, capped 30 s);
  others do not retry. `retryEnabled:false` → no retry; `retryEnabled:true`
  → your `retryCount`/`retryDelay`/`retryBackoffFactor`.

## The run gate — `queryDisabled`

`queryDisabled` holds a condition object (same shape as visibility /
`runCondition` — see `ai-editing/condition-objects.md`). While it evaluates truthy,
an automatic source is treated as finished WITHOUT fetching, and
`queryDisabledMessage` (if set) shows a snackbar. Use it to hold a fetch
back until inputs are ready (e.g. a filter is chosen) instead of firing
with empty inputs.

## Pagination / infinite loading

Some sources load page-by-page through an infinite-query path instead of
one fetch. This is NOT a free-standing config key — it is decided by the
source's resource and inputs:

- fetch-records with `inputs.numberOfRecordsToFetch: "MULTIPLE"` → infinite.
  `"SINGLE"` → one plain fetch.
- Audit, standard-entities-fetch, analytics-query-reports, and
  call-automation resources → always infinite.

Consequence for binding: an infinite/list source wraps its rows inside
an envelope (`['data']['objects']`, etc.) — bind the inner array, never
the envelope, and confirm the path against the schema. See
`concepts/data-source-output-schema.md`.

## Sequencing — a fetch is async (the part agents get wrong)

Triggering a source does not mean its data is present on the next line.
The reliable "the data arrived" signal is the source's own `onSuccess` /
`onFailure` events — put anything that must react to fetched data THERE,
not in the actions chained after the trigger. See
`concepts/data-source-events.md` and, for the exact resolve timing of each
trigger path, `actions/control-data-source.md`.

Only two paths make chained-after-trigger steps see fresh data: a
**manual** run and an **already-loaded automatic** refetch (both resolve
after the run). An automatic source that has NOT loaded yet resolves at
staging time — before the fetch — so a next step reads stale/empty data.

## Common mistakes

- Binding a block to a **manual** source and expecting data on load — it
  stays empty until triggered. Make it automatic, or trigger it.
- Assuming a just-triggered source's data is ready in the very next
  chained action — only the manual and already-loaded-automatic paths
  guarantee that; otherwise use the source's `onSuccess` event.
- Expecting a **manual** source to re-run when its inputs change — it
  does not; only automatic sources, and sources with the key absent, are reactive.
- Firing an automatic source with empty inputs when it should wait — gate
  it with `queryDisabled` instead.
- Writing `runBehaviour` in the wrong case or a made-up value — the only
  valid values are `manual` and `automatic`.

