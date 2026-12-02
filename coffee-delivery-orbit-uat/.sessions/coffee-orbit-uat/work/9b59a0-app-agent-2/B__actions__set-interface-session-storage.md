
---
title: 'setInterfaceSessionStorage — write, clear or wipe values that last while the tab is open and no longer'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setInterfaceSessionStorage/ai/validate.ts
verified: 2026-08-09
instead: actions/set-local-storage.md, actions/set-page-variable.md
---

# setInterfaceSessionStorage — write, clear or wipe values that last while the tab is open and no longer

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `setInterfaceSessionStorage` — write this string exactly.
- **Does:** write, clear or wipe values that last while the tab is open and no longer.
- **Not to be confused with:**
  - `setLocalStorage` — the durable twin, and it does NOT share this vocabulary — this is the most expensive mix-up on either action. Its write operation is `SET`, not `SET_IN`; its target key is `key`, not `path`; and a dot in that `key` is part of the name rather than a step into an object. Copying a payload between the two gives you a legal-looking action that stores nothing or stores the wrong shape.
  - `setPageVariable` — the same "remember a value" job for the life of one page. A page variable dies when the page unloads; a value here survives navigating between pages and reloading the tab.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
**Web apps only. A mobile app has no session storage.** Session storage belongs to
a browser tab, and an app on a phone has no tab. On a MOBILE app (`get_app_overview` reports
`appType`) never wire this action and never read `sessionStorage`. Use these instead:

| on a mobile app, to | use |
|---|---|
| keep state while the app is open, across pages | an app variable — a page variable declared on the global page — written with `setPageVariable` |
| keep a value after the app is closed and opened again | local storage — `setLocalStorage`, read back as `{{ localStorage['<key>'] }}` |
| hand a result back to the page underneath | `navigateBack` with `navigateToSpecificPage: true`, that page's `pageId` and the result in `pageInputs` |

On a web app, wire it to whatever event should remember something for the rest of the visit — a
wizard's Next button, a Form's `onChange`, a filter change. It is one of the action
types `get_interaction_options` returns, so it can be wired directly.

`operation` is always required. `SET_IN` also needs `path` and `value`,
`REMOVE` needs `path`, and `CLEAR` needs neither.

**This action is the ONLY way to write session storage.** There is a
`sessionStorage.setValue()` call available in scripts and bindings; it is callable, it
resolves, and it stores nothing whatsoever. Never reach for it. `sessionStorage.clear()`
is the one call on that entity that works, and it does the same thing as `CLEAR` here.

**Decide the path before you write anything**, because a read and a write that disagree by
one character both work and never meet. `get_context_keys` reports the paths this app
actually writes and — more useful here than anywhere — the paths some binding READS that
nothing writes.

Reading a value back is a separate subject: the binding form, what an unwritten path
resolves to, and the names this storage reserves for itself are in
`concepts/data-binding/session-storage.md`.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
| `operation` | builder label | payload keys it reads | available | chaining |
|---|---|---|---|---|
| `SET_IN` | Set In | `path`, `value` | WEB apps only — check `appType` with `get_app_overview` before wiring it | finishes before the next action runs. |
| `REMOVE` | Remove | `path` | WEB apps only — check `appType` with `get_app_overview` before wiring it | finishes before the next action runs. |
| `CLEAR` | Clear | — none | WEB apps only — check `appType` with `get_app_overview` before wiring it | finishes before the next action runs. |

**Checking it worked**, where the screen would mislead:

- `SET_IN` — read the value back at the position the path describes, not at the path
itself: after writing `user.name`, the value is at `{{ sessionStorage['user']['name'] }}` and
there is nothing at `{{ sessionStorage['user.name'] }}`. Reading the flat form and finding
nothing is the commonest false alarm on this action.
- `REMOVE` — a read of the cleared path gives back nothing — and so does a read of a path
that was never written, or one you misspelled. The read cannot tell you which happened. Check the
stored `path` against the app's real key list from `get_context_keys` instead.
- `CLEAR` — nothing survives to read back, so an empty read proves nothing about whether
this ran. Confirm the stored payload, and confirm you meant everything: this also drops the
platform's own scratch space, so blocks that were remembering something across a navigation forget
it too.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.path` → the position this app files the value at. Any position you like for a NEW value, but a value some binding already reads sits at an existing one, and writing a near-miss fills a position nobody reads — `get_context_keys` reports this app's actual session-storage paths, which side wrote each one, and any path a binding reads that nothing writes. Fetch with `get_context_keys`. Wrong value: a position nothing reads is filled perfectly happily and reported by nobody; the binding that was meant to pick it up keeps resolving to nothing
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setInterfaceSessionStorage/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.operation` | enum-closed: SET_IN, REMOVE, CLEAR |  | yes | which session-storage operation to run. The operation, and the ids are SCREAMING — the builder labels "Set In", "Remove" and "Clear" are not the stored values. `SET_IN` writes a value at `path`, `REMOVE` clears the value at `path`, `CLEAR` empties this app's whole session storage and ignores both other keys. Exactly those three do anything. Anything else — an absent key, wrong casing, a builder label, or the local-storage action's `SET` — stores nothing at all and still finishes as a SUCCESS, so `onSuccessActions` run and every binding that reads session storage recomputes over a write that never happened. Nothing is logged and nothing is shown. A `{{ }}` binding is resolved before the operation is read, so an expression works here. One that resolves to something outside the three does nothing, silently, exactly as a literal typo would. |
| `payload.path` | any |  | payload.operation is "SET_IN", or payload.operation is "REMOVE" | Text, or a list of names and positions. Both describe the same journey into the stored object, so `"user.name"` and `["user", "name"]` land in the same place; the list form is how a value goes inside a list — `["items", 0, "id"]`. Anything else errors before the write. Not free text — fetch a legal value with `get_context_keys`. Where the value lives inside this app's session storage. It is a PATH, not a flat name: `user.name` writes a `name` inside a `user` object, creating the `user` if it is not there, and `items[0].id` works the same way. Read it back at that position — `{{ sessionStorage['user']['name'] }}` — never at the flat form `{{ sessionStorage['user.name'] }}`, which holds nothing. Absent on `SET_IN` or `REMOVE`, nothing is stored or cleared and the step still finishes as a success. Ignored entirely by `CLEAR`. |
| `payload.value` | any |  | payload.operation is "SET_IN" | What to store at `path`, on `SET_IN` only. Any JSON value works — a string, number, boolean, object, array or `null` — and it is stored exactly as given, so bind a whole row or a filter object without stringifying it first. A binding standing ALONE keeps the type of whatever it resolves to. Put any other characters around it and the whole thing is stored as text instead, so `Step: {{ b_wizard1['step'] }}` stores the words `Step: 2` rather than the number. Keep the binding on its own unless you actually want a sentence. |

**Across keys.**

- `payload.path` is required when `payload.operation` is `"SET_IN"`.
- `payload.path` is required when `payload.operation` is `"REMOVE"`.
- `payload.value` is required when `payload.operation` is `"SET_IN"`.

**Also enforced, and not visible in the table above.**

- The write is per-APP and per-TAB. It lands in the browser's own session storage under a single entry belonging to this app, plus the running app's in-memory copy, so it survives navigating between pages and reloading the tab, is never seen by a second tab, and is gone when the tab closes. For something that must outlive that, use `setLocalStorage`.
- Most ways of getting this wrong are silent. A missing `path`, an unrecognised `operation`, a binding that resolves to nothing — each finishes as a success and runs `onSuccessActions` over a write that never happened. Confirm by reading the value back at the position the path describes, e.g. `{{ sessionStorage['user']['name'] }}`, not by the step finishing.
- The `sessionStorage.setValue()` binding METHOD is not a shortcut for this action. It is callable, stores nothing, and reports nothing — session storage is written here.
- `REMOVE` empties the position rather than deleting the name, so the objects above it stay in place; `CLEAR` drops everything this app stored this session, the platform's own scratch space included.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setInterfaceSessionStorage/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**remember a wizard's progress for the rest of the visit**

```json
{
  "actionType": "setInterfaceSessionStorage",
  "payload": { "operation": "SET_IN", "path": "wizardStep", "value": 2 }
}
```

**write into a nested position, creating the levels above it**

```json
{
  "actionType": "setInterfaceSessionStorage",
  "payload": { "operation": "SET_IN", "path": "checkout.address.city", "value": "{{ b_cityInput['value'] }}" }
}
```

**clear one value and leave the rest of the structure alone**

```json
{
  "actionType": "setInterfaceSessionStorage",
  "payload": { "operation": "REMOVE", "path": "checkout.address.city" }
}
```

**wipe everything this app stored this session, e.g. when a flow is abandoned**

```json
{
  "actionType": "setInterfaceSessionStorage",
  "payload": { "operation": "CLEAR" }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
Two copies of one structure, together: the browser's own session storage, under a
single entry belonging to this app, and the running app's in-memory copy. Every binding
that reads session storage recomputes straight away, before the next action in the chain
starts.

**The value is not in the page.** Nothing here is saved into the app's configuration, so
opening the page later shows you the payload and never the value. The one entry is named
`__ua_session_storage_<interfaceId>` — that prefix followed by this app's id — and it
holds `{ "values": { … } }`, with everything written this session nested inside
`values`. That is the address to look at when you need to see for yourself what landed.
`CLEAR` deletes the whole entry. Because the name carries the app's id, two apps in one
browser have completely separate session storage.

**The lifetime is the tab.** A value survives navigating between pages and reloading, and
is gone when the tab closes. A second tab of the same app starts empty and stays separate
— it never sees what the first tab wrote. A mobile app has no tab and no session storage;
the table under *Wiring it* says what to use there.

The action hands nothing back. There is no result to bind to.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: DEPENDS.** This action can reject on some paths and not others, so an `onErrorActions` branch is live for some uses and dead config for others. Read the rest of this section before relying on either branch.

The write and the recompute both land before this step finishes, so the next action
reads the new value.

**What reaches `onErrorActions`** — two things, both about the shape you handed over. A
`path` that resolves to something other than text or a list of names and positions (a
computed number is the case that actually happens), and a `value` that refers to
itself. Either skips
`onSuccessActions`, runs `onErrorActions`, and stores nothing. Actions queued after
this node on the same event still run.

**What does NOT reach it, and this is most of it** — an `operation` outside the three,
including an absent one and including `SET`; a missing `path` on `SET_IN` or
`REMOVE`; a binding that resolves to nothing. Each of those finishes as a plain success
with nothing stored, and every binding recomputes anyway, so the page even looks like it
reacted. And a browser that refuses to persist — private mode, a full quota, storage
switched off — updates memory, reports success, and loses the value at the next reload.

So an `onErrorActions` branch here is live config but narrow. It catches a malformed
path or value. It never catches "the write did not happen".
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.operation`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.path`.

**Refused only if MISSING.** The key has to be there; whatever you put in it is accepted as written, so a wrong value lands and fails silently later: `payload.value`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Read the stored payload back and check `operation` is `SET_IN`, `REMOVE` or
`CLEAR` spelled exactly — `SET` is the mistake to look for first — and that `path`
is present on the two that need it.

Then check the PATH against reality with `get_context_keys`, which reads every path this
app writes and every one it reads. A write nothing reads, or a read nothing writes, is the
failure this action produces most often, and it is the only one you can catch before
shipping.

To confirm the VALUE you need a running app: read it at the nested position, e.g.
`{{ sessionStorage['user']['name'] }}` for a path of `user.name`. Success on this node
is not evidence — the step reports success over a write that never happened.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**`sessionStorage.setValue()` stores nothing.** It is present, it is callable, and the
value is dropped without a throw, a warning or a log — while every binding recomputes, so
the page looks alive. Its local-storage namesake takes the same two arguments and really
does write, which is exactly why it gets reached for. A page whose session writes all went
through it has written nothing at all. Use this action.

**Almost every way of getting this action wrong is silent too.** A wrong `operation`, a
missing `path`, a binding that resolves to nothing — each one finishes as a success and
runs `onSuccessActions` over a write that did not happen.

**`path` NESTS.** `user.name` writes a `name` inside a `user`, creating the
`user` if it is not there. A dot inside TEXT can never mean anything else, so a name
that really does contain a dot has to be written as a one-item list — `["user.name"]`.
The local-storage action is the one that treats the plain string as a single flat name.

**A `REMOVE` empties the position rather than deleting the name.** The objects above it
stay exactly as they were, and until the next reload the name is still there holding
nothing. A read gives back nothing either way, so this only shows up if you are counting
the keys of an object.

**A wipe takes the platform's own state with it.** `CLEAR` drops everything stored for
this app this session, including scratch space the platform keeps for itself, so blocks
that were remembering something across a navigation forget it. To drop one value, use
`REMOVE` with its path.

**A write can look like it worked and reach nothing durable.** When the browser refuses to
persist, the in-memory value still updates and every binding reacts. There is no way to
detect this from a binding and no branch that fires.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.operation` — Carrying `setLocalStorage`'s vocabulary across. `SET` is not an operation here — the write is `SET_IN` — and the target key is called `path`, not `key`. Neither mistake is refused at runtime: the step finishes as a success, every binding that reads session storage recomputes, and not one character is stored. The same payload written on the local-storage action ERRORS, so testing there proves nothing about here.
- `payload.path` — Writing a key that contains a dot and expecting it to stay one key. A dot inside TEXT is always a step down, so `"user.name"` writes a `name` inside a `user`. A name that really does contain a dot has to go in the list form as a single item — `["user.name"]` — which stores it whole and is read back at `{{ sessionStorage['user.name'] }}`.
- `payload.path` — Letting a binding resolve to a number, or writing anything that is neither text nor a list of names and positions. That errors before the write rather than being ignored, and it is one of the only two ways this action reaches `onErrorActions`.
- `payload.value` — Omitting `value` on a `SET_IN` and expecting the path to keep what was there. It writes `undefined` at that path instead, which is what `REMOVE` does — use `REMOVE` when that is the intent.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**The three ways this differs from its local-storage twin.** They look like one action with two names. Every row below is a place where copying a
payload across produces something that runs and is wrong.

| | `setInterfaceSessionStorage` | `setLocalStorage` |
|---|---|---|
| write operation | `SET_IN` | `SET` |
| target key | `path` | `key` |
| what a dot does | steps into an object — `user.name` is a `name` inside a `user` | nothing; it is a character in the name |
| a wrong operation | silent no-op, reported as a success | the step ERRORS and runs `onErrorActions` |
| lifetime | the tab. Gone when it closes, never shared with a second tab | forever, and picked up by any tab of the app that loads after the write |
| the `setValue()` call | present, callable, stores NOTHING | present and really writes |

The last two rows of the first half are the ones that catch people: the same wrong payload
is loud on one action and silent on the other, so testing the twin teaches you the wrong
lesson about this one.

**Grouping related values under one name.** Because a path nests, one write can drop a value inside a structure that does not
exist yet:

```json
{ "operation": "SET_IN", "path": "checkout.address.city", "value": "Pune" }
```

That builds `checkout`, then `address`, then fills `city`. A later write to
`checkout.step` adds to the same object rather than replacing it, and a single read of
`{{ sessionStorage['checkout'] }}` gives back the whole thing.

A path may also be written as a list of names and positions, which is how a value lands
inside a list — `["items", 0, "id"]`. This partial, nested writing is the one thing this
action does that the local-storage twin cannot; there, updating one field of a grouped
value means writing the whole object back.

**Calling it from a script or a binding.** Only one of the three operations has a working call form:

| call | same as |
|---|---|
| `{{ sessionStorage.clear() }}` | `CLEAR` |
| `{{ sessionStorage.setValue(key, value) }}` | **nothing.** It resolves and stores nothing |

There is no call form of `SET_IN` and none of `REMOVE`. Any script that needs to write
or drop a session value has to fire this action.

The methods only exist where a block can ACT — an event handler, a script. Read
`sessionStorage.clear` from a piece of displayed text and you get nothing back.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/set-local-storage.md`
- `actions/set-page-variable.md`
- `ai-editing/action-nodes.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding/local-storage.md`
- `concepts/data-binding/session-storage.md`
- `concepts/global-page.md`
<!-- /gen -->
