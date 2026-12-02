
---
title: 'navigate — go to a path or an external URL'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigate/ai/validate.ts
verified: 2026-08-09
instead: actions/navigate-to-page.md, actions/navigate-back.md, actions/set-url-parameters.md
---

# navigate — go to a path or an external URL

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `navigate` — write this string exactly.
- **Does:** go to a path or an external URL.
- **Not to be confused with:**
  - `navigateToPage` — goes to a page of THIS app by its id and builds the address for you, with real page inputs and `:param` values. Use it for anything in-app; a hand-written path here cannot do either.
  - `navigateBack` — steps back through history without naming a destination.
  - `setURLParameters` — rewrites the CURRENT page's query string without going anywhere. Use it for filters and tabs; this action always leaves the page.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
The builder calls this one **Go to URL**, under "Navigation & Routing" — so a
request for "go to page" is asking for `navigateToPage`, which the
builder calls **Go to Page**. Two keys carry the whole action: `path` says where to go, and
`target` says whether the current page survives. Write both every time, even for the same tab.

Reach for this when the destination is OUTSIDE the app, when it is a `tel:` or `mailto:`
address, or when someone handed you a raw path. For another page of this same app use
`navigateToPage`: it takes a page id, builds the address itself, and is the only one of the two
that can pass structured page inputs or fill a `:param` segment.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
— none
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigate/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.history` | enum-closed: push, replace | no |  | A binding here is dead config — this key is read straight off the stored payload with no expression pass, so a binding is compared as its own text and can never equal `replace`. `replace` swaps the current history entry so the browser Back button skips the page being left — what you want straight after a login or a redirect. `push`, and leaving the key out, both add an ordinary Back step. It is read only when navigating in the same tab on the web: with `target: "_blank"` it is never consulted, because a new tab has its own history, and on a mobile app it is never consulted at all. |
| `payload.path` | text |  | yes | where to go. A full external URL, a special-scheme address (`tel:`, `mailto:`, `sms:`, `geo:`), or a path. A query string written here is carried through. Once the binding resolves, the text is trimmed and then taken exactly as written when it starts with `http://`, `https://`, `//`, `tel:`, `mailto:`, `sms:`, `geo:`, `/`, `./` or `../`, and also when it is a plain relative path — word, digit and dash segments joined by `/`, with an optional `?query` on the end. ANYTHING else is read as a bare domain and gets `//` put in front, which sends the user off the site: `google.com` leaves as `//google.com`. That is the line between an in-app route and an outside address, and only the leading characters decide it. Being wrong is three different outcomes, not one. Leave it out, or let it resolve to an empty or all-whitespace string, and the WHOLE action is a silent no-op — no error, no warning, the user stays put and the chain carries on as a success. Give it a well-formed address that leads nowhere and it navigates ANYWAY: a typo lands the user on a dead route or a browser error page, and nothing is reported. Let a binding resolve to a number, a list or an object rather than to text and the action throws before navigating, which is the one and only way it reaches `onErrorActions`. |
| `payload.preserveSearchParams` | boolean | no |  | A binding here is dead config — this key is read for plain truthiness with no expression pass, so the expression is never evaluated and its raw text counts as TRUE — the merge happens whatever the expression would have said. True carries the query string that is currently in the address bar over to the destination, laid underneath whatever `path` already carries — so on a clash the value in `path` wins. Absent or false drops the current query string entirely. A mobile app has no address bar to read, so this key does not belong in a mobile payload. |
| `payload.target` | enum-closed: _self, _blank | no |  | A binding here is dead config — this key is read straight off the stored payload with no expression pass, so a binding is compared as its own text and can never equal `_blank`. `_blank` — that exact string and nothing else — opens the destination alongside the current page and leaves this page running. Everything else takes the same-tab branch: the match is on that one exact string, not on a set, so `_self` and an absent key behave identically and so does anything else that reaches the runtime. Write it explicitly even when you want the same tab, because the builder form reads a MISSING `target` as its "Open in new tab" switch being ON — the next time a maker edits this action in the inspector the payload is rewritten with `_blank` and the link silently starts opening a new tab. On a mobile app the same-tab branch opens the address in an in-app web view, and `_blank` hands it to the device instead: an http or https URL goes to the device browser, and anything else — `tel:`, `mailto:`, a deep link — is handed to the operating system to open. |

**Also enforced, and not visible in the table above.**

- Only `path` is resolved as an expression. `target`, `history` and `preserveSearchParams` are compared exactly as stored, so a `{{ }}` at any of those three is dead config — it cannot match, and nothing reports that it did not.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/navigate/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**an external link opened beside the app, leaving the current page running**

```json
{
  "actionType": "navigate",
  "payload": {
    "path": "https://status.example.com/incidents",
    "target": "_blank"
  }
}
```

**a redirect in the same tab that Back should skip, after a sign-in step**

```json
{
  "actionType": "navigate",
  "payload": {
    "path": "/welcome",
    "target": "_self",
    "history": "replace",
    "preserveSearchParams": false
  }
}
```

**a same-tab link that keeps the current page's filters and adds one of its own**

```json
{
  "actionType": "navigate",
  "payload": {
    "path": "/orders?status=open",
    "target": "_self",
    "history": "push",
    "preserveSearchParams": true
  }
}
```

**dialling a number from a bound field — the device handles it, so it needs `_blank`**

```json
{
  "actionType": "navigate",
  "payload": {
    "path": "tel:{{ b_contact_card['value']['phone'] }}",
    "target": "_blank"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
In the same tab, the app leaves the current page. Everything on it is torn down and nothing is
saved on the way out — a half-filled form is gone, and this action does not warn anybody first.
With `target: "_blank"` the current page is untouched and the destination opens beside it.

Nothing is written back into the page. There is no state to read afterwards and no success flag of
any kind; the only record that this action is correct is the config you wrote.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: DEPENDS.** This action can reject on some paths and not others, so an `onErrorActions` branch is live for some uses and dead config for others. Read the rest of this section before relying on either branch.

The one thing that can reject is a `path` binding that resolves to a number, a list or an object
instead of text — the handler tries to trim it and throws before anything navigates. Every
NAVIGATION outcome is a success: a blank path, an address that leads nowhere, a host that never
answers. So `onErrorActions` is not a way to handle a bad link, and wiring one there is the usual
mistake.

The handler never waits for the destination. It hands the address over and resolves straight away,
so a sibling action queued after this one starts immediately rather than after the new page has
loaded, and `onSuccessActions` fire whether or not the destination exists.

With `target: "_blank"` the current page keeps running, so a following action runs normally. In
the same tab the blocks on this page are torn down, so a follow-up that touches one of them finds
nothing there — and if the destination leaves the site entirely, the browser goes with it and
nothing queued after this node is worth counting on. Put the work BEFORE the navigate.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.history`, `payload.path`, `payload.preserveSearchParams`, `payload.target`.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check every key you wrote, `target` included — and the query string inside `path`,
which is easy to lose. At runtime the action reports nothing either way, so the stored config is
the only way to tell a correct payload from a silently dead one.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**The query string is rebuilt, not copied.** Whatever `path` carries after its first `?` is
parsed and re-serialised before the navigation, with the current address bar's parameters mixed in
underneath when `preserveSearchParams` is on. Re-serialising rewrites the encoding: `%20` comes
back as `+`, and a bare `?flag` comes back as `?flag=`. Where the destination cares about the
exact text — an `sms:` body, a signed URL — check what you are actually sending.

**A `#fragment` only survives when there is no `?`.** The split happens at the FIRST question
mark and everything after it is treated as query parameters, so `/report?tab=1#totals` arrives as
`?tab=1%23totals` with the anchor swallowed into the value. A fragment with no query of its own
comes through intact — unless `preserveSearchParams` is on, which appends the merged query AFTER
the fragment and breaks both.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.history` — Setting `replace` alongside `target: "_blank"`, or in a mobile app, and expecting the Back step to disappear. Both of those branches return before this key is read, so it does nothing and nothing says so.
- `payload.path` — Reaching another page of this same app by hand-writing its path. Use `navigateToPage` with the page id: it builds the address itself and keeps working when the page is renamed, and it is the only one of the two that takes structured page inputs and `:param` values.
- `payload.path` — Writing a bare domain like `example.com` and expecting https. It gets `//` put in front, not `http://`, so the browser reuses whatever protocol the current page is on. Write the scheme yourself.
- `payload.path` — Writing an in-app path without its leading slash. `orders` is left alone as a relative path, so it resolves against whatever page the user is currently on rather than the site root — and one containing a dot, like `pricing.v2`, is read as a bare domain instead and sent OFF the site as `//pricing.v2`. Always write the leading slash.
- `payload.preserveSearchParams` — Reaching for it to decide the merge at runtime. It is read for plain truthiness and never evaluated, so a binding — or the string `"false"` — counts as TRUE and merges the current query string every single time. Decide it while writing the payload, with a real boolean.
- `payload.target` — Treating `target` as optional, or as a hint. The runtime matches the one string `_blank`; everything else, an absent key included, navigates in the current tab and tears the page down. Write `_blank` or `_self` deliberately every time.
- `payload.target` — Writing `openInNewTab`. That is the builder form's own field name; the form converts it to `target` before anything is stored, and a payload carrying `openInNewTab` is read by nothing.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
— none
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/navigate-to-page.md`
- `actions/set-url-parameters.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding.md`
<!-- /gen -->
