
---
title: 'Loading states — the skeleton a page shows in place of its body while a placement of that page is loading'
type: reference
surface: concept
generatedFrom: packages/carbon/src/no-code/concepts/pageLoadingStates/ai/validate.ts
instead: blocks/loader.md, blocks/template-component.md, concepts/data-binding.md
---

# Loading states — the skeleton a page shows in place of its body while a placement of that page is loading

## Identity

<!-- gen:identity source=sheet input -->
- **Feature:** Loading states.
- **What it is:** the skeleton a page shows in place of its body while a placement of that page is loading.
- **Shape:** Configured by writing the keys below.
- **Not to be confused with:** `blocks/loader.md`, `blocks/template-component.md`, `concepts/data-binding.md`.
<!-- /gen -->

## How it is stored

<!-- gen:authored-storage source=knowledge.ts -->
One key, `properties.loader`, holding a single block id. Not a collection, not a
list — a page has at most one.

```
properties.loader = "loader_root_id"
```

`loader_root_id` is a fixed name rather than a minted id: every skeleton generated today pins the
root to that exact string, which is how you recognise this feature in an outline. A page built
before that was pinned can still carry some other id here, so read the value rather than assuming
it.

**The blocks it names live in the ordinary `properties.blocks` map**, alongside the page's real
blocks. What separates them is that the root is stored with no parent and marked as a root block,
so nothing under `layout` reaches it — which is why the subtree never appears in the page's own
view, and why `get_page_outlines`'s tree view returns it under `unreferenced` rather than in the
tree. A block belongs to the skeleton only by sitting inside that subtree; there is no per-block
flag saying so.

**In a flat page export the key sits at the ROOT**, as `loader`, with no `properties` in front
of it. Comparing a live page against an export means looking at two addresses for one thing.
<!-- /gen -->

## Working with it

<!-- gen:authored-working source=knowledge.ts -->
**There is no call here that creates one, and this is a real gap rather than a
verb nobody has got to yet.** The skeleton is built by copying the page's body and replacing each
piece of real content with a placeholder sized to match — measured against the page as it is
actually drawn on a screen. Nothing reachable from here has a drawn page to measure, so no call
can produce the subtree, and the pointer is worthless without it.

What you CAN do:

- **Read it.** `get_page_outlines` with `view: "settings"` returns `loader` verbatim. With
  `view: "tree"` the subtree comes back under `unreferenced`, which is where you see how big it
  is and what is in it.
- **Edit the skeleton once it exists.** Its blocks are ordinary blocks in the page's block map, so
  `apply_page_edits` reaches them by id like any other — `update_blocks` to restyle a
  placeholder, `create_block` into the subtree to add one.
- **Leave the pointer alone.** Do not write it, do not clear it, do not repoint it.

If a page needs a skeleton it does not have, that is a request for a person in the builder, not a
call. Say so rather than writing the key.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/carbon/src/no-code/concepts/pageLoadingStates/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `loader` | text | no |  | A binding here is dead config — page properties are read exactly as stored — no expression pass runs over them, so a `{{ }}` written here is kept as that text and matched against block ids, where it names nothing. Not free text — fetch a legal value with `get_page_outlines`. Points at the root of a skeleton subtree that lives on this same page, beside the body rather than inside it. It does something in exactly ONE situation: this page is embedded elsewhere as a template component, and that placement's `content.loading` condition is true — then the placement draws this subtree instead of the page body. Nothing on this page can switch it on, and on a page nobody embeds, nothing reads the key at all. Leave it out (or store an empty string, or `null` — all three behave the same) and a loading placement simply keeps showing the real body, which is a legitimate choice and looks like nothing happened. Never write it by hand: the id and the blocks it names are produced together from the page as it is actually drawn on screen, so no call available here can make one. |
<!-- /gen -->

## What the values become

<!-- gen:authored-conversion source=knowledge.ts -->
The id itself is read exactly as stored. It is not computed, not resolved
through anything, and not converted — which is also why a `{{ … }}` expression written here is
kept as that literal text and matches no block.

**One conversion does happen during the loading window, and it decides what the skeleton reads.**
While a placement is loading, the values it passes into this page are substituted, so nothing in
the skeleton breaks on data that has not arrived:

| the input | what the page reads while loading |
|---|---|
| one the placement mapped, currently holding a real value | that value, unchanged |
| one the placement mapped, currently empty (nothing, or an empty string) | the input's declared `default` |
| the same, with no declared `default` | a stand-in for its declared type: `"Loading..."` for a string, `0` for a number or integer, `false` for a boolean, `[]` for an array, `{}` for an object |
| the same, with no declared type at all | `null` |
| one the placement never mapped | left alone entirely — the page's own default still applies |

So a `{{ pageInputs.customerName }}` inside the skeleton shows the words `Loading...` rather
than nothing, and a count shows `0` rather than blank. Those are stand-ins, not real data.
<!-- /gen -->

## What it changes

<!-- gen:authored-changes source=knowledge.ts -->
Setting it changes nothing about this page. It changes what a PLACEMENT of this
page draws while it is loading — the skeleton instead of the body — and only that.

**Two things have to line up before anything shows.** This page must be embedded elsewhere as a
template component, and the placement's own loading condition must be true. Miss either and the
placement keeps rendering the real body, silently. Meet both while this key names a block that is
not on the page and the placement renders nothing at all instead — the body is not a fallback once
the key is set.

**The placement's own skeleton wins.** A placement can carry a skeleton of its own, generated from
what that particular placement renders. When it has one, this key is never consulted. The order is:
the placement's own skeleton, then this one, then the real body.

**This skeleton does not cover the first part of the wait.** It only becomes reachable after the
component's definition has arrived, so during the earlier stretch — while the placement is still
fetching what it is supposed to draw — the placement shows nothing at all. Only a placement's own
skeleton covers that window.

**Clearing the pointer destroys the subtree.** Those blocks are reachable only through this key, so
the moment it stops naming them they count as orphaned and the next save deletes every one of them.
Nothing warns and nothing is recoverable from here.
<!-- /gen -->

## Tools that serve it

<!-- gen:tools source=entityRef rules -->
| Key | Points at | Fetch it with | When it is wrong |
|---|---|---|---|
| `loader` | the root block of a skeleton subtree stored on THIS page, outside the page body — the shimmer shown in place of the body | `get_page_outlines` | nothing refuses it and nothing reports it. A placement of this page renders NOTHING at all for as long as it is loading — a non-empty id wins the loading branch whether or not it resolves, so there is no fall back to the body |
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**How it sits on the page — a pointer, and the subtree it keeps alive**

```
"properties": {
  "loader": "loader_root_id",
  "layout": { "body": "b_body_1" },
  "blocks": {
    "b_body_1": { "id": "b_body_1", "component": { "componentType": "Stack" } },
    "loader_root_id": {
      "id": "loader_root_id",
      "component": { "componentType": "Stack" },
      "additional": { "isRootBlock": true }
    }
  }
}
```

**Reading it back — the pointer, and the subtree it names**

```
get_page_outlines { pageIds: ["<this page>"], view: "settings" }
  -> settings.loader === "loader_root_id"

get_page_outlines { pageIds: ["<this page>"], view: "tree" }
  -> the subtree comes back under `unreferenced`, not under `tree`,
     because no block on the page points at it
```

**What a NORMAL page wants instead — a Loader block on the data source it waits for**

```
apply_page_edits {
  steps: [
    { tool: "create_block", args: {
        componentType: "Loader",
        placement: { parentBlockId: "b_body_1" },
        props: [
          { path: "appearance.type", value: "CONTENT" },
          { path: "appearance.styles.height", value: "120px" }
        ]
    } }
  ]
}

then give the two siblings opposite conditions over the same source:
  the Loader's visibility  -> true while {{ e_<dataSourceId>['data'] }} is MISSING
                              AND {{ e_<dataSourceId>['error'] }} is MISSING
  the real content's       -> true once the data says it succeeded,
                              e.g. {{ e_<dataSourceId>['data']['result'] }} EQUAL found
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Three different things are called "loading", and only one of them is this.** A reader
sent here by the word alone almost always wants one of the other two.

| what you want | what to write |
|---|---|
| a skeleton of this whole page, shown while something EMBEDS it and waits | this key — and it is generated, not written |
| something to show while a DATA SOURCE is still fetching | a `Loader` block that is visible while the source has neither `data` nor `error`, beside the real content that shows once the data arrives — see *Beyond the keys* |
| a spinner inside one control while its own action runs | that control's own `appearance.loading` — but ONLY these carry it: Button, IconButton, TextInput, TemplateComponent, each option of a ButtonGroup and each save/toolbar action of a Table. On any other block the key is stored and silently ignored |
| a dropdown or picker whose options have not arrived | nothing — there is no loading key for an option panel on any field type. Gate the field's own `disabled` on the source and say so in its `placeholder`. A list that is merely slow looks identical to one with no records and one that errored: the control opens empty for all three |

They are not layers of one feature. A page-level skeleton says nothing about any data source, a
data source's loading state never reaches this key, and `appearance.loading` is one control's
busy state and nothing wider.

**Nobody is ever told anything.** A key naming a missing block, a page that is not embedded
anywhere, a loading condition with no skeleton to show — all three are silent. There is no warning,
no message and no refusal, so the only evidence is what renders.

**The skeleton is a snapshot, not a mirror.** It is copied from the body as it stood when it was
generated, with the values the page held at that moment baked in rather than left live. Change the
body afterwards and the skeleton keeps showing the old shape until someone regenerates it in the
builder — which is not something a call here can do.

**Pop-up content is deliberately left out.** Modals, dialogs, drawers and bottom sheets are not part
of what a visitor sees on arrival, so they are skipped when the skeleton is built. A skeleton that
seems to be missing a region is usually one of these.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `loader` — Setting `loader` to make a normal page show a spinner while its own data loads. Nothing outside a template-component placement ever reads this key, so on an ordinary page it is inert config. For a page's own slow data, add a `Loader` block that is visible while the data source has neither `data` nor `error`, beside the real content that shows once the data arrives.
- `loader` — Writing an id here that no block on the page carries. It is not ignored and it is not refused: it beats the fall back to the body and blanks the placement for the whole loading window, which reads as a broken component rather than a broken pointer. Read the value that is already there with `get_page_outlines` and leave it as it is.
- `loader` — Clearing the key to "turn the skeleton off" and leaving the blocks behind. The pointer is the only thing keeping that subtree reachable, so the next save deletes every block in it, permanently and without a warning.
- `loader` — Confusing this with the `content.loader` on a TemplateComponent block. That one is a per-placement skeleton whose blocks live on the CONSUMER page, and it wins over this one whenever both exist. Same word, different entity, different owner.
- `Loading states` — Reaching for this because a page feels slow. Nothing outside a template-component placement reads it, so on an ordinary page it is inert config no matter how it is set — the page still shows whatever it would have shown.
- `Loading states` — Treating a loading condition as enough. A placement whose loading condition is true and which has no skeleton anywhere simply keeps rendering its body, so the condition looks broken when what is missing is the skeleton.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**For a normal page's own slow data, the recipe is two siblings and one
rule.** Put a `Loader` block and the real content in the same Stack. The Loader is visible while
the source has neither `data` nor `error`; the content is visible once the data says it
succeeded. A `CONTENT` Loader needs a real `appearance.styles.height` or it draws nothing. There
is no page-level key for this: `loader` is the only loading-state key a page stores, and it is not
this one.

**What a re-run does to the source depends on how it runs.** A source with `runBehaviour:
"manual"` starts every run empty — the page-load run, a `controlDataSource` trigger, a Retry
button: `data` is gone and `isLoading` is true until the new answer arrives, so everything bound
to it goes back to its loading state. A source that runs automatically keeps its last `data` while
it refetches; only `isFetching` goes true. So a first-load skeleton on a manual source also shows
on every re-run, and a "refreshing" spinner belongs on an automatic source's `isFetching`.

**Decide loading from `data` and `error`, never from `isLoading` alone.** The flag only exists
once the source has been queued, so before that it is MISSING — a Loader whose visibility tests it
for `true` is dark in exactly the stretch it exists for, and the real content beside it shows with
nothing in it. How long that stretch lasts is the source's own run settings: one render for a source
with `runQueryOnPageLoad` on, a render plus its block's mount for one with the flag off, and
open-ended for a manual source nobody has triggered or one shut by its own `disabled` condition.
"No data and no error yet" covers that stretch and every re-run with one rule; the condition shapes
are written out in `ai-editing/condition-objects.md`. Give EVERY block bound to the same source the
same rule, so they all swap in the same render instead of one at a time.

**On the phone: load without flicker.** A mobile page is drawn in stages, and each stage is a
chance for the screen to jump. Build for the stages:

- **The header block appears first, the body a moment later.** Until the body arrives the screen
  shows the app theme's workspace colour, so a page whose body is dark flashes light for an instant.
  No page setting changes that colour.
- **Split what is static from what comes from data.** Anything not read from a data source — page
  chrome, fixed buttons, quick-action tiles, static text — renders at once; keep it out of every
  loading condition. On a private page `userContext` is always present, because the app signs the
  person out without it, so a greeting reads `{{ userContext['name'] }}` and never waits. A data
  source needs no parameter carrying who the user is: the automation behind it receives the
  signed-in user itself, and a user value sent from the page could be swapped for someone else's.
  Only the regions fed by data get a skeleton.
- **Design the skeleton light and loose, not as a copy.** One group of `CONTENT` Loaders with
  `contentStyle: "solid"` — a short title bar, two or three rounded card shapes, a larger block —
  that only vaguely echoes the content's shapes. Every shape gets the same light fill one step off
  the surface (for example `#F2F2F2FF` on white) and the same radius; give each a width AND a
  height. Put them in one Stack with the one loading rule on the Stack, not on each shape.
- **Hidden blocks take no space.** A section that appears pushes everything below it down, so the
  skeleton should fill roughly the first screen the content will fill. Small differences further
  down are fine.
- **Give every data-bound image a fixed box.** The phone draws nothing until the picture arrives,
  and an image with only one dimension set starts at a 16:9 guess and resizes when it loads. Set
  both width and height, and give the container a neutral background so the empty box and the
  loaded picture are the same size.
- **Measuring blocks are empty for their first frame.** A `CONTENT` Loader and a circle or gauge
  progress draw nothing until they have measured their box; inside a parent of fixed size that is
  invisible, inside a parent that sizes to its content it is a collapse and then a jump.

**Checking your work.** Read `get_page_outlines` — `settings.loader` for the pointer and the
`unreferenced` list for the subtree. If the pointer names an id that is not in the block map, that
is the case that blanks a placement, and it cannot be fixed from here: the pointer and the blocks
are only ever made together.
<!-- /gen -->

## See also

<!-- gen:see-also source=knowledge.ts -->
- `ai-editing/condition-objects.md`
- `blocks/loader.md`
- `blocks/template-component.md`
- `concepts/data-binding.md`
- `concepts/pages/page-settings.md`
- `concepts/template-components.md`
<!-- /gen -->
