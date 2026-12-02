
---
title: 'navigateToPage — go to another page of this app, named by its page id'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts
verified: 2026-08-09
instead: actions/navigate.md, actions/navigate-back.md, actions/set-url-parameters.md
---

# navigateToPage — go to another page of this app, named by its page id

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `navigateToPage` — write this string exactly.
- **Does:** go to another page of this app, named by its page id.
- **Not to be confused with:**
  - `navigate` — takes a raw path or an external URL, including `tel:` and `mailto:`. Use it for links out of the app; use this one for anything in it.
  - `navigateBack` — steps back through history without naming a destination. It can also go to a named page, but only with its own `navigateToSpecificPage` toggle on.
  - `setURLParameters` — rewrites the CURRENT page's query string without leaving the page. Reach for it when only the inputs change.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
`pageId` is the only key that must be there.

**Get the id from `get_app_overview`.** It is not the page's name and not its
path — both of those change, and the id does not. Standard pages such as login
count as destinations too, even though they will not show up in an ordinary list
of the app's own pages.

Then answer two questions about the destination, because they take different
keys and neither one is checked for you:

- does its address contain a `:param`? Fill every one through `pageParams`.
- does it declare inputs it reads on open? Pass those through `pageInputs`.

A tool answers each. `get_page_paths` gives every page its resolved address and
the `:param` names that address carries. `get_context_keys`, asked for
`pageInputs` with the DESTINATION page's id, gives the input names that page
declares. `get_app_overview` gives the id and the name and neither of these, so
it is the first call rather than the only one.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.pageId` → a page id from this app, from the component index `get_app_overview` returns. The nine standard pages are legal destinations too and that index lists none of them; their ids are `login`, `signup`, `public_login`, `update_password`, `mfa_verification`, `ua_governance_forgot_password`, `ua_governance_reset_password`, `ua-settings-user-activity` and `ua_settings_user_activity_matrix` — write the id, never the slug the page is addressed by. Fetch with `get_app_overview`. Wrong value: it navigates ANYWAY. An id that names no page is not a no-op — the app lands on a dead route built from whatever string you wrote.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.history` | enum-closed: push, replace | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so a `{{ }}` expression here is compared as literal text, matches neither value, and the action navigates nowhere at all. `push` adds a history entry, so Back returns here; `replace` swaps the current entry, so Back skips it. Absent behaves as `push`, and here that really is the default rather than a form pre-fill. The match is exact: any other non-empty string matches no branch and the action then resolves as a SUCCESS having navigated nowhere. |
| `payload.overridePageAnimation` | boolean |  |  | The switch for `pageTransitionBehavior`. With it absent or false that key is dropped and the destination page opens with its own transition (its Page Settings default, else a slide from the right), so setting a transition without ALSO setting this changes nothing. It only reaches anything in a MOBILE app — check `appType` with `get_app_overview`; a web app drops the transition whatever this says. |
| `payload.pageId` | text |  | yes | the destination page. Not free text — fetch a legal value with `get_app_overview`. The id, never a path and never the page name. Being wrong here is three different outcomes, not one: leave it out or leave it empty and the action stops before it resolves anything, silently; name a page that does not exist and the app navigates anyway, to a dead route built from the id you wrote; name a real page whose address carries a `:param` that `pageParams` does not fill and the whole action does nothing — while building the maker sees an error, but the published app is silent. The address is also mode-scoped, so testing this in the builder lands you on the builder's copy of the page rather than the deployed one. |
| `payload.pageInputs` | object |  |  | The values the destination page opens with, keyed by the input names THAT page declares. Read those names with `get_context_keys` — ask it for `pageInputs` with the id of the page you are navigating TO, not the one you are on. They travel on the address as a query string, so a value that is an object or a list arrives as JSON text rather than as structured data, and a null or undefined value is dropped rather than sent empty. A key the destination does not declare is carried and never read, so a page opening with a blank field is usually a name that does not match rather than a value that did not arrive. |
| `payload.pageParams` | list |  |  | Fills the `:param` segments of the destination page's ADDRESS — a record id, a slug. Not the same as `pageInputs`, which are values the page reads once it is open. Every `:param` must get a value: one left unresolved stops the navigation outright rather than sending the user to a half-built address. `get_page_paths` gives the destination page its resolved address and the params that address carries, so read which ones exist before writing this rather than inferring them from the page name. |
| `payload.pageTransitionBehavior` | enum-closed: default, none, slide_from_right, fade, fade_from_bottom, modal, adaptive_sheet, full_screen_modal, overlay |  |  | How the page change is animated, on MOBILE only. Read only while `overridePageAnimation` is true. Leaving it out while that switch is on is not an error — the page opens with its own transition. On the phone: `default` is the platform's own push; `none` switches with no animation; `slide_from_right`, `fade` and `fade_from_bottom` are pushes with that animation; `adaptive_sheet` opens the page as a sheet over the current one — the native page-sheet card on iOS, and on Android a bottom sheet at 90% of the screen height that does not drag taller; `full_screen_modal` covers the whole screen, sliding up from the bottom, and cannot be swiped away on iOS; `overlay` fades in as a modal over the current page but paints its own page background, so it hides what is below. An explicit `default` overrides a page whose own default is a sheet; leave the key out to keep the page's own transition. `modal` does nothing on the phone — nothing maps it, so the page opens with its own transition. For a page meant to open as a sheet and close with a cross, write `adaptive_sheet`. |
| `payload.target` | enum-closed: _self, _blank | no |  | A binding here is dead config — read straight off the stored payload rather than through the binding engine, so only a literal `_blank` can ever open a new tab. Only the exact string `_blank` opens the page alongside the current one; `_self`, absent, or a typo all do an ordinary same-tab route change. `_blank` also leaves the current page standing, which is the one case where actions chained after this one run normally. Two things it does not do: inside an embedded or iframed app it navigates in the SAME tab instead of opening a window, and it does not make `history` irrelevant — `history` still picks the branch, and only the `push` branch runs the link through the app's URL processing. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigateToPage/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the ordinary case — a same-tab jump to a static page**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1" }
}
```

**a detail page whose address is /order/:id, with a value it reads on open**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "pageParams": [{ "key": "id", "value": "{{ b_table1['selectedRow']['id'] }}" }],
    "pageInputs": { "tab": "summary" }
  }
}
```

**a redirect Back must not return to, such as the step after a login**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "login", "history": "replace" }
}
```

**opening the page alongside the current one, which keeps this page alive**

```json
{
  "actionType": "navigateToPage",
  "payload": { "pageId": "e_68a881264ee5a774c912d4c1", "target": "_blank" }
}
```

**a mobile app overriding the transition — both keys, or neither does anything**

```json
{
  "actionType": "navigateToPage",
  "payload": {
    "pageId": "e_order_detail",
    "overridePageAnimation": true,
    "pageTransitionBehavior": "slide_from_right"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The app moves to the other page. The current page is torn down and anything
unsaved on it is gone — unless `target` is `_blank`, which opens the
destination alongside and leaves this page untouched.

The address is built for the mode you are in: a builder route while building, a
preview route in preview, the real route in the deployed app. Trying the action
in the editor lands you on the editor's copy of the destination, not the
deployed one.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

**Do the work before the navigate, not after it.** A same-tab navigation ends the
current page, so an action chained after this one may start and never finish.
With `target: "_blank"` the current page stays put and follow-up actions run
normally.

The action reports success on every path it can take — including a page id that
matches nothing and a destination whose `:param` was never filled — so a chain
that carries on is not evidence that the navigation happened.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.history`, `payload.overridePageAnimation`, `payload.pageInputs`, `payload.pageParams`, `payload.pageTransitionBehavior`, `payload.target`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.pageId`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check `pageId` is the id you meant rather than a name or a path.

To check the destination end, open the app in preview and confirm the address
bar: a filled `:param` shows the real value in the path, and `pageInputs`
show up as `?key=value`. A path that still shows a `:something` segment is the
case where the action does nothing at all.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Two different mistakes look alike from here, and they behave opposite ways.**
An id that names no page NAVIGATES, to an address built from the id you wrote. A
real page whose address still has a `:param` that `pageParams` did not fill
does NOTHING. So "the app did not move" points at the second one, and "the app
moved and the page is broken" points at the first — the row for each key says
what to do about it.

**`history` and `target` are the only two keys read exactly as stored.**
Everything else here goes through the binding engine. Put an expression at either
and it is compared as literal text, which is why the table marks them
`Binding: no`.

**`pageParams` and `pageInputs` are not interchangeable.** One fills the
destination's ADDRESS, the other is what the page reads once it is open. A page
can need both, and a value in the wrong one is a silent miss either way.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.history` — Binding this to an expression. The value is read raw, so the unresolved text lands in the payload, matches neither `push` nor `replace`, and the navigation is skipped entirely while the chain carries on as though it worked.
- `payload.overridePageAnimation` — Setting `pageTransitionBehavior` on its own and expecting the animation to change. It is only passed on when `overridePageAnimation` is true.
- `payload.pageId` — Assuming a mistyped, stale or deleted `pageId` is a harmless no-op. It is not — the user lands on a broken route, which is why a renamed page shows up as a dead end rather than as nothing happening.
- `payload.pageParams` — Naming a page whose address has `:param` segments and leaving `pageParams` short. The published app does nothing at all and nothing about the stored payload looks wrong — only the builder and preview show the maker an error.
- `payload.pageTransitionBehavior` — Writing `modal` to open a page as a modal on the phone. Nothing maps that value, so the page opens with its own default or an ordinary slide; use `adaptive_sheet` (a sheet) or `full_screen_modal` (a full-screen modal).
- `payload.target` — Writing `openInNewTab: true`. That is the name the builder puts on its own toggle, not a stored key — nothing reads it here. The stored key is `target`, and the value is `_blank`.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which keys the destination page decides.** Two of these keys are drilldowns off whichever `pageId` you picked, so
resolve them AFTER the id and against THAT page rather than the one you are on.

`pageParams` keys are exactly the `:param` segment names in the destination's
address — `id` for a page addressed `/order/:id`; `get_page_paths` returns
every page's address and the params it carries. `pageInputs` keys are the input
names that page declares; `get_context_keys` returns them when you ask for
`pageInputs` with the destination's id.

Neither is checked when you write the payload and neither is reported at runtime.
A wrong `pageInputs` key is carried along and ignored; a missing `pageParams`
key stops the navigation outright.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/navigate.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/data-binding/page-params.md`
- `concepts/pages/mobile-navigation-patterns.md`
<!-- /gen -->
