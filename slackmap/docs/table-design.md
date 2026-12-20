---
type: reference
title: "Table design"
description: "The single-table key layout of the slackmap table: which entity lives under which PK, SK_GSI, LSI and GSI keys (lines, line terrain estimates, line and spot activations and their dates, spots, guides, groups, editors, changelogs, contributor agreements, pass counts, spent passes)."
---

# Table design

| PK                  | SK_GSI                 | LSI                   | GSI_SK      | GSI2           | GSI2_SK                 | GSI3   | GSI3_SK                 |
| ------------------- | ---------------------- | --------------------- | ----------- | -------------- | ----------------------- | ------ | ----------------------- |
| line:{id}           | lineDetails            |                       | type:{type} | country:{code} | featureType:line        |        |                         |
| line:{id}           | lineTerrainEstimate    |                       | line:{id}   |                |                         |        |                         |
| spot:{id}           | spotDetails            |                       | spot:{id}   | country:{code} | featureType:spot        |        |                         |
| guide:{id}          | guideDetails           |                       | guide:{id}  | country:{code} | featureType:guide       |        |                         |
| group:{id}          | groupDetails           |                       | group:{id}  | country:{code} | featureType:group       |        |                         |
| feature:{id}:{type} | featureEditor:{userId} | editorReason:{reason} | type:{type} |                |                         |        |                         |
| feature:{id}:{type} | changelog:{date}       |                       |             | country:{code} | featureChangelog:{date} | global | featureChangelog:{date} |
| user:{isaId}        | contributorAgreement   |                       |             |                |                         |        |                         |
| line:{id}           | lineActivation         |                       | line:{id}   |                |                         |        |                         |
| spot:{id}           | spotActivation         |                       | spot:{id}   |                |                         |        |                         |
| line:{id}           | lineActivationDates    |                       | line:{id}   |                |                         |        |                         |
| spot:{id}           | spotActivationDates    |                       | spot:{id}   |                |                         |        |                         |
| user:{isaId}        | passCount:{yyyy-mm}    |                       |             |                |                         |        |                         |
| pass:{hash}         | spentPass              |                       |             |                |                         |        |                         |
