
---
title: 'appsAndIntegrations — what the two integration flows handed back, and nothing else'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/appsAndIntegrations/ai/validate.ts
instead: interfaceRecord, dataSources
---

# appsAndIntegrations — what the two integration flows handed back, and nothing else

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `appsAndIntegrations` — a bare name, reached without an id.
- **Holds:** what the two integration flows handed back, and nothing else.
- **Read as:** `{{ appsAndIntegrations['razorpay']['paymentId'] }}`
- **Not to be confused with:** `interfaceRecord`, `dataSources`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
The bare name always resolves to an object, so `appsAndIntegrations` on its own is never
missing. What is missing is what is INSIDE it: both members start out absent and stay absent until
their own flow has run and come back.

That makes the two-level read the shape to be careful about. Reading `['razorpay']['paymentId']`
before any checkout has run is reading a field off nothing, and the platform does not hand you back
just an empty leaf — the whole expression collapses to nothing, quietly, taking any text you
concatenated around it with it. So guard on the member first, as every example above does.

Two members, fixed in code, and a read of any third name gives back nothing.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `razorpay` | object |  |  | Everything a Razorpay checkout handed back, as one object. It is absent — not empty — until a checkout has run. A checkout that reaches Razorpay REPLACES this object whole rather than merging into it, so a success wipes the previous failure and a failure wipes the previous payment ids; nothing from an earlier attempt survives. One that never got that far — Razorpay is not switched on, or it came back with no result — writes NOTHING, so this object still holds the previous attempt. |
| `razorpay.error` | object |  |  | Set when a checkout fails or the payer backs out, and cleared when a later checkout succeeds. Exactly three fields and no others: `code`, `description` and `reason`. |
| `razorpay.error.code` | number |  |  | The failure code Razorpay reports, a NUMBER — so compare it against an unquoted value. |
| `razorpay.error.description` | text |  |  | What went wrong, in Razorpay's own words. Written for whoever built the app rather than for the payer, so show your own copy and keep this for a log or a support screen. |
| `razorpay.error.reason` | text |  |  | Razorpay's short machine-readable reason for the failure — narrower than `code`, and the field to branch on when you want to tell a declined card apart from a payer who backed out. The set of values is Razorpay's, not ours, so read one off a real failed checkout before writing a comparison against it. |
| `razorpay.orderId` | text |  |  | The order the payment was made against — the same order the checkout was started with, handed back. Cleared by a failed checkout. |
| `razorpay.paymentId` | text |  |  | The id of the payment Razorpay just took. Present only after a checkout that went through; a FAILED one clears it. One that never reached Razorpay leaves it exactly as it was, so read its presence as "the last checkout that got that far succeeded", not as "the button I just pressed succeeded". |
| `razorpay.signature` | text |  |  | The signature that proves the payment is genuine. Send it to your own backend to be checked there — a page cannot verify it, so treating its mere presence as proof of payment is not a check. Cleared by a failed checkout. |
| `uaePass` | object |  |  | Everything a UAE Pass sign-in handed back, as one object. It is absent — not empty — until a sign-in has run, so guard on this object before reaching into it. A sign-in that succeeds clears any `error` a earlier attempt left; one that fails clears `accessCode` but keeps `redirectUri`, so a present `redirectUri` does not mean the last attempt worked. A run that never reached UAE Pass at all — the integration is not switched on, or the sign-in came back with no code — writes NOTHING, so this object still holds the previous attempt. |
| `uaePass.accessCode` | text |  |  | The code UAE Pass hands back on a successful sign-in — the value to exchange for a session. A later sign-in that FAILS clears it. One that never reached UAE Pass leaves it exactly as it was, so read its presence as "the last sign-in that got that far worked", not as "the button I just pressed worked". |
| `uaePass.error` | object |  |  | Set when a sign-in fails, and cleared when a later one succeeds. Exactly two fields and no others: `code` and `message`. |
| `uaePass.error.code` | text |  |  | The failure code as UAE Pass reports it, a STRING — so compare it against a quoted value. |
| `uaePass.error.message` | text |  |  | The failure text as UAE Pass words it. It is written for whoever built the app, not for the person using it, so show your own copy and keep this for a log or a support screen. |
| `uaePass.redirectUri` | text |  |  | The redirect the sign-in was started with, echoed back so the exchange can send the same one. It is carried over from the previous attempt when a sign-in fails, so it can be present while `accessCode` is not. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `uaePass` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in returns, in an app that has UAE Pass switched on |
| `uaePass.accessCode` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in returns, in an app that has UAE Pass switched on |
| `uaePass.redirectUri` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in returns, in an app that has UAE Pass switched on |
| `uaePass.error` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in FAILS, in an app that has UAE Pass switched on |
| `uaePass.error.code` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in FAILS, in an app that has UAE Pass switched on |
| `uaePass.error.message` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a UAE Pass sign-in FAILS, in an app that has UAE Pass switched on |
| `razorpay` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout returns, in an app that has Razorpay switched on |
| `razorpay.paymentId` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout returns, in an app that has Razorpay switched on |
| `razorpay.orderId` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout returns, in an app that has Razorpay switched on |
| `razorpay.signature` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout returns, in an app that has Razorpay switched on |
| `razorpay.error` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout FAILS or is abandoned, in an app that has Razorpay switched on |
| `razorpay.error.code` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout FAILS or is abandoned, in an app that has Razorpay switched on |
| `razorpay.error.description` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout FAILS or is abandoned, in an app that has Razorpay switched on |
| `razorpay.error.reason` | page and app contexts | mobile apps only; absent on web | reading or acting | only after a Razorpay checkout FAILS or is abandoned, in an app that has Razorpay switched on |

- `uaePass` — undefined, and silently — nothing is logged. On web it is absent permanently, because the web build of the sign-in does nothing at all.
- `uaePass.accessCode` — undefined; and when no sign-in has run at all the parent is missing too, which collapses the whole surrounding expression to undefined rather than just this leaf.
- `uaePass.error` — undefined, which is also what a SUCCESSFUL sign-in leaves behind — so this is the field to test when you want to know whether the last attempt failed.
- `razorpay` — undefined, and silently — nothing is logged. On web it is absent permanently, because the web build of checkout only shows a "this needs the mobile app" message and writes nothing.
- `razorpay.paymentId` — undefined; and when no checkout has run at all the parent is missing too, which collapses the whole surrounding expression to undefined rather than just this leaf.
- `razorpay.error` — undefined, which is also what a SUCCESSFUL checkout leaves behind — so this is the field to test when you want to know whether the last attempt failed.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
— none
<!-- /gen -->

## Where the keys come from

<!-- gen:key-source source=knowledge.ts -->
The Members table above is the complete set. There are no other keys here, so a name absent from it resolves to nothing.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**read the UAE Pass code once a sign-in has returned**

```
{{ appsAndIntegrations['uaePass'] ? appsAndIntegrations['uaePass']['accessCode'] : '' }}
```

**show why a UAE Pass sign-in failed**

```
{{ appsAndIntegrations['uaePass'] && appsAndIntegrations['uaePass']['error'] ? appsAndIntegrations['uaePass']['error']['message'] : '' }}
```

**confirm a payment went through**

```
{{ appsAndIntegrations['razorpay'] && appsAndIntegrations['razorpay']['paymentId'] ? 'Payment ' + appsAndIntegrations['razorpay']['paymentId'] + ' confirmed' : '' }}
```

**show why a payment failed**

```
{{ appsAndIntegrations['razorpay'] && appsAndIntegrations['razorpay']['error'] ? appsAndIntegrations['razorpay']['error']['description'] : '' }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
- `actions/control-uae-pass.md`
- `actions/control-razorpay.md`
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Guard before you reach in.** A read that goes through an absent member throws underneath,
and the platform swallows it and returns nothing for the WHOLE expression — not for the leaf you
reached for. `'Paid: ' + appsAndIntegrations['razorpay']['paymentId']` does not render
"Paid: undefined" on a page where nobody has paid; it renders nothing at all, and no message says
why. Test the member first.

**Both of these are mobile-only, and not in a soft way.** On the web the two flows are wired to do
nothing — the sign-in returns without signing anyone in, the checkout only says it needs the mobile
app — and neither ever writes here. So on a web page this member is an empty object forever, and a
binding on it will never resolve no matter how long you wait or how many times you run the action.
Anything you build on it has to be checked on a real mobile build.

**The two error shapes are NOT the same, and this is the mistake to expect.** They sit side by side,
both called `error`, and they share only `code`:

| | UAE Pass | Razorpay |
| --- | --- | --- |
| text field | `message` | `description` |
| extra field | — | `reason` |
| `code` is a | string | number |

So `['uaePass']['error']['description']` and `['razorpay']['error']['message']` both give back
nothing, and a code comparison copied from one to the other is false forever. Nothing reports either.

**`error` is the field to test, not the ids.** Both flows clear on every run that REACHES the
integration: a sign-in or checkout that works clears the previous `error`, and one that fails clears
the ids it would have written. So the presence of `error` is an honest "the last attempt failed" and
the presence of `accessCode` or `paymentId` is an honest "the last attempt worked".

**But a run can end without writing anything, and that is the one that lies.** If the integration is
not switched on, or the flow comes back with no result, both writers return early: nothing is
written and nothing is thrown. What a binding reads is still the PREVIOUS attempt, so a stale
`error` looks like this run failing and a stale `paymentId` looks like this run paying. Nothing
distinguishes the two, so never treat these members as a report on the run that just happened —
treat them as the last outcome the integration actually produced.

**Razorpay replaces, UAE Pass merges.** Each checkout throws away the whole previous `razorpay`
object, so nothing at all survives from an earlier attempt. A UAE Pass sign-in spreads over what was
there, which is why `redirectUri` can still be present after a failure — do not read it as a sign
that the sign-in succeeded.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `razorpay.error` — This error carries `description` and `reason`. It has NO `message` — that belongs to the UAE Pass error, which is a different shape. Reading `message` here gives back nothing and nobody is told.
- `razorpay.error.code` — This code is a NUMBER while the UAE Pass one is a string, so a comparison copied from that error and quoted here is false forever and nothing reports it.
- `uaePass.error` — This error carries `message`. It has NO `description` and NO `reason` — those two belong to the Razorpay error, which is a different shape. Reading either one here gives back nothing and nobody is told.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Showing a result after a payment.** Do not try to wait for the checkout. Run the
action, and bind the part of the page that reports the outcome to the members — they update the
moment the flow returns, and everything reading them recomputes. Bind the success panel's visibility
to `['razorpay']['paymentId']` and the failure panel's to `['razorpay']['error']`, and the page
sorts itself out with no sequencing on your side.

**Never treat a payment as settled from the page alone.** `paymentId` and `signature` are what the
payer's device reported. Confirming the payment means sending them to your own backend and checking
the signature there. A page that unlocks something on `paymentId` being present has checked nothing.

**Handling the failure the action ALSO raises.** Both flows re-throw a failure that came back FROM
the integration, so an action wired to run on error still fires. The members are the record of WHAT
went wrong; the error branch is where you decide what to do about it. Use both — reading these
members does not replace wiring the error path, and wiring the error path does not tell you the code
or the reason. What the error branch will NOT catch is a run that never reached the integration:
that one resolves normally, so the chain carries on down the success path having done nothing.

**Nothing here is enabled by default.** Each integration has to be switched on in the app's own
settings before its flow does anything, and until then the action runs, returns, and writes nothing —
no result, no error, no error branch. A binding that never fills on a real mobile build is worth
checking against that first.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `actions/control-razorpay.md`
- `actions/control-uae-pass.md`
- `concepts/data-binding/binding-context.md`
<!-- /gen -->
