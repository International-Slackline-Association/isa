---
type: index
title: "ISA users"
description: "Entry point for isa-users: ISA accounts and authentication. The Cognito user pool ISA apps sign in with, the users API at account-api, the account web app, profile pictures at images, with its CDK infra."
---

# ISA users

Account and authentication management for the ISA. The Cognito user pool is the login of several ISA apps; the account web app at `account.slacklineinternational.org`, its API at `account-api.slacklineinternational.org`, profile pictures at `images.slacklineinternational.org`.

## Read when

- Touching the user pool, its clients, or sign-up and email verification: [the user pool](user-pool.md): what may never change
- Running locally or deploying: [operating](operating.md)
- What is set up by hand and what other apps rely on: [manual operations](manual-operations.md)
- Changing how the account web app looks: [look and feel](look-and-feel.md): what was decided against
- Changing any text a reader sees, or the profile language: [languages](languages.md): what stays English, what an empty language means
- What is open: [notes](notes.md)

## From higher scopes

- [Languages in the web apps](/docs/engineering/languages.md): every text in every language, no English default
- [Infrastructure rules](/docs/engineering/infrastructure.md): the CDK shape and names `infra/` follows
- [Why one monorepo](/docs/the-monorepo.md): the users and the pool are critical data
- [Errors](/docs/engineering/errors.md): why errors arrive weekly as issues
- [How apps reach ISA services](/docs/engineering/app-access.md): the access list in [config](/isa-users/infra/lib/config.ts) and the `/v1` endpoints are this pattern

## Related scopes

- [ISA brand](/isa-brand/docs/README.md): the web app's colors, fonts and logos come from there
