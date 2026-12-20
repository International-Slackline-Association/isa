---
type: explanation
title: "Data access"
description: "Why slackmap's map data and API sit behind a Cloudflare Turnstile browser check and a signed session cookie; how often a person meets the check; the terms and contributor agreement; the no-safety-critical-use clause; SlackMap as a general data source for third parties with an agreement; embedding the map on other websites."
---

# Data access

The map data is valuable: free for actual humans; scripters need permission.

- **Text is public, geometry is not.** Every page and the sitemap listing them are open on purpose, so search engines can index SlackMap ([why](link-previews.md)).
- **The single file stays.** The map loads all its data in one file so the UI works great. Protection sits on who may fetch it, not on what it holds.
- **The check stays out of a person's way.** A daily visitor met it on almost every visit, which is too annoying. So a session lasts a month and a signed-in person skips it, since the login already shows a person. Accepted with it: an account opens sessions with no check and no cap per account, the network limit and the ISA ID in the logs being enough; and a copied cookie works for a month, since the gate is the human check and the terms, not how long the cookie lasts.
- **Cloudflare stays minimal.** It is a secondary system that complicates things: no Cloudflare rules or code beyond the widget.
- **Nothing more without asking.** No further defence against scraping is added unless asked for.
- **Terms and contributor agreement are standard texts.** SlackMap is free and not critical, so keep them simple.
- **No safety-critical use.** This clause in the terms stays generic. Only safety-critical use is named, with navigation and aviation as examples, because a warning counts where it addresses the risk; no list of individual cases.
- **Any site may embed the map.** Embedding is a way in, approved: free for any site, as long as the logs show which sites embed it and how much. It stays simple: the embed shows only the map, and a click on anything in it opens SlackMap. Its Mapbox cost is accepted.
- **A general data source.** SlackMap stays a general data source: third parties may agree with ISA to collect the line data. Access is free and ISA trusts the case a partner gives; how it uses the data is not ISA's responsibility, aviation included.
