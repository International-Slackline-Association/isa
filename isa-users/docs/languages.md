---
type: explanation
title: "Languages"
description: "Why the account web app and its emails are in several languages with no default one: messages in every language side by side, the type check and checkText, what stays English."
---

# Languages

Most of the users are Western and Latino, so the account web app and its verification email speak their languages.

The goal is that an agent changing a text realizes, deterministically and during its own edit, that the other languages need the same change. So no text has an English default anywhere in the code: English is one column like the others, every text carries all of them side by side, and a missing language or a text written straight into the markup fails the type check or `checkText`, which the build runs before it ships. A fallback, an optional language or a raw string would defeat that.

English only, decided:

- The Terms of Use and Privacy Policy text; their titles and frame are translated.
- The verification email sent at sign-up, which happens on the English-only sign-in page before any language is known.
