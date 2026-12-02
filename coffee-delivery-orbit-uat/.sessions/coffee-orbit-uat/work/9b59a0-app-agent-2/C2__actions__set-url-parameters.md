
---
title: 'setURLParameters — change this page''s inputs in the address'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setURLParameters/ai/validate.ts
verified: 2026-09-02
instead: actions/navigate-to-page.md, actions/navigate.md, actions/set-page-variable.md, actions/set-local-storage.md
---

# setURLParameters — change this page's inputs in the address

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `setURLParameters` — write this string exactly.
- **Does:** change this page's inputs in the address.
- **Not to be confused with:**
  - `navigateToPage` — goes to a DIFFERENT page and can carry inputs with it. This one never moves the user, from anywhere it is fired.
  - `navigate` — goes to a raw URL or an external site. This one only ever rewrites the current page's own inputs.
  - `setPageVariable` — holds a value in memory only. Use this action instead when the value should survive a refresh and be shareable.
  - `setLocalStorage` — keeps a value on that one device across visits, and it is not in the link. Use this action when the value belongs in a link someone can send.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
**Write all three keys every time** — `pageInputs`,
`mergeWithExistingQueryParams` and `history`. None of them has
a default that does what you would guess, which is why the write tools refuse a
payload that is missing one rather than letting it through.

Use it to make a filter, a tab or a search term survive a refresh and be
shareable as a link.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
One operation. There is no discriminator key to set.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.pageInputs` → the CURRENT page's declared inputs — the KEYS of this object are those names, not a free-form set. Ask for `pageInputs` with this page's own id. Fetch with `get_context_keys`. Wrong value: a name the page does not declare is still written into the address and is never read back, so nothing on the page sees it and nothing reports the mismatch. A page that declares no inputs at all treats every key this way.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setURLParameters/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.history` | enum-closed: push, replace |  | yes | whether this becomes a Back step. `push` makes the change a Back step, `replace` swaps the current one so Back skips it. Omitting it falls back to a push, which is rarely what you want. Filters and tabs want `replace`, so Back leaves the page rather than walking every filter change. Write a plain `push` or `replace`: an expression does resolve here, but the write tools refuse one, because nothing they can see says what it will land as. |
| `payload.mergeWithExistingQueryParams` | boolean |  | yes | whether to keep the inputs already in the address. True keeps everything already in the address and lays yours over the top. False clears the page's DECLARED inputs and only those — a parameter the page does not declare is left alone either way, because it belongs to something else. Absent behaves as true, matching the builder's own form. Write a plain `true` or `false` anyway: an expression does resolve here, but the write tools refuse one, because nothing they can see says whether it will land as a boolean, and a reader should not have to know the default. |
| `payload.pageInputs` | object |  | yes | the values to put in the address. Not free text — fetch a legal value with `get_context_keys`. The values to write, keyed by this page's own input names. Bindings in the values are resolved first. Everything travels as text, so an object or a list arrives as JSON text rather than as structured data, and a value of `null` is dropped from the address entirely — which is how you remove ONE input while merging the rest. Values come back PARSED rather than as you sent them: `"123"` reads back as the number 123 unless the page declares that input as a string. An explicit `{}` is a real instruction — it means write nothing — so use it rather than omitting the key when you mean to clear. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setURLParameters/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**changing one filter while keeping the others, without adding a Back step**

```json
{
  "actionType": "setURLParameters",
  "payload": {
    "pageInputs": { "status": "{{ b_select1['value'] }}" },
    "mergeWithExistingQueryParams": true,
    "history": "replace"
  }
}
```

**setting exactly these inputs and dropping every other one, as a Back step**

```json
{
  "actionType": "setURLParameters",
  "payload": {
    "pageInputs": { "tab": "billing", "q": "{{ b_search1['value'] }}" },
    "mergeWithExistingQueryParams": false,
    "history": "push"
  }
}
```

**removing ONE input and keeping the rest — null drops that key from the address**

```json
{
  "actionType": "setURLParameters",
  "payload": {
    "pageInputs": { "status": null },
    "mergeWithExistingQueryParams": true,
    "history": "replace"
  }
}
```

**clearing every input — an explicit empty object, not an omitted key**

```json
{
  "actionType": "setURLParameters",
  "payload": {
    "pageInputs": {},
    "mergeWithExistingQueryParams": false,
    "history": "replace"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The query string of the address the user is already at. Nothing navigates and
nothing reloads — blocks bound to a page input recompute once the new address lands.

It always stays where the user is. No key can point it anywhere else, and neither
can the place it is fired from: the same action inside a drawer page, a modal, a
module or a template component still writes the address in the address bar, not
that inner page's own route.

The values become part of the link, so the page can be shared or refreshed and
come back the same way.

**`mergeWithExistingQueryParams: false` clears this page's DECLARED inputs and
nothing else.** A parameter the page does not declare stays where it is, because
it belongs to something else — another feature, a tracking tag, or in the builder
the canvas's own state. So `false` is "replace my inputs", never "empty the
address".
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

It always ends as a success, so `onSuccessActions` run whether or not the address
actually changed.

**Do not read a page input in the next step.** The chain waits for each action
before starting the next, and this one returns as soon as it has asked for the
address to change. The new values are not in place yet, so the following action
still sees the old ones. Anything that depends on the new values belongs on the
blocks that bind to the input — they recompute on their own.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.history`, `payload.mergeWithExistingQueryParams`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.pageInputs`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check all three keys are present — that is the actual failure mode here, not a
wrong value.

The builder's address bar is honest now. It behaves exactly like preview and
exactly like a published app, so what you see on the canvas is what a user gets.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Leaving out `history` falls back to a push.** Every change then becomes its own
Back step, which is almost never what a filter or a tab wants.

**Leaving it out is the same as `true`.** The builder's panel has always shown
merge as on for an absent value, and the runtime now agrees. Write it anyway —
the write tools refuse a payload without it, because a reader should not have to
know the default to predict what the action does.

**Prefer `replace` for filters and tabs.** With `push`, every filter change
becomes its own Back step and the user has to press Back once per change to leave
the page.

**Only three keys are read.** `pageInputs`, `mergeWithExistingQueryParams` and
`history`. Anything else in the payload is ignored — including `target`, which
is a real key on `navigateToPage`, so there is no way to open the result
alongside the current page.

**On mobile the `history` toggle does nothing.** There is no address bar to add
a Back step to, so the screen's parameters are simply updated in place.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.history` — Leaving it out on a filter or a tab. Every change becomes its own Back step, and the user has to press Back once per change to leave the page.
- `payload.mergeWithExistingQueryParams` — Setting it to false while changing one filter out of three. The other two are dropped, and nothing reports that they were.
- `payload.pageInputs` — Putting anything private in here. These values are the visible part of the link — the address bar, a shared link, browser history — and there is no such thing as a hidden one.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Firing it from a script.** It is one of the few actions a script can also fire mid-expression, by calling
`actions.setURLParameters(payload)` with the same payload object. That name is only in scope
inside a PAGE context, not an app-level one — `concepts/data-binding/binding-context.md`. Wiring it to an
event is still the normal way.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `actions/navigate-to-page.md`
- `ai-editing/action-nodes.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/page-inputs.md`
- `concepts/pages/page-settings.md`
<!-- /gen -->
