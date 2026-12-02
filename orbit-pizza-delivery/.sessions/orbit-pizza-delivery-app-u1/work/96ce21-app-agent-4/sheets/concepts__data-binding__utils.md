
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
