
---
title: 'showNotification — show the user a short message'
type: reference
surface: action
generatedFrom: packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/showNotification/ai/validate.ts
verified: 2026-08-09
instead: controlNotification, controlPushNotifications
---

# showNotification — show the user a short message

## Identity

<!-- gen:identity source=sheet input -->
- **actionType:** `showNotification` — write this string exactly.
- **Does:** show the user a short message.
- **Not to be confused with:**
  - `controlNotification` — opens, closes or toggles the notification PANEL. It shows no message of its own.
  - `controlPushNotifications` — device push notifications on a mobile app, which arrive outside the app. This action only draws a toast inside it.
<!-- /gen -->

## Wiring it

<!-- gen:authored-wiring-it source=knowledge.ts -->
Two keys carry it: `title` for the message and `type` for which kind it
is. Everything else is optional and usually best left out.

The builder labels the message field "Message" while the stored key is
`title` — so a request to "change the message" is about `title`.

Where you attach it is the decision that matters. A toast placed after an
action that writes something reports nothing about that write; see Chaining.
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

<!-- gen:contract source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/showNotification/ai/validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `payload.autoHideDuration` | number | no |  | A binding here is dead config — this key is read exactly as stored, so an expression here never resolves. Milliseconds on screen before the toast disappears by itself. Leave it out and you get 3000, except with `type: "warning"`, which gets 5000. A value that is not a number is passed straight through and the 3000/5000 fallback does NOT rescue it, because only an absent key triggers that fallback — so a `{{ }}` binding here reaches the toast as the literal text of the expression and the timing is anyone's guess. A short message with a long duration is the usual annoyance; 3000 is a sensible ceiling for anything the user does not have to act on. |
| `payload.description` | any |  |  | A second, smaller line under the message, for detail the message itself should not carry. Bound and stringified exactly like `title`, but nothing checks it at all: a broken binding here quietly drops the second line while the message still shows. Optional, and most notifications do not need one. |
| `payload.position` | enum-closed: top-left, top-center, top-right, bottom-left, bottom-center, bottom-right | no |  | A binding here is dead config — this key is read exactly as stored, so an expression here never resolves. Where the toast appears. Nothing is stored by default, and the two kinds of app fall back differently. On WEB an absent value puts it top-right, unless the app theme names its own snackbar anchor, which wins. On MOBILE only the vertical half of whatever you write is used — `bottom-left` and `bottom-right` both come out as simply bottom — an absent value goes to the top, and a theme anchor overrides the payload outright. So leaving it out is the usual choice; write one only when the request names a corner. |
| `payload.title` | text |  | yes | the message to show — the inspector labels this field 'Message'. A blank or non-string title is refused here, though the platform itself would accept it and show a toast with no text. The message text, and the builder calls this field "Message" — so a request about the text of a toast is about this key and not about `description`. A `{{ }}` binding is evaluated when the action fires, against page state and the event that triggered it; a result that is not a string is turned into JSON text and shown like that. A binding that resolves to nothing leaves the toast with no text at all — it still appears, empty, and nothing anywhere reports it. That silence is the reason a missing or blank title is refused up front rather than left to run. |
| `payload.type` | enum-closed: info, success, warning, error | no | yes | which kind of notification this is. A binding here is dead config — this key is read exactly as stored, so an expression here never resolves. Picks the colour and the icon. `info` is the neutral one: it renders in the default grey with an info icon, not blue — a message that has to read as positive or cautionary needs `success` or `warning`. Leave the key out and the toast renders that same neutral grey, NOT `success`. Success is the value the builder pre-selects in its own form, and no default is applied to a payload written directly — so an absent `type` is refused here rather than allowed to run, because the platform would have shown the plain style and said nothing. A string outside the four is passed on untouched and questioned by nothing; with no style to match, the toast comes out with no colour and no icon. |
<!-- /gen -->

## Keys never to write

<!-- gen:residue source=packages/carbon/src/no-code/hooks/useGlobalBlockActions/actions/showNotification/ai/validate.ts -->
Nothing outside the payload table above. A key the table itself marks never-write is still never-write.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**the ordinary success message — the two keys that matter, nothing else**

```json
{
  "actionType": "showNotification",
  "payload": { "title": "Order saved", "type": "success" }
}
```

**an error with detail bound from a data source, dismissed after three seconds**

```json
{
  "actionType": "showNotification",
  "payload": {
    "title": "Could not save the order",
    "description": "{{ e_ds1['error']['message'] }}",
    "type": "error",
    "autoHideDuration": 3000
  }
}
```

**every key set at once — there is one payload shape, so this is all of it**

```json
{
  "actionType": "showNotification",
  "payload": {
    "title": "Changes saved",
    "description": "Your record was updated.",
    "type": "success",
    "autoHideDuration": 4000,
    "position": "bottom-center"
  }
}
```
<!-- /gen -->

## What it changes

<!-- gen:authored-what-it-changes source=knowledge.ts -->
A toast appears and takes itself off the screen again. Nothing on the page
changes, no value is exposed to bindings, and nothing is recorded — this is
display only, so there is nothing to read back afterwards and no follow-up
action can depend on its result.

Toasts stack rather than replace, and identical messages are not folded
together: fire this five times in a row and the user gets five toasts. The
stack has a ceiling — five on web, a theme setting on mobile — and once it is
reached the oldest are dropped to make room. So a loop that raises one of these
per row does not produce one message per row; it produces a pile the user
cannot read and then loses most of it.

The toast carries no buttons. The underlying component can render them, but
this action has no key for them and none is passed — there is no
`actions` or `buttons` key to invent.
<!-- /gen -->

## Chaining

<!-- gen:chaining source=chainGate + knowledge.ts -->
**Chain gate: NO.** This action always resolves, so it can never stop a chain and an `onErrorActions` branch on it is dead config that will never fire.

The message is handed over and the action finishes in the same breath — it does
not wait for the toast to be dismissed, or even to appear. So the chain never
pauses while a toast is on screen, and this is not a way to make one step wait
for another.

`onSuccessActions` on this node therefore run the instant the message is
queued, which is not the same as the user having seen it.

**The trap is the message that lies.** A "Saved!" toast placed as the next
action after a write reports success whether or not the write worked — plenty
of write actions resolve without having saved anything. Put the message where
the success is genuinely known: on the data source's own success event, rather
than in the chain that triggered it.
<!-- /gen -->

## What is enforced, and what is not

<!-- gen:enforcement source=the action validator -->
These are the CONTRACT’s own checks. A write made through the editing tools passes a second gate as well, which refuses some things this list does not — an id that names nothing, most often — so treat what follows as the floor, not the ceiling.

**Refused if wrong**, so a bad write comes straight back: `payload.autoHideDuration`, `payload.position`, `payload.title`, `payload.type`.

**Nothing checks these.** A wrong value lands and the step quietly does nothing, so get them right the first time: `payload.description`.
<!-- /gen -->

## Checking it worked

<!-- gen:authored-verifying source=knowledge.ts -->
Check `title` and `type` are what you wrote. That is the only check worth
making from here: the action leaves nothing behind to inspect afterwards.

At runtime the one signal you get is the toast itself, and it is a weak one. A
toast that appears blank means the message was a binding that resolved to
nothing; a toast with no colour and no icon means `type` is not one of the four.
Neither is reported anywhere — the appearance of the toast is the whole report.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**`info` looks plain, not blue.** It is the neutral grey style. When the
message needs to read as positive or cautionary, use `success` or `warning`.
There is no `loading` type.

**Three keys ignore bindings, and they do not fall back either.** `type`,
`position` and `autoHideDuration` are used exactly as written. A `{{ }}` in
one of them is not resolved AND does not degrade to the default — the raw
expression text is what the toast receives, so the value is simply wrong rather
than absent. Only `title` and `description` take bindings, which are the parts
that vary anyway.

**Omitting `type` is not the same as `success`.** The builder's own picker
starts on Success, but that is the form's doing; a stored payload with no
`type` renders the neutral grey. Write it every time.

**Mobile reads position differently, it does not ignore it.** The corner values
are web-only in the sense that mobile keeps just the top-or-bottom half of one.
It is not refused and does not fall back.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=contract traps + operation traps -->
- `payload.autoHideDuration` — Binding this field because the builder offers a dynamic-value editor on it. It is bindable in the panel and dead at runtime — write a plain number.
- `payload.position` — Writing a corner value for a mobile app and expecting it to be ignored or to fall back to a default. Mobile reads the top/bottom half of it and drops the rest, so `top-left` silently becomes top.
- `payload.title` — Looking for a `message` key. The stored name is `title`, whatever the builder labels it.
- `payload.type` — Inventing `type: "loading"` for work in progress. There are four values and that is not one of them — use `info` and say so in the message.
<!-- /gen -->

## Beyond the keys

<!-- gen:facts source=knowledge.ts -->
**Firing one from a script instead of an event.** A page function or an `executeScript` step can raise the same toast directly
with `actions.showNotification({ title, type })` — the same payload keys, and
the same action underneath. Reach for it when the message depends on something
the script worked out; wire a normal action node otherwise, because a node is
visible in the page config and a call buried in a script is not.

**The two enums that are not the same length on every app.** `type` has the same four values everywhere. `position` does not: a web app
offers all six, a mobile app offers only `top-center` and `bottom-center`, and
which one you are on comes from `appType` in `get_app_overview`. Neither list
is fetched from app state and neither depends on an earlier choice in this
payload, so there is nothing to look up before writing one.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + cited paths -->
- `ai-editing/action-nodes.md`
- `concepts/data-binding/binding-context.md`
- `concepts/data-source-events.md`
<!-- /gen -->
