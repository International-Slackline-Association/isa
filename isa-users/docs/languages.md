---
type: explanation
title: "Languages"
description: "Why the account web app and its emails are in several languages with no default one: messages in every language side by side, the type check and checkText, what stays English; the profile language field, what empty and en mean, the language menu versus the profile."
---

# Languages

Most of the users are Western and Latino, so the account web app and its verification email speak their languages.

The goal is that an agent changing a text realizes, deterministically and during its own edit, that the other languages need the same change. So no text has an English default anywhere in the code: English is one column like the others, every text carries all of them side by side, and a missing language or a text written straight into the markup fails the type check or `checkText`, which the build runs before it ships. A fallback, an optional language or a raw string would defeat that.

English only, decided:

- The Terms of Use and Privacy Policy text; their titles and frame are translated.
- The verification email sent at sign-up, which happens on the English-only sign-in page before any language is known.

## The profile language

`language` on the user record is the user's own language, for every ISA app: an app shows it when it can and falls back when it cannot, so the field takes any language, not only the ones our apps show. Empty means English for all ISA apps, where they have nothing else to go on. `en` means English, explicitly chosen.

Web apps go by the language menu first, then the browser, then the profile.

The language menu never changes the profile field: people may try the app in another language in their browser.
