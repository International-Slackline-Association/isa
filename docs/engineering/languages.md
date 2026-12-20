---
type: explanation
title: "Languages in the web apps"
description: "Why ISA's web apps are in several languages with no default one: every text with all its languages side by side, the type check and checkText in the build, the order a page picks its language in."
---

# Languages in the web apps

Most of the users are Western and Latino, so the account app and SlackMap speak their languages.

The goal is that an agent changing a text realizes, deterministically and during its own edit, that the other languages need the same change. So no text has an English default anywhere in the code: English is one column like the others, every text carries all of them side by side, and a missing language or a text written straight into the code fails the type check or `checkText`, which the build runs before it ships. A fallback, an optional language or a raw string would defeat that.

A web page goes by the language menu first, then the browser, then the user's profile language ([what the field means](/isa-users/docs/languages.md)). The menu never changes the profile: people may try an app in another language in their browser.

What each app keeps English is its own decision, in its docs.
