# zz-rules-test — add the page Hello to the existing no-code test app

## Requested outcome

The person asked for one small test app on ai-factory.engineering.unifyapps.com, named
zz-rules-test, holding one page named Hello with the heading text "Rules test" and one short
line of text under that heading. The solution zz-rules-test and the app zz-rules-test already
exist on the tenant, so this plan only adds the missing page and checks it. Nothing is
published and nothing is deleted.

## Touches

- app · zz-rules-test · existing
- page · Hello · new

## Contract

- Page Hello: one page in the app zz-rules-test with no objects, no automations and no data sources, left unpublished.
- job · Hello: for anyone checking the rules test, on this tenant, once · answers does the page show the heading Rules test?; does it show one short line of text under it? · main action none · states one steady state · signals none
- design · Hello:
  - lead · Heading: the heading "Rules test" at the top of the page · serves the first answer
  - support · Text line: one short line of plain text under the heading · serves the second answer
- Keep: the app zz-rules-test stays as it is — its name, its PRIVATE WEB config mode, its desktop base variant and its tenant default theme; nothing is added to it besides this page.

## Ready when

The app zz-rules-test holds exactly one page named Hello whose heading reads "Rules test" with
one short line of text under it and nothing else added; the page has no data sources, no
objects and no automations behind it; it is left unpublished; and a reviewer has checked it
against the request from its own two page pictures.
