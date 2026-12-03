---
type: reference
title: isa-users manual operations
description: "What isa-users depends on that CDK does not manage: the API custom domain, the identity stack's stack policy, Cloudflare records, the hosted UI look, groups, SES, app client secrets, and the names other apps use."
---

# Manual operations

Not managed by CDK.

| Item | Where | Notes |
|---|---|---|
| API Gateway custom domain `account-api.slacklineinternational.org` | API Gateway, eu-central-1 | Regional, wildcard certificate of `IsaShared`. Only its base path mapping is in `isa-users-prod-app`. |
| Stack policy of `isa-users-prod-identity` | CloudFormation | Denies `Update:Replace` and `Update:Delete` on every resource. Set by hand after the import. |
| Cloudflare CNAMEs `account`, `account-api`, `images`, `auth` | Cloudflare, slacklineinternational.org | `account` and `images` → the CloudFront distributions of `isa-users-prod-app`; `account-api` → the custom domain's regional name; `auth` → the pool's custom domain. DNS only. |
| Hosted UI CSS and logo | Cognito, pool `isa-users` | Copies in [infra/cognito](/isa-users/infra/cognito/). |
| Group `timeradmin` | Cognito, pool `isa-users` | The timer's. |
| SES identity `slacklineinternational.org` | SES | The sender of the pool, the Cognito trigger and the API, from aws-platform. |
| GitHub label `errors:isa-users` | the monorepo's issues | Created once by hand; the error digest workflow finds its issues by it. |
| SSM `isa-users-service-client-secret` | Parameter Store | Secret of isa-users' own `isa-users-service` client, which calls other ISA services. |
| Each app's client secret | the app | Cognito generates it for the app's `{app}-service` client, and for sign-in clients with a secret (sporthub, slack-rescue-competition, safehigh); handed to the app by hand. |

Names other apps depend on: pool `eu-central-1_iGaYGKeyJ`, its client IDs, the `auth` domain and its token endpoint, the API's `/v1` endpoints and their scopes, the `images` URLs.
