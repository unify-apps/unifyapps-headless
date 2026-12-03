
---
title: 'Tabs — switch between separate content blocks with a strip of tabs'
type: reference
surface: block
generatedFrom: packages/blocks/src/Tabs/ai/validate.ts
verified: 2026-08-09
requires: concepts/icon-names.md
defines: concepts/appearance-styles.md, ai-editing/condition-objects.md
instead: Stepper, Container, Menu
---

# Tabs — switch between separate content blocks with a strip of tabs

## Identity

<!-- gen:identity source=BlockEditorDefinition -->
- **componentType:** `Tabs` — builder label "Tabs", category Rich.
- **Kind:** composite.
- **Not to be confused with:**
  - `Stepper` — an ordered sequence the user works through, with progress and a notion of completion. Tabs is unordered — any tab, any time. If going back is unusual or the order matters, it is a Stepper.
  - `Container` — a plain box that holds its children directly. Tabs holds nothing: it points at blocks that live elsewhere. If you want one visible group of blocks rather than several alternatives, it is a Container.
  - `Menu` — a list of actions to pick from, which fires an event and moves on. Tabs SWITCHES VIEWS and remembers which is open. If nothing stays selected afterwards, it is a Menu.
<!-- /gen -->

## Building this

<!-- gen:authored-building-this source=knowledge.prose.ts -->
**One `create_block` gives you the strip and three empty tabs.**
`componentType: "Tabs"` arrives as a MANUAL strip already carrying "Tab 1", "Tab 2"
and "Tab 3", with `defaultValue: "tab_1"`. So "add a tabbed section with three tabs"
is one create and then an EDIT — do not add three more items on top of the three that
are already there.

**What it does NOT give you is any content.** Each seeded item carries the placeholder
`blockId: "__PLACEHOLDER__"`, which renders a tab that opens onto nothing. Finishing
the job means creating one block per tab — usually a Stack — with `insertPos` set to
that tab's `value` (`tab_1`, `tab_2`, `tab_3` on a fresh block). The tab's
`blockId` is filled in by that placement; you never write it yourself. A strip left on
the placeholders looks finished in the layer tree and is empty on screen.

**Choose the mode before anything else.** `manual` (the default) is a fixed set of
tabs you name. `mapped` builds one tab per record of a data source, with all the tabs
sharing ONE panel block; it has its own sheet, `blocks/tabs/mapped-tabs.md`. The two
modes share almost no keys, so switching later means rewriting the content half.
<!-- /gen -->

## Config rules

<!-- gen:contract source=packages/blocks/src/Tabs/ai/validate.ts -->
The options this block supports under `content` and `appearance` that have a
rule written for them. A key not listed here is undescribed rather than
disallowed. Breaking a rule that IS listed refuses the write whole — nothing
lands.

A key this block stores but nothing reads is left out: writing one is accepted
and changes nothing. Grammar labels → `concepts/config-key-grammar.md`.

**Documented on a sheet of their own.** Every write is still checked against these keys; their rows are printed on the part's sheet, not here, and a write that reaches one needs that sheet read first.

- **Tabs mapped tabs** → `blocks/tabs/mapped-tabs.md`: one tab per record of a data source, all sharing one panel in the `views` slot, set with `content.tabType: "mapped"`. It holds the keys under `content.mappedTab`, `content.defaultValueForMappedTab`; state `context`; slots `views`.

**Identifiers to fetch before you write.**

- `permissions` → permission-group ids, each mapped to a list of permission names drawn from that same group — both sides are exact platform identifiers and neither is guessable. Fetch with `get_permission_group_options`. Wrong value: the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app.

A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

**What the block holds.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `content.defaultValue` | text +conditional |  |  | Which tab is open when the page loads, matched against a tab's `value` — MANUAL mode only. It accepts a conditional value object as well as a plain string, so the opening tab can follow the data. It is read only when the strip opens, or when the open tab disappears: a later change of the bound value does not move the open tab, so switch tabs with `changeTab`. A value matching no tab falls back to the FIRST tab rather than opening nothing, so a stale default is invisible. Seeded `tab_1`, which matches the first seeded item. |
| `content.items` | list |  |  | The tabs themselves, in strip order — MANUAL mode only. Each entry is one tab AND the pointer to that tab's content, which is the thing about this block to get right: the strip holds no content, each item names a separate block by id. A new Tabs arrives with three items already in place, so building a three-tab section is an EDIT of what is there rather than three creates. An EMPTY list, or the key left out, makes the whole block render nothing at all — not an empty strip. |
| `content.items[].badgeLabel` | text |  |  | A small count or word after the tab's label. Note the name: it is `badgeLabel` in CONFIG and reads back as `badge` in state, so the key you write and the key you read differ. |
| `content.items[].blockId` | text |  |  | The block that renders as THIS tab's panel — the whole content model of this block in one key. DO NOT SET IT BY HAND: create the panel block with `insertPos` set to this tab's `value`, and this key is filled in for you. Placing into a tab that already holds a block is refused, so move or delete the old one first. A new Tabs seeds every item with the placeholder `__PLACEHOLDER__`, which renders an EMPTY panel — the tab appears in the strip and clicking it shows nothing, which is the state 24 of the 114 tab items across the production apps are still in. `null` and the string `"null"` behave the same as the placeholder. |
| `content.items[].disabled` | boolean |  |  | Greys the tab out so it cannot be selected — a plain boolean in MANUAL mode. The identically named key under `content.mappedTab` is a conditional-boolean object instead, evaluated per record. |
| `content.items[].error` | boolean |  |  | Marks the tab as having a problem, which paints it in the error colour. It does not block selection — an errored tab is still clickable. Use it for "this step has invalid input", not for locking a tab. |
| `content.items[].id` | text |  |  | A stable handle the builder puts on each tab and reads back as `activeTab.id`. The seeded items use the same string as their `value`. Carry it through untouched when you edit an item. |
| `content.items[].label` | text |  | yes | a tab with no label renders as a blank space in the strip. The text on the tab — MANUAL mode only, and it is literal text here. The identically named key under `content.mappedTab` is a field NAME instead, so do not carry a value across when you switch modes. |
| `content.items[].permissions` | object |  |  | Who may see THIS TAB, in the same shape as `block.permissions` and fetched the same way with `get_permission_group_options`. A tab that fails the check is removed from the strip, not greyed out — so the strip a user sees can be shorter than the one you configured, and a default pointing at a removed tab falls back to the first visible one. |
| `content.items[].startDecorator` | icon name +conditional |  |  | An icon before the tab label. Search `get_icon_options` for the OBJECT a glyph depicts and never the action. It accepts a conditional value object, so the icon can follow the data. An unknown id a `{{ }}` binding resolves to draws no icon and leaves the label alone. Takes an icon id from `get_icon_options`, written back verbatim, or a picture address — `/…`, `https://…` or `data:…`, which is also how an icon uploaded to the app is stored. Any other text is refused, and the refusal names the icon ids that contain it. |
| `content.items[].startDecoratorOptions` | object |  |  | Colour for the tab's start icon, as `{ "color": "<token>" }`. Resolve the token with `get_color_tokens`. Anything that is not an object with a `color` is ignored. |
| `content.items[].to` | text |  |  | An address this tab navigates to instead of switching panels. Leave it out for an ordinary tab; a tab with both a `to` and a `blockId` is a tab whose panel nobody will see. |
| `content.items[].value` | text |  | yes | nothing can select, default to, or report this tab without it. The tab's identity: what `content.defaultValue` matches, what `changeTab` takes, and what `{{ b_<id>['activeTab']['value'] }}` reports. Keep it unique within the strip and stable — changing it on an existing tab breaks any default or `changeTab` still pointing at the old one, silently. |
| `content.items[].visibility` | any |  |  | Shape defined in `ai-editing/condition-objects.md` — a condition object hiding this TAB rather than the block. It SHOWS the tab when the condition is true. Hides this one tab. Same condition object as `block.visibility`, and it SHOWS on true. A tab it hides is REMOVED from the strip rather than greyed out, and it is dropped from `{{ b_<id>['data'] }}` with it — so the `visible` field on those entries is always true and cannot tell you which tabs were hidden. Use `disabled` when the tab should stay on screen. |
| `content.tabType` | enum-closed: manual, mapped |  |  | Which of the two ways this strip gets its tabs: `manual` for a hand-built list in `content.items`, `mapped` for one tab per record of a bound data source. Absent behaves as `manual`, and that is a real state rather than a broken one — a stored Tabs with no `tabType` at all exists in production. The two modes do not share their keys: manual reads `content.items` and `content.defaultValue`, mapped reads `content.mappedTab` and `content.defaultValueForMappedTab`, and each ignores the other pair completely. Switching modes therefore moves nothing — the other pair stays in the JSON, doing nothing. |
| `content.value` | text |  |  | DO NOT WRITE THIS. It is a runtime mirror of the open tab, not a setting: the block overwrites it with the active tab's `value` when it first renders and again each time a user clicks a different tab. Anything you store here is replaced before anyone sees it. To choose which tab opens first use `content.defaultValue` (manual) or `content.defaultValueForMappedTab` (mapped); to read which tab is open use `{{ b_<id>['activeTab'] }}`. |

**How it looks.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appearance.activeTabItem.color` | text +conditional |  |  | Colour of the OPEN tab's label, seeded `text-brand-secondary`. A design token, not a CSS colour — resolve it with `get_color_tokens`. It accepts a conditional value object. |
| `appearance.activeTabItem.variant` | any |  |  | Text size for the open tab. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.activeTabItem.weight` | any |  |  | Text weight for the open tab. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.customStyles` | any |  |  | The parsed form of `additional.customCSS`, and it is read on MOBILE only — the web strip ignores it entirely. Do not author one: write `additional.customCSS` at the block root and let the mobile save regenerate this key from it. Carry any existing value forward untouched. |
| `appearance.inactiveTabItem.color` | text +conditional |  |  | Colour of every CLOSED tab's label, seeded `text-tertiary`. A design token — resolve it with `get_color_tokens`. |
| `appearance.inactiveTabItem.variant` | any |  |  | Text size for closed tabs. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.inactiveTabItem.weight` | any |  |  | Text weight for closed tabs. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.orientation` | enum-closed: horizontal, vertical |  |  | Whether the strip runs across the top (`horizontal`, the default) or down the side (`vertical`). It also changes which appearance keys the panel offers, so set it before styling rather than after. |
| `appearance.styles` | any |  |  | Shape defined in `concepts/appearance-styles.md` — the shared style object. Tabs' own panel offers padding, gap, backgroundColor, height, width, minWidth and maxWidth. Read a key's legal values and its stored shape with `get_style_options`. The keys named here describe this block; the full set of style keys, each key’s legal values and its stored shape come from `get_style_options`. Spacing and sizing for the whole block — the strip AND the panel area together, not the strip alone. A new Tabs is seeded `padding: p-md` and `gap: gap-md`. There is no style key that reaches an individual tab; those are the `tabItemAppearance` / `activeTabItem` / `inactiveTabItem` groups. |
| `appearance.tabItemAppearance.layout` | enum-closed: justify-start, justify-center, justify-end, flex-grow, flex-shrink-0 |  |  | How the tabs share the strip: `justify-start`, `justify-center`, `justify-end`, `flex-grow` to make every tab share the width equally, or `flex-shrink-0` (the seeded value) to let each tab take its own width and the strip scroll. Seeded `flex-shrink-0`. |
| `appearance.tabItemAppearance.variant` | any |  |  | Text size for every tab label, seeded `text-sm`. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.tabItemAppearance.weight` | any |  |  | Text weight for every tab label. These are THEME-EXTENSIBLE. The built-in weights and text sizes are the platform's typography set, and a themed app can add its own, so a value outside the familiar list is not automatically a mistake. Colours are design tokens — resolve one with `get_color_tokens` rather than writing a CSS colour, which paints nothing here. |
| `appearance.theme` | enum-closed: light, dark, inherit | no |  | A binding here is dead config — only the stored text is read, so a binding pins nothing. `light` or `dark` pins the palette of this block and everything inside it, whatever the page uses; `inherit` or no value follows the palette around it. On Tabs the palette covers the tab strip, the open panel and the `footer` slot, but NOT the `header` slot, which is drawn outside them. Give the block in the `header` slot its own `appearance.theme` when it has to match. |
| `appearance.variant` | enum-closed: stroke, pill |  |  | How a tab is drawn: `stroke` (the default — an underline beneath the active tab) or `pill` (a filled rounded shape). It also changes how a tab's start icon is built, so switching variants can change the icon's look as well as the tab's. |

**Stored at the block root, outside `component`.**

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `block.permissions` | any |  |  | Not free text — fetch a legal value with `get_permission_group_options`. Who may see this block in the RUNNING app: a map of permission-group id to the permission names required from that group. The shape, and the rule that adding a group NARROWS access rather than widening it, are in `concepts/permissions.md` — read it before writing one. Leave the key out, or write `{}`, and everyone sees the block; that is the default and the way back from a restriction. A group with an EMPTY name list requires nothing from that group. Get an id or a name wrong and the block disappears for everyone in the deployed app. `hasAccess` looks each group up in the signed-in user's own permission map and fails the whole check when it is missing, so an id or a permission name that does not exist is not ignored — it is a requirement nobody can meet. Nothing is reported, and the builder and the preview always show the block, so it only shows up in the running app. Hiding the block does not stop its data source loading, so gate the data source too when it is the DATA that is sensitive. |

**Also enforced, and not visible in the table above.**

- Visibility for the whole strip lives at the BLOCK root as `block.visibility`. The `visibility` on a single tab hides that tab only, and a raw `{{ }}` boolean string is not a condition object in either place.
- THE STRIP DOES NOT HOLD THE CONTENT, and the two modes point at it differently. In MANUAL mode each entry of `content.items` carries a `blockId` naming a separate block that renders as that tab's panel — so a three-tab section is one Tabs block plus three content blocks, not blocks nested inside the Tabs. In MAPPED mode there are no per-tab blocks at all: ONE block in the `views` slot serves every tab (see `blocks/tabs/mapped-tabs.md`).
- The four platform methods aside, this block answers `changeTab`, and it does NOT behave like clicking a tab. Read its row in Methods before wiring it.
<!-- /gen -->

## Children

<!-- gen:children source=BlockEditorDefinition + sheet input -->
- **Mechanism:** items. Children hang off the item, not off the block.
- **Composite:** flagged composite, but no scaffold is registered here — see **Notes** for what a fresh block actually contains (a composite flag alone does not mean children are planted at create).
- **Addressing:** A tab's panel is placed by CREATING a block with `insertPos` set to that tab's `value` — the tab's `blockId` is filled in for you, and you never write it yourself. Placing into a tab that already holds a block is refused, so move or delete the old one first. That is MANUAL mode; in MAPPED mode there are no per-tab panels at all, just one block in the `views` slot. This block ALSO owns four named slots — `header`, `views`, `footer`, `divider` — placed by `insertPos` set to the slot name, and read back with `get_slot_options`.
- **Accepts:** any block, in a slot or as a tab panel. Panels are usually a Stack or a Card so the tab can hold more than one thing.
- **How many:** one block per tab and one block per slot, both refused once occupied. A tab whose `blockId` still points at nothing shows an empty panel.
- **Notes:** The `views` slot is MAPPED-ONLY and the per-item `blockId` is MANUAL-ONLY — neither does anything in the other mode. `header` renders above the strip; `divider` renders between the tabs in the strip; `footer` renders inside each MANUAL tab's panel, underneath that tab's content, and is not rendered on a mapped strip.

| Slot | Mints | Notes |
|---|---|---|
| `component.slots.header` | Stack | Panel label "Header". |
| `component.slots.footer` | Stack | Panel label "Footer". |
| `component.slots.divider` | Stack | Panel label "Divider". |
<!-- /gen -->

## Events

<!-- gen:events source=BlockEditorDefinition -->
| Event | Label | Fires when |
|---|---|---|
| `onChange` | On Change | the open tab changes because a user clicked a different one. It does NOT fire for the tab that is open on first load, and it does NOT fire when `changeTab` moves the selection from an action — so an action chained off this event will not run for a programmatic switch. The newly opened tab is readable as `{{ b_<id>['activeTab'] }}` inside whatever you wire here. |
<!-- /gen -->

## Methods

<!-- gen:methods source=defs methodSchema -->
| methodName | Label | methodPayload | Effect |
|---|---|---|---|
| `changeTab` | Change Tab | `{ destinationTabId: string }` | Opens a different tab from an action — a Next button, a step that advances once a form is valid. It does NOT behave exactly like clicking the tab, and the difference is worth knowing before you rely on it: clicking rewrites `activeTab` into the tidy `{ id, label, value, disabled, error, badge, visible }` shape, refreshes `activeTabIndex`, and updates `content.value`, whereas this method assigns the matching entry of `content.items` straight through. After calling it, `activeTab` is the raw tab CONFIG — it carries `badgeLabel` instead of `badge` and a `visibility` object instead of a `visible` boolean, along with keys like `blockId` and `permissions` — and `activeTabIndex` still points at the previously open tab. So read `activeTab.value` after this call and treat the other fields as unreliable. A `destinationTabId` matching no tab clears `activeTab` entirely; the block renders nothing for a beat and then resets itself to its default tab, so a wrong id looks like the strip jumping back to the start rather than like an error. `destinationTabId` — the `value` of the tab to open — not its label, not its `id`, and not its position. On a mapped strip these are the values your data supplied, so they only exist once the records have loaded. |

Every block also answers `exportBlock`, `scrollIntoView`, `copyBlock` — appended by the platform, so ANY block can be the target of a `controlBlockMethod`. A MOBILE app offers none of the three. See `actions/control-block-method.md`.
<!-- /gen -->

## Exposed state

<!-- gen:state source=defs stateSchema -->
| Binding | Type | Notes |
|---|---|---|
| `{{ b_<id>['data'] }}` | array | Every tab in the strip, in the order they are drawn, each `{ id, label, value, disabled, error, badge, visible }`. A tab's `badgeLabel` is RENAMED here to `badge`. Tabs dropped by their own `permissions` or `visibility` never reach this list, which is why the `visible` field is true on every entry it does hold — it cannot tell you which tabs were hidden. On a mapped strip the entries are derived from the records rather than authored, and `id` is a copy of `value`. |
| `{{ b_<id>['defaultTab'] }}` | object | The tab that was open on first load, in the same shape as an entry of `data`. It does not change as the user clicks around, so it is the way to tell where the strip started. It is the tab that actually opened rather than the one you configured: a `defaultValue` matching no tab has already fallen back to the first tab by the time this is written. |
| `{{ b_<id>['activeTab'] }}` | object | The tab currently open, in the same shape as an entry of `data` — bind `activeTab.value` when you want to know which one that is. The `changeTab` method writes the same shape a click does. |
| `{{ b_<id>['activeTabIndex'] }}` | number | The open tab's position in `data`, counting from 0. Useful for "step 2 of 5" style labels. It counts only the tabs actually in the strip, so tabs removed by their own `visibility` or `permissions` do not occupy a position. The `changeTab` method updates it too. |
<!-- /gen -->

> This is the DECLARED state surface, from the block's state schema. A block
> writes more into its runtime state than it declares, so a key's absence here
> is not proof the block does not hold it.

<!-- gen:state-note source=knowledge.prose.ts -->
Four keys hold REAL values, written as the block runs:

`{{ b_<id>['data'] }}` is every tab in strip order, each entry
`{ id, label, value, disabled, error, badge, visible }`. Note the two renames from
config: a tab's `badgeLabel` reads back as `badge`, and its `visibility` condition
reads back as an already-evaluated `visible` boolean.

`{{ b_<id>['activeTab'] }}` and `{{ b_<id>['defaultTab'] }}` are single entries of
that same shape, and `{{ b_<id>['activeTabIndex'] }}` is the open tab's position.
Bind `activeTab.value` when you want to know which tab is open.

Everything else on state is the config mirror, and it mirrors what is STORED rather
than what is resolved — so `{{ b_<id>['content']['defaultValue'] }}` holding a
`{{ }}` expression reads back as that expression text. The exception is
`content.value`, which the block overwrites at runtime with the open tab's value; it
is real, and it is also the key you must never write yourself.
<!-- /gen -->

## Defaults for a new block

<!-- gen:defaults source=getInitialFormData -->
```json
{
  "componentType": "Tabs",
  "content": {
    "tabType": "manual",
    "items": [
      {
        "label": "Tab 1",
        "value": "tab_1",
        "blockId": "__PLACEHOLDER__",
        "id": "tab_1",
        "error": false,
        "disabled": false
      },
      {
        "label": "Tab 2",
        "value": "tab_2",
        "blockId": "__PLACEHOLDER__",
        "id": "tab_2",
        "error": false,
        "disabled": false
      },
      {
        "label": "Tab 3",
        "value": "tab_3",
        "blockId": "__PLACEHOLDER__",
        "id": "tab_3",
        "error": false,
        "disabled": false
      }
    ],
    "defaultValue": "tab_1"
  },
  "appearance": {
    "styles": {
      "padding": {
        "all": "p-md"
      },
      "gap": {
        "all": "gap-md"
      }
    },
    "activeTabItem": {
      "color": "text-brand-secondary"
    },
    "inactiveTabItem": {
      "color": "text-tertiary"
    },
    "tabItemAppearance": {
      "weight": "medium",
      "variant": "text-sm",
      "layout": "flex-shrink-0"
    }
  },
  "slots": {}
}
```
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.prose.ts -->
**A tab that opens onto nothing is the normal failure here, and it is silent.** A
`blockId` that is missing, `null`, the string `"null"`, or the seeded
`__PLACEHOLDER__` renders the tab in the strip with a blank panel — no error, no
placeholder message. Two dozen tabs across the shipped production apps are in exactly
this state, so it is worth checking every item after any edit to the strip.

**The two modes have two different default keys and each ignores the other's.** Manual
reads `content.defaultValue`; mapped reads `content.defaultValueForMappedTab`. A
mapped strip carrying only `defaultValue` has no default at all — a production app is
already doing this — and neither mode complains. In both, a default matching no tab
silently opens the FIRST tab rather than failing.

**`changeTab` opens a tab from code.** It writes `activeTab`, `activeTabIndex` and
`content.value` in the same shape a click does, so every field reads correctly after the
call. One difference remains: the `onChange` event does not fire for it — `onChange`
means the person clicked.

**Names change between config and state.** You write `badgeLabel` and read `badge`;
you write a `visibility` condition and read a `visible` boolean. Under
`content.mappedTab` the same key names mean FIELD NAMES rather than values.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps -->
- `content.items[].blockId` — Leaving a tab on the seeded `__PLACEHOLDER__` blockId. The tab appears in the strip and its panel is blank — no error, no empty-state message — which is why two dozen tabs across the production apps are shipping exactly like this.
- `content.items[].value` — Renaming a tab's `value` to something that does not contain the letters "tab". Placing a panel block into that tab then fails with "has no slot '<value>'", because the placement is routed to the slot branch instead of the tab branch. Keep the seeded `tab_1` style values, or include "tab" in whatever you rename them to — and change the `label` rather than the `value` when you just want different words on screen.
- `content.value` — Setting `content.value` to choose the opening tab. It is overwritten with the active tab on the first render, so it never has the effect it looks like it has — use `content.defaultValue`, or `content.defaultValueForMappedTab` on a mapped strip.
- `block.permissions` — Writing it under `component`, beside `content` and `appearance`. It is a block-ROOT key, a sibling of `component`. One written in the wrong place gates nothing, and nothing refuses it.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.prose.ts -->
**Building a three-tab section end to end.** Create the Tabs block. It arrives with three items already named "Tab 1", "Tab 2" and
"Tab 3", each pointing at the `__PLACEHOLDER__` blockId.

Then, per tab: create the block that will be its panel — a Stack is the usual choice
because a tab almost always holds more than one thing — passing `insertPos` as that
tab's `value`. That placement is what fills the tab's `blockId` in.

Rename each item's `label` while you are there, and leave its `value` ALONE. Two
things key on it: `content.defaultValue` and any `changeTab` you wire — and, less
obviously, placement itself, which only reaches a tab when the value contains the
letters "tab". Rename `tab_1` to `overview` and the next attempt to put a block in
that tab fails with "has no slot 'overview'".

The panels are siblings of the Tabs block on the page, not children of it. That is the
part people get wrong: there is nowhere INSIDE a Tabs block to put content, and an
attempt to nest blocks in it has nowhere to land.

**Hiding a tab, and what the user actually sees.** Two per-tab keys remove a tab rather than disable it. `permissions` drops the tab for
users who fail the check, and `visibility` drops it when its condition is false — both
REMOVE the tab from the strip rather than greying it out.

So the strip a user sees can be shorter than the one you configured, and a
`content.defaultValue` pointing at a removed tab quietly falls back to the first tab
that survived.

`disabled` is the different one: it leaves the tab visible and unclickable. Reach for
it when the tab should be seen but not yet reachable, and for permissions when the tab
should not be known about at all.
<!-- /gen -->

## See also

<!-- gen:see-also source=definedIn rules + sheet input + cited paths -->
- `actions/control-block-method.md`
- `ai-editing/condition-objects.md`
- `ai-editing/creating-blocks.md`
- `blocks/tabs/mapped-tabs.md`
- `concepts/appearance-styles.md`
- `concepts/blocks.md`
- `concepts/config-key-grammar.md`
- `concepts/permissions.md`
<!-- /gen -->
