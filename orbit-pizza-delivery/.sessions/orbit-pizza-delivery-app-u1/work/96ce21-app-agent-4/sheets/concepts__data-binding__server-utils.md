
---
title: 'serverUtils — a reserved name no context carries; the helpers it hints at are served under utils'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/serverUtils/ai/validate.ts
instead: utils
---

# serverUtils — a reserved name no context carries; the helpers it hints at are served under utils

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `serverUtils` — a bare name, reached without an id.
- **Holds:** a reserved name no context carries; the helpers it hints at are served under utils.
- **Read as:** `{{ utils.formatDate(new Date(), 'dd-MM-yyyy') }}`
- **Not to be confused with:** `utils`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
This name does not sit anywhere. It is on the platform's list of reserved names, which is
how you came to meet it, but no context ever built has carried a member under it — not the one a
page runs on, not the one an app runs on, and not the one the server builds before the page reaches
the browser.

So a bare read of `serverUtils` gives back nothing, and so does a read of any path under it. It is
not a member that fills late or fills only somewhere; there is nothing there to fill.

What the name points at is real, though. Some pages are rendered on the server, and a slightly
smaller set of helpers is available there — one fewer, because downloading a file is something only
a browser can do. That smaller set is served under the ordinary `utils` name, exactly where the
full set is served everywhere else. `utils` is the name to write, on every surface. Its own sheet
carries the helpers and what each one does.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
— none
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
— none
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
**reach a helper on a page the server renders — the name to write is utils**

```
{{ utils.formatDate(new Date(), 'dd-MM-yyyy') }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
— none
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Stop looking.** If you arrived here from the list of reserved names, this sheet is the
answer: there is no member to find, no tool that lists one, and no page or setting that makes one
appear. Write `utils`.

**A binding on this name resolves to nothing, and resolves silently.** It is not refused and
nothing warns, so any text built around it disappears with it. That is the whole reason this sheet
exists — there is no failure to notice and go looking for. It cannot be listed under Common
mistakes because this entity has no member to hang it on; the name itself is the whole surface.

**The name is still taken.** Because it is reserved, nothing you create may be called
`serverUtils` — not a page variable, not a function, not a block. The name being empty does not
make it free.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `serverUtils` — Reading it expecting the server-side helpers. A binding on this name is not refused and nothing warns; it resolves to nothing, silently, and any text built around it disappears with it. Write `utils`, which serves whichever helper set applies where the page is rendered.
- `serverUtils` — Naming something `serverUtils`. The name is reserved even though it carries nothing, so no page variable, function or block may take it. Empty is not free.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**You do not choose between the two sets.** Which helpers are available follows from
where the page is being rendered, and nothing you write picks one or the other. Write `utils` and
you get whichever set applies.

**The one helper that is not there on the server.** Downloading a file needs a browser, so on a
server-rendered page that helper is missing while the rest are present. It is the single difference
between the two sets, and it is the one thing worth knowing before you bind a download to something
that renders on first paint.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/utils.md`
<!-- /gen -->
