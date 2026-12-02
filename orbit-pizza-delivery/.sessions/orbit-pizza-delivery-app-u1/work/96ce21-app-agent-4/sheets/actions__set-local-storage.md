
---
title: 'setLocalStorage — write, drop or wipe values that outlive the page and survive a reload'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setLocalStorage/ai/validate.ts
verified: 2026-08-09
instead: actions/set-interface-session-storage.md, actions/set-page-variable.md
---

# setLocalStorage — write, drop or wipe values that outlive the page and survive a reload

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `setLocalStorage` — write this string exactly.
- **Does:** write, drop or wipe values that outlive the page and survive a reload.
- **Not to be confused with:**
  - `setInterfaceSessionStorage` — the per-tab twin, and it does NOT share this vocabulary. Its write operation is `SET_IN`, not `SET`, and its target key is `path`, not `key` — and a `path` nests on dots while a `key` here does not. Values written there are gone when the tab closes.
  - `setPageVariable` — the same "remember a value" job for the life of one page. A page variable is faster to read and write and dies on reload; use this action only when the value must survive one.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Wire it to whatever event should remember something — a Button's `onClick`, a
Form's `onSubmit`, a Table's filter change. It is one of the action types
`get_interaction_options` returns, so it can be wired directly.

`operation` is always required. `SET` also needs `key` and `value`, `REMOVE` needs
`key`, and `CLEAR` needs neither.

**Settle the key name before you write anything.** A stored value is only useful if
something reads it back, and a read and a write that disagree by one character both
work perfectly and never meet. Ask `get_context_keys` for the names this app already
uses — it also lists keys some binding READS that nothing anywhere writes, which is
the single most common way local storage is quietly broken.

**Reading it back is a separate thing and it is not part of this payload.** The binding
form, what a key resolves to before anything has been written, and the three names this
storage reserves for itself are all in `concepts/data-binding/local-storage.md`.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
| `operation` | builder label | payload keys it reads | available | chaining |
|---|---|---|---|---|
| `SET` | Set Value | `key`, `value` | always | finishes before the next action runs. |
| `REMOVE` | Remove Value | `key` | always | finishes before the next action runs. |
| `CLEAR` | Clear All | — none | always | finishes before the next action runs. |

**Checking it worked**, where the screen would mislead:

- `REMOVE` — a read of the dropped key gives back nothing — which is exactly what a read of a
key you MISSPELLED gives back too. To tell the two apart, check the stored payload's `key` against
the app's real key list from `get_context_keys` before you trust the removal.
- `CLEAR` — there is nothing to read back — every key is gone, so an empty read proves
nothing about whether this ran. Confirm the stored payload instead, and confirm you meant ALL keys:
this drops values other events wrote, not just yours.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.key` → the name this app files the value under. Any name you like for a NEW value, but a value some binding already reads has an existing name, and writing a near-miss stores a second key nobody reads — `get_context_keys` reports this app's actual local-storage keys, which side wrote each one, and any key a binding reads that nothing writes. Fetch with `get_context_keys`. Wrong value: a name nothing reads is stored perfectly happily and reported by nobody; the binding that was meant to pick it up keeps resolving to nothing
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setLocalStorage/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.key` | text |  | payload.operation is "SET", or payload.operation is "REMOVE" | Not free text — fetch a legal value with `get_context_keys`. The name to write or drop, on `SET` and `REMOVE`. `CLEAR` ignores it. The name is FLAT — a dot is just a character in it, so `user.name` is a single key read back as `{{ localStorage['user.name'] }}`, not a `name` inside a `user` object. Leave it out on a `SET` or a `REMOVE` and nothing is stored or dropped, while the step still finishes as a success and `onSuccessActions` run. In a development build of the web app the same payload errors instead — so this is one of the few places where testing locally and shipping give different outcomes, and the shipped one is the quiet one. A `REMOVE` naming a key that was never written is not an error and not a warning; the step succeeds having changed nothing. |
| `payload.operation` | enum-closed: SET, REMOVE, CLEAR |  | yes | which local-storage operation to run. The operation, and the ids are SCREAMING — the builder labels "Set Value", "Remove Value" and "Clear All" are not the stored values. `SET` writes `value` under `key`, overwriting whatever was there. `REMOVE` drops that one key. `CLEAR` empties this app's whole local storage and ignores both other keys. Anything else here FAILS LOUDLY, which is the opposite of what almost every other action does with a bad discriminator. A missing key, wrong casing, a builder label, or the session action's `SET_IN` all end the same way: the step errors, `onSuccessActions` are skipped, `onErrorActions` run, and no binding recomputes. Nothing is written and nothing is half-written. A `{{ }}` binding is resolved before the operation is read, so an expression works here. One that resolves to something outside the three errors just like a literal typo would. |
| `payload.value` | any |  | payload.operation is "SET" | What to store under `key`, on `SET` only. Any JSON value works and is kept as given — a string, number, boolean, object, list or `null` — so bind a whole row or a filter object without stringifying it first. It comes back out the same shape it went in. A binding standing ALONE keeps the type of whatever it resolves to. Put any other characters around it and the whole thing is stored as text instead, so `Row: {{ b_table1['selectedRow'] }}` stores the words `Row: [object Object]`. Keep the binding on its own unless you actually want a sentence. |

**Across keys.**

- `payload.key` is required when `payload.operation` is `"SET"`.
- `payload.key` is required when `payload.operation` is `"REMOVE"`.
- `payload.value` is required when `payload.operation` is `"SET"`.

**Also enforced, and not visible in the table above.**

- The value is DURABLE. It lands in the browser's own local storage under a single entry for this app, plus the running app's in-memory copy, so it survives a reload, a tab close and a browser restart, and any tab of the same app picks it up WHEN IT LOADS — a tab already open keeps its own copy until it reloads. Two different apps in one browser never share. For something that should reset when the tab closes, use `setInterfaceSessionStorage`; for something that may die on reload, a page variable.
- A write the browser refuses to persist — private mode, a full quota, storage switched off — is NOT an error. The in-memory value still updates, every binding recomputes, the step succeeds, and the value is gone after a reload. Nothing anywhere reports it, and there is no branch to catch it on.
- Unusually for an action, the discriminator is checked at runtime: an `operation` outside `SET` / `REMOVE` / `CLEAR`, including an absent one, errors rather than doing nothing. So an `onErrorActions` branch here is live config — it just catches malformed payloads, never "the value did not persist".
- A later action in the same chain reads the new value: the write and the recompute both happen before this step finishes.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setLocalStorage/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**remember that someone dismissed the onboarding banner**

```json
{
  "actionType": "setLocalStorage",
  "payload": { "operation": "SET", "key": "onboardingDismissed", "value": true }
}
```

**store a block's current value, kept as the object it already is**

```json
{
  "actionType": "setLocalStorage",
  "payload": { "operation": "SET", "key": "lastFilter", "value": "{{ b_table1['filters'] }}" }
}
```

**forget one value — the only way to drop a single key**

```json
{
  "actionType": "setLocalStorage",
  "payload": { "operation": "REMOVE", "key": "onboardingDismissed" }
}
```

**wipe everything this app has stored, e.g. on sign-out**

```json
{
  "actionType": "setLocalStorage",
  "payload": { "operation": "CLEAR" }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
Two copies of one map, together: the browser's own local storage, under a single
entry belonging to this app, and the running app's in-memory copy. Every binding that
reads local storage recomputes straight away, before the next action in the chain
starts, so a following step sees the new value.

**The value is not in the page.** Nothing this action writes is saved into the app's
configuration, so opening the page later shows you the payload and never the value. The
one entry is named `ua_interface_<interfaceId>` — that prefix followed by this app's id —
and it holds `{ "values": { … } }`, with every key you have ever written sitting inside
`values`. That is the address to look at when you need to see for yourself what landed.
`CLEAR` deletes the whole entry. Because the name carries the app's id, two apps in one
browser have completely separate storage and cannot see each other's keys.

**It survives more than people expect.** A reload, a tab close and a browser restart all
keep the value, and any tab of the same app picks it up. That is the whole reason to use
this instead of a page variable, and it is also why `CLEAR` is a bigger hammer than it
looks.

**A tab that is already open does NOT see the write.** Each tab reads the stored values
once, when it loads, and then works from its own copy. Write in tab A and tab B keeps
showing the old value until it reloads. So "shared across tabs" means shared on load, not
live — never build two windows that are supposed to stay in step through this.

The action hands nothing back. There is no result to bind to and no id to read.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: DEPENDS.** This action can reject on some paths and not others, so an `onErrorActions` branch is live for some uses and dead config for others. Read the rest of this section before relying on either branch.

The write and the recompute both land before this step finishes, so the next
action reads the new value.

**What reaches `onErrorActions`** — malformed payloads, and only those. An
`operation` that is not one of the three (including an absent one, a wrong case, or the
session action's `SET_IN`), a `key` that resolves to something that is neither text nor
a list of names, and a `value` that refers to itself. Each of those skips
`onSuccessActions`, runs `onErrorActions`, and writes nothing at all. Actions queued
after this node on the same event still run.

**What does NOT reach it** — everything to do with the write actually landing. A missing
`key` on a `SET` or `REMOVE` stores nothing and reports success. A `REMOVE` of a
key that never existed reports success. And a browser that refuses to persist — private
mode, a full quota, storage switched off — updates memory, recomputes every binding,
reports success, and loses the value at the next reload.

So an `onErrorActions` branch here is live config, unlike most actions, but it is a
check on YOUR payload rather than a safety net for the storage. Nothing can tell you the
value reached disk.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.operation`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.key`.

**Refused only if MISSING.** The key has to be there; whatever you put in it is accepted as written, so a wrong value lands and fails silently later: `payload.value`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Read the stored payload back and check three things: `operation` is one of
`SET` / `REMOVE` / `CLEAR` spelled exactly, `key` is present on the two that need
it, and `value` is present on `SET` — an absent `value` there is a deletion, not a
default.

Then check the NAME against reality with `get_context_keys`, which reads every key this
app writes and every key it reads. A write nothing reads, or a read nothing writes, is the
failure this action produces most often and the only one you can catch before shipping.

To confirm the VALUE rather than the wiring you need a running app: read
`{{ localStorage['<key>'] }}` in a binding. The stored config proves what was asked
for, never what landed — and success on this node is not evidence either way.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**A key that nothing reads is stored perfectly happily.** No error, no warning, and
the binding you meant to feed keeps resolving to nothing. This is the failure to design
against, and `get_context_keys` is what catches it.

**The key is FLAT.** `user.name` is one key with a dot in it, not a `name` inside a
`user`. The session action treats the same string as a path and nests it. If you need
several values grouped, store one object as the `value`.

**`CLEAR` wipes everything this app stored, not your key.** No confirmation, no undo,
and it takes values other events wrote with it.

**A write can look like it worked and reach nothing durable.** When the browser refuses
to persist, the in-memory value still updates and every binding reacts, so the page looks
right until the next reload. There is no way to detect this from a binding and no branch
that fires.

**Anyone can clear the browser's storage.** Treat every read as "this might not be there"
and give it a fallback; never make a value written here the only copy of something that
matters.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.key` — Writing a list of names here because that is how the session action reaches a nested value. A list is accepted and then flattened into ONE key joined by commas — `["user","name"]` becomes the key `user,name`. This storage has no nesting at all; write one flat name.
- `payload.key` — Letting a binding resolve to a number or a boolean. A truthy value that is neither text nor a list of names errors before the write, which is one of the few ways this action reaches `onErrorActions`.
- `payload.operation` — Carrying `setInterfaceSessionStorage`'s vocabulary across. Its write is `SET_IN` and its target key is `path`; here they are `SET` and `key`. A `SET_IN` written on this action does not quietly do nothing — it errors.
- `payload.operation` — Reaching for `CLEAR` to drop one value. It wipes EVERY key this app has stored, with no confirmation and no undo. `REMOVE` with a `key` is how one key goes.
- `payload.value` — Omitting `value` on a `SET` and expecting the key to keep what it had. An absent value DELETES the key — the same outcome as `REMOVE`. Store `null` if what you want is an empty value that still exists.
- `payload.value` — Assuming this must be a string because the builder's field is a text box. It is not: an object, a list, a number, a boolean and `null` are all stored as themselves.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Calling it from a script or a binding, and the one thing that has no script form.** Two of the three operations are callable directly, outside an action node:

| call | same as |
|---|---|
| `{{ localStorage.setValue('lastTab', 'billing') }}` | `SET` with that key and value |
| `{{ localStorage.clear() }}` | `CLEAR` |

There is **no** call form of `REMOVE`. `localStorage.remove(key)` does not exist, and
the call fails QUIETLY — the step still finishes as a success either way. In a binding it
simply gives back nothing; in a script it abandons the REST of that script, so a
`remove` call halfway down takes the lines under it with it. Dropping
a single key is only reachable through this action, so a script that needs to forget one
value has to fire the action instead.

The methods only exist where a block can ACT — an event handler, a script. Read
`localStorage.setValue` from a piece of displayed text and you get nothing back.

**Choosing between this, session storage and a page variable.** | you want the value to | use |
|---|---|
| survive a reload, a tab close and a browser restart, and be there for any tab that loads after it | this action |
| last while the tab is open, reset when it closes, and stay private to that tab | `setInterfaceSessionStorage` |
| last only while this page is open | a page variable, via `setPageVariable` |

**On a mobile app there is no session storage.** This action is the one to use for a value that
must still be there after the app is closed and opened again; it is kept on the phone until the
person signs out. State that only has to last while the app is open goes in an app variable (a page
variable declared on the global page), and a result for the page underneath goes back through
`navigateBack`'s `pageInputs`.

They are not interchangeable and their grammars differ on purpose: a flat `key` here, a
nesting `path` on the session twin. Carrying a payload across gives you a working action
that stores the wrong shape in the wrong place, and nothing reports it.

**Storing more than one value under one name.** This storage does not nest, so `checkout.address.city` is one key called
`checkout.address.city`. To group values, store an object:

```json
{ "operation": "SET", "key": "checkout", "value": { "city": "Pune", "step": 2 } }
```

It comes back as an object — `{{ localStorage['checkout']['step'] }}` — because a value
is kept exactly as it was given, not turned into text. Updating one field means writing
the whole object back; there is no partial write here. The session twin is the one that
can write into a nested position.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-back.md`
- `actions/set-interface-session-storage.md`
- `actions/set-page-variable.md`
- `ai-editing/action-nodes.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding/local-storage.md`
- `concepts/data-binding/session-storage.md`
- `concepts/global-page.md`
<!-- /gen -->
