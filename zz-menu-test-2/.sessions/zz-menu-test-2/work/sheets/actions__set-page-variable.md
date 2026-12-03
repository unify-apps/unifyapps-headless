
---
title: 'setPageVariable — write a page variable'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts
verified: 2026-08-09
---

# setPageVariable — write a page variable

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `setPageVariable` — write this string exactly.
- **Does:** write a page variable.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Wire it to whatever fires it: a block's `onClick`, a data source's
`onSuccess`, a page's `onPageLoad`.

**Read the target variable's `type` before you write anything.** It decides
which operations do anything at all, and getting it wrong is invisible.
`get_page_outlines` returns a `variables` list for the page — id, name, type,
initialValue — and the id goes in `variableId` while the type picks the row in
*Beyond the keys*.

Declaring a variable is a `create_page_variables` STEP of `apply_page_edits`,
not a tool of its own; `update_page_variables` and `delete_page_variables` are
steps of the same tool. The create step's envelope returns the id and the type
together, which is both halves of what you need.

**One actionType covers page AND app-wide variables**, because an app-wide
variable is just a page variable declared on the global page. There is no second
action and no scope key. The write door checks `variableId` against the
variables declared on the page you are editing PLUS the global page's, mirroring
the runtime's own page → app fallback — so wiring an action on a normal page at a
global-page variable is accepted. `concepts/pages/page-variables.md` has the
scope rules.

**The write door refuses**, so these come straight back rather than failing
silently later: a missing or empty `variableId`; a `{{ }}` in `variableId`; an
id not declared on the target page (with a nearest-id hint); a missing or
non-object `operationDetails`; a missing `operationDetails.operation`; a
non-number `operationDetails.index`; and `REMOVE_AT` with no `index`.
Everything else this action gets wrong fails quietly.
<!-- /gen -->

## Operations

<!-- gen:operations source=knowledge.ts -->
`operationDetails.operation` picks the operation, but which values are legal is decided by the TARGET variable's declared `type`, which `get_page_outlines` returns beside its id — never by anything in this payload. An operation from the wrong menu is a silent no-op. The menu is in this sheet's own *Beyond the keys* section, one row per declared type.
<!-- /gen -->

## Identifiers you must fetch

<!-- gen:entity-refs source=entityRef rules -->
- `payload.variableId` → a page variable declared on this page — or on the global page, which is where an app-wide variable lives. Fetch with `get_page_outlines`. Wrong value: nothing happens on this page and nothing is logged, then the SAME action is retried in the enclosing scope — an outer page, then the app. So an id copied from another page lands on THAT page's variable if the id still exists there, and otherwise disappears without a trace.
<!-- /gen -->

## Payload rules

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.method` | any |  |  | Omit it. Nothing reads it on this action, so neither value does anything, and both are accepted. If you read a stored payload back and find `"trigger"` here, leave it — rewriting it changes nothing. |
| `payload.operationDetails` | object |  | yes | {operation, value?, index?}. The whole instruction, in one object: the operation plus whatever that operation operates on. Nothing here is nested any deeper. Leaving it out is the one mistake on this action that is NOT quiet: the runtime reads straight into it, so the step throws instead of finishing, and the error reaches the browser console and Pulse. A bare string or number here throws the same way. Both write doors refuse the payload before it can be stored, so this is something you meet in config that already exists rather than a failure you can wire around. |
| `payload.operationDetails.index` | number |  | payload.operationDetails.operation is "REMOVE_AT" | `REMOVE_AT` only, and 0-based. A non-number is refused at write time — the string `"2"` does not pass. Whether it is IN BOUNDS is only discovered at run time, and an index below 0 or at/past the array length leaves the array untouched. |
| `payload.operationDetails.operation` | any |  | yes | which operation to run. SCREAMING_SNAKE. Across all five variable types the complete set is SET, APPEND, PREPEND, INCREMENT_BY, DECREMENT_BY, TOGGLE, MERGE, REMOVE_PROPERTY, POP, SHIFT, REMOVE_AT, REMOVE_BY_VALUE — but only the subset belonging to the TARGET variable's declared type does anything, and the per-type menu is in this sheet. Nothing in this payload decides which subset applies. |
| `payload.operationDetails.value` | any |  |  | What the operation operates on. It is computed BEFORE the operation runs, and it is the RESULT that has to match what the operation expects — a binding resolving to the wrong type is rejected exactly like a literal of that type would be, and the per-operation contract is in this sheet. Undefined — omitted, or a binding that resolved to nothing — means different things per operation: `SET` clears the variable, `APPEND`/`PREPEND` on a STRING treat it as `""`, `MERGE` merges nothing, and every other operation that needs an operand rejects it and leaves the variable alone. `TOGGLE`, `POP` and `SHIFT` ignore this key entirely. |
| `payload.variableId` | text | no | yes | the page variable to write. A binding here is dead config — the runtime matches it as a raw string, so a templated id never resolves and the action dies silently; use the static var_ id. Not free text — fetch a legal value with `get_page_outlines`. |

**Across keys.**

- `payload.operationDetails.index` is required when `payload.operationDetails.operation` is `"REMOVE_AT"`.
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/setPageVariable/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**string — store a block's current value**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedAccount",
    "operationDetails": { "operation": "SET", "value": "{{ b_G4xDJ['value'] }}" }
  },
  "id": "act_set_account"
}
```

**number — bump a counter (`INCREMENT_BY` requires the operand)**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_cartCount",
    "operationDetails": { "operation": "INCREMENT_BY", "value": "{{ 1 }}" }
  }
}
```

**boolean — flip a flag; `TOGGLE` takes no `value` at all**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_showFilters",
    "operationDetails": { "operation": "TOGGLE" }
  }
}
```

**object — shallow overlay; nested objects are replaced, not deep-merged**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_draft",
    "operationDetails": {
      "operation": "MERGE",
      "value": "{{ { \"status\": \"saved\", \"savedBy\": userContext['email'] } }}"
    }
  }
}
```

**object — drop keys; `REMOVE_PROPERTY` takes one key or a list of keys**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_draft",
    "operationDetails": { "operation": "REMOVE_PROPERTY", "value": ["tempId", "dirty"] }
  }
}
```

**array — push ONE item; `APPEND` concatenates, so the item must be wrapped**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedIds",
    "operationDetails": {
      "operation": "APPEND",
      "value": "{{ [b_table1['selectedRow']['id']] }}"
    }
  }
}
```

**array — remove by position; `REMOVE_AT` reads `index`, never `value`**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_steps",
    "operationDetails": { "operation": "REMOVE_AT", "index": 0 }
  }
}
```

**any type — clear a variable; `SET` with no `value` is the only clear there is**

```json
{
  "actionType": "setPageVariable",
  "payload": {
    "variableId": "var_selectedAccount",
    "operationDetails": { "operation": "SET" }
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
The variable's value in memory, and every binding that reads it recomputes and
re-renders.

**Nothing is persisted.** The live value never reaches the page JSON, so a reload
starts over from the declaration's `initialValue` — see
`concepts/pages/page-variables.md`. If the value has to outlive the session, this is
the wrong action: `setLocalStorage` is the durable one.

The write is in-memory and immediate, so a later action in the same chain reads
the NEW value.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

A rejected write is not an error to this action: the variable is left alone and the
step still finishes as a success. So `onSuccessActions` runs whether or not
anything was written, and there is no way to branch on "did the write land".

The write is synchronous, so a step sequenced after this one reads the new value.
There is nothing to wait for and nothing to poll.

The action is ungated by app type, so the same node works on web and native.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.operationDetails`, `payload.operationDetails.index`.

**Shape checked, target not.** A malformed value comes back. Whether it names something real is a question about the page rather than about this node, so the contract cannot ask it — the identifier's own row says what happens when one lands: `payload.variableId`.

**Refused only if MISSING.** The key has to be there; whatever you put in it is accepted as written, so a wrong value lands and fails silently later: `payload.operationDetails.operation`.

**Nothing checks these.** A wrong value lands and the step quietly does nothing, so get them right the first time: `payload.method`, `payload.operationDetails.value`.

None of the above can tell whether an identifier points at something that exists in this app — that is a question about the page, not about this node. The write tools may refuse one anyway, and the identifier’s own row says so where they do. *Identifiers you must fetch* is where to start.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
**Read the variable back. An `onSuccessActions` branch firing proves nothing** —
it fires on every rejected write too.

For the config, read it back with `get_page_outlines`. For the runtime value,
read the variable's own binding, `{{ var_<id>['value'] }}`.

A clean console is not evidence either. Only one of the three ways this fails
says anything at all — see Notes.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Almost everything here fails silently, and the silences are not equal.**

- An unknown `variableId` — nothing happens, nothing is logged, and the same
  action is retried in the enclosing scope: an outer page, then the app. An id
  copied from another page lands on THAT page's variable if it still exists
  there. Otherwise the action disappears without a trace.
- An operation the target type does not have, or a misspelled one — the variable
  keeps its value and nothing is logged anywhere.
- A matched operation given the wrong operand — the variable keeps its value, and
  this one IS reported: to the browser console, and to Pulse as an error carrying
  the variable id, the operation and the computed value.

None of the three refuses, none of them fires `onErrorActions`, and all three
finish as a success.

**Every operation initialises gracefully from an unset variable.** String
operations treat it as `""`, number as `0`, array as `[]`, object `MERGE` as
`{}`, and boolean `TOGGLE` turns it `true`. So you never have to seed a variable
before writing to it.

**A value is only rejected against the CURRENT state's shape, not the
declaration's.** If a `string` variable somehow holds a number, `APPEND` on it is
rejected rather than coerced. In practice this only bites after an `initialValue`
that did not parse to the declared type.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.method` — Copying `"method": "trigger"` into a new payload because the stored ones have it. It is left over from the builder's picker, not part of the instruction — leave the key out.
- `payload.operationDetails.operation` — Using an operation from another type's menu, or misspelling one. It is not refused and not logged — anywhere. The variable keeps its old value and the chain reports success.
- `payload.operationDetails.operation` — Omitting it and expecting a default. There is none at runtime: an absent operation takes the same do-nothing branch as a misspelled one.
- `payload.operationDetails.value` — Passing a bare item to an array `APPEND`/`PREPEND`. Both CONCATENATE, so the value must resolve to an array — wrap one item as `{{ [item] }}`. A bare item is rejected and the array is unchanged.
- `payload.operationDetails.value` — Passing a list of values to `REMOVE_BY_VALUE` expecting each to be removed. The whole value is deep-compared against each ELEMENT, so `{{ ["draft","sent"] }}` only removes an element that IS that two-item array. Remove them one operation at a time.
- `payload.variableId` — Binding it. A `{{ }}` here never resolves and never matches, and the action dies silently.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Which operations a variable accepts.** The dispatch is on the variable DECLARATION's `type`, never on anything in the payload.
An operation from another type's menu falls through to a do-nothing branch: variable unchanged,
nothing logged, chain reports success.

| Declared type | Operations | what `value` must resolve to |
|---|---|---|
| `string` | `SET`, `APPEND`, `PREPEND` | a string. `APPEND`/`PREPEND` also accept nothing, treating both the current value and the operand as `""` |
| `number` | `SET`, `INCREMENT_BY`, `DECREMENT_BY` | put through `Number()`, so `"42"` works and `"abc"` is rejected. `INCREMENT_BY`/`DECREMENT_BY` REQUIRE an operand; `SET` alone may omit it |
| `boolean` | `SET`, `TOGGLE` | `SET` accepts anything and never rejects: `"true"`/`"false"` in any casing parse as booleans, everything else by truthiness — so the string `"0"` stores `true`. `TOGGLE` ignores `value` |
| `object` | `SET`, `MERGE`, `REMOVE_PROPERTY` | a plain object for the first two — not an array, not `null`. `MERGE` is SHALLOW, so a nested object replaces the old one wholesale. `REMOVE_PROPERTY` takes one key string or an array of key strings |
| `array` | `SET`, `APPEND`, `PREPEND`, `POP`, `SHIFT`, `REMOVE_AT`, `REMOVE_BY_VALUE` | an array for the first three — `SET` replaces the whole thing, and `APPEND`/`PREPEND` CONCATENATE, so wrap one item as `{{ [item] }}`. `POP`/`SHIFT` take no operand and no-op on an empty array without complaint. `REMOVE_AT` reads `index`, never `value`. `REMOVE_BY_VALUE` takes any value and removes every element deep-equal to the WHOLE of it |

`SET` with no `value` resets the variable to undefined, on every one of the five
types. That is the only clear there is — there is no CLEAR or RESET operation.

**Writing an object or a list.** `value` is stored as a string and computed before the operation runs, so a whole-string
`{{ }}` gives you the real JS value: `"{{ [1, 2] }}"` stores an array, `"{{ { \"a\": 1 } }}"`
stores an object. A JSON literal written directly into the key is legal too and is stored as-is.

What you cannot do is write an object as text and expect it to be parsed: `"{a: 1}"` is a plain
string, it fails the object check, and the variable is left alone.

The computation recurses, so bindings nested inside a literal resolve —
`"{{ { \"id\": b_table1['selectedRow']['id'] } }}"` builds the object from live state. A binding
that cannot resolve becomes undefined rather than throwing, which on `SET` silently clears the
variable.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `ai-editing/action-nodes.md`
- `ai-editing/condition-objects.md`
- `concepts/data-binding.md`
- `concepts/pages/page-variables.md`
<!-- /gen -->
