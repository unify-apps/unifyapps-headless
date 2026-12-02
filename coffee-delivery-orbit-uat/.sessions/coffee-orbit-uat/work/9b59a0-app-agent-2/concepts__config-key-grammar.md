
---
title: "Config key grammar — what shapes a single key is allowed to hold"
type: reference
surface: concept
---

# Config key grammar — what shapes a single key is allowed to hold

A key's declared JSON type is not the whole contract. What a key can hold
is decided by the EDITOR the property panel mounts on it, and that editor
is chosen from the key's schema plus its `ui:`/`ua:` options together.
Two keys both declared `type: 'string'` can have completely different
contracts: one takes any text including a binding, the other takes one of
47 fixed codes and nothing else.

Every payload-key and prop table in the action and block sheets carries a
**Grammar** column holding one of the labels below. This sheet is what
those labels mean. Bindings themselves are in `concepts/data-binding.md`; the condition
object's operators are in `ai-editing/condition-objects.md`.

## The vocabulary

Nine base labels and two modifiers. A cell reads `enum-closed +conditional`,
or `list<enum-closed> +js`, or plain `text`.

| Label | What the key may hold |
|---|---|
| `text` | Any string. A `{{ … }}` binding may appear inline or as the whole value, and the string is stored exactly as written. |
| `number` | A JSON number. Not a numeric string. |
| `boolean` | A JSON `true` or `false`. Not the strings `"true"` / `"false"`. |
| `enum-closed` | One of the listed constants, spelled exactly. Nothing else. No binding, no typed value. |
| `enum-open` | One of the listed constants, OR a typed string, OR a `{{ … }}` binding. |
| `icon name` | An icon id from `get_icon_options`, a picture address starting `/`, `https://` or `data:`, or a `{{ … }}` binding. Some keys also take raw `<svg …>` markup, and their note says so. Any other text is refused. See `concepts/icon-names.md`. |
| `list<T>` | A JSON array whose elements are all grammar `T`, itself one of these labels. A bare scalar is not a legal value. |
| `object` | A JSON object with a declared inner shape. |
| `any` | No shape constraint. Any JSON value, including an object or an array. |
| `+conditional` | Modifier. The key may INSTEAD hold a conditional-value object (below). The values inside it follow the base label. |
| `+js` | Modifier. The key may INSTEAD hold a `{{ … }}` string regardless of its base label. |

The two modifiers are independent of the base label and of each other. A
key can be `enum-closed` with neither, with one, or with both.

**A `text` key holds a string, so a non-string goes in as a binding.** The
braces hold real JavaScript, and a literal is as legal an expression as a
read — `{{ ['png','jpg'] }}` is a list, `{{ { colour: 'red' } }}` an object,
`{{ 42 }}` a number. A value that is exactly one binding keeps the type of
what it evaluates to (`concepts/data-binding.md`), so the key stores a
string, round-trips through its text input as readable text, and the
platform still sees the real array, object or number. Writing the raw JSON
array or object at a `text` key instead stores a shape that key's editor
can neither display nor write back. This is what `IN` / `NOT_IN` filter
values look like (`ai-editing/condition-objects.md`), and it is the same move wherever
a `text` key needs a value that is not a string.

**A `list` always names its element grammar.** `list` on its own does not
state a contract, because an array of free strings, an array of fixed
constants and an array of objects are three different things to write.
`payload.config.supportedFileTypes` on `controlMediaUploads` is
`list<enum-closed>`: `type: 'array'` whose `items` carry their own `oneOf`.

**`object` and `list<object>` spell the inner keys out.** The label says a
shape exists; it does not say what it is. The sheet gives each inner key
its own row with a dotted path (`autoStopConfig.duration`), or its own
sub-table where the object is large. An `object` label with no inner keys
written anywhere states nothing the agent can act on.

**`any` is not a fallback for "we did not check".** It is the real contract
where the platform accepts any JSON. It is also where the declared type is
most often wrong on its own: `setUserPreference`'s `value` declares
`type: 'string'` while its inspector value schema is `{ type: 'any' }` and
the reader forwards whatever the key computed to, so objects, numbers and
booleans are all legal there.

## Why `text` and `enum-closed` differ, and why it is not a schema fact

All three property panels (content, appearance, events/actions) replace the
default text widget with the variable input editor, which is a `{{ … }}`
editor. None of them replaces the
default SELECT widget. So a plain string key gets binding capability for
free, and the same string key carrying `oneOf` becomes a closed picker for
free. The difference comes from which default widget the schema selects,
not from any key opting in or out.

Inside a block's `content` and `appearance` this distinction does not
restrict what RUNS — that walk evaluates every string it meets
(`concepts/data-binding.md`). It restricts what the builder itself can produce, which
is the shape our tools write and the shape a later builder edit will
round-trip.

## `+conditional` — the stored shape

The conditional-value object replaces the scalar at the key. It is a list
of value-plus-condition pairs and a fallback:

```json
{
  "conditionalValueFilters": [
    {
      "propertyValue": "SvgArrowNarrowUpRight",
      "conditions": {
        "type": "filter",
        "payload": {
          "operator": "AND",
          "filters": [
            { "property": "{{ b_Cosur['context']['item']['change'] }}",
              "filter": { "operator": "GTE", "value": "0" } }
          ]
        }
      }
    }
  ],
  "defaultValue": "SvgArrowNarrowDownLeft"
}
```

`conditions` holds the same `{type, payload}` condition object documented
in `ai-editing/condition-objects.md`, in its UNEVALUATED form — `type: 'filter'` with
a `UIFilter` payload. The evaluated form (`conditions` reduced to a
boolean) is what the runtime produces, never what is stored.

`defaultValue` is optional and resolves when no condition evaluates true;
with no matching condition and no `defaultValue` the key resolves to
nothing.

The dependency scanner walks a `conditions` key only when `type` is
`'filter'` with an object payload, or `'boolean'` with a boolean payload.
A `conditions` value in any other shape is skipped, so
bindings written inside it register no dependency.

## `+js` — the stored shape

A key with the JS toggle stores a `{{ … }}` string in place of its base
shape. Plain text typed while the toggle is on is stored WRAPPED as a
JavaScript string literal: `hello` is stored as `{{ "hello" }}`. The toggle state
is re-derived from the value when the panel loads rather than stored, so a
`{{ … }}` string sitting at a key whose base label is `enum-closed` or
`list` is a legal state that round-trips.

A `text` key does not wrap; it stores the raw string.

## Action payloads are the exception to "bindable everywhere"

A block's `content` and `appearance` are walked and evaluated whole. An
action payload is not. Each action's reader decides what it computes, so
`+js` on an action payload key is a per-action fact carried by that
action's sheet.

Two readers show the range. `controlUser`'s `setLanguage` operation
computes only condition objects inside its payload and reads everything
else raw, so its `language` key resolves a conditional-value object and
passes a plain string through untouched. `setPageVariable`
matches `variableId` as a literal string. Where a reader consumes a key raw,
a binding at that key resolves to nothing the platform recognises and the
step completes without effect.

## What a label does not tell you

- **A branch can give one key two grammars.** Where a schema selects
  between shapes with `if`/`then`/`else` on a sibling key, each branch has
  its own grammar and the sheet names the branch beside the label.
  `ButtonGroup`'s `content.options.data` is a `list<object>` under
  `mode: 'manual'` and `text` under `mode: 'mapped'`.
- **Some option lists are built at runtime.** A schema assembled by a
  function varies its properties and its constant lists with the app type
  and the app's own configuration, so the constants a sheet lists are the
  ones for the stated context.
- **`list` element identity.** Whether a multi-select stores each element
  as the raw constant or as an option object is not settled from code
  (unconfirmed — the platform may not support this).

## See also

- `concepts/data-binding.md` — the `{{ … }}` grammar and where evaluation reaches.
- `ai-editing/condition-objects.md` — the operator menu and what each returns.
- `concepts/dependency-bookkeeping.md` — what a binding must register to stay live.

