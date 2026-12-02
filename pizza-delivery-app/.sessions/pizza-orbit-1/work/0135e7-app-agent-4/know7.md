=== concepts/data-binding/utils ===
---
title: 'utils — the helper functions a binding can call, and nothing else'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/utils/ai/validate.ts
instead: serverUtils, pageFunctions
---

# utils — the helper functions a binding can call, and nothing else

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `utils` — a bare name, reached without an id.
- **Holds:** the helper functions a binding can call, and nothing else.
- **Read as:** `{{ utils['formatDate'](someDate, 'dd-MM-yyyy') }}`
- **Not to be confused with:** `serverUtils`, `pageFunctions`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Every member here is a FUNCTION, and that makes this name behave unlike every other one a
binding can reach. Two consequences, and both of them bite silently.

**You must CALL it.** `{{ utils['formatDate'] }}` resolves to nothing at all — a binding that ends
up holding a function gives back nothing, so the block renders empty and no error appears anywhere.
Only `{{ utils['formatDate'](date, 'dd-MM-yyyy') }}` produces a value. The same is true of trying
to hand a helper to something else: there is no way to pass one around, only to invoke it.

**A bad call takes the whole binding down, quietly.** If a call throws — a wrong argument shape, a
member that is not there on this platform — the entire expression is discarded and resolves to
nothing. Not the failing part: all of it. So a binding that mixes a helper call with other text
loses the text too, and nothing is written to a console or shown to the visitor.

The one exception to "all functions" is `dateTime`, which holds two ready-made values rather than
a function, one level deeper than its name suggests. The full path is
`utils['dateTime']['values']['todayDate']`.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `adaptSearchToFilter` | any |  |  | An internal helper, reachable but not part of the supported set — it exists for the platform's own tables and can change without warning, so do not build a page on it. It wraps a search box's text into the one filter shape a data query expects. Write the object out yourself instead; it is three keys and it will not move under you. |
| `compact` | any |  |  | An internal helper, reachable but not part of the supported set — it can change without warning, so do not build a page on it. It drops the empty entries from a list, which is handy for a list assembled from several optional bindings. The original list is left alone. |
| `dateTime` | object |  |  | The only member that is not a function. It holds two ready-made values, and they sit one level deeper than the name suggests — under `values`, so the paths are `utils.dateTime.values.todayDate` and `utils.dateTime.values.startOfTodayTimestamp`. Nothing else is on this object. |
| `dateTime.values.startOfTodayTimestamp` | number |  |  | Midnight at the start of today as epoch MILLISECONDS, in the visitor's own timezone. This is the one to compare a stored timestamp against when a page asks whether something happened today. On a server-rendered page it is midnight where the server is. |
| `dateTime.values.todayDate` | text |  |  | Today's date as text in `dd-MM-yyyy`, in the visitor's own timezone — `09-03-2026`. Compare it against another date formatted the same way, never against a timestamp. On a server-rendered page it is the SERVER's today, which is a different day from the visitor's either side of midnight. |
| `downloadFile` | any |  |  | The one member that DOES something rather than returning something — on WEB. On a mobile app it is present and does nothing at all, so treat it as web-only however this row reads. A URL string pointing at the platform's own file storage is resolved against the app's domain and gets the visitor's auth token added, so a private file link downloads without being made public; any other URL, and a Blob, goes through as-is. Inside a webview-hosted app only the string form is handled — a Blob there downloads nothing and reports nothing. Because it returns nothing, a binding that calls it resolves to nothing, which is why this belongs on an event rather than in a value a block displays. |
| `formatDate` | any |  |  | The general date formatter. The pattern is case-sensitive and the cases that matter are `MM` for month against `mm` for minute, `dd` for day against `DD`, and `yyyy` for year against `YYYY`. A pattern carrying `YYYY` or `DD` is rejected, and what you get back then depends on what you passed: a string or a number comes back as text, so the cell shows a raw timestamp instead of a date, while a Date comes back as `""` and the cell is empty. A number is ALWAYS read as epoch milliseconds, so `20260801` formats as the first of January 1970 rather than a date. `0` is treated as no date at all and gives back `""`, which is the one epoch value that cannot be formatted. None of this shows up on the page. |
| `formatDateByFormatType` | any |  |  | Formats a date by NAME rather than by pattern, so a page reads the same as the rest of the app. Every preset, with what one sample instant — 09 March 2026, 14:07:05 UTC — renders as: `dmyhms` → 09 Mar 2026, 14:07:05 · `dmhms` → 09 Mar, 14:07:05 · `dmyhma` → 09 Mar 2026, 14:07 PM · `dmyhm` → 09 Mar 2026, 14:07 · `hhmm` → 14:07 · `mdyhma` → Mar 09, 2026 2:07 PM · `mdhma` → Mar 09, 2:07PM · `mdyhm` → 03/09/2026 14:07 · `Mdy` → March 09, 2026 · `dMy` → 9 Mar 2026 · `yyyyMMdd` → the `yyyy-MM-dd` pattern, year first with dashes · `ddMMyyyy` → 09-03-2026 · `ddMMyyyyhma` → 09-03-2026 2:07 PM · `ddMMM` → 09 Mar · `dMMM` → 9 Mar · `iso` → the `yyyy-MM-dd'T'HH:mm:ssxxx` pattern, so the zone is written `+00:00` and never `Z` · `hma` → 2:07 PM · `DayMMddyyyy` → Monday, 03-09-2026. The last two, `relative-time-to-now` and `relative-time-ago`, measure against the clock instead of the sample date: for something 8 hours old they give `about 8 hours` and `8 hours ago`. Names are case-sensitive. `dmyhma` pairs a 24-hour clock with an AM/PM marker and really does print `14:07 PM`; reach for `ddMMyyyyhma` or `mdyhma` when you want a 12-hour time. The two relative presets take a third argument of date-fns distance options, which a binding rarely needs. A custom pattern reads `YYYY`, `YY`, `DD` and `D` as the calendar year and the day of the month, so `DD/MM/YYYY` prints `09/03/2026` — `formatDate` refuses those four, so the two helpers differ there. Words in a pattern must be quoted: `dd MMM 'of' yyyy` prints `09 Mar of 2026`, while `dd MMM of yyyy` is refused and gives the input back as text (`""` for a Date). |
| `formatNumber` | any |  |  | Formats a number for display. `notation` takes `standard`, `compact`, `scientific`, `engineering` and `text`; `text` is the odd one and the most useful — it prints the digits with NO thousands separators, which is what an id or a year wants, and it ignores every other option on the object, so `maximumFractionDigits` under `text` does nothing and a long decimal prints in full. `compactDisplay` is `short` or `long` and only applies under `compact` notation. `maximumFractionDigits` is a ceiling, not a width, so `2` renders 1.5 as `1.5`; add `padDecimalPlaces: true` to get `1.50`. `unit` takes a unit identifier the browser knows, such as `kilobyte` or `kilometer-per-hour`, and `unitDisplay` is `short`, `narrow` or `long`. An identifier the browser does not know is not refused — the whole call fails inside and the bare number is printed, so confirm the identifier rather than inventing one. |
| `formatShortTimeAgo` | any |  |  | The short twin of the `relative-time-ago` preset, and the one to use for a compact 'x ago' label. English keeps the short letters (`40s ago`, `16m ago`, `5h ago`, `2d ago`, `2mo ago`, `1y ago`). In an app shown in another language the whole phrase is written in that language, plural forms included, always with Western digits: Arabic `قبل يومين`, `قبل 16 دقيقة`; Spanish `hace 16 min`; French `il y a 16 min`. It already carries the 'ago' word, so wrapping it in your own 'ago' or 'منذ' text says it twice; pass `{ addSuffix: false }` when the surrounding text supplies the word, as in a `Synced 4h ago` label. The count rounds to the nearest unit, so 2 minutes 50 seconds reads `3m ago`. A server-built page, a mobile app and the columns and row actions of a Table block get English, as `formatDate` does there. |
| `formatTime` | any |  |  | Turns a DURATION in milliseconds into readable text — not a clock time, so passing a timestamp gives an age since 1970. `precision` names the SMALLEST unit shown. The text runs from the largest non-zero unit down to the last non-zero one, so a two-minute duration reads ` 2m` at any precision: no zero years in front of it and no zero seconds after it. A zero in the MIDDLE is kept — an hour and ten seconds at `seconds` precision reads ` 1h 0m 10s`. `maxUnits` counts down from the largest non-zero unit and is clamped between 1 and 6, so a bigger number is not an error and simply shows everything the precision allows. A negative number is not guarded and produces a full, meaningless duration. The `comfortable` form spells the units out and is the one to use in a sentence; `compact` suffixes them. |
| `getAuthToken` | any |  |  | Reads the signed-in visitor's auth token, for a request the app has to authenticate by hand. Present because the APP is a mobile app, not because the visitor is on a phone — a web app opened on a phone does not have it. It never fails: with no stored cookie it gives back an empty string rather than nothing, so a check has to test for an empty string and not for absence. |
| `parseJson` | any |  |  | Reads JSON text into a value. Malformed text, an empty string and a value that is not there at all give back the fallback, and nothing is logged or shown — so a binding that quietly renders `{}` where an object was expected means the text never parsed. Pass a fallback that makes the failure visible, such as `null` or a list, when you need to tell the two apart. `false` and `0` parse through normally, and a number handed in instead of text comes back as itself. |
| `stringifyJson` | any |  |  | Turns a value into JSON text — real JSON, with double-quoted keys and strings, so what comes out can be parsed back. `spaces` set to 2 gives the indented form for anything a person reads. The fallback covers only a value JSON refuses outright: one that refers back to itself, or a BigInt. Everything else either serialises or comes back as nothing at all. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page, app, and the server-built context, on web and mobile, when reading or acting, filled by the time any binding runs.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `downloadFile` | page and app contexts | web and mobile | reading or acting | by the time any binding runs |
| `getAuthToken` | page and app contexts | mobile apps only; absent on web | reading or acting | by the time any binding runs |

- `formatDate` — never absent; it is in every context including the server-built one.
- `formatDateByFormatType` — never absent; it is in every context including the server-built one.
- `formatShortTimeAgo` — never absent; it is in every context including the server-built one.
- `formatTime` — never absent; it is in every context including the server-built one.
- `downloadFile` — undefined on a server-rendered page — it is the only member the server-built context leaves out, so a binding that calls it resolves to nothing on the first paint and works once the page is running in the browser.
- `parseJson` — never absent; it is in every context including the server-built one.
- `stringifyJson` — never absent; it is in every context including the server-built one.
- `formatNumber` — never absent; it is in every context including the server-built one.
- `dateTime` — never absent; it is in every context including the server-built one.
- `dateTime.values.todayDate` — never absent; it is in every context including the server-built one.
- `dateTime.values.startOfTodayTimestamp` — never absent; it is in every context including the server-built one.
- `adaptSearchToFilter` — never absent; it is in every context including the server-built one.
- `compact` — never absent; it is in every context including the server-built one.
- `getAuthToken` — undefined in a web app, so a call there resolves the whole binding to nothing — and because that is exactly what an empty token also looks like once it is rendered, a page cannot tell the two apart by trying.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
| Member | Takes | Returns | When absent |
|---|---|---|---|
| `formatDate` | (date, pattern) — a Date, an ISO string, or epoch MILLISECONDS as a number or numeric string; pattern is a date-fns pattern such as `dd-MM-yyyy` | the formatted text; `""` for an empty, null or `0` date. When the pattern is rejected you get the date back as text if you passed a string or a number, and `""` if you passed a Date | never absent |
| `formatDateByFormatType` | (date, formatType) — the same date shapes as `formatDate` for every preset except the two relative ones, which take fewer; formatType is one of the named presets in the note, or any date-fns pattern | the formatted text; with no formatType it uses `MM/dd/yyyy H:mm`, giving `03/09/2026 14:07` | never absent |
| `formatShortTimeAgo` | (date, options) — a Date, an ISO string, or epoch MILLISECONDS as a number or numeric string; options is optional: `{ addSuffix: false }` drops the 'ago' and `{ now }` measures from another instant | short relative text in the app language: `16m ago`, `in 3h`, `2mo ago`; `16m` with `addSuffix: false` | never absent |
| `formatTime` | (milliseconds, precision, notation, maxUnits) — precision is one of years, months, days, hours, minutes, seconds, milliseconds and defaults to milliseconds; notation is `compact` (default) or `comfortable`; maxUnits defaults to 7, which the helper clamps down to 6 | text such as ` 8y 6mo 8d` compact or `8 years 6 months 8 days` comfortable; `""` for `0` and whenever nothing reaches the precision asked for | never absent |
| `downloadFile` | (fileUrlOrBlob, filename) — a URL string or a Blob, and the name to save it under | nothing; it starts a download as a side effect | undefined on a server-rendered page, and the binding it sits in resolves to nothing |
| `parseJson` | (text, fallback) — fallback is what comes back on failure and defaults to `{}` | the parsed value, or the fallback; it never throws | never absent |
| `stringifyJson` | (value, fallback, spaces) — spaces is the indent width and defaults to 0 | the JSON text; the fallback (or `null` when none was passed) if the value cannot be serialised; it never throws | never absent |
| `formatNumber` | ONE object — `{ value, locale, maximumFractionDigits, maximumSignificantDigits, notation, compactDisplay, unit, unitDisplay, padDecimalPlaces, currencyDisplay }`. Not positional arguments, and `currencyDisplay` is read off the object but changes nothing | the formatted text; the bare number as text whenever any option is rejected | never absent |
| `adaptSearchToFilter` | (searchText, fieldName) — fieldName defaults to `lcName` | `{ op: 'ICONTAINS', field: fieldName, values: [searchText] }`, or nothing when searchText is empty | never absent |
| `compact` | (list) | a new list with every falsy entry removed — `false`, `0`, `""`, `null`, `undefined` and `NaN` | never absent |
| `getAuthToken` | no arguments | the signed-in visitor's auth token as text, or `""` when there is no auth cookie | undefined in a web app and on a server-rendered page, and the binding it sits in resolves to nothing |
<!-- /gen -->

## Where the keys come from

<!-- gen:key-source source=knowledge.ts -->
The Members table above is the complete set. There are no other keys here, so a name absent from it resolves to nothing.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**show a stored timestamp as a readable date**

```
{{ utils['formatDate'](ds_orders['data']['createdAt'], 'dd MMM yyyy') }}
```

**use the same date format as the rest of the app**

```
{{ utils['formatDateByFormatType'](ds_orders['data']['updatedAt'], 'ddMMyyyyhma') }}
```

**show how long ago something happened, from a stored date**

```
{{ utils['formatDateByFormatType'](ds_orders['data']['updatedAt'], 'relative-time-ago') }}
```

**show a compact "16m ago" label in the app language**

```
{{ utils['formatShortTimeAgo'](ds_orders['data']['updatedAt']) }}
```

**show a large number compactly, the same way for every visitor**

```
{{ utils['formatNumber']({ value: ds_stats['data']['revenue'], notation: 'compact', compactDisplay: 'short', locale: 'en-US' }) }}
```

**show a stored duration in milliseconds as text**

```
{{ utils['formatTime'](ds_job['data']['durationMs'], 'seconds', 'comfortable') }}
```

**read a value out of JSON text a data source returned**

```
{{ utils['parseJson'](ds_webhook['data']['rawPayload'], {})['customerName'] }}
```

**check whether a stored timestamp is from today**

```
{{ ds_orders['data']['createdAt'] >= utils['dateTime']['values']['startOfTodayTimestamp'] }}
```

**download a file the visitor asked for, from an event**

```
{{ utils['downloadFile'](ds_invoice['data']['fileUrl'], 'invoice.pdf') }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
Read only. No action writes this; the platform assembles it and a binding reads what it finds.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Almost nothing here reports a failure.** Every helper swallows its own errors and
hands back something plausible instead: a date that cannot be formatted comes back as the value you
passed in, a number whose options were rejected comes back as bare digits, JSON that will not parse
comes back as `{}`. So a page showing a raw timestamp where a date belongs is not a missing
binding — it is a pattern the formatter rejected. Check the pattern before checking the wiring.

**The one exception is the pair of relative date presets**, `relative-time-ago` and
`relative-time-to-now`. Nothing catches for those two. Both read a Date, a number, an ISO date
string and epoch milliseconds written as text. Any numeric text is read as milliseconds, so a bare
year like `'2024'` and an empty or blank string all land on 1 January 1970. Text the date parser rejects
(a word, `'2024-13-01'`) throws, and a throw takes the whole binding down, so the block renders
empty. Format only a value you know is a date.

**`downloadFile` is the only member a server-rendered page drops.** Everything else the web set
carries, including the two internal helpers, is there on the server too. A binding that calls
`downloadFile` therefore resolves to nothing for the first paint and works once the page is
running in the browser, and that flip is invisible while you are building, where everything runs in
the browser already.

**`getAuthToken` is there because the APP is a mobile app**, not because the visitor is on a
phone. A web app opened on a phone does not have it. And a token is a credential: putting it into
displayed text, a link or a query string leaks it to anyone who can see the page.

**The two ready-made dates go stale.** `todayDate` and `startOfTodayTimestamp` are worked out
when the page's context is assembled and reused while nothing on the page changes, so a page left
open across midnight keeps yesterday's answer and then jumps to today's when something else
happens. Anything that has to be right at the moment it runs should format a fresh date rather than
read these.

**Two members are internal.** `adaptSearchToFilter` and `compact` are reachable from a binding
and are documented here for anyone who meets them on an existing page, but they are not part of the
supported set and can change without warning. Do not build on them: write the filter object out by
hand, and filter a list yourself.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `compact` — It drops `0` and `false` along with the empty entries, so a list of counts loses every zero. Filter the list yourself when a falsy value is real data.
- `dateTime.values.startOfTodayTimestamp` — It goes stale exactly the way `todayDate` does — fixed when the page context is assembled, so a page open across midnight still reports yesterday's midnight, and an "is it today" check keeps answering yes.
- `dateTime.values.todayDate` — It is worked out when the page context is assembled, not when the binding reads it, and the context is reused while nothing on the page changes. So a page left open across midnight keeps yesterday's date until something else changes, and then jumps. Anything that must be right at the moment it runs should format a fresh date instead.
- `downloadFile` — Calling it from a displayed value means the download fires again every time that value recomputes. Put it behind something the visitor triggers.
- `downloadFile` — Reaching for this on a MOBILE app. The native build of the file helper has an empty body, so the call resolves, returns nothing exactly as documented, and downloads nothing — forever, with no error and no signal anywhere. Because the member is present and returns nothing on every platform, there is no way to tell the working case from the dead one by reading the binding. Use the `downloadFile` ACTION instead, which has a real native implementation.
- `formatDate` — A date written with no time in it counts as midnight UTC and prints in the visitor's own zone, so everyone west of UTC gets the day before — a stored joining date reads a day early right across the Americas. Pass a value that carries a time, or epoch milliseconds.
- `formatDate` — `ddmmyyyy` looks like a day-month-year pattern and is not — `mm` means minutes, so it prints something like `09072026` for a 09 March date at 07 minutes past. The month is `MM`.
- `formatDateByFormatType` — `YYY` is not the calendar year but the week-numbering year, so `MM-dd-YYY` prints the NEXT year for the last days of December (27 December 2026 prints `12-27-2027`). Write `yyyy` or `YYYY`.
- `formatDateByFormatType` — `relative-time-to-now` says nothing about direction — something 8 hours in the FUTURE also reads `about 8 hours`, so a due date and an overdue one look identical. `relative-time-ago` prints `in 8 hours` for it, and is the one to use wherever a future date can turn up.
- `formatDateByFormatType` — The two relative presets are the only ones that can take the whole binding down. Both read a Date, a number, an ISO date string and epoch milliseconds written as text, but text the date parser rejects (a word, `2024-13-01`) throws. The throw is not caught, so the binding resolves to nothing and the block renders empty — every other preset hands a date it cannot read straight back instead. Numeric text is not refused either: it is read as milliseconds, so an empty or blank string or a bare year like `2024` reads as 1 January 1970 and prints as decades ago.
- `formatDateByFormatType` — A name that is not on the preset list is not refused — it is used as a raw date-fns pattern. So `mdy` prints `792026` (minute, day, year) rather than failing, and a typo produces a plausible-looking wrong value that nothing reports.
- `formatNumber` — It takes one object, so `formatNumber(1234)` renders the text `NaN`. The number goes under a `value` key.
- `formatNumber` — Leave `locale` out and grouping follows whatever locale the visitor's browser reports, so the same number reads `1,234,567` for one person and `12,34,567` for another, and `compact` gives `1.2M` against `12L`. Pass a locale wherever the output has to be the same for everybody.
- `formatNumber` — There is no way to format a currency here. `currencyDisplay` is accepted and does nothing, because the style is only ever a plain number or a unit — a money amount comes out with no symbol. Use a block that has its own currency formatting instead.
- `formatShortTimeAgo` — An empty, null or `0` date is read as 1 January 1970 and prints as decades ago (`57y ago`) rather than nothing. Guard the binding when the date can be missing: `{{ item.updatedAt ? utils.formatShortTimeAgo(item.updatedAt) : "-" }}`.
- `formatShortTimeAgo` — An undefined date or text the date parser rejects (`yesterday`, `2024-13-01`) throws, so the binding resolves to nothing and the block renders empty, with nothing reported — the same as the two relative presets of `formatDateByFormatType`.
- `formatTime` — Compact output starts with a leading space — `formatTime(1005)` is `" 1s 5ms"`, not `"1s 5ms"`. Concatenating it after a label gives a double space.
- `formatTime` — `precision` is a floor, so asking for a unit coarser than the duration gives back an EMPTY string, not a zero. `formatTime(45000, 'minutes')` is `""` and so is a 58-minute duration at `hours` precision — a column of durations formatted at `hours` silently blanks every row under an hour.
- `getAuthToken` — A token is a credential. A binding that puts it into displayed text, a link or a query string leaks it to anyone who can see the page or the URL, and nothing warns about that.
- `parseJson` — The text `null` gives back the fallback, not `null` — the helper treats a null parse as a failure. Anything else falsy, including `false` and `0`, comes through intact.
- `stringifyJson` — `undefined` and a function do not serialise and do NOT reach the fallback — they come back as nothing, so the binding renders empty. The fallback is used only for a value that refers back to itself or holds a BigInt.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Prefer a block's own formatting keys over a helper call.** A block that
displays a value usually has formatting settings of its own — a value type, a number of decimal
places, a currency, a duration precision. Those survive a theme change and a locale change and read
back cleanly in the builder; a helper call baked into a binding does not. Reach for `utils` when
you are assembling a string that no single block setting can express, or when the value is going
somewhere other than a display.

**Formatting money.** There is no way to do it here — a currency symbol cannot be produced by
`formatNumber`, whatever options you pass. Use a block that formats currency itself.

**Making output the same for everybody.** `formatNumber` with no `locale` follows whatever
locale the visitor's browser reports, so grouping and compact suffixes differ per person. Pass a
locale wherever the page has to look identical for everyone, and leave it out where it should
follow the visitor.

**Dates follow the app's language.** In a web app whose language the date picker is translated
into (Arabic, Spanish, French, German, Hebrew, Russian and most others), `formatDate` and
`formatDateByFormatType` write month and day names, AM/PM, ordinals like `do` and the two
relative presets in that language; English, a language without a translation, a mobile app and a
server-rendered first paint get English. Digits do not change, so `yyyy-MM-dd` reads the same for everybody and is safe to
compare; week-based tokens like `w` and `e` follow the language's own week rules.
Never compare formatted month or day names with literal English
text. A `locale` you pass in the relative presets' options still wins.

**Timestamps against dates.** Compare a stored timestamp against
`utils['dateTime']['values']['startOfTodayTimestamp']`, which is a number, and compare formatted
text against `utils['dateTime']['values']['todayDate']`, which is text in `dd-MM-yyyy`. Mixing
the two compares a number with a string and is always false, with nothing to say so.

**Side effects belong on an event.** `downloadFile` is the only member that does something rather
than returning something. Called from a value a block displays, it fires again every time that
value recomputes.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `ai-editing/value-formatting.md`
- `concepts/data-binding/binding-context.md`
- `concepts/functions.md`
<!-- /gen -->
=== concepts/data-binding/binding-context ===
---
title: 'What a binding can reach — the index of every bare name in scope'
type: reference
surface: concept
---

# Context entities — the index of every bare name a binding reaches

Outside an event's actions, everything a `{{ … }}` can see is one of two kinds. An **entity** is reached by
its id (`var_…`, `func_…`, `b_…`, `e_…`). A **context entity** is reached by a
bare name, and the set of those names is fixed by the platform.

This sheet is the index of the second kind. It lists every bare name and points
at that name's own sheet. The sheet is where the name's contents live: which
members it has, when each one is filled, and what a read gives back when it is
not. None of that is repeated here. Find the name in the table, then read its
sheet.

The grammar itself lives in `concepts/data-binding.md`. That sheet covers how
the braces evaluate, why an entity is reached by id, and what happens to a
value's type. Read that one for the syntax and this one to find the name you
want.

## The list is fixed, and the platform owns it

The names come from one fixed list the platform owns, and they are assembled
into the single object a `{{ … }}` is evaluated against. A name outside this
list and outside the entity ids is not in scope, and reading it gives back
nothing, silently.

Being on the list means the name is known and reserved. It does not promise
that the context you are binding in carries a value for it. Which contexts fill
a name, and what a read gives back before it is filled, are on that name's own
sheet.

| Name                  | What it holds                                                                                        | Its sheet                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `pageInputs`          | The values a page was opened with, under the names that page itself declares                           | `concepts/data-binding/page-inputs.md`       |
| `pageParams`          | The named segments of the page's own address, as text                                                  | `concepts/data-binding/page-params.md`       |
| `userContext`         | The signed-in user's record, plus a second view of the device state                                    | `concepts/data-binding/user-context.md`      |
| `deviceContext`       | The machine the page is running on, with a different member set on a mobile app than on the web        | `concepts/data-binding/device-context.md`    |
| `interfaceRecord`     | The app the page belongs to, as a small fixed projection of its record                                 | `concepts/data-binding/interface-record.md`  |
| `location`            | The URL of the page being viewed, split into its parts                                                 | `concepts/data-binding/location.md`          |
| `localStorage`        | Values that survive a reload, scoped to this app and shared by every tab of it                         | `concepts/data-binding/local-storage.md`     |
| `sessionStorage`      | Values that last the session and no longer, scoped to this app and private to one tab of it            | `concepts/data-binding/session-storage.md`   |
| `envVariables`        | The environment's own configuration, as text, under names the environment declares                     | `concepts/data-binding/env-variables.md`     |
| `utils`               | The helper functions a binding can call, and nothing else                                              | `concepts/data-binding/utils.md`             |
| `mediaUploads`        | The files taken on this page, filed under the block that took them                                     | `concepts/data-binding/media-uploads.md`     |
| `dataSourcesMeta`     | What the platform learned about a data source, keyed by that source's id, never its result             | `concepts/data-binding/data-sources-meta.md` |
| `runtimeBlocks`       | The state of the per-row block copies a repeated list has generated, keyed by row instance id          | `concepts/data-binding/runtime-blocks.md`    |
| `theme`               | The active appearance, as three members and nothing else                                               | `concepts/data-binding/theme.md`             |
| `walkthrough`         | Where a running product tour has got to, and nothing at all when no tour is running                    | `concepts/data-binding/walkthrough.md`       |
| `queryMeta`           | The backend origin this app calls and the URL prefix it is served under                                | `concepts/data-binding/query-meta.md`        |
| `appsAndIntegrations` | What the two integration flows handed back, and nothing else                                           | `concepts/data-binding/apps-and-integrations.md` |
| `actions`             | Five platform actions an expression can fire as it runs, present only where the binding may act        | `concepts/data-binding/actions.md`           |
| `serverUtils`         | A reserved name no context carries. The helpers it hints at are served under `utils`                   | `concepts/data-binding/server-utils.md`      |

Three more names sit on the same list and are wrapper aliases. They have no
sheet of their own, and they are below.

## The three wrapper aliases

Three names are namespace wrappers around entities that are also reachable at the
root. `__PAGE_VARS__` wraps the page-variable map,
`__PAGE_FUNCTIONS__` wraps the page-function map, and `__SESSION_STORAGE__`
wraps session storage. All three are still assembled into the context, so a page
that carries one keeps working.

They are the three names the expression editor hides from autocomplete, and each
has a root form that reads the same value, which is the one to write.

| Alias                                            | The current form                |
| ------------------------------------------------ | ------------------------------- |
| `{{ __PAGE_VARS__['var_<id>']['value'] }}`       | `{{ var_<id>['value'] }}`       |
| `{{ __PAGE_FUNCTIONS__['func_<id>']['value'] }}` | `{{ func_<id>['value'] }}`      |
| `{{ __SESSION_STORAGE__['data']['<key>'] }}`     | `{{ sessionStorage['<key>'] }}` |

The current forms work because every page variable, page function and data
source is spread at the root of the context under its own id. New work is
written in the id form. The aliases are read only when an existing page already
carries one.

## Every one of these names is reserved for entity naming

The platform refuses an entity name that collides with a context entity, matched
case-insensitively. So no variable, function or block can be named
`userContext`, `location`, `theme`, `actions` or any other name in the set, and
the same list also reserves the per-entity state members `value`, `instances`,
`context` and `item`. A read of a bare name is therefore never ambiguous. It is
always the context entity, except inside an event's actions: there the values
the event sent, such as `value` or `formData`, are bare names too (see
`concepts/data-binding.md`).

## See also

- `concepts/data-binding.md` carries the `{{ … }}` grammar, and why every other
  entity is reached by its id.
- `concepts/pages/page-variables.md` and `concepts/functions.md` carry the two
  entities the map aliases wrap.
</content>
=== concepts/data-binding/env-variables ===
---
title: 'envVariables — the environment’s own configuration, as text under names the environment declares'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/envVariables/ai/validate.ts
instead: pageInputs, sessionStorage
---

# envVariables — the environment’s own configuration, as text under names the environment declares

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `envVariables` — a bare name, reached without an id.
- **Holds:** the environment’s own configuration, as text under names the environment declares.
- **Read as:** `{{ envVariables['API_BASE_URL'] }}`
- **Not to be confused with:** `pageInputs`, `sessionStorage`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
**The whole entity can be missing, and then every name in it reads as nothing.** The
variables are fetched only for a signed-in user the platform does not treat as external — so on a
public interface, or for a portal user, or for a visitor who has not signed in, nothing is fetched
and `envVariables['ANYTHING']` resolves to nothing. Not one absent name: the entire set at once.
Nobody is told. This is the first thing to know about this entity and the reason most bindings on
it are wrong.

Past that it is the flattest thing in the binding context — a plain map of name to value, spread
under `envVariables` with no nesting and no methods. There is nothing to reach through: a name,
and the text stored against it.

**Every value is text.** A variable holding a number or a flag comes back as `"5"` and `"true"`,
never as `5` or `true`.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `<NAME>` | text |  |  | One environment variable’s value, and it is ALWAYS text. A variable holding a number or a flag arrives as `"5"` and `"true"`, never as `5` or `true`. Names are per environment and case-sensitive; a name this environment does not declare reads as nothing, exactly like a name it does declare on a page that never fetched the set, so a binding cannot tell those two apart. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
- `<NAME>` — undefined, with no error, no warning and no console line. Absence is all-or-nothing rather than per name: the fetch runs only for a signed-in user the platform does not mark external, and the server-built context additionally skips it on a public interface. On the server the entity itself is then undefined; in the browser it survives as an empty object, so `envVariables` still resolves while every name under it does not. A deployment that does not expose the endpoint at all lands on the same empty set without surfacing an error.
<!-- /gen -->

## Calling it

<!-- gen:callable source=validate.ts -->
— none
<!-- /gen -->

## Where the keys come from

<!-- gen:key-source source=knowledge.ts -->
The members above are fixed and complete. Beyond them this entity carries per-app keys that nothing in code declares, so they cannot be listed here — fetch them with `get_context_keys`.
<!-- /gen -->

## Examples

<!-- gen:examples source=knowledge.ts -->
**point a request at whichever host this environment uses**

```
{{ envVariables['API_BASE_URL'] }}/v1/orders
```

**show a section only where the environment turns it on**

```
{{ envVariables['SHOW_BETA_BANNER'] === 'true' }}
```

**fall back when the variable is not set here**

```
{{ envVariables['SUPPORT_EMAIL'] || 'help@example.com' }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
Read only. No action writes this; the platform assembles it and a binding reads what it finds.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Compare against text.** `envVariables['MAX_RETRIES'] === 5` is false no matter what
is configured, and so is `envVariables['FEATURE_ON'] === true`. Nothing reports the mismatch — the
branch just never runs. Write `=== '5'` and `=== 'true'`, or convert the text before comparing.

**A missing name and a missing set look identical.** A binding gets nothing back either way, so a
page that works in one environment and shows blanks in another is not evidence that a name is
misspelt. Confirm the names with `get_context_keys` and `entities: ["envVariables"]` before
assuming the value is wrong — it answers with the NAMES this environment defines, never the values,
because a value here is an environment secret and a binding needs only the name.

That call tells the three cases apart, which a blank binding cannot. A list means these names are
here and yours is not among them. A refusal saying the deployment does not expose environment
variables means every `envVariables` binding resolves to nothing here, whatever it reads. An empty
list means this environment genuinely defines none.

**One name can be real and still not be listed.** What comes back is the set the browser itself is
given, and a variable marked sensitive where it is configured is kept out of that set. So a missing
name is not proof the variable does not exist — it can be real, unreadable on a block, and still
work inside a data source, which is the next thing to know.

**Do not gate a public page on a variable.** On a public interface the set is not there, so every
condition reading it behaves as though the variable were unset. Anything a visitor must see needs
to survive that.

**In a data source, the reference is resolved on the server, not in the browser.** Write
`envVariables['NAME']` inside a data source's payload and what travels is the reference itself;
the platform substitutes the value on its side. That is why a data source can use a variable whose
value the browser is never sent — a credential or a token — while the same binding on a block
renders empty. It only works in that exact bracketed form with single quotes; write the name any
other way and the raw `{{ }}` text is forwarded as-is and reaches the request unsubstituted.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `<NAME>` — Comparing a variable against a number or a boolean. `envVariables['MAX_RETRIES'] === 5` and `envVariables['FEATURE_ON'] === true` are false in every environment, whatever is configured, and nothing reports the mismatch — the branch simply never runs. Compare against `'5'` and `'true'`, or convert the text first.
- `<NAME>` — Treating the variables as always there. They are fetched only for a signed-in internal user, and the server-built context skips them on a public interface as well — and when the fetch is skipped it is the WHOLE set that is missing, not one name. A page that gates content on a variable then renders as though every variable were unset, silently. Keep environment variables off the path that decides whether a public page shows anything.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Values you can read, and values you cannot.** A variable can be marked
sensitive where it is configured, and a sensitive value is never sent to the browser at all. So
the split is not "which variables exist" but "where you are reading from": a data source can use
any of them, and everything else — a label, a condition, a link — can only use the ones that are
not sensitive. If a binding on a block comes back empty while the same name works inside a data
source, that is what happened, and no amount of fixing the binding will change it.

**Choosing where a value belongs.** Environment variables are for what differs between
environments and is the same for every visitor — a host name, a tenant key, a switch someone flips
per deployment. Anything that differs per visitor is `userContext` or one of the storages;
anything a page is handed when it opens is `pageInputs`.

**Always give a fallback.** `{{ envVariables['X'] || 'something' }}` costs nothing and is the
difference between a sensible default and a blank where the set was never fetched.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `concepts/data-binding/binding-context.md`
- `concepts/data-sources.md`
<!-- /gen -->
=== concepts/data-binding/interface-record ===
---
title: 'interfaceRecord — the app the page belongs to, as a small fixed projection of its record'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/interfaceRecord/ai/validate.ts
defines: concepts/interface-record/application-variants.md, concepts/interface-record/app-navigation.md, concepts/data-binding/interface-record/navigation.md
instead: deviceContext, location, pageParams
---

# interfaceRecord — the app the page belongs to, as a small fixed projection of its record

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `interfaceRecord` — a bare name, reached without an id.
- **Holds:** the app the page belongs to, as a small fixed projection of its record.
- **Read as:** `{{ interfaceRecord['name'] }}`
- **Not to be confused with:** `deviceContext`, `location`, `pageParams`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
A small fixed set of members: `id`, `name`, `deviceDetails`, `metadata`,
`navigation`, and `appVariants` on mobile apps only. That is the whole list, and a read of any
other name gives back nothing.

Everything here describes the APP, not the page. The page's own address is `location`, its
parameters are `pageParams`, and the device the visitor is actually holding is `deviceContext`.

Two members are objects worth reading into rather than binding whole. `metadata` holds nothing
but `logo`, and `logo` holds URLs — binding `metadata.logo` at an image source hands an object
where a URL was wanted. `navigation` holds the menu as this visitor sees it, and its most useful
member is `activeItem`, which always carries both `activeGroupId` and `activeItemId`.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `appVariants` | object |  |  | Shape defined in `concepts/interface-record/application-variants.md` — what a variant is, how the active one is chosen, and why renaming a key is a breaking change. Named versions of one mobile app, as two members and nothing else. It appears only on an app whose type is mobile — on a web app the key is not written at all, so a read gives back nothing rather than an empty object. It is NOT gated on whether the variants feature is switched on, so a mobile app with the feature off still serves this. |
| `appVariants.activeAppVariant` | text |  |  | The key of the variant this visitor is currently on, as a bare string. It is per-viewer and per-browser rather than app configuration, so two people on the same app read different values here. Compare it against a variant key written out in the expression. |
| `appVariants.variants` | object |  |  | An object whose every value is its own key. Each stored variant contributes one entry mapping its key to that same key string, so `appVariants['variants']['kiosk']` reads back `'kiosk'` — never the variant object, never its display label, never whether it is the default. Use it to test that a key exists, and nothing else; the label and the default flag are not reachable through this entity at all. |
| `deviceDetails` | object |  |  | The base device the app was DESIGNED for, as a one-key object. It is app configuration and it does not change with the visitor — the device someone is actually on is `deviceContext`. |
| `deviceDetails.base` | enum-closed: desktop, tablet, mobile |  |  | The base device type, lowercase, and the only key under `deviceDetails`. Screen-size variants such as a specific phone or tablet model are not carried here. |
| `id` | text |  |  | The app's id, and the value to scope anything per-app — a stored preference, a cache key, a filter. It is the app the page belongs to, never the page's own id. |
| `metadata` | object |  |  | A one-key wrapper holding nothing but `logo`. The app entity keeps its icon, locale, supported locales and advanced settings under the same name, and NONE of them are projected here, so a read of any of them gives back nothing. |
| `metadata.logo` | object |  |  | The app's brand logo, as an object of image URLs, and the only key under `metadata`. Read one of its members rather than binding the object itself — binding `metadata.logo` at an image source gives an object where a URL was wanted, and the image renders empty. |
| `metadata.logo.dark` | object |  |  | Dark color scheme versions of the logo, with the same three members as the light set. Nothing picks between the two sets for you: choose with `theme['colorScheme']` and fall back to the light member, because any dark member can be missing. |
| `metadata.logo.dark.favicon` | text |  |  | The browser-tab icon URL for the dark color scheme. |
| `metadata.logo.dark.large` | text |  |  | The full logo URL for the dark color scheme. |
| `metadata.logo.dark.small` | text |  |  | The compact logo URL for the dark color scheme. |
| `metadata.logo.favicon` | text |  |  | The browser-tab icon URL. Optional where `small` and `large` are not, so it is routinely missing on a fully branded app. |
| `metadata.logo.large` | text |  |  | The full logo URL, for an expanded menu or a splash header. |
| `metadata.logo.small` | text |  |  | The compact logo URL, for a collapsed menu or a tight header. |
| `name` | text |  |  | The app's display name. This is the app's name, not the page title and not the browser tab. |
| `navigation` | object |  |  | Shape defined in `concepts/interface-record/app-navigation.md` — the app's saved menu, the nav item grammar, and the reserved item ids. The menu as this visitor currently sees it, computed per request — not the menu as it was saved. In the RUNNING app it is filtered to the items this visitor has permission to open, and it is picked for the current breakpoint, so counting items here counts the visitor's view of the menu and not the app's configuration. |
| `navigation.activeItem` | object |  |  | Which menu entry the current address maps onto, as an object that ALWAYS carries both `activeGroupId` and `activeItemId`. It is seeded with both set to null and only ever replaced by a computed pair that also carries both, so the two names are safe to read without checking the wrapper first. Use it to mark a menu entry as selected without recomputing the match from the address. |
| `navigation.activeItem.activeGroupId` | text |  |  | The id of the menu group holding the entry the address matched, or null when the match is a top-level entry, when the notification panel is open, or when nothing matched. It is null and never undefined, so compare against null. |
| `navigation.activeItem.activeItemId` | text |  |  | The id of the menu entry the address matched, or null when nothing matched. While the notification panel is open this holds the notification entry instead of the page entry, so it tracks what is on screen rather than which page is loaded. |
| `navigation.dimensions` | object |  |  | The size a maker SET on a custom menu, as `height` and `width`. It is saved configuration read back, not the rendered menu measured, so it is there from the first paint. Read it to lay content out beside a custom menu rather than hard-coding a number. |
| `navigation.dimensions.height` | number |  |  | The custom menu height for the current breakpoint, as a number. It can be `NaN` when the stored height is a class name rather than a pixel value — see the trap on `dimensions`. |
| `navigation.dimensions.width` | number |  |  | The custom menu width for the current breakpoint, as a number. It can be `NaN` when the stored width is a class name rather than a pixel value — see the trap on `dimensions`. |
| `navigation.items` | object |  |  | The menu entries, split into up to four members. `primary` and `secondary` are always written; `brand` and `user` are added on web apps only. Shape defined in `concepts/data-binding/interface-record/navigation.md`. |
| `navigation.items.brand` | object |  |  | The branding entry at the head of the menu, carrying the app's `name` and a `logo` object of `small` and `large` URLs. Both logo URLs fall back to an empty string rather than going missing, so a check for a logo must test for an empty string and not for undefined. This `logo` has no `favicon` member; the tab icon is only under `metadata.logo`. |
| `navigation.items.primary` | list |  |  | Shape defined in `concepts/interface-record/app-navigation.md` — the fields one nav item carries, per item type. The main menu, as a list of nav items. In the running app it has already been filtered to what this visitor may open, so an item the visitor lacks permission for is not in the list at all and its absence is normal rather than a sign the app is misconfigured; in the builder and in preview nothing is filtered out, so the same page shows more entries there. A page, module or link item has had its link rewritten to the address the running app uses, which is not the value saved on the item. The branding entry is not in this list — it is served separately as `brand`. Shape defined in `concepts/data-binding/interface-record/navigation.md`. |
| `navigation.items.secondary` | list |  |  | Shape defined in `concepts/interface-record/app-navigation.md` — the fields one nav item carries, per item type. The secondary strip, permission-filtered the same way as `primary`. The user-menu entry is not in this list — it is served separately as `user`. Shape defined in `concepts/data-binding/interface-record/navigation.md`. |
| `navigation.items.user` | object |  |  | Shape defined in `concepts/interface-record/app-navigation.md` — the user menu item and the reserved id it is found by. The user menu entry lifted out of the secondary strip, as the saved nav item. Unlike `brand`, nothing is grafted onto it, so it is the item as configured. |
| `navigation.notifications` | object |  |  | The notification panel state, as `isPanelOpen` and `unreadCount`. Both members are always written together on a web app. |
| `navigation.notifications.isPanelOpen` | boolean |  |  | Whether the notification panel is open right now. It changes live as the visitor opens and closes the panel, and every binding that reads it recomputes. |
| `navigation.notifications.unreadCount` | number |  |  | How many notifications this visitor has not opened. It updates live as the count changes, so a badge bound to it does not need refreshing. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page, app, and the server-built context, on web and mobile, when reading or acting, filled by the time any binding runs.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `appVariants` | page, app, and the server-built context | mobile apps only; absent on web | reading or acting | by the time any binding runs |
| `appVariants.variants` | page, app, and the server-built context | mobile apps only; absent on web | reading or acting | by the time any binding runs |
| `appVariants.activeAppVariant` | page and app contexts | mobile apps only; absent on web | reading or acting | by the time any binding runs |
| `navigation.items.brand` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |
| `navigation.items.user` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |
| `navigation.notifications` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |
| `navigation.notifications.isPanelOpen` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |
| `navigation.notifications.unreadCount` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |

- `id` — undefined, silently, when no app record is in scope. Several surfaces substitute a placeholder record instead of leaving it empty, so a read can also give back the literal `dummy-id` (a page rendered with no app behind it) or `no-interface` (the standalone field and form builders). Both are real strings that compare equal to nothing you meant..
- `name` — undefined, silently, when no app record is in scope. On the surfaces that substitute a placeholder record it reads as the placeholder's name instead — the literal `dummy-name`, or `no-interface` in the standalone field and form builders — so a header bound to it prints one of those at the visitor rather than rendering empty..
- `deviceDetails` — undefined, silently, on any app that never set a base device — which is the common case. The platform treats an unset base as `desktop` internally, but the context does NOT apply that fallback, so the member is genuinely missing rather than defaulted..
- `deviceDetails.base` — undefined whenever `deviceDetails` itself is absent.
- `metadata` — the wrapper object itself is always present, even with no app record in scope — in that case it reads `{ logo: undefined }` rather than being missing, so a truthiness check on `metadata` passes while everything inside it is empty.
- `metadata.logo` — undefined, silently, when no app record is in scope.
- `metadata.logo.small` — undefined, silently, on an app that never uploaded one.
- `metadata.logo.large` — undefined, silently, on an app that never uploaded one.
- `metadata.logo.favicon` — undefined, silently, and far more often than the other two.
- `metadata.logo.dark` — undefined, silently, on every app that never set a dark logo.
- `metadata.logo.dark.small` — undefined, silently, whenever `dark` is absent or this member was never set.
- `metadata.logo.dark.large` — undefined, silently, whenever `dark` is absent or this member was never set.
- `metadata.logo.dark.favicon` — undefined, silently, whenever `dark` is absent or this member was never set.
- `appVariants` — undefined on every web app, silently, and identically to a mobile app that has no variants — so the two cases cannot be told apart by reading this member.
- `appVariants.variants` — an empty object `{}` on a mobile app with no variants stored, rather than undefined — so a length or emptiness check is the way to tell "no variants" from "some variants", and a truthiness check on the object always passes.
- `appVariants.activeAppVariant` — undefined, silently, whenever no variant has been resolved for this viewer — and ALWAYS on a server-rendered page, where the projection is built with no active variant passed in at all. So a variant comparison is false for the first paint and can flip once the page is running in the browser..
- `navigation` — the object itself is always present, even with no app record in scope — in that case it holds only the default `activeItem`, so a truthiness check on `navigation` passes while there is no menu behind it.
- `navigation.items` — undefined, silently, when no menu was computed for this context at all — which is what a read gives back with no app record in scope.
- `navigation.items.primary` — an empty list on an app with no menu configured, rather than undefined.
- `navigation.items.secondary` — an empty list rather than undefined when the app has no secondary strip, so it is always safe to iterate.
- `navigation.items.brand` — undefined on a mobile app, where the branding entry is never computed. On a web app the object is always built, even when the app has no branding item saved — it is then just the name and two empty URLs, so its presence proves nothing about whether branding was configured..
- `navigation.items.user` — undefined on a mobile app, and undefined on a web app whose secondary strip has no user menu — the two are indistinguishable by reading this member.
- `navigation.activeItem` — never absent — it is the one member of `navigation` that survives with no app record in scope, reading as both fields null.
- `navigation.activeItem.activeGroupId` — null rather than undefined — the member is always written. It is also always null on a mobile app and on the app-level context, where no address is matched at all..
- `navigation.activeItem.activeItemId` — null rather than undefined — the member is always written. It is also always null on a mobile app and on the app-level context, where no address is matched at all..
- `navigation.dimensions` — undefined, silently, on every app that does not use a custom menu, and on a custom menu whose stored appearance resolves no size at all for the current breakpoint — so it is missing far more often than it is present.
- `navigation.dimensions.height` — undefined whenever `dimensions` itself is absent, which is the norm.
- `navigation.dimensions.width` — undefined whenever `dimensions` itself is absent, which is the norm.
- `navigation.notifications` — undefined on a mobile app, where the member is not written at all — so a badge bound to the unread count renders nothing on mobile and nobody is told.
- `navigation.notifications.isPanelOpen` — false rather than undefined when nothing has reported panel state, and undefined on a mobile app where the whole `notifications` object is missing.
- `navigation.notifications.unreadCount` — zero rather than undefined before any count has arrived, and undefined on a mobile app where the whole `notifications` object is missing — so zero means "none unread" and cannot be told apart from "not counted yet".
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
**show the app name in a header**

```
{{ interfaceRecord['name'] }}
```

**use the app logo as an image source**

```
{{ interfaceRecord['metadata']['logo']['small'] }}
```

**scope a stored preference to this app**

```
{{ interfaceRecord['id'] }}
```

**mark a menu entry as selected**

```
{{ interfaceRecord['navigation']['activeItem']['activeItemId'] === 'nav_orders' }}
```

**badge the unread notification count**

```
{{ interfaceRecord['navigation']['notifications']['unreadCount'] }}
```

**branch a mobile app on the variant this visitor is on**

```
{{ interfaceRecord['appVariants']['activeAppVariant'] === 'kiosk' ? 'Kiosk mode' : 'Standard' }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
Read only. No action writes this; the platform assembles it and a binding reads what it finds.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**This is a projection, not the app entity.** The platform builds a fresh small object
from the app's record every time a context is assembled, and the projection is the entire contract.
The app's record carries far more than this — its base path, its variables and functions, its
description, its locale settings, its manifest — and none of it survives. A key the app has and
this projection does not is simply not reachable at this name, and reading it gives back nothing
rather than an error.

**Page settings live on this record and still cannot be read here.** A page's permissions, its
public flag, its slug map and its transition behaviour are all saved onto the APP record rather
than onto the page — `pagePermissions`, `entityDetailsMap`, `publicPageIds`,
`pageTransitionBehavior`. None of them is projected, so
`interfaceRecord['pagePermissions']` reads nothing. Finding them named as app-record fields
elsewhere is not permission to bind to them; there is no binding that reaches a page's
permissions.

**`metadata` holds exactly one key.** The app's record keeps its icon, its locale, its supported
locales and its advanced settings alongside the logo under the same name, and only `logo` is
projected. So `metadata['icon']` and `metadata['locale']` resolve to nothing, however reasonable
they look.

**`appVariants.variants` gives you the key back, not the variant.** Every value in that object is
its own key repeated, so `appVariants['variants']['kiosk']` reads `'kiosk'`. The display label
and the default flag are dropped on the way in and are not reachable through this entity at all.
Treat the object as a set of existing keys and nothing more; rendering a value from it prints the
key at the visitor.

**The menu is the visitor's view, not the app's configuration.** In the running app,
`navigation.items` has already been filtered to the entries this visitor may open and picked for
the current screen size, and each page, module or link entry has had its link rewritten to the
address the running app uses. So counting entries counts what this person sees, and an entry
missing there is usually a permission rather than a misconfigured app. The permission filter runs
in the running app only — in the builder and in preview nothing is filtered out, so the same page
lists more entries there than a visitor will get.

**The saved menu's own keys are gone.** The computed menu replaces `properties.navigation`
outright, so `navigation['defaultPageId']`, `navigation['basePath']`,
`navigation['pageTransition']` and `navigation['appearance']` — the keys a page-settings save
writes — read as nothing here. What is left is `items`, `activeItem`, and on web
`notifications`.

**The mobile and web menus are shaped differently.** `navigation.notifications` and the
`brand` and `user` entries are built for web apps only, so a badge bound to the unread count
renders nothing on a mobile app and nobody is told. `activeItem` exists everywhere but is always
null on mobile, because no address is matched there.

**On a server-rendered page the active app variant is missing.** The projection is built
server-side with no active variant passed in, so a comparison against
`appVariants['activeAppVariant']` is false for the first paint and can flip once the page is
running in the browser. That flip is invisible in the builder, where everything is client-side.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `appVariants` — This is `appVariants`, not `appVariables`. They differ by one letter, and `appVariables` is not reachable through this entity at all, so the misspelling reads as nothing.
- `appVariants.variants` — Reading a variant's label. Every value here is the key repeated, so `appVariants['variants']['kiosk']` gives `'kiosk'` and never `'Kiosk'`. Rendering it prints the key at the visitor, and nothing reports the substitution.
- `id` — Scoping stored data with `{{ interfaceRecord['id'] }}` on a surface that has no app record writes it against `dummy-id` or `no-interface` rather than failing. Nothing reports the substitution, and the data is unreachable from the real app.
- `metadata.logo.dark` — Binding `{{ interfaceRecord['metadata']['logo']['dark']['small'] }}` alone fails on an app with no dark logo, because `dark` is undefined there, and the image renders empty. Write `{{ theme['colorScheme'] === 'dark' && interfaceRecord['metadata']['logo']['dark']?.['small'] || interfaceRecord['metadata']['logo']['small'] }}`.
- `navigation` — Expecting the saved menu's own keys here. The computed slice REPLACES `properties.navigation` wholesale, so `defaultPageId`, `defaultPublicPageId`, `basePath`, `pageTransition` and `appearance` — the keys a page-settings save writes onto the app record — are not reachable at `interfaceRecord['navigation']`. Reading one gives back nothing.
- `navigation.dimensions` — Trusting the two numbers once `dimensions` is present. The stored size is a CSS value put through a plain number parse, so a size held as a class name rather than a pixel value converts to `NaN` — and the built-in default a custom menu falls back to carries exactly that for height (`h-auto`). `NaN` is not undefined, so it passes the presence check, lands in the object, and renders the text "NaN" at the visitor. Check the number itself, not just that `dimensions` exists.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Highlighting the current menu entry.** Bind a visibility or style condition
to `navigation['activeItem']['activeItemId']` rather than comparing the address yourself. The
platform has already matched the address against the menu, including through nested groups, and it
resolves the notification panel as its own active entry so the highlight follows what is on screen.

**Live notification badges.** `navigation['notifications']['unreadCount']` and `isPanelOpen`
update as the count changes and as the visitor opens the panel, and every binding that reads them
recomputes on its own. No refresh action is needed. Remember the count is zero before anything has
been counted, which reads the same as nothing unread.

**Branding a page without hard-coding it.** `name` and `metadata['logo']` follow whatever the
app is renamed or rebranded to, so a header built from them never goes stale. For a menu header,
`navigation['items']['brand']` carries the same name and logo already assembled — but its URLs
fall back to empty strings rather than going missing, so test for an empty string, not for absence.

**A logo that follows dark mode.** `metadata['logo']['dark']` holds the dark versions of
`small`, `large` and `favicon`, each optional. The app does not switch to them on its own,
so pick with `theme['colorScheme'] === 'dark'` and fall back to the light member.

**Per-app scoping.** `id` is the value to key anything that must not leak between apps. Be aware
that a surface with no app behind it substitutes a placeholder id rather than leaving it empty, so
data written there is silently scoped to something you did not mean.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/interface-record/navigation.md`
- `concepts/interface-record/app-navigation.md`
- `concepts/interface-record/app-settings.md`
- `concepts/interface-record/application-variants.md`
<!-- /gen -->
=== concepts/data-binding/theme ===
---
title: 'theme — the active appearance, as three members and nothing else'
type: reference
surface: context
partOf: binding-context
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/theme/ai/validate.ts
instead: appearance, customStyles
---

# theme — the active appearance, as three members and nothing else

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `theme` — a bare name, reached without an id.
- **Holds:** the active appearance, as three members and nothing else.
- **Read as:** `{{ theme['colorScheme'] }}`
- **Not to be confused with:** `appearance`, `customStyles`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Assembled fresh from three store slices each time a context is built, so it is never
half-stale. Exactly three members, and a read of any fourth name gives back nothing.

The three do not arrive together. `colorScheme` is there from the first render. `activeTheme`
and `availableThemes` wait on the app fetching its themes, which happens after the page is
already on screen — so for the first stretch of every visit those two read as nothing.

The one that matters is `colorScheme`, and two things about it are easy to get wrong. It is
already RESOLVED — a visitor whose preference is "system" reads `light` or `dark`, never
`system`. And the values are LOWERCASE.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `activeTheme` | object |  |  | The theme the app is currently rendering, as the flattened token object rather than an id. It arrives LATE: the app fetches its themes after the page is already on screen, so this is empty for the first stretch of every visit and only then fills. An app that declares no theme never fills it at all. |
| `availableThemes` | list |  |  | Every theme the app declares, including the active one. It arrives on the same fetch `activeTheme` waits for, and settles to an EMPTY LIST rather than to nothing for an app that declares no theme — so a length check on it separates "no themes" from "not loaded yet", which no read of `activeTheme` can do. |
| `colorScheme` | enum-closed: light, dark |  |  | The EFFECTIVE scheme, already resolved. A visitor whose preference is "system" reads `light` or `dark` here, never `system`, so a comparison against `system` never matches. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page and app contexts, on web and mobile, when reading or acting, filled asynchronously, so an early read can see nothing.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `colorScheme` | page, app, and the server-built context | web and mobile | reading or acting | by the time any binding runs |

- `colorScheme` — never absent once the page is running in the browser. On the server-built first paint it is the one member of this entity that exists at all, and nothing supplies a default — so with no scheme from the URL, a cookie, the settings of an anonymous visitor or, in a private app, the saved preference of the signed-in user, it is `null` there, and only becomes `light` or `dark` when the browser takes over.
- `activeTheme` — undefined until the app has fetched its themes, which is a real stretch of every visit and not just the first frame; undefined for the whole visit on an app that declares no theme, or whose chosen theme id matches none it holds; and undefined on a server-rendered page, where only colorScheme is built.
- `availableThemes` — undefined until the theme fetch resolves, then an empty list when the app declares none; undefined on a server-rendered page, same as activeTheme.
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
**swap an asset for the dark scheme**

```
{{ theme['colorScheme'] === 'dark' ? logoDark : logoLight }}
```

**name the theme the visitor is on — guarded, because it arrives late**

```
{{ theme['activeTheme'] ? theme['activeTheme']['name'] : '' }}
```

**has the app finished loading its themes**

```
{{ theme['availableThemes'] !== undefined }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
- `actions/control-user.md`
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Compare against lowercase.** `theme['colorScheme'] === 'DARK'` is false on a
dark-mode page, and nothing anywhere reports the mismatch — the branch simply never runs. This is
the single most likely mistake on this entity.

**`activeTheme` is empty for the first moment of every visit.** The themes are fetched, not
baked in, so a binding that reaches into `activeTheme` runs before the answer exists. Reaching
into nothing raises an error the binding engine swallows, so the block just renders blank and then
fills in a moment later, with nothing logged. Guard the read —
`{{ theme['activeTheme'] ? theme['activeTheme']['name'] : '' }}` — or bind to `colorScheme`,
which is never late.

**Telling "no themes" from "not loaded yet".** `activeTheme` reads as nothing in both cases and
cannot separate them. `availableThemes` can: nothing at all means the fetch has not landed, and
an empty list means it has and this app declares no themes.

**On a server-rendered page only `colorScheme` exists**, and even that can be empty. The server
takes it from the URL, a cookie or a signed-in user's saved choice, with no default of its own, so
a visit with none gets nothing there and a real value the moment the browser takes over. Write the
condition so the empty case lands where light does — test for `dark` and let everything else fall
through — and the flip stops being visible. The other two members the server does not build at
all. None of this shows in the builder, where everything is client-side.

**This is not how a block is styled.** `theme` reports what the app is currently rendering, for a
binding that needs to branch on it. Changing how something looks is `appearance` on the block.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `activeTheme` — Treating a read of it as settled. `{{ theme['activeTheme']['name'] }}` runs before the themes have arrived, and reaching into nothing raises an error the binding engine swallows — so the block renders blank, nothing is logged, and it fills in a moment later on its own. That makes "the app has no theme" and "the themes have not arrived yet" look identical. `availableThemes` tells them apart: an empty list means no themes, nothing at all means not loaded.
- `colorScheme` — The values are lowercase. `theme['colorScheme'] === 'DARK'` is false on a dark-mode page and nothing reports it.
- `colorScheme` — Treating it as always readable. On the server-built first paint it is set only from the URL, a cookie, an anonymous visitor's settings or, in a private app, the signed-in user's saved preference, and with none of those it reads nothing here — so `theme['colorScheme'] === 'light'` is false for that paint and true a moment later, and the block flips. Compare against `dark` and let light be the fall-through, so the empty first paint lands on the same branch as light.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Branching a whole page on the scheme.** Bind a visibility condition to
`theme['colorScheme']` rather than duplicating blocks per scheme. The value changes live when the
visitor switches, and every binding that reads it recomputes.

**Offering a theme switcher.** The set to offer is `availableThemes`, and the one to mark selected
is `activeTheme`. The selected one is always one of the offered ones, so matching them by id is
safe. Writing the change is an action, not a binding. Hide the switcher until
`availableThemes` has arrived, or it renders empty for the first moment and then pops.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `actions/control-user.md`
- `concepts/appearance-styles.md`
- `concepts/data-binding/binding-context.md`
<!-- /gen -->
=== concepts/data-binding ===
---
title: "Bindings — the `{{ … }}` expression grammar (entity by id, never by name)"
type: reference
surface: concept
---

# Bindings — the `{{ … }}` expression grammar (entity by id, never by name)

A **binding** is a live value pulled into config with double curly braces:
`{{ … }}`. It is the single most-used piece of syntax on the platform —
block props, page-function bodies, variable initialValues, action payloads,
and condition trees all read live values through it. Get this grammar wrong
and the config renders **empty with no error** (platform physics: things
fail silently). This sheet is the one authoritative home for the grammar;
per-entity sheets link here.

## The one fact everything follows from: the braces hold real JavaScript

The text inside `{{ … }}` is **evaluated as real JavaScript**, against a
context object where **every entity is already in scope as a variable named
by its id** — `var_<id>`, `func_<id>`, `e_<id>` (data sources), `b_<id>`
(blocks) — plus a few context globals (e.g. `userContext`).
In a page-function
body the braces are stripped and the referenced values injected before the
script runs.

Because it is real JavaScript over id-named objects, three things are true at
once and none of them are guesses:

- `{{ var_PQPB0['value'] }}` works — `var_PQPB0` is a real in-scope object.
- `{{ variables.selectedPlan }}` **fails silently** — there is no object
  named `variables` in scope, so it evaluates to `undefined` → empty.
- `{{ b_form1.submitForm() }}` works — `b_form1` is in scope and the call is
  a real method call.

So the grammar is not "our convention"; it is what JavaScript does with the
objects the platform puts in scope. Learn the scope, and every read form
below is obvious.

## The one rule: reference an entity by its ID, then its keys

```
{{ <entityId>['<key>']['<subkey>'] … }}
```

- The handle is always the **id**, and each id is one complete token with
  its type prefix baked in — `e_…` (data sources), `var_…`, `func_…`,
  `b_…`. Use the id exactly as a tool returned it; the prefix is part of the
  id, never something you prepend or strip. Never the display name: there is
  **no name-based read form** and **no `variables.` / `functions.` /
  `blocks.` namespace** — those do not exist in the scope.
- Get the id from a read tool (`get_page_outlines`) or from the create-tool
  envelope. Never invent, guess, or abbreviate one.
- **Bracket `['key']` and dot `.key` are equivalent** — both are ordinary
  JavaScript property access. Real configs use both:
  `{{ b_FzudK['data']['F_xx3Lo']['F_rc7RW'] }}` and
  `{{ b_FzudK.data.F_xx3Lo.F_z905e }}` both appear.
  Prefer
  **bracket** — it survives keys that aren't valid identifiers (ids with
  dashes, field keys, spaces). The builder writes the bracket form.

## Why a name-based binding is the silent-failure trap

This is the exact class of bug that motivated this sheet. An agent that
writes `{{ variables.selectedPlan }}`, `{{ functions.planSummary() }}`, or
`{{ selectedPlan.value }}` (by name) is reaching for a namespace that other
low-code tools have but this platform does not. Each one evaluates against a
scope with no such object → `undefined` → the block renders blank, the
function returns nothing, the action becomes a no-op. **No error is thrown.**
The fix is always the same: swap the name for the entity's id.

| The generic-habit form (WRONG, renders empty) | The real form |
|---|---|
| `{{ variables.selectedPlan }}` | `{{ var_PQPB0['value'] }}` |
| `{{ functions.planSummary() }}` | `{{ func_FnVNT['value'] }}` |
| `{{ selectedPlan.value }}` (by name) | `{{ var_PQPB0['value'] }}` |
| `{{ self['value'] }}` / `{{ actionContext.value }}` (a block's value in a handler) | `{{ b_<id>['value'] }}` — the block, by its id, or bare `{{ value }}` inside the actions of an event that sends it (§ Reading state inside an event handler) |
| bare `{{ formData['field'] }}` outside a Form event's actions | `{{ b_<formId>['data']['field'] }}` — the form, by its id (§ Reading state inside an event handler) |

**A read through a missing key voids the whole binding, fallback too.**
`{{ e_<ds>['data']['properties']['stage'] || '—' }}` shows nothing, not `—`,
while `['data']` or `['properties']` is absent (a source still loading, a
record without that object): reading a key of `undefined` throws, and the
platform catches the throw and gives the WHOLE expression `undefined`, so the
`||` never runs. Guard each level that can be missing:
`{{ (e_<ds>['data']?.['properties'] || {})['stage'] || '—' }}`.

## Read forms per entity

Each entity puts a small object in scope under its id. The common keys
[all VERIFIED 2026-07-20 across real app exports unless noted]:

| Entity | Read form | Notes |
|---|---|---|
| Page/app variable | `{{ var_<id>['value'] }}` | `['value']` is the current value. Name-based reads do not exist.|
| Page function | `{{ func_<id>['value'] }}` | The computed result. If the body returned an object, add the key: `{{ func_<id>['value']['maskDob'] }}`. `['error']` holds a thrown failure. **Read, never called** — see next section. |
| Data source | `{{ e_<dsId>['data']…path… }}` | The result. Also `['rawData']`, `['isLoading']`, and `['error']` / `['error']['message']` for state. A callable-automation source adds `['executionInstanceId']`, the run behind the result (the builder's "Run Id"). Bind the INNER array for lists (`['data']['objects']` or `['data']['content']`), never the wrapper.|
| Block value | `{{ b_<id>['value'] }}` | Input-like blocks (SingleSelect, Checkbox…) expose the selected/entered value at `['value']`.|
| Form data | `{{ b_<formId>['data']['<fieldKey>'] }}` | Field keys are opaque (`F_…` / `field1`); read them from `list_form_fields`.|
| Repeatable item | `{{ b_<id>['context']['item']['<col>'] }}` | Inside a Repeatable's template: `['context']['item']`, `['context']['index']`, `['context']['primaryKey']`.|
| Module I/O | `{{ b_<id>['output']['<key>'] }}`, `{{ b_<id>['state']['<key>'] }}` | For embedded module blocks.|
| Global context keys | `{{ userContext.name }}`, `{{ localStorage… }}`, … | A FIXED, small set in scope directly by bare name (not id-keyed) — the only bare names outside an event's actions. Full list + the id-only rule → § Reading state inside an event handler.|

## Reading state inside an event handler — and the handful of global keys

Outside an event's actions, everything a `{{ }}` can see is one of two kinds:

1. **A fixed, small set of GLOBAL keys**, always available by their bare
   name: `localStorage`, `sessionStorage`, `location`,
   `utils`, `pageInputs`, `pageParams`, `userContext`, `deviceContext`,
   `interfaceRecord`, `runtimeBlocks`, `dataSourcesMeta`, `walkthrough`,
   `envVariables`, `queryMeta`, `mediaUploads`, `theme`, `actions`,
   `appsAndIntegrations`, `serverUtils`. That handful is the ENTIRE
   bare-name vocabulary, apart from the values an event sends (below). (The aliases `__PAGE_VARS__` /
   `__PAGE_FUNCTIONS__` / `__SESSION_STORAGE__` also exist but are
   never the ones to author.)
2. **Every entity's state — reached BY ITS ID.** Page variables
   (`var_<id>`), functions (`func_<id>`), blocks (`b_<id>`), and data
   sources (`e_<id>`) are spread at the root under their id. There is NO bare name for a block's value or a
   form's data — the state store has ONE door: the id.

**Inside an event's actions there is one more kind: the values the event
sent.** A block sends values with most events, and the runtime spreads them
onto the TOP level of the context for that event's actions
(`getActionContext`). So they are read by their bare name, and only there:

| Event | Sends | Read inside its actions as |
|---|---|---|
| an input's change event (Toggle `onChange`, Checkbox `onCheckChange`, Slider, PinInput, Password, …) | `{ value }` | `{{ value }}` |
| a Form's `onChange` / `onFocus` / `onBlur` | `{ formData, fieldId }` | `{{ formData['<fieldKey>'] }}`, `{{ fieldId }}` |
| a Form's `onSubmit` | `{ formData }` | `{{ formData['<fieldKey>'] }}` |

Each block's sheet lists what its events send. The block's id still works
too, once the block has stored the value: `{{ b_<id>['value'] }}`,
`{{ b_<formId>['data']['<fieldKey>'] }}`.

There is NO `actionContext` key: `{{ actionContext.value }}` reads nothing.
`self` / `this` / `event` are not keys either. Outside the actions of the
event that sent it, a bare `value` or `formData` is not a key. Each of these
resolves to `undefined` with no error, and a `setPageVariable` SET fed that
`undefined` silently CLEARS the variable. When in doubt about a state read,
find the entity's id and go through it.

**A `{{ }}` binding runs READ-ONLY.** `fetch`, `XMLHttpRequest`, the timers,
`history`, `document` and the other browser hosts are replaced by quiet
stand-ins, so a call there gives nothing and the block renders empty or wrong.
The page's `localStorage` / `sessionStorage` / `location` values READ, but
their write methods do not exist. The set, the silent failure shapes and where
the work belongs instead are in § A `{{ }}` binding runs READ-ONLY in
concepts/bindings.md.

## Functions vs block methods vs actions — where `()` is legal

The `()` in the incident (`{{ functions.planSummary() }}`) came from blurring
three different things. Keep them apart:

- **A page function is READ, not called.** It runs on its own (automatic) or
  via the `triggerFunction` action (manual), and its result sits at
  `func_<id>['value']`. You never write `func_<id>()` — there is no callable
  there, only a value object.
- **A block METHOD is called with `()`** — but through the block id, and
  almost always inside an action/method context, not a display prop:
  `{{ b_form1.submitForm() }}`. The
  block object really does carry callable methods.
- **An action DOES a thing** and is configured as an action node, not a
  binding at all (see action-nodes.md). Never try to "call" an action from
  inside `{{ }}`.

Rule of thumb: inside `{{ }}` you READ values (`['value']`, `['data']`) and
may call a block's own METHOD `(…)`; you never "call" a function or an
action.

## Where bindings are legal

Anywhere the platform evaluates config against the page context: block prop
values, page-function bodies (inline, braces stripped before the script
runs — concepts/functions.md), variable `initialValue` strings
(concepts/pages/page-variables.md), action payload fields, and the `property` leaves of a
condition/`runCondition` tree (condition-objects.md). The reachability fence
(which variables a given context can see) is a scope question, covered in
concepts/pages/page-variables.md.

**In a block's `content` and `appearance`, evaluation reaches EVERY
position.** It is a single walk over the whole config that evaluates every
string it meets; no schema is consulted and no key opts in or out. So nothing in a block's schema
tells you whether a key "accepts" a binding — the schema is not what decides.

**What decides is the key's editor in the property panel.** A key edited
through a text input takes a binding in place of its declared type, string or
not: `content.data` on Repeatable is an array key bound to
`{{ e_<dsId>['data'] }}`, and a single option's `value` is bound the same way.
A key edited through a STRUCTURED editor — a list builder, a lookup picker, a
colour swatch — stores only the shape that editor writes, and that shape is
the whole contract. `content.options` on the select blocks is the standing
example: its editor adds, edits, reorders and deletes entries and writes back
an array every time, so the option list is an array,
and options that come from somewhere else have their own key —
`optionsType: "LOOKUP"` with a `foreignKeyReference`. Blocks enforce this:
`validateConfig` refuses a bound option list and points at the lookup source.

The question to ask before binding an array or object key is therefore "what
does the panel put here?" — a typed value, or a builder's output. The answer
per key is carried as a Grammar label in every action and block sheet's key
table; `config-key-grammar.md` is what those labels mean.

**The exception is an action payload key its reader consumes RAW.** Action
payloads do not all go through that walk, so here the per-key answer is real
and has to be checked per action. `setPageVariable`'s `variableId` is matched
as a literal string, so a bound id can never name a variable and the action
dies silently — use the static `var_` id. Its
sibling `controlBlockMethod.blockId` does tolerate one. `controlUser`'s
`setLanguage` operation computes only the condition objects inside its
payload, so its `language` key resolves a conditional-value object and passes
a plain string through untouched.

**Two questions hide behind the word "bindable", and their answers differ.**
Whether a binding placed here is EVALUATED: everywhere in block config, and
per-action inside a payload. Whether the key ACCEPTS one: decided by the key's
editor in block config, and by the reader in an action payload. A key whose
editor writes a structure takes that structure and nothing else, however
reliably a binding put there would have been evaluated. So neither answer is
automatic anywhere, and both are carried per key as the Grammar label in the
block's or action's own key table.

## Type preservation and coercion

- A value that is **exactly one binding** keeps the referenced value's type
  — an array stays an array, an object stays an object. This is what lets
  Repeatable bind `content.data` to `{{ e_<dsId>['data'] }}` and get a real
  array.
- **The braces hold an expression, not only a read.** A literal is a legal
  expression, so `{{ ['png','jpg','pdf'] }}` is a real array and `{{ 42 }}` a
  real number. With type preservation above, that is how a non-string value
  is written at a key whose grammar is `text` — the key stores a string, the
  platform sees the array. See `concepts/config-key-grammar.md`.
- **Mixing** literal text with a binding (`"Hi {{ b_x['value'] }}"`) makes
  the whole value a **string** — the binding is stringified into the text.
- Where a prop expects a string but the binding yields something else, the
  renderer coerces it rather than erroring: Typography prints a non-string
  as pretty JSON, Tag calls
  `toString()`. No error is thrown, so a type mismatch shows
  up as odd-looking output, never a crash.

## Traps

- **Never reference by name or a `variables.`/`functions.` namespace.** Use
  the id. Name-based bindings resolve to `undefined` and render empty, with
  no error — the most common silent break on the platform.
- **A page function is read (`func_<id>['value']`), never called (`()`).**
  Calling it is a generic-platform habit that resolves to nothing.
- **Get the id from a tool, never guess it.** Ids are minted by tools; the
  create envelope and `get_page_outlines` are the only sources.
- **Bind the inner array of a data source, not the envelope.** A wrapper
  object bound where an array is expected renders nothing (repeatable.md).
- **An array key edited by a structured builder is not bindable.** A select
  block's `content.options` is the list itself; dynamic options are
  `optionsType: "LOOKUP"` plus a `foreignKeyReference`.
- **A single binding preserves type; text + binding becomes a string.** If
  you need the real array/object, the value must be the binding alone.

## See also

- `concepts/data-binding/binding-context.md` — the fixed set of bare names a binding can reach,
  and what each one holds. This sheet is the grammar; that one is the contents.

- `concepts/pages/page-variables.md` — declaring/reading variables, the
  reachability fence (which context sees which variables).
- `concepts/functions.md` — the `functionBody` contract; `{{ … }}`
  inline inside a function body.
- `concepts/data-sources.md` + `concepts/data-source-output-schema.md` —
  the `e_<dsId>['data']…` shape and how to find the path.
- `ai-editing/condition-objects.md` — bindings as the `property` leaves of a
  condition tree (and the CODE proof that binding text is real JavaScript).
- `actions/control-block-method.md` — calling a block's methods with `()`.
=== concepts/interface-record/application-variants ===
---
title: "App variants — named app variants, and the active one that is not stored anywhere"
type: reference
surface: concept
---

# App variants

`appVariants` are maker-defined named versions of one mobile app — "Primary"
and "Secondary", say — that bindings can branch on. Read the name carefully:
this is `appVariants`, not `appVariables`. They differ by one letter and have
nothing to do with each other, and `appVariables` is a dead key on this
record besides (see `concepts/interface-record/app-settings`). They are also
unrelated to DEVICE variants (`deviceDetails.base`), which are screen sizes.

```json
"appVariants": {
  "enabled": true,
  "variants": [
    { "key": "primary", "label": "Primary", "isDefault": true },
    { "key": "secondary", "label": "Secondary" }
  ]
}
```

Note that the seed omits `isDefault` on the second row even though the type
declares it required. Absent means not-default.

The settings panel is shown only when `manifest.type === MOBILE`,
and the runtime only exposes variants to bindings on a MOBILE app.
On any other app type the feature is inert — and `update_app_settings`
REFUSES the `appVariants` panel on a non-MOBILE app rather than warning,
so do not try it there.

## Changing them: `update_app_settings`, panel `appVariants`

Read the stored block with `get_app_settings` (`panel: "appVariants"`) and
write it with `update_app_settings` (`panel: "appVariants"`). The panel holds
two keys:

- `enabled` — the toggle.
- `variants` — the whole list. A write REPLACES it, so read first and send
  every row to keep.

```json
{
  "panel": "appVariants",
  "values": {
    "enabled": true,
    "variants": [{ "key": "primary", "label": "Primary", "isDefault": true }]
  }
}
```

What the tool does for you, and what it refuses, all matching the builder:

- A row the write ADDS is given an `__id` (`row_…`), the same id the
  builder's table mints for a row added by hand; a saved row keeps the id it
  has, so editing a label does not create a second row. A saved row that has NO
  `__id` — one stored before the builder stamped ids — is left without one, so
  the same saved row never ends up with two ids. Two rows sharing an
  `__id` are edited and deleted together in the builder, so a repeated one is
  replaced with a fresh id.
- Every row needs a non-empty `key` and `label`; `isDefault` is optional.
  The auto-generate-a-key-from-the-label rule above is form-side, so a write
  that supplies no key is refused rather than filled in.
- A `key` must match the builder's own rule — letters, digits and underscores
  only — and no two rows in the list may share one. A key outside that is
  refused, not stored.
- A row that is already saved keeps its `key`. The builder stops offering the
  key input once a row is persisted, and a binding names the key as free text
  with nothing to check it against, so a rename would break those bindings
  silently. To change a key, send the new variant and leave the old row out of
  the same write.
- `variants` is never cleared with `null`: the mobile runtime maps over the
  array on every page context build. Send an empty list to remove every variant
  instead.
- The list is always stored beside `enabled`. A write that names only the
  toggle seeds `variants: []`, so the block is never left in a shape the
  builder cannot produce.

Writing the list does not turn the feature on by itself, unlike the panel's
Save (which sends `enabled: true` with it): send `enabled` in the same write
when you mean to switch it on.

## The ACTIVE variant is not on any entity

Which variant a given visitor currently sees lives in that visitor's browser
local storage, under the key `<interfaceRecordId>.appVariant`.

It is per-viewer and per-browser. It is not app configuration, it is not
saved with the app, and it does not deploy. Resolution at runtime: the stored
value if it still matches a defined variant, else the variant with
`isDefault`, else the first variant in the list. When
`appVariants.enabled` is false, only that default fallback is used.

Reading or writing "the active variant" is touching a viewer's local UI
state, not the app. Say so rather than presenting it as a config change.

## Keys are the contract, and nothing checks them

A variant `key` is what bindings compare against, always as a free-text
string inside an expression, for example:

```
{{ interfaceRecord['appVariants']['activeAppVariant'] === 'primary' ?...:... }}
```

In the binding context the shape is
`interfaceRecord.appVariants.{variants, activeAppVariant}` where `variants`
is an OBJECT keyed by variant key, not the stored array.

There is NO structural reference to a variant key anywhere else. A search of
the block definitions and the page type finds zero references to
`appVariant`. Unlike a page slug — which at least has `entityDetailsMap` to
check against — a stale `'primary'` buried in some block's binding on some
page simply stops matching, silently, with nothing to flag it.

So renaming or deleting a variant key is a rename with no rename tool and no
safety net. Treat it as a breaking change, search the app's bindings for the
old key first, and say plainly that the check is textual.

The builder makes keys effectively immutable after the first save: the set of
already-persisted keys is passed into the table, and a row whose key is in
that set stops being editable.
A key left blank is auto-generated from the
label — lowercased, non-alphanumeric runs collapsed to `_`, prefixed with
`v_` if it would start with a digit, and suffixed `_1`, `_2` until unique.
That generation is form-side, not a schema default: a write that supplies no
key gets no key.

## The enable toggle can store an empty list

Toggling the feature on writes `{enabled: true, variants: <whatever was
already stored, else []>}` — the default two rows are only put into the
panel's local state, not into the record.
The rows are persisted on the panel's Save.
So `{"enabled": true, "variants": []}` is a real,
reachable stored state and means the feature is on with nothing defined.

## Common mistakes

- **Typing `appVariables` when you mean `appVariants`.**
- **Confusing an app variant with a device variant.** One is a business
  variant, one is a screen size.
- **Looking for the active variant on the record or a page.** It is in the
  viewer's local storage.
- **Renaming or deleting a variant key casually.** Bindings reference it as
  free text with no guard rail.
- **Writing a variant with no `key`.** The auto-generation is form-side only.
- **Assuming `enabled: true` means variants exist.** The list can be empty.

## See also

- `concepts/interface-record/app-settings` — the record overview, the
  `appVariables` dead key, and the app-type gating rule.
- `concepts/interface-record/identity-and-type` — `deviceDetails.base`, the
  other "variant".
=== concepts/interface-record/app-navigation ===
---
title: "App navigation — the menu, the home page, and the routing maps that must agree"
type: reference
surface: concept
---

# App navigation on the interface record

> **On a MOBILE app, read `concepts/interface-record/mobile-navigation` first.** The phone reads
> only `appearance.SM`, has one navigator (bottom tabs, drawer or none), and ignores most of what
> this sheet says about menus and appearance. The item grammar below still applies.

`properties.navigation` is the app's menu plus the page it opens on. It lives
only on the interface record — no page carries any of it.

```json
"navigation": {
  "primary": [],
  "secondary": [],
  "defaultPageId": "e_6a566c9caa47c9644b0d47a7",
  "appearance": { "SM": {...}, "MD": {...}, "LG": {...}, "XL": {...} }
}
```

| Key | Shape | Notes |
|---|---|---|
| `primary` | `NavItem[]`, REQUIRED | the main menu |
| `secondary` | `NavItem[]?` | the secondary strip (this is where a user menu lives) |
| `defaultPageId` | value-or-condition over a page id | the app's home page for signed-in visitors |
| `defaultPublicPageId` | value-or-condition over a page id | the home page for public visitors |
| `pageTransition` | `SLIDE_HORIZONTAL` · `FADE` | web only, one value for the whole app; written by `set_navigation_style` |
| `appearance` | per-breakpoint map, `XL` `LG` `MD` `SM` | a DERIVED shadow, see below |
| `basePath` | string | never write it here; the live one is `properties.basePath` |

`defaultPageId` and `defaultPublicPageId` are the ONLY home-page setting
anywhere. Either holds a plain page id, or a RULE object that picks the home
page per visitor:

```json
{
  "conditionalValueFilters": [
    { "propertyValue": "<page id for admins>",
      "conditions": { "type": "filter", "payload": { … } } }
  ],
  "defaultValue": "<page id for everyone else>"
}
```

Read it first-true-wins: the branches are evaluated in order and the first
whose condition holds gives the page; `defaultValue` is the otherwise page, and
it is REQUIRED — a visitor no branch matches opens no page at all without it, so
`apply_navigation_edits` refuses a rule that leaves it out. Each branch is
`{propertyValue: <page id>, conditions: <condition object>}`, and a branch of
any other shape resolves to nothing, so it is refused too. A branch's
`conditions` is the same condition object as everywhere else
(`ai-editing/condition-objects`), evaluated against the visitor's context, so a
rule keyed on `{{ userContext… }}` is how an app lands admins on one page and
everyone else on another. Every page id the rule names — each branch's
`propertyValue` and the `defaultValue` — must be a page of this app, and the
builder only offers pages with a static address as a default page.

`primary` is required and is read unguarded by the sync helpers. A record
that has never had navigation configured can carry `navigation` with no
`primary` array, and the path sync throws on it rather than returning an
empty result.
Check the shape before writing.

## The nav item grammar

Every item is a discriminated union on `type`, and every variant shares
`{id, name, permissions?, breakpointVisibility?, showNestedDetails?}`.

| `type` | Its own fields | Notes |
|---|---|---|
| `PAGE` | `pageId`, `slug`, `path?`, `pageParams?`, `pageInputs?`, `icon`, `activeIcon?` | `slug` and `path` are DERIVED from the linked page; `path` is left out when it equals the slug (a page at the root) |
| `URL` | `url`, `openInNewTab?`, `icon`, `activeIcon?` | external or absolute link |
| `MODULE` | `moduleId`, `slug`, `pageInputs?`, `icon`, `activeIcon?` | also writes `entityDetailsMap`, see below |
| `GROUP` | `items: NavItem[]`, `icon`, `activeIcon?` | nests, recursively |
| `USER_MENU` | `profilePage?`, `menuItems?` | `menuItems` may be URL, PAGE, BUTTON, LANGUAGE_SWITCHER or COLOR_SCHEME_SWITCHER items |
| `ACTION` | `action?: 'showNotifications' \| 'showHelp'`, `icon`, `activeIcon?` | a built-in behavior, not a link |
| `BUTTON` | `interactions?: {events?}`, `icon` | runs actions on click |
| `COLOR_SCHEME_SWITCHER` | — | light/dark toggle |
| `LANGUAGE_SWITCHER` | — | needs `locale.supportedLocales` to be non-empty to do anything |

The fields the edit form actually keeps per type are narrower than the union
in one place worth knowing: a `BUTTON` item keeps no `activeIcon`, and a
`USER_MENU` item keeps no `icon` or `permissions`.

Required fields, per the edit form's own schema: every item needs `type`,
`name` and `icon`; a `PAGE` item also needs `pageId`; a `URL` item needs
`url`; a `MODULE` item needs `moduleId` AND `slug`; a group needs `name` and
`icon`.

## Working with it through the tools

Read with `get_navigation`. It returns `primary`, `secondary`, `defaultPageId`
and `defaultPublicPageId` as stored, and one `destinations[<pageId|moduleId>]`
entry per PAGE or MODULE item: the destination's address (`path`, e.g.
`/orders/:orderId/details`), its `:` segment names (`params`), and the
`inputs` it declares. Those two lists are the ONLY legal keys for
`pageParams` and `pageInputs` on that item. It also returns `navigationBar`
per breakpoint and `modules`, this app's MODULE pages. The rest of
`appearance` is not returned.

Write with `apply_navigation_edits`, a batch of ops in order: `addItem`,
`updateItem`, `removeItem`, `moveItem`, `setDefaultPage`,
`setDefaultPublicPage`. `setDefaultPage`'s `pageId` and
`setDefaultPublicPage`'s take a plain page id OR the rule object above — so
`{op:'setDefaultPage', pageId:{conditionalValueFilters:[…], defaultValue:'…'}}`
is how the home page depends on a condition. `setDefaultPublicPage` also takes
`pageId: null` to clear it. Nothing is written if any op is refused.

What the tool does for you:

- gives every new item its id, nested items included: a `nav_` id, or the
  builder's fixed id for the one-of-a-kind items (see Reserved item ids);
  re-derives `slug` and `path` of EVERY PAGE item in the
  menu from where its page lives now (values you send for either are
  ignored), and re-derives `appearance` once over the finished tree. `path` is
  left out when it equals the slug, as the builder stores a page at the root;
  the link opens `path`, else `slug`;
- refuses an `icon` or `activeIcon` that is neither a name in the icon
  registry nor a picture address (`/…`, `https://…`, `data:…`): the menu would
  draw nothing for it. The refusal lists the icon names that contain what you
  sent; resolve names with `get_icon_options`;
- refuses a `pageId` outside this app, or a page the host cannot read — a
  default page's rule included, where EVERY page id it names is checked. So a
  menu entry comes AFTER its page: create the page with `create_pages` first,
  then add the item that opens it;
- checks `pageInputs` against the destination's `inputs`: an undeclared name
  or a literal of the wrong type is refused; a required input you leave out
  is a warning, because the page may default it;
- checks `pageParams` against the destination's `params`: every `:` segment
  needs one non-empty literal `{key, value}` row, and an unknown or repeated
  key is refused. A PAGE whose address has segments cannot be added without
  them — an unresolved segment renders the item as an invalid link;
- refuses `pageParams` on a MODULE item. Module navigation reads only `slug`
  and `pageInputs`.

Both values are substituted LITERALLY at render time — `pageParams` into the
address, `pageInputs` into the query string. The builder's picker offers a
`{{ }}` binding for them, but navigation never evaluates one: the binding text
itself becomes the value. The tool refuses a binding in either.

In an `updateItem` patch, `pageInputs: null` and `pageParams: null` clear the
value. Re-pointing an item at another page checks its old `pageParams`
against the NEW address, so clear them in the same patch.

Example — a nav item into an order page whose address is
`/orders/:orderId/details` and which declares a `tab` input:

```json
{ "op": "addItem", "item": {
  "type": "PAGE", "name": "Latest order", "icon": "SvgPackage",
  "pageId": "e_6a5…", "pageParams": [{ "key": "orderId", "value": "42" }],
  "pageInputs": { "tab": "summary" } } }
```

What `pageInputs` and `pageParams` mean on the receiving page is in
`concepts/data-binding/page-inputs` and `concepts/pages/page-parameters`.

## Reserved item ids

Three ids are magic and are matched by STRING, independent of `type`. Never
invent a second item with one of these ids, and never rename an existing
one's id. `apply_navigation_edits` gives them for you: a `USER_MENU` is always
`userMenu` and the `showNotifications` ACTION is always `notifications`, and
a `LANGUAGE_SWITCHER` or `COLOR_SCHEME_SWITCHER` takes its type name as its
id, as the builder's add menu does. Send no id for these.

| id | Meaning |
|---|---|
| `userMenu` | the user menu is found by this id, and is force-sorted last |
| `notifications` | force-sorted second-to-last, just before `userMenu` |
| `BRAND_NAVIGATION` | the brand/logo item at the head of `primary`; its name and logo are read off the record, not off the item |

## New items are scaffolded, not hand-written

A new nav item id is `nav_` plus a 5-character generated suffix.

A new PAGE item is seeded as
`{type:'PAGE', id, name:'<the panel's item label> N+1', icon/activeIcon: a
random matched icon pair, pageId: the app's default page, slug: that page's
slug, url:''}`, and a new group as
`{type:'GROUP', id, name:'Nav Group N+1', icon/activeIcon, items:[]}`, where N
counts the existing non-group items or groups respectively.

That seeding, the id generation and the icon pairing are the builder panel's.
Through `apply_navigation_edits` the agent supplies `type`, `name`, `icon`
and the target (`pageId`, `moduleId` plus `slug`, or `url`); the id, a PAGE
item's `slug` and `path`, and the `appearance` entry are the tool's.

## `appearance` is a derived shadow — except its `navigationBar`

`primary` and `secondary` are canonical. `appearance` mirrors them per
breakpoint (`XL`, `LG`, `MD`, `SM`)
so each size can hide,
reorder and restyle the same items. A real record's per-breakpoint entry
carries `{primary, secondary, navigationItem, navigationBar, styles}`.

`navigationBar` is the one part that is NOT a mirror. It holds where the bar
sits (`position`), its Position Type (`type`: `fixed`, or `floating` with the
`floatingOffset` it draws at) and what draws it (`navigatorType`,
`navigatorModuleId`) — settings in their own right, derived from nothing,
written by `set_navigation_style` and read back by `get_navigation`. A
`floating` bar is legal wherever the bar sits: the panel offers it at `top` on
XL and at every position on MD and LG, and the container draws it there. The
tool writes the same inset, border and padding the builder adds on that
change. The rest of the entry is rebuilt on every content save, so nothing
read there is a fact to act on.

The page transition is not per breakpoint: `pageTransition` sits at the top of
`navigation`, one value for the whole app, and `set_navigation_style` writes it
the same way. Neither it nor `type` exists on a mobile app, whose bar is drawn
by the drawer or the bottom tabs.

The builder re-derives `appearance` through `syncNavigationAppearance` after
EVERY navigation-content change: it drops appearance entries whose ids no
longer exist, appends entries for new items, keeps a user's manual reorder
where one was recorded, force-sorts `notifications` and `userMenu` last, and
drops `appearance.userMenu` entirely when the USER_MENU item is removed from
`secondary`.

Editing `primary` or `secondary` WITHOUT that re-derivation leaves dangling
ids and missing entries in `appearance`, and the new item is then invisible
at every breakpoint. This is tool-side: whatever writes nav items must run
the same sync.

## A module can draw the bar instead of the platform

`set_navigation_style` picks, per breakpoint, whether the platform's own bar
draws the navigation (`standard`) or a MODULE of the app does (`custom`). The
module replaces the CHROME, not the menu: items still live in `primary` and
`secondary`, and the module reads them through
`interfaceRecord['navigation']`.

Two shapes, because the runtime checks two different things:

| Where | What makes it custom |
|---|---|
| web `XL` `LG` `MD` | `navigatorType: 'Custom'` |
| `SM`, and a mobile app anywhere | `navigatorModuleId` being set, whatever the type says |

So going back to `standard` has to DELETE `navigatorModuleId`: writing
`navigatorType: 'Standard'` over it leaves the phone still custom. And a
mobile app is never given `navigatorType: 'Custom'` — that would wipe the
Drawer or Bottom-tabs choice the attached module was built for.

`custom` with no module is refused. On web it switches the platform's bar off
and leaves nothing drawing it: a blank strip, no error. For the same reason
`get_navigation` warns when an attached module no longer exists.

A `createModule` seeds a working bar for the position the breakpoint already
uses — a side rail, a top bar and a bottom bar are three different designs —
and attaches it in the same write, so a module is never created-but-attached-
to-nothing. Asking for one across breakpoints whose bars sit in different
places is refused: one seed cannot be two designs.

## Menu links follow their page

When a page's slug or folder changes, `syncNavigationPagePaths` rewrites
`slug` and `path` on every PAGE item in `primary` and `secondary`, inside
`GROUP.items` and inside a `USER_MENU` item's `menuItems`. Page creates,
`update_pages`, `update_page_paths` and every `apply_navigation_edits` save
run it.

A PAGE item can still hold an old address if something wrote the page's
address without it. `get_navigation` names such an item in `warnings`; any
`apply_navigation_edits` save repairs it.

## MODULE items write a second place

Saving a nav item of `type: 'MODULE'` writes the module's slug in TWO places
in the same operation: the item's own `slug`, and
`entityDetailsMap[moduleId] = {slug, type: 'MODULE'}`. If the item's
`moduleId` changed, the OLD module's entry is deleted first.

The slug rule: switching an existing item's type TO `MODULE` seeds
`slug = <the nav item's own id>`; otherwise `slug = <the form's slug> ||
<the nav item's id>`.

Deleting a MODULE item has to clean its `entityDetailsMap` entry up too. The
builder does that automatically on every navigation-content edit: it keeps
every PAGE entry unconditionally and drops any MODULE entry whose module is
no longer referenced anywhere in `primary` or `secondary` (recursing into
groups).

## One nav item reaches outside `navigation` entirely

An `ACTION` item with `action: 'showNotifications'` also writes
`properties.notifications.tags` on the record in the same save.
Editing that item is a two-key change, not a menu-only change.

A PUBLIC app drops that item at render time, next to `userMenu`:
notifications are a per-user inbox, so an anonymous visitor has none to
open. The same holds for one nested inside a group, at any depth; a group
left with no items is dropped with it. Writing it for a public app is not
an error — the entry and its tags stay saved — but nothing of it shows
until the app is private again.

## The routing maps and the drift guard

Four maps on the record index the app's pages. `entityDetailsMap` is the
canonical one:

```json
"entityDetailsMap": {
  "e_6a566c9caa47c9644b0d47a7": { "slug": "homepage", "isPublic": false, "type": "PAGE" }
},
"interfacePageIdVsSlugMap": { "e_6a566c9caa47c9644b0d47a7": "homepage" },
"publicPageIds": [],
"paths": { "f_root": { "id": "f_root", "segment": "", "children": [...], "path": "/" } }
```

`interfacePageIdVsSlugMap` and `publicPageIds` are mirrors of
`entityDetailsMap`, and are still written on every page-settings
save. Read
`entityDetailsMap`; do not read that pair.

But the SAVE-TIME GUARD still reads `interfacePageIdVsSlugMap`. Before the record is
persisted, the builder compares every live page's slug against
`interfacePageIdVsSlugMap` and treats a missing entry, an empty entry or a
stale entry as drift.

On drift it does NOT immediately block. It first REPAIRS: it rebuilds
`interfacePageIdVsSlugMap` from the live page list and rebuilds the PAGE
entries of `entityDetailsMap`, preserving every non-PAGE entry.
Only if drift SURVIVES the repair — which happens exactly when some page has
a genuinely empty slug — does it show an error and abandon the save.

Two consequences:

1. The repair lives in the builder's own save path. A write that reaches the
   record by another route does not get it for free. Whatever writes a page
   slug or `entityDetailsMap` has to write the maps together in one
   operation, or run the same repair.
2. An empty page slug is the one thing that hard-blocks. Everything else
   self-heals on the next builder save.

The page half of this — which settings land on the page and which on the
record, and the whole-form-overwrite trap — is in `ai-editing/page-settings`.

## Common mistakes

- **Adding an item to `primary` and stopping there.** `appearance` must be
  re-derived or the item shows up nowhere.
- **Hand-writing a nav item id.** Ids are generated with the `nav_` prefix.
- **Hand-setting `slug` or `path` on a PAGE item.** Both come from the page;
  the write tool stamps them and ignores what you send.
- **Reading a PAGE item with no `path` as broken.** A page at the root is
  stored with only its slug. A stale address is the one `get_navigation`
  names in `warnings`.
- **Guessing a `pageInputs` key or a `pageParams` key.** Read them off
  `get_navigation.destinations`; a name the destination does not declare is
  refused, and a `{{ }}` in either value is stored as text, never evaluated.
- **Reusing `userMenu`, `notifications` or `BRAND_NAVIGATION` as an id.**
- **Adding a MODULE item without its `entityDetailsMap` entry**, or removing
  one without cleaning it up.
- **Reading `interfacePageIdVsSlugMap` or `publicPageIds` as the truth.**
  They are mirrors; `entityDetailsMap` is canonical. The save-time
  drift check is the one thing that still reads that map.
- **Looking for the home page on a page.** It is `navigation.defaultPageId`.
- **Building a `LANGUAGE_SWITCHER` item on an app with one locale.** It
  renders nothing useful — see `concepts/interface-record/app-settings`.

## See also

- `concepts/interface-record/mobile-navigation` — tabs, drawer, the navigator module on a MOBILE app

- `concepts/interface-record/app-settings` — the record overview, the
  ownership split, and the locale set a language switcher depends on.
- `concepts/interface-record/identity-and-type` — `entityDetailsMap[].type`
  and its three lookalike enums.
- `ai-editing/page-settings` — the page half of every routing write.
- `concepts/data-binding/page-inputs` — what a `pageInputs` value becomes on
  the destination page.
- `concepts/pages/page-parameters` — `:segment` values versus query inputs.
=== concepts/data-binding/interface-record/navigation ===
---
title: 'interfaceRecordNavigation — the app’s navigation tree, and which item the visitor is on'
type: reference
surface: context
partOf: concepts/data-binding/interface-record
generatedFrom: packages/carbon/src/no-code/hooks/computeContext/entities/interfaceRecordNavigation/ai/validate.ts
instead: location, pageParams
---

# interfaceRecordNavigation — the app’s navigation tree, and which item the visitor is on

## Identity

<!-- gen:identity source=sheet input -->
- **Name:** `interfaceRecordNavigation` — a bare name, reached without an id.
- **Holds:** the app’s navigation tree, and which item the visitor is on.
- **Read as:** `{{ interfaceRecord['navigation']['activeItem']['activeItemId'] }}`
- **Not to be confused with:** `location`, `pageParams`.
<!-- /gen -->

## Reading it

<!-- gen:authored-reading-it source=knowledge.ts -->
Reached through the app entity, not on its own: every path here hangs off
`interfaceRecord['navigation']`. There is no bare `navigation` name in scope.

It is a TREE, not a list. `items.primary` and `items.secondary` hold nav items, and an item of
type `GROUP` carries its own `items` of the same nine types — so a group can hold a group.
Anything that walks this has to recurse.
<!-- /gen -->

## Members

<!-- gen:members source=validate.ts -->
A `{{ }}` binding is read at every key except where `Binding` says `no`, and it SATISFIES that key's grammar. A binding at a `boolean` key is legal: what is stored is an expression, and the grammar describes what it resolves to.

| Path | Grammar | Binding | Required | Notes |
|---|---|---|---|---|
| `activeItem` | object |  |  | Two members, `activeGroupId` and `activeItemId`, each a string or NULL. They are derived from the current address, so they change as the visitor navigates without anything re-fetching. |
| `dimensions` | object |  |  | The nav’s `height` and `width` as numbers of pixels, read from the size the maker SET on a custom menu. Nothing measures the rendered nav, so this is configuration and it is there from the first paint. It is written only for an app using a custom navigation module — an ordinary menu has no `dimensions` at all. |
| `items` | object |  |  | The nav tree, in up to four buckets. `primary` and `secondary` are always lists of items. `brand` and `user` are added on WEB apps only — never on a mobile app, whatever that app has configured — and their shape is not fixed the way a nav item’s is. |
| `items.primary` | list |  |  | The main nav list. Every entry is a nav item, and an entry of type `GROUP` carries its own `items` list, so reading this as a flat list misses everything nested. The branding entry is pulled out of this list into `brand` before it reaches a binding, so an app with branding configured has one fewer entry here than its saved menu does. |
| `items.secondary` | list |  |  | The same item vocabulary as `primary`, in the app’s secondary nav slot. The user-menu entry is pulled out of this list into `user` before it reaches a binding, so it is NOT in here even on an app that has one. |
| `items[].action` | enum-closed: showNotifications, showHelp |  |  | Only on an `ACTION` item, and these two values are the whole set. |
| `items[].id` | text |  |  | On every arm. This is what `activeItem.activeItemId` matches against, so it is the key to compare when highlighting the current item. |
| `items[].items` | list |  |  | Only on a `GROUP` item, and it holds the SAME nine-type vocabulary — so a group can hold a group. Anything walking this structure recurses or misses items. |
| `items[].menuItems` | list |  |  | Only on a `USER_MENU` item, and it accepts a RESTRICTED subset — `URL`, `PAGE`, `BUTTON`, `LANGUAGE_SWITCHER` and `COLOR_SCHEME_SWITCHER` only. The other four types are not legal inside it. |
| `items[].name` | text |  |  | The label, on every arm. Free text a maker typed. |
| `items[].onClick` | any |  |  | Only on a `BUTTON` or an `ACTION` item, and it holds a FUNCTION, not data. An `ACTION` item always has one; on a `BUTTON` item it is optional, so it can be missing there. A binding that reads it gets the function itself, which renders as nothing useful. |
| `items[].type` | enum-closed: URL, PAGE, MODULE, GROUP, USER_MENU, ACTION, COLOR_SCHEME_SWITCHER, LANGUAGE_SWITCHER, BUTTON |  |  | The discriminator, and the only reliable way to know which other keys an item has. Every arm carries `id` and `name`; everything past that is per type. |
| `notifications` | object |  |  | Two members: `isPanelOpen` and `unreadCount`. This is the nav’s own notification state, not the notification entity itself. It is written for every WEB app with both members defaulted — `false` and `0` — so its presence says nothing about whether a notification panel was configured. |
<!-- /gen -->

## Availability

<!-- gen:availability source=validate.ts -->
Unless a row below says otherwise, every member is present in page, app, and the server-built context, on web and mobile, when reading or acting, filled by the time any binding runs.

| Member | In which context | Platform | Mode | Filled |
|---|---|---|---|---|
| `notifications` | page, app, and the server-built context | web only; absent on a mobile app | reading or acting | by the time any binding runs |

- `items.primary` — an empty list on an app with no primary nav, never undefined.
- `items.secondary` — an empty list, never undefined.
- `dimensions` — undefined, silently, on every app that does not use a custom navigation module — which is most of them.
- `notifications` — undefined on a mobile app, where the whole object is skipped — so a badge bound to `unreadCount` renders nothing there and nobody is told.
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
**highlight the nav item the visitor is on**

```
{{ interfaceRecord['navigation']['activeItem']['activeItemId'] === b_link1['id'] }}
```

**show a badge when there is unread activity**

```
{{ interfaceRecord['navigation']['notifications']['unreadCount'] > 0 }}
```

**read the first primary item’s label**

```
{{ interfaceRecord['navigation']['items']['primary'][0]['name'] }}
```
<!-- /gen -->

## Writing it

<!-- gen:writing-it source=knowledge.ts -->
Read only. No action writes this; the platform assembles it and a binding reads what it finds.
<!-- /gen -->

## Notes

<!-- gen:authored-notes source=knowledge.ts -->
**Check `type` before reading anything else.** The nine item types share only `id` and
`name`. `url` exists on a URL item, `pageId` on a PAGE item, `moduleId` on a MODULE item, and
reading the wrong one gives nothing back with no complaint. This is the mistake this sheet exists
to prevent.

**`activeItem` uses null, not absence.** Both `activeGroupId` and `activeItemId` are a string or
`null`. Nothing selected reads as `null`, so a check for undefined never fires and the branch
meant for "nothing selected" never runs. Compare against `null`, or just test truthiness.

**Two item types hold a live function.** A BUTTON and an ACTION item carry `onClick`, which is the
handler the nav runs rather than data about it. Bind to it and you get a function, which renders
as nothing and takes the surrounding text with it.

**A USER_MENU's `menuItems` is a narrower vocabulary** than the top level: URL, PAGE, BUTTON,
LANGUAGE_SWITCHER and COLOR_SCHEME_SWITCHER only. The other four types cannot appear inside one.

**Three members are decided by web-vs-mobile, not by configuration.** `items.brand`,
`items.user` and `notifications` are built for web apps and skipped entirely on mobile. On web
`notifications` is always there with `isPanelOpen` false and `unreadCount` zero until something
reports otherwise, so its presence proves nothing — and on mobile a badge bound to
`unreadCount` renders nothing at all, with no warning.

**`dimensions` is a setting, not a measurement.** It is the size the maker set on a custom
navigation module, read straight from the saved appearance. Nothing measures the rendered nav, so
it does not "fill in later" — it is either there from the first paint or never. An ordinary menu
has no `dimensions` at all.
<!-- /gen -->

## Common mistakes

<!-- gen:mistakes source=validate.ts -->
- `activeItem` — Testing them for undefined. Nothing selected reads as `null`, not missing, so an `undefined` check never fires and the branch meant for "nothing selected" never runs.
- `dimensions` — Assuming the two numbers are real numbers. The size is stored as a CSS value and converted with a plain number parse, so a size held as a class name rather than a pixel value (`h-auto`, which is what the built-in default carries) converts to `NaN`. `NaN` is not undefined, so it passes the presence check, lands in the object, and renders the text "NaN" at the visitor. Test the number itself, not just that `dimensions` exists.
- `items[].items` — Treating the nav as a flat list. A `GROUP` hides its children here, so a count or a search over `primary` alone silently under-reports on any app with grouped nav.
- `items[].onClick` — Binding to it expecting a label or a target. It is the handler the nav runs, so a read produces a function and the surrounding text renders empty.
- `items[].type` — Reading `url` or `pageId` without checking `type` first. Only a `URL` item has `url` and only a `PAGE` item has `pageId`, so the same read gives nothing on the item beside it and nothing reports the miss.
<!-- /gen -->

## Beyond the keys

<!-- gen:authored-beyond source=knowledge.ts -->
**Counting nav items.** `items.primary.length` counts top-level entries only,
and it is not the saved menu's length either way. Every GROUP hides its children in its own
`items`, so on an app with grouped nav that number is smaller than what the visitor sees; and the
branding entry has already been lifted out of `primary` into `brand` (as the user-menu entry has
been out of `secondary` into `user`), so both lists are one shorter than what the maker saved.
Sum the groups too, or say plainly that the number is top-level.

**Telling "which page am I on" apart from "which nav item is highlighted."** They are different
questions with different answers. The address is `location`; the highlighted item is
`activeItem`, which is derived from the address and can be null while the address is perfectly
valid — a page reached by a link that is not in the nav has no active item at all.

**Reading the brand or user slots.** `items.brand` and `items.user` exist on web apps only, and
their shape is not fixed the way a nav item's is. On web, `brand` is always built even when
nothing is configured — it is then just the app's name and two empty-string logo URLs — while
`user` is genuinely missing when the secondary strip has no user menu. Test before reading in,
and for `brand`'s logo test for an empty string rather than for absence.
<!-- /gen -->

## See also

<!-- gen:see-also source=sheet input + aliases -->
- `concepts/data-binding/binding-context.md`
- `concepts/data-binding/interface-record.md`
<!-- /gen -->

