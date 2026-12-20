---
type: index
title: "SlackMap"
description: "Entry point for slackmap: the world slackline map at slackmap.com, its API at api.slackmap.com, map data at data.slackmap.com and images at images.slackmap.com, with its CDK infra."
---

# SlackMap

The world slackline map at `slackmap.com`: slackliners document their lines, spots and guides, and the slackline groups of the communities map. Its API at `api.slackmap.com`, the map's geojson at `data.slackmap.com`, images at `images.slackmap.com`. Sign-in is the ISA account, from [isa-users](/isa-users/docs/README.md).

## Read when

- Before any change: [the vision](/slackmap/README.md): simplicity is the first principle
- Running it locally, changing the table or the buckets, or setting up a new stage: [operating](operating.md)
- Working on or with test.slackmap.com, or looking at the running app as an agent: [the test stage](test-stage.md): it differs from prod on purpose
- What is set up by hand and what other apps rely on: [manual operations](manual-operations.md)
- Querying or adding to the table: [table design](table-design.md)
- Working on the communities map or groups: [communities](communities.md)
- Touching how shared links display or what search engines see, or the pages CloudFront sends to the API: [link previews and search engines](link-previews.md)
- Answering a usage question: [usage analytics](usage-analytics.md)
- Touching the browser check, the session cookie, the embed or the terms: [data access](data-access.md)
- Touching activations, passes or the activation routes: [activations](activations.md): an anonymous activation must never be tied to a person
- Giving a partner the map data: [giving an app access](/docs/engineering/app-access-steps.md); what partners are told is the [partners page](/slackmap/web/src/app/pages/Partners/index.tsx), kept true with `/v1` and the files
- Changing text a reader sees: [languages](languages.md): what stays English
- Touching how the web app looks: [look and feel](look-and-feel.md): what is SlackMap's own on top of the ISA look
- Touching the 3D view, drawing on the map, the terrain or measured line numbers: [3D mode](3d-mode.md): the data stays 2D, and a saved line's numbers are the server's, always estimated

## From higher scopes

- [Languages in the web apps](/docs/engineering/languages.md): every text in every language, no English default
- [Infrastructure rules](/docs/engineering/infrastructure.md): the CDK shape and names `infra/` follows
- [Why one monorepo](/docs/the-monorepo.md): the map data is critical data
- [Errors](/docs/engineering/errors.md): why errors arrive weekly as issues

## Related scopes

- [ISA brand](/isa-brand/docs/README.md): the web app's fonts, default text, error and warning colors and ISA logos are a copy from there; its main colors stay SlackMap's blue and green, its own product identity
