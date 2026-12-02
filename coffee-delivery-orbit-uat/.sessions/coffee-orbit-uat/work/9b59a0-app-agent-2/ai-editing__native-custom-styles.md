
---
title: 'Native custom styles — JSON grammar for appearance styles'
type: reference
surface: concept
platform: native
---

# Native custom styles

On a MOBILE app the custom-style object is stored as JSON TEXT in `additional.customCSS`. That is
what the builder's Custom Styles panel writes, and what the phone reads: at save and again at page
load the platform parses that text into `appearance.customStyles`, and DELETES
`appearance.customStyles` when `additional.customCSS` is absent. On a MOBILE app, write
`additional.customCSS` instead of `appearance.customStyles`: the platform rebuilds
`appearance.customStyles` from it. Store the object there as a JSON string; a value written to
`appearance.customStyles` on its own is discarded before the phone renders it. A block sheet that
says "`customStyles: { … }`" means that object, stored this way.

A block the builder already saved carries a stored `appearance.customStyles`, and the phone reads
that stored object before the text. Setting `additional.customCSS` through these tools also
refreshes `appearance.customStyles` from the new text (and unsetting it removes both), so the phone
sees the change at once; never write `appearance.customStyles` by hand.

The text must be strict JSON. Use React Native style keys and unitless numbers, for example
`"padding": 16`. Write a colour as a raw value, or as a theme variable such as
`"color": "var(--text-primary)"`, which the phone reads from the active theme and follows in light
and dark. A fallback after a comma, `"var(--brand-accent, #1570EF)"`, is used when the theme does
not define the variable; a key whose variable the theme lacks and has no fallback is dropped from
the styles. Comments, trailing commas, CSS units such as `"16px"`, other CSS syntax and
design-system token ids such as `text-primary` all leave the custom styles unapplied.

**Write it pretty-printed.** The text is read by people too: someone debugging a screen opens
`additional.customCSS` and has to find one key in it. Store it as `JSON.stringify(value, null, 2)`
would print it — one key per line, two-space indent, nested objects such as `input` or `label`
opened on their own lines:

```json
{
  "flex": 1,
  "input": {
    "height": 56,
    "paddingHorizontal": 16
  }
}
```

`apply_page_edits` pretty-prints the `additional.customCSS` it stores, so a compact string sent
through it lands readable; read it back with `get_blocks` to see what landed.
Write it readable anyway, so the value you send and the value stored look the same.

Each native block owns its allowed keys. Read that block's sheet before writing this object: a key
that another block supports can be ignored here.
