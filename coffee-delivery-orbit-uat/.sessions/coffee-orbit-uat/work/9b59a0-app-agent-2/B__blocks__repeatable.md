
---
title: 'Repeatable — repeat one template block once per row of a bound array'
type: reference
surface: block
generatedFrom: packages/blocks/src/Repeatable/ai/validate.ts
verified: 2026-08-09
defines: concepts/appearance-styles.md
instead: Table, Carousel, Stack, RepeatableGrid, RepeatableList
---

# Repeatable — repeat one template block once per row of a bound array

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Repeatable` — builder label "Repeatable", category Repeatables.
- **Kind:** composite.
- **Not to be confused with:**
  - `Table` — the right block for dense rows with columns, sorting, filtering and column-level cell types. A Repeatable gives you one free-form template per row instead — reach for it when the row is a CARD, not a row of cells.
  - `Carousel` — also repeats a template per row, but shows one slide at a time with paging controls instead of a list or grid.
  - `Stack` — lays out a FIXED set of children you author individually. A Repeatable renders one template N times, where N comes from data.
  - `RepeatableGrid` — a create-time shortcut, not a different block: creating one stores `componentType: "Repeatable"` with `appearance.layout` already `grid` and a richer sample template. Everything on this sheet applies to it.
  - `RepeatableList` — the same shortcut for the list layout, and it also stores as `componentType: "Repeatable"`.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**Composite.** Create it name-only — `create_block` with
`componentType: "Repeatable"` and no props or children — and it arrives with a
working template: a Card holding a body Stack holding one Typography already bound
to `{{ <thisBlockId>['context']['item']['name'] }}`. It also arrives bound to
four rows of sample data. Both are placeholders. Set props afterwards with
`update_blocks`.

Two updates make it real, in this order:

1. `content.data` — one whole-string binding to the record array. Get the path
   from `get_data_source_output_schemas` first; the list is usually nested inside
   an envelope rather than at the top.
2. `content.primaryKey` — a field that uniquely identifies a row, from that same
   schema. Skipping it does not break anything visibly, which is exactly why it
   gets skipped: rows silently fall back to positional keys and drag-reorder,
   `selectNextItem` and `selectPreviousItem` stop working.

Then build the row inside the TEMPLATE, not inside the Repeatable. A Repeatable
dropped in as a `children[]` subtree node gets registry defaults and NO template,
so create it on its own if you want the scaffold.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Repeatable/ai/validate.ts -->
Every option this block supports under `content` and `appearance`. Generated
from the validator, so a create or update that breaks any rule below is
**refused whole** — nothing lands, and the fix is one corrected write of the
same payload rather than a patch.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.addOns` | object |  |  | Holds `page`, and nothing else. |
| `content.addOns.page` | object |  |  | Pagination. Write the whole object at once — `{ "type": "PAGE", "size": 30, "current": 0, "offset": 0, "total": "{{ … }}" }`. Its presence alone is what the platform treats as pagination being on, which is why it also forces `content.collectChildStates` off. |
| `content.addOns.page.current` | number |  |  | The starting page, zero-based, seeded 0. It is read once at load; the live page number afterwards is the block's own `pagination.currentPage` state, and nothing is written back here. |
| `content.addOns.page.initialPage` | number |  |  | Which page to open on, ONE-based — 1 is the first page. Applied once on mount, and only when `size` is also set. It applies under both modes, not just `PAGE`. |
| `content.addOns.page.offset` | number |  |  | The starting row offset, seeded 0. Read once at load, like `current`. The data source is what consumes the live value, by binding to the block's `pagination.offset` state. |
| `content.addOns.page.size` | number |  |  | Rows per page. The builder seeds 30. |
| `content.addOns.page.total` | any |  |  | How many rows exist in TOTAL — a binding to the source's own count, not a number you know in advance. Nothing fills it for you: switching pagination on writes the other four fields and leaves this one empty, which is why a `PAGE` list so often renders with no controls at all. Absent and `0` behave identically — the footer does not render, so the list looks un-paginated rather than broken. A count that is too SMALL is worse than missing: the page controls stop early and every row past the reported count becomes unreachable. Too large and the extra pages fetch nothing while the row counter keeps climbing over an empty list. |
| `content.addOns.page.type` | enum-closed: PAGE, INFINITE |  |  | Which mode. `PAGE` renders a footer with page controls; `INFINITE` renders no controls and loads the next page as the list reaches its end. Omitting it turns pagination OFF rather than defaulting to either mode — the list simply renders every row it was given. |
| `content.autoSelect` | enum-closed: none, firstItem, lastItem |  |  | Selects a row on load without anyone clicking. Absent behaves as `none`. It fires the SAME `onSelectItem` event a real click fires, with the same payload — so any chain wired there runs on mount, and there is no flag to tell the two apart. It only runs while nothing is selected, which means it runs AGAIN every time selection is cleared. Anything that is not `firstItem` and not `none` selects the LAST row. |
| `content.blockId` | any |  | yes | the id of the single block repeated per row; nothing renders without it. The ONE block to repeat. It is filled for you when the block is created, so read it back with `get_page_outlines` or `get_blocks` rather than writing it — an id that names nothing renders nothing, silently. The template block is not a child in the ordinary sense: it is referenced only from here and does not appear in any parent's child list. To repeat several blocks, wrap them in one Stack or Card and point this at the wrapper. |
| `content.bounces` | boolean |  |  | Whether the list rubber-bands past its top and bottom edge on a phone. `false` also turns off Android's edge glow, and it turns off iOS pull-to-refresh with it — on iOS the refresh control is revealed BY the overscroll, so a list with an `onPullDown` event and `bounces: false` can no longer be refreshed by the gesture. Android is unaffected on that count. Leave it out unless the bounce is actually unwanted. |
| `content.collectChildStates` | boolean |  |  | Makes each row's inner block state readable from outside, as `instances`. Off or absent, `instances` does not exist and a binding into it resolves to nothing. Turning it on is the only way to read what a user typed into a field inside a row. It CANNOT be combined with pagination: setting `content.addOns.page` in the builder rewrites this to false in the same edit, and a paginated list drops out-of-window rows anyway, so the aggregate would be partial. Writing both yourself stores a pair the builder would never produce. |
| `content.containerId` | text |  |  | Which ancestor does the scrolling, when the list should page as that ancestor scrolls rather than as the list itself does. TWO things must hold, and both fail silently. The named ancestor must be a Stack or Container that already has a HEIGHT, otherwise it never scrolls and the next page never loads. And the list itself must be free to GROW to its full content height — no height key of its own, and no fixed-height flex parent between it and the ancestor — otherwise the list scrolls inside itself, the ancestor never overflows, and the render window freezes. This key and `content.scrollable: true` name two different scroll owners: set one, never both. A Modal body usually clamps the list, so prefer `content.scrollable: true` there. Take the id from `get_page_outlines`, which gives every block's id and type so you can pick one — there is no picker that filters to eligible containers for you. A wrong or non-existent id is not reported: the list quietly scrolls itself instead. Read only while `content.addOns.page` is set, and ignored entirely while `content.sortable` is on. |
| `content.data` | text |  |  | The rows. Store ONE whole-string binding and nothing else — `"{{ e_<id>['data']['objects'] }}"`, never text with a binding inside it. A whole-string binding hands back the real value, so an array stays an array; the moment any literal character sits beside it the platform concatenates instead and you get a string, which is not an array and renders nothing. Resolve the path with `get_data_source_output_schemas` rather than guessing: the array you want is the RECORD LIST, which usually sits inside an envelope rather than at the top. Absent, a non-array, or a path that resolves to nothing all do the same thing — the block renders nothing at all, with no message and no placeholder. |
| `content.dragHandleBlockId` | text |  |  | Which block inside the template starts a drag. Omit it and the WHOLE row is draggable, which is the usual choice. Naming a block that is not inside the template is the silent failure: the row still looks draggable and simply never moves, with nothing reported. The id has to be a block in the template's own subtree — take it from `get_page_outlines` scoped to the template, which is the only place that lists it. Read only while `content.sortable` is on. |
| `content.primaryKey` | any |  | content.sortable is true | What makes a row identifiable. Four stored forms all work: a field mapping `{ "key": "id", "path": "id" }` (what the builder writes); the positional escape `{ "key": "__index__", "path": "__index__" }`; a bare path string `"id"` or `"properties.name"`; or an expression `"{{ dataItem.id }}-{{ dataItem.type }}"` for a composite key. Leave it out and rows are keyed by position instead. A key naming a field that does not exist is the dangerous case: it does not error and does not render empty — it silently falls back to position for that row, so identity looks fine until rows are reordered, inserted or removed. Get the real field names from `get_data_source_output_schemas` for the source `content.data` binds to. Setting it is also what makes `content.sortable`, `selectNextItem` and `selectPreviousItem` work at all. |
| `content.scrollable` | boolean |  |  | Whether the list scrolls inside itself instead of growing the page. The default differs by platform: absent means NOT scrolling on web, and scrolling on native. On web it only adds an overflow, so give the list a sized box too — a height key of its own, or a fixed-height parent it fills — or there is nothing to scroll. With both in place the list is the scroll owner the render window follows, which is the reliable setup for an endless list on web; never combine it with `content.containerId`, which names a different owner. On native it swaps the entire list implementation — with it off, the list is not virtualised and BOTH infinite pagination and pull-to-refresh stop working, because the non-scrolling renderer has nowhere to hang them. |
| `content.sortable` | boolean |  |  | Lets a user drag rows into a new order. Two things have to hold at RUNTIME and only one of them can be checked here: `content.primaryKey` must be set, which the contract enforces, and `content.data` must have resolved to an array, which it cannot. So a list whose data has not arrived, or has errored, or resolves to something that is not an array, silently stops being sortable and nothing is reported. Dragging is also off while the list holds fewer than two rows. The new order lands in the block's own `order` state and is NOT written back to config or to the data source; it is discarded when the block unmounts. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.columns` | number |  |  | How many columns the grid has — a FIXED count, not a minimum width, so it does not reflow on a narrow screen. Absent means 3, which is a real layout rather than a broken one, so a missing value is easy to miss. Does nothing while `layout` is `list`. |
| `appearance.customStyles` | any |  |  | Only the mobile renderer reads it, and it is derived: write `additional.customCSS` at the block root instead, because the next save on a mobile app regenerates this key from that string and deletes it when the string is gone. Carry an existing value forward untouched. |
| `appearance.direction` | enum-closed: vertical, horizontal |  |  | Which way rows flow. Absent means `vertical`. Does nothing while `layout` is `grid`. |
| `appearance.layout` | enum-closed: list, grid |  |  | Which shape the rows take, and it decides which other appearance keys are live. `list` (the default when absent) makes `direction` and `separator` live and ignores `columns`. `grid` makes `columns` live and ignores both of the others. |
| `appearance.separator` | object |  |  | The line between rows. Holds `enabled` and an `appearance`. Only read while `layout` is `list`. |
| `appearance.separator.appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the line itself, from a narrower menu than the block-level styles: backgroundColor, margin, height and width. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. The line is drawn with a BACKGROUND, not a border, so its colour is `backgroundColor` and its thickness is `width` or `height` depending on which way the list runs. Only four keys are read here — `backgroundColor`, `margin`, `height` and `width` — and they do NOT all take the same shape: `margin` is the directional object, the other three are a token or `{ "custom": "<length>" }`. Writing `margin: "m-md"` flat does nothing. |
| `appearance.separator.enabled` | boolean |  |  | Whether the line is drawn. Absent or false means no line; the seeded value is false, so a new block has the separator object without the separator. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object; Repeatable's own style panel offers width, minWidth, maxWidth, height, minHeight, maxHeight, layout, margin, padding, gap, borderStroke, borderRadius, overflow, visibility, breakAfter and flexWrap. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Unusually for a block, this is where a Repeatable's own layout lives — height and overflow here are what give a long list somewhere to scroll. `gap` is the spacing BETWEEN rows, not padding inside the list. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. |

**Across keys.**

- `content.primaryKey` is required when `content.sortable` is `true`.

**Also enforced, and not visible in the table above.**

- Visibility lives at the BLOCK root as `block.visibility` and takes a condition object — see `ai-editing/condition-objects.md`. It SHOWS the block when the condition is true. The `component.*` addresses the appearance panel suggests are silently ignored; `concepts/blocks.md` lists them.
- A Repeatable has no empty, loading or error state of its own, and no key anywhere adds one — an empty array renders no rows, with nothing in their place. A block in the `header` slot is not that: it renders whether or not there is data. The platform pattern is a SIBLING block beside the Repeatable whose own visibility reads the data source, so `ai-editing/condition-objects.md` carries the recipe; an empty array is the case to be careful with, because a MISSING check matches only null and undefined and an empty array slips straight through it.
- `evaluatedData`, `itemPrimaryKeys` and `itemKeyToIndex` appear in the block's runtime state and are written by the platform. They are never persisted and never read from config — do not write them.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** a single template at `content.blockId`.
- **Scaffolds at create:** `card` (a Card, seeded with `width: w-full`), `cardBody` (a Stack, seeded with `height: {"custom":"56px"}`), `cardDescription` (a Typography).
- **Addressing:** The template takes no `insertPos`. Place ONE block `inside` the Repeatable and it becomes the template; its id is stored at `content.blockId`. Blocks placed inside the TEMPLATE are addressed against the template, not against the Repeatable.
- **Accepts:** any single block. Wrap several in a Stack or a Card and point the Repeatable at that.
- **How many:** exactly one template, plus the optional `header` slot. A second block placed at the Repeatable itself replaces the template rather than joining it.
- **Notes:** The template is referenced only from `content.blockId` — it is NOT listed in any parent's child list, so it will not appear where you expect a child to be. Everything inside it renders once per row.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | A band above the list — a title, a filter control, a count. It renders ONCE, not per row, and it sits outside the row scope, so it cannot read `context.item`. Offered by the block itself; place a block into it by naming the slot. |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onOrderChange` | On Order Change | a drag finishes on a DIFFERENT row. A cancelled drag or a drop back in place fires nothing. It carries no payload of its own — read the new order from the block's `order` state. It only ever fires while dragging is actually on, which needs `content.sortable` AND `content.primaryKey`. |
| `onSelectItem` | On Select Item | a row is clicked — anywhere on it, INCLUDING on a Button, Checkbox, Toggle or other control inside the row: the row does not check whether a control already handled the click, so nothing inside a row can stop it. A row that holds controls should carry its click on the template block's own `onClick` instead, which a control's click does not reach. It also fires on load when `content.autoSelect` picks a row, with an identical payload, so a chain wired here runs on mount. On web the click is wired whether or not you wire this event, so selection state updates either way. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `selectNextItem` | Select Next Item | — | Move the selection one row down, as though that row were clicked. It needs `content.primaryKey` — without one it does nothing at all. |
| `selectPreviousItem` | Select Previous Item | — | Move the selection one row up, under the same primary-key requirement. |
| `scrollTo` | Scroll To Item | `{ key: string,number }` | Bring one row into view. Takes either the row's primary key or its position; a key that matches no row scrolls nowhere and reports nothing. `key` — Primary key or index of the item to scroll to |
| `resetOrder` | Reset Order | — | Put the rows back into the order the data arrived in, discarding a drag-reorder. It does not touch the data source. |
| `goToPage` | Go to Page | `{ pageNumber: number }` | Jump to a page, one-based. Only works while page-based pagination is on and a page size is set. Bi-directional paging does not exist yet, so this loads everything from the first page up to the one asked for rather than that page alone. |
| `resetPageOffset` | Reset Page Offset | — | Send an infinitely-scrolling list back to the start — refetch from the first page and scroll to the top. Use it after a filter changes, so the list does not keep the old result set below the new one. |
| `resetInstances` | Reset Instances | — | Throw away the per-row state collected under `instances`, so every row returns to what the template starts with. Does nothing unless `content.collectChildStates` is on. |
| `clearSelection` | Clear Selection | — | Drop the current selection. Careful with `content.autoSelect`: it re-selects as soon as nothing is selected, so clearing while auto-select is on re-fires `onSelectItem` immediately. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['order'] }}` | array | The row keys in their current order after a drag. Empty until someone reorders, and discarded when the block unmounts — nothing persists it, so wire onOrderChange if the order has to survive. |
| `{{ b_<id>['currentData'] }}` | array | A snapshot of the rows currently rendered. Only populated for a list backed by a data source. |
| `{{ b_<id>['pagination'] }}` | object | Where the list is in its pages right now, as {pageSize, offset, currentPage, total}. This is the LIVE position — a paging data source binds its limit and offset to this, not to the numbers in content.addOns.page, which are only the starting values. |
| `{{ b_<id>['events'] }}` | object | What the On Select Item event hands to the actions wired on it, as `{ selectedItemKey, selectedItem, selectedItemIndex }` — the clicked row's key, the whole row, and its position in the CURRENT list, which moves when the data is re-sorted or filtered. Readable ONLY from inside one of those actions: it is built as the action's context and never written into block state, so it holds nothing before a click and nothing once the action has finished. A binding to it anywhere else on the page reads empty. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Three selection keys are live and NONE of them is declared, so the table above does
not list them: `{{ b_<id>['selectedItem'] }}` is the whole row object,
`{{ b_<id>['selectedItemKey'] }}` its primary key and
`{{ b_<id>['selectedItemIndex'] }}` its position. Selection is single-row;
there is no multi-select state anywhere on this block.

`instances` is also undeclared unless `content.collectChildStates` is on. Each
entry carries `currentIndex` and `currentPrimaryKey` plus one key per direct
child holding that child's own state, so
`{{ b_<id>['instances'][0][<childBlockId>] }}` resolves even though the child
ids cannot be listed in advance.

The keys above are real values. Every OTHER path is config, and config reads back as
STORED — as written, not as rendered.
`{{ b_<id>['content']['data'] }}` and `{{ b_<id>['appearance']['layout'] }}` do
read back, but a config key holding a `{{ }}` expression hands back that
expression's TEXT rather than its value. `content.data` is where this bites,
because a real list is almost always bound: reading it gives you the binding string,
not the rows. **For the rows, read `{{ b_<id>['currentData'] }}`** — the block
writes that one itself and it holds the resolved list. Two limits on it: it is
filled only when `content.data` points at a real data source, so a list built from
an inline array never gets one; and it is the list in data order, NOT the order a
user dragged rows into — that lives separately in `{{ b_<id>['order'] }}`, as
primary keys.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Repeatable",
  "content": {
    "data": "{{ [{\"id\":\"1\",\"name\":\"Item 1\"},{\"id\":\"2\",\"name\":\"Item 2\"}, {\"id\":\"3\",\"name\":\"Item 3\"}, {\"id\":\"4\",\"name\":\"Item 4\"}] }}",
    "blockId": "__PLACEHOLDER__",
    "autoSelect": "none",
    "scrollable": false,
    "primaryKey": {
      "key": "id",
      "path": "id"
    }
  },
  "appearance": {
    "layout": "list",
    "direction": "vertical",
    "separator": {
      "enabled": false,
      "appearance": {
        "styles": {
          "backgroundColor": "bg-quaternary",
          "width": {
            "custom": "1px"
          }
        }
      }
    },
    "styles": {
      "gap": {
        "all": "gap-lg"
      }
    }
  }
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**Everything inside the template reads the row through the REPEATABLE's id.** Not
through the template's id, and not through the data source. Three reads exist and
these are all of them:

```
{{ <repeatableId>['context']['item']['<field>'] }}   the row object
{{ <repeatableId>['context']['index'] }}             its position, from 0
{{ <repeatableId>['context']['primaryKey'] }}        its key
```

Get this wrong and nothing tells you. A child binding its OWN id resolves to
nothing and renders blank. A child binding the data source directly resolves
perfectly — and shows the same record in every row. A block OUTSIDE the template
gets nothing from any of the three, because the row scope only exists inside.

**Dot notation works.** `{{ id.context.item.name }}` and
`{{ id['context']['item']['name'] }}` are the same expression — a binding is
compiled as JavaScript, so the two forms are indistinguishable by the time
anything reads them. Write whichever you find clearer; the single-quoted bracket
form is what the builder itself seeds.

**Put a per-row action on the TEMPLATE.** A Button or a Card `onClick` inside
the template can read `context.item` and act on that one row. The Repeatable's
own `onSelectItem` fires for every row too, but it names the row only through
the selection state, so a chain wired there has to read
`{{ b_<id>['selectedItem'] }}` to know what it is acting on.

**`onPullDown` exists even though the builder usually hides it.** The event list
only offers it on an infinitely-paginating list or a non-web app, and nothing
checks that at runtime — wire it on any Repeatable and it works. What it does
need is somewhere to scroll: a height plus an overflow on `appearance.styles`,
or `content.scrollable`. Without that the gesture has nothing to pull against
and the event never fires.

**A nested Repeatable works, and each level keeps its own id.** The inner list
binds `{{ <outerId>['context']['item']['<arrayField>'] }}` as its data, and
blocks inside the inner template can still reach the outer row by naming the outer
Repeatable's id. Nothing is shadowed.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.addOns.page.total` — Setting `type: "PAGE"` and leaving `total` out. The footer renders nothing and the list looks un-paginated, with no error anywhere.
- `content.blockId` — Giving a Repeatable an ordered child list. There is no `content.blockIds` — a Repeatable holds exactly one template id here.
- `content.collectChildStates` — Storing this as true alongside `content.addOns.page`. The builder silently forces it false whenever both are set, so config carrying both is config the platform disagrees with.
- `content.containerId` — Setting this while something clamps the list's own height — a height key on the list, `content.scrollable: true`, or a fixed-height flex parent. The list then scrolls inside itself, the ancestor named here never scrolls, and the render window freezes: the blank spacer below the rows grows as the user scrolls while the same first rows stay rendered, in numbers the list's visible height divided by the row height. Nothing is reported; the fix is one scroll owner, not two.
- `content.data` — Binding the envelope object instead of the list inside it. It resolves, it is not an array, and the block renders nothing — no error, no empty state.
- `content.data` — Binding an array FIELD of one record (`tags`, attachments) when the user asked to repeat records. It renders one row per tag.
- `content.primaryKey` — Naming a field that is not on the row. Nothing is reported — rows quietly fall back to positional keys, and drag-reorder then reshuffles the wrong rows.
- `content.primaryKey` — Using the positional form on a list that can change. Insert or delete a row above and every key below it shifts, so selection and reorder follow the position rather than the record.
- `content.sortable` — Assuming a stored `true` means dragging is on. A page can carry it without a `content.primaryKey`, and those lists render completely static — no error, no warning, no visible difference from having left it off.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Turning on drag-reorder, in order.** Each step needs the one above it, and skipping one fails silently rather than loudly.

1. `content.primaryKey` — a real unique field. Positional keys reshuffle the
   wrong rows.
2. `content.sortable: true`.
3. `content.dragHandleBlockId` — optional. Omit it and the whole row drags,
   which is usually what you want.
4. Wire `onOrderChange` if something has to persist the order. Nothing persists
   it for you: the new order lives in the block's `order` state and is gone when
   the block unmounts.

Dragging is also off while the list holds fewer than two rows.

**Adding pagination.** Write the whole `content.addOns.page` object in one go. For page controls:

```json
{ "type": "PAGE", "size": 30, "current": 0, "offset": 0, "total": "{{ … }}" }
```

`total` is the one that gets forgotten. In `PAGE` mode, forgetting it renders no
controls while everything else looks right. In `INFINITE` mode, keep it bound to
the same data source as the rows; the runtime uses that count to decide whether
another page exists. The list then needs exactly ONE scroll
owner — `content.scrollable: true` with a sized box, or `content.containerId`
naming an ancestor that scrolls — and never both at once. Which owner to pick,
and how the wrong pick fails, is its own fact below.

The data source has to page too — it reads the live values from the block's own
`pagination.pageSize` and `pagination.offset` state, not from the config above.
Those names are Repeatable-only. A Table uses `content.page.size` and
`content.page.offset`; copying these Repeatable paths into a Table resolves to
nothing and leaves its paging inputs unchanged.

Setting this at all forces `content.collectChildStates` off. If you need per-row
state read from outside, you cannot also paginate.

**Making an endless list scroll on web.** Exactly ONE element may own the scrolling, and a frozen infinite list is a
list where the scroll listener sits on one element while another one scrolls.
The frozen window has a signature: the blank spacer below the rows grows as the
user scrolls while the same first rows stay rendered, and the rendered count is
the list's visible height divided by the row height.

The reliable owner on web is the list itself. Set `content.scrollable: true`
and give the list a sized box to fill — its own `height` on
`appearance.styles`, or a fixed-height parent. The runtime then scrolls inside
the list element and the render window follows. Give the list at most one
height key: whatever clamps it, that clamp is what sizes the window.

`content.containerId` is the OTHER owner, and mixing the two is what freezes
the window. It only works while the list itself is free to GROW to its full
spacer height, so that the named ancestor is the element that overflows. Any
clamp on the list — a height key of its own, or a fixed-height flex parent —
keeps the content inside the list, because the web renderer leaves
`overflow: auto` on the list element; the ancestor then never scrolls, and the
listener the virtualiser put on it never fires. A list inside a Modal body is
typically clamped this way, so prefer `scrollable: true` there.

A client-side array virtualises the same as a paging source — bind the whole
list and only the visible rows are in the DOM.

**Reading what a user typed inside a row.** Set `content.collectChildStates: true`. Each row's inner block state then appears
under `instances`, keyed by position:

```
{{ b_<id>['instances'][0][<childBlockId>] }}
{{ b_<id>['instances'][0]['currentPrimaryKey'] }}
```

Without the flag, `instances` does not exist and those bindings resolve to
nothing. It is incompatible with pagination — see above. It does NOT need
`content.primaryKey`: with none set, `currentPrimaryKey` is the row's position
as a string.

**Repeatable Grid and Repeatable List.** They are not separate blocks. Creating either one stores
`componentType: "Repeatable"` with `appearance.layout` already set and a
different sample template — so every rule on this sheet applies to them, and there
is no `componentType: "RepeatableGrid"` in stored config to look for.

If you already have a Repeatable, switch `appearance.layout` between `"list"`
and `"grid"` rather than replacing the block: the template, the data binding and
the primary key all carry over. Switching also changes which appearance keys do
anything — `list` reads `direction` and `separator`, `grid` reads
`columns` — and the keys for the other layout stay stored and stop applying.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/table.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/data-binding.md`
- `concepts/data-binding/runtime-blocks.md`
- `concepts/data-source-output-schema.md`
<!-- /gen -->
