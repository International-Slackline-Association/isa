---
type: explanation
title: "Languages"
description: "What stays English in the account app and its emails; the profile language field: what empty and en mean, why it takes any language."
---

# Languages

Why the apps are multilingual and how: [languages in the web apps](/docs/engineering/languages.md).

English only, decided:

- The Terms of Use and Privacy Policy text; their titles and frame are translated.
- The verification email sent at sign-up, which happens on the English-only sign-in page before any language is known.

## The profile language

`language` on the user record is the user's own language, for every ISA app: an app shows it when it can and falls back when it cannot, so the field takes any language, not only the ones our apps show. Empty means English for all ISA apps, where they have nothing else to go on. `en` means English, explicitly chosen.
