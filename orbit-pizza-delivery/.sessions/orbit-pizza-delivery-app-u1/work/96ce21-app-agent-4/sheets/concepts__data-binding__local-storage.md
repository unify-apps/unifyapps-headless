
---
title: 'localStorage — values that survive a reload, scoped to this app and shared by every tab of it'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/localStorage/ai/validate.ts
instead: concepts/data-binding/session-storage.md
---

# localStorage — values that survive a reload, scoped to this app and shared by every tab of it

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `localStorage` — a bare name, reached without an id.
- **Holds:** values that survive a reload, scoped to this app and shared by every tab of it.
- **Read as:** `{{ localStorage['lastTab'] }}`
- **Not to be confused with:** `concepts/data-binding/session-storage.md`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Every stored key sits at the top level of this name, so a key is read directly:
`{{ localStorage['lastTab'] }}`. The whole map is ALSO kept at `localStorage['values']`, so
`{{ localStorage['values']['lastTab'] }}` gives back the same value. Neither form is more current
than the other; both resolve.

Keys are FLAT. A dot in a key is part of its name, not a path — a key written as `user.name` is
one key, read back as `localStorage['user.name']`, and `localStorage['user']['name']` gives back
nothing. This is the single difference most likely to be carried across wrongly from
`sessionStorage`, where a dot DOES nest.

Three names are taken by the entity itself: `values`, `setValue` and `clear`. Store a key under
any of those three and reading it back gives you the entity's own member instead, with nobody
told. Pick another name.

A read of a key nothing has written gives back `undefined` — silently, exactly like a typo in the
key. So there is no way to tell "never written" from "misspelled" by trying it.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `clear` | any |  |  | Wipes EVERY key this app has stored, not one, and there is no confirmation and no undo. Other apps in the same browser are untouched. To drop a single key, use the action instead. |
| `setValue` | any |  |  | Writes the key and overwrites whatever was there. The key is FLAT: a dot is part of the name, so writing `user.name` creates one key read back as `localStorage['user.name']`, NOT a nested object. Every binding that reads local storage recomputes straight away. There is no method for dropping a single key — removing one is only reachable through the action. |
| `values` | object |  |  | Every stored key in one object. The same entries are ALSO spread at the top level, so `localStorage['draftTitle']` and `localStorage['values']['draftTitle']` are one value and either form works. Before anything has been written it is an empty object rather than missing, so a length check on it is safe. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page and app contexts, on web and mobile, when only where a block can ACT, which is an event handler; a context built for reading does not carry it, filled by the time any binding runs.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `values` | page and app contexts | web and mobile | reading or acting | by the time any binding runs |

- `values` — an empty object on a page, never undefined; undefined only on the server-built first paint, where this whole entity is absent.
- `setValue` — undefined in any context built for reading, which is every display binding — the methods exist only where a block can act.
- `clear` — undefined in any context built for reading, same as the other method.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
| Member | Takes | Returns | When absent |
|---|---|---|---|
| `setValue` | a flat key, and any JSON-serializable value — a string, number, boolean, object, array or null | nothing; it is called for the write, not for a value | undefined. Calling it does throw, but nobody is told: in a binding the whole expression resolves to nothing, and in a script the throw is caught, written to the browser console, and the action still finishes as a SUCCESS — so the lines after the call never run while the chain carries on as though they had. The one exception is a stored key of that name, in which case the read gives that value back instead of a function |
| `clear` | nothing | nothing; it is called for the wipe, not for a value | undefined. Calling it does throw, but nobody is told: in a binding the whole expression resolves to nothing, and in a script the throw is caught, written to the browser console, and the action still finishes as a SUCCESS — so the lines after the call never run while the chain carries on as though they had. The one exception is a stored key of that name, in which case the read gives that value back instead of a function |
<!-- /gen -->

## Where the keys come from

<!-- gen:key-source source=knowledge.ts -->
The keys are created at runtime by whatever action writes them, so nothing declares them ahead of time. Fetch this app’s set with `get_context_keys`, which also reports reads that nothing writes.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**read a key back**

```
{{ localStorage['onboardingDismissed'] }}
```

**the same key through the values map, which resolves identically**

```
{{ localStorage['values']['onboardingDismissed'] }}
```

**show a banner only until someone dismisses it**

```
{{ localStorage['onboardingDismissed'] !== true }}
```

**fall back when the key has never been written**

```
{{ localStorage['lastTab'] || 'overview' }}
```

**write a key from an event handler, where the methods exist**

```
{{ localStorage.setValue('lastTab', 'billing') }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
- `actions/set-local-storage.md`
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**One app's storage is its own.** The values live under a single per-app entry in the
browser, so two apps open in the same browser never see each other's keys. Every TAB of the same
app shares that entry — but a tab that is ALREADY OPEN does not pick up another tab's write while
it runs. Each tab reads the stored values once when it starts and works from that copy afterwards,
so the second tab keeps showing the old value until it is reloaded, with nothing to say the two
disagree. Treat "shared across tabs" as true on the next load, not live. A phone has no tabs, so
that whole paragraph is a web story.

**A write can look like it worked and reach nothing durable.** When the browser refuses to
persist — private mode, a full quota, storage switched off — the in-memory value still updates, so
bindings recompute and the UI reacts, and nothing errors. After a reload the value is gone. There
is no way to detect this from a binding, so do not build anything that must not lose the value on
a storage that might not have it.

**On a MOBILE app this does not survive signing out, and on web it does.** The whole entity is
browser storage on web and MMKV device storage on a phone, and the two have different lifetimes.
The native store is tiered as USER data, which a biometric "soft" logout keeps and a normal
"hard" logout CLEARS. So a preference a mobile app parks here is gone the next time the visitor
signs in, while the same config on web keeps it indefinitely. Nothing in a binding can tell the
two apart. Anything that has to outlive a sign-out on a phone belongs in stored data, not here.

**Writing is an action; reading is a binding.** The method on this entity is a convenience for an
event handler and covers only writing one key and wiping all of them. Dropping a SINGLE key has no
method at all — that needs the action.

**A failed write does not stop the rest of a chain.** If a write throws, the action node that
threw skips its own success branch and runs its error branch, and the actions queued after it
still run. The throws all need input a real config never produces: a value that is not
JSON-serializable, a circular object, or an operation name outside the three the action accepts.
A write the browser simply refused to persist is not one of them and never reaches an error
branch — verify a write by reading the key back.

**The methods are not there in a display binding.** `setValue` and `clear` exist only where a
block can act. Read `localStorage.setValue` from a piece of displayed text and you get nothing;
call it there and the binding fails outright.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `setValue` — A stored key named `setValue` or `clear` is shadowed by the method wherever a block can act, and readable everywhere else, so the same binding gives back a function in an event handler and a value in a display binding. Never name a stored key `setValue`, `clear` or `values`.
- `values` — A stored key literally named `values` is unreachable at the top level — `localStorage['values']` always gives back the whole map, never that key. It is still readable one level down at `localStorage['values']['values']`, but the way out is to not name a key `values`.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Nothing declares the key set.** The keys are whatever some action wrote, so
there is no list in code and none in the saved page either. Ask `get_context_keys` for this app's
actual set — it also reports keys a binding READS that nothing anywhere writes, which is the one
failure this entity cannot show you any other way, because a wrong key and an unwritten key look
identical.

**Choosing between the two storages.** Use this one when the value must outlive a reload and be
the same in every tab — a dismissed banner, a last-used filter, a saved draft. Use
`sessionStorage` when it must NOT: a per-tab working state, a wizard's progress, anything a second
tab of the same app should start clean. They are not interchangeable and their write grammars
differ. **A mobile app has no session storage**: there, this is the storage for anything that must
survive the app being closed and reopened, and state that only lasts while the app is open goes in
an app variable (a page variable declared on the global page).

**Remembering something per record.** Build the record's id into the key, so
`setValue('draft_' + id, …)`. There is no record scoping in this entity — a bare key is one value
for the whole app, and reusing it across records silently overwrites.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `actions/set-local-storage.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/session-storage.md`
- `concepts/global-page.md`
<!-- /gen -->
