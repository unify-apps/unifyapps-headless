
---
title: 'sessionStorage — values that last the session and no longer, scoped to this app and private to one tab of it'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/sessionStorage/ai/validate.ts
instead: concepts/data-binding/local-storage.md
---

# sessionStorage — values that last the session and no longer, scoped to this app and private to one tab of it

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `sessionStorage` — a bare name, reached without an id.
- **Holds:** values that last the session and no longer, scoped to this app and private to one tab of it.
- **Read as:** `{{ sessionStorage['draft'] }}`
- **Not to be confused with:** `concepts/data-binding/local-storage.md`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Every stored key sits at the top level of this name, so a key is read directly:
`{{ sessionStorage['draft'] }}`. There is no map member here — nothing resolves at
`sessionStorage['values']`, and looking for one is a habit carried over from `localStorage`,
which does have it.

Keys NEST. A key is a path, so a write at `user.name` does not create a key called `user.name` —
it creates an object `user` with a `name` inside, read back as `sessionStorage['user']['name']`.
A path may also be written as a list of names and positions, which is how a value lands inside a
list. This is the difference most likely to be carried across wrongly from `localStorage`, where a
dot is just part of a name.

Two names are taken by the entity itself, `setValue` and `clear`, and here a stored key of either
name WINS over the method rather than the other way round — so storing a key called `clear` quietly
takes the method away. Pick another name. One more name is taken by the platform:
`__internals__` is scratch space, not app data.

A read of a key nothing has written gives back `undefined` — silently, exactly like a typo in the
key. So there is no way to tell "never written" from "misspelled" by trying it.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `__internals__` | object |  |  | The platform's own scratch space, not app data. It holds block state the platform is parking for itself, filed under the id of the page that parked it. Nothing here is stable, named or documented, and it changes without notice. |
| `clear` | any |  |  | This one DOES work, unlike its sibling. It wipes EVERY key this app has stored for the session — including the platform's own `__internals__` namespace, so blocks that were remembering something across a navigation forget it too. No confirmation, no undo. Other apps in the same browser are untouched. |
| `setValue` | any |  |  | Present, callable, and a no-op. It resolves normally and every binding that reads session storage recomputes, so a page using it looks alive while nothing has been stored. Write session storage with the action instead — its operation is `SET_IN` and its field is `path`, not `SET` and `key`. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page and app contexts, on web and mobile, when only where a block can ACT, which is an event handler; a context built for reading does not carry it, filled by the time any binding runs.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `__internals__` | page and app contexts | web and mobile | reading or acting | only after some block on the page has saved state it wants to keep across a navigation |

- `setValue` — undefined in any context built for reading, which is every display binding — the methods exist only where a block can act.
- `clear` — undefined in any context built for reading, same as the other method.
- `__internals__` — undefined until some block has parked state there, which is the normal state of a page rather than an error.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
| Member | Takes | Returns | When absent |
|---|---|---|---|
| `setValue` | a key and a value — and does nothing with either; see the trap | nothing, and writes nothing | undefined. Calling it does throw, but nobody is told: in a binding the whole expression resolves to nothing, and in a script the throw is caught, written to the browser console, and the action still finishes as a SUCCESS — so the lines after the call never run while the chain carries on as though they had. The one exception is a stored key of that name, in which case the read gives that value back instead of a function |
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
{{ sessionStorage['draft'] }}
```

**read a key that was written at a nested path**

```
{{ sessionStorage['user']['name'] }}
```

**fall back when nothing has been written this session**

```
{{ sessionStorage['wizardStep'] || 1 }}
```

**show a step only once the one before it is done**

```
{{ sessionStorage['wizardStep'] >= 2 }}
```

**wipe the whole session from an event handler — the one method that works**

```
{{ sessionStorage.clear() }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
- `actions/set-interface-session-storage.md`
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Web apps only. A mobile app has no session storage.** It belongs to a browser tab, and an
app on a phone has no tab, so never read or write `sessionStorage` on a MOBILE app. There, keep
state while the app is open in an app variable (a page variable declared on the global page), keep
a value across an app restart in `localStorage`, and hand a result back to the page underneath
with `navigateBack` and its `pageInputs`. The members still resolve on a phone, as *Availability*
says, but what is behind them there is wiped every time the app starts — nothing to build on.

**`sessionStorage.setValue()` stores nothing.** It is present, it is callable, it
resolves, every binding that reads session storage recomputes — and the value is dropped. Nothing
throws, nothing warns, nothing is logged. Its `localStorage` namesake takes the same two arguments
and really does write, which is exactly why this gets reached for. **Write session storage with
the action, never with this method.** There is no working method form of a session write, and
there is no method form of removing one key either. `clear()` is the one method on this entity
that does what it says.

**A wipe takes the platform's state with it.** `clear()` and the action's clear both drop
everything stored for this app this session, `__internals__` included, so blocks that were
remembering something across a navigation forget it too. To drop one key, use the action's remove
with that key's path.

**One app's storage is its own, and so is one tab's.** The values live under a single per-app
entry, so two apps open at once never see each other's keys. Unlike `localStorage`, a second tab
of the SAME app starts empty and stays separate, and everything is gone when the session ends.

**A write can look like it worked and reach nothing durable.** When the browser refuses to
persist — private mode, a full quota, storage switched off — the in-memory value still updates, so
bindings recompute and the UI reacts, and nothing errors. There is no way to detect this from a
binding. Verify a write by reading the key back.

**Nothing this entity does can stop an action chain.** The method never fails, because it never
gets as far as writing. The action can fail — on a path that is not a name or a list of names, on
a value that is not JSON-serializable — and then that node skips its success branch and runs its
error branch, while the actions queued after it still run. A write the browser simply refused to
persist is not one of those cases and never reaches an error branch.

**The methods are not there in a display binding.** `setValue` and `clear` exist only where a
block can act. Read either from a piece of displayed text and you get nothing.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `__internals__` — Reading anything under `__internals__` treats platform scratch state as app data, and the shape it holds is not a contract — it changes without notice and nothing will tell you when it does. Never read it and never write a key into it. Store what you need under a name of your own.
- `setValue` — Calling `sessionStorage.setValue(…)` STORES NOTHING. It does not throw, does not warn, and does not log; the value is simply dropped and a read of the key afterwards gives back `undefined`. Its local-storage namesake takes the same two arguments and DOES write, which is what makes this so easy to reach for. The way out: write session storage through the action, never through this method. There is no working method form of a session write.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Nothing declares the key set.** The keys are whatever some action wrote, so
there is no list in code and none in the saved page either. Ask `get_context_keys` for this app's
actual set — it also reports keys a binding READS that nothing anywhere writes, which matters more
here than anywhere else: a page whose writes all went through `setValue` has written NOTHING, and
every read of it comes back as an unsatisfied read rather than as an error anybody sees.

**Choosing between the two storages, on a web app.** Use this one for working state that should
not follow someone into tomorrow or into another tab — a part-filled form, a wizard's progress, a
filter that should reset. Use `localStorage` when the value must outlive a reload and be the same
in every tab. They are not interchangeable, and their write grammars differ: a path here, a flat
key there. On a mobile app the choice is app variable or `localStorage`, never this.

**Grouping related values.** Because paths nest, one write can drop a value inside a structure —
`checkout.address.city` builds and fills the parts it needs — and a single read of
`sessionStorage['checkout']` gives back the whole thing. That is the one thing this entity does
that `localStorage` cannot, and it is worth using when several values belong together.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `actions/navigate-back.md`
- `actions/set-interface-session-storage.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/local-storage.md`
- `concepts/global-page.md`
<!-- /gen -->
