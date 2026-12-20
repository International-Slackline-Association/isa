import { getGlobalContributorsSummaryFromS3 } from '../../../../core/features/contributors';
import { getMultipleUserDetails } from '../../../../core/features/isaUser';
import { getChangelogsOfGlobal } from '../../../../core/features/mapFeature/changelog';
import { MapFeatureType } from '../../../../core/types';
import countriesJson from '../../../../../data/countryInfoDict.json';

import { Request } from '../../../http';
import {
  constructPaginationResponse,
  destructPaginationQueryParam,
  jsonRoute,
} from '../../utils';

export const getGlobalContributors = async (_req: Request) => {
  const stats = await getGlobalContributorsSummaryFromS3();
  const userDetailsDict = await getMultipleUserDetails(stats.map((s) => s.userId));
  const items = stats.map((s) => {
    const userInfo = userDetailsDict[s.userId];
    const countryName =
      countriesJson[(userInfo?.country ?? '') as keyof typeof countriesJson]?.name;
    return {
      user: {
        fullName: userInfo?.fullname ?? 'Unknown User',
        profilePictureUrl: userInfo?.profilePictureUrl,
        countryCode: userInfo?.country,
        countryName,
      },
      added: s.added,
      updated: s.updated,
    };
  });
  return { items };
};

export const getGlobalActivityChangelogs = async (req: Request) => {
  const { cursor } = destructPaginationQueryParam(req.query);

  const featureTypes: MapFeatureType[] = ['line', 'spot', 'guide', 'group'];
  const featureType = featureTypes.find((t) => t === req.query.type);
  const { changelogs, lastEvaluatedKey } = await getChangelogsOfGlobal({
    limit: 20,
    startKey: cursor,
    featureType,
    createdOnly: req.query.createdOnly === 'true',
  });

  return { items: changelogs, pagination: constructPaginationResponse(lastEvaluatedKey) };
};

export const activityRoutes = {
  'GET /activity/contributors': jsonRoute(getGlobalContributors),
  'GET /activity/changelogs': jsonRoute(getGlobalActivityChangelogs),
};
