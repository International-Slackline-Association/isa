import { getCountryContributorsStats } from '../../../../core/features/contributors';
import { getMultipleUserDetails } from '../../../../core/features/isaUser';
import { getChangelogsOfCountry } from '../../../../core/features/mapFeature/changelog';
import { MapFeatureType } from '../../../../core/types';
import countriesJson from '../../../../../data/countryInfoDict.json';

import { Request } from '../../../http';
import {
  constructPaginationResponse,
  destructPaginationQueryParam,
  jsonRoute,
} from '../../utils';
import { webUrl } from '../../../../core/domain';

const featureUrl = (f: { id: string; type: MapFeatureType }) =>
  f.type === 'group'
    ? `${webUrl}/communities/group/${f.id}`
    : `${webUrl}/${f.type}/${f.id}`;

export const getCountryDetails = async (req: Request) => {
  const countryCode = req.params.code;
  const countryInfo = countriesJson[countryCode.toUpperCase() as keyof typeof countriesJson];
  if (!countryInfo) {
    throw new Error(`NotFound: Country ${countryCode} not found`);
  }
  return { name: countryInfo.name };
};

export const getCountryChangelogs = async (req: Request) => {
  const countryCode = req.params.code;
  const { cursor } = destructPaginationQueryParam(req.query);

  const { changelogs, lastEvaluatedKey } = await getChangelogsOfCountry(countryCode.toUpperCase(), {
    limit: 20,
    startKey: cursor,
  });

  return { items: changelogs, pagination: constructPaginationResponse(lastEvaluatedKey) };
};

export const getCountryContributorStats = async (req: Request) => {
  const stats = await getCountryContributorsStats(req.params.code);
  const userDetailsDict = await getMultipleUserDetails(stats.map((s) => s.userId));
  const items = stats.map((s) => {
    const userInfo = userDetailsDict[s.userId];
    return {
      user: {
        id: s.userId,
        fullName: userInfo?.fullname ?? 'Unknown User',
      },
      added: {
        features: s.added.features.map((f) => ({ url: featureUrl(f) })),
        count: s.added.count,
      },
      updated: {
        features: s.updated.features.map((f) => ({ url: featureUrl(f) })),
        count: s.updated.count,
      },
    };
  });
  return { items };
};

export const countryRoutes = {
  'GET /country/:code/details': jsonRoute(getCountryDetails),
  'GET /country/:code/changelogs': jsonRoute(getCountryChangelogs),
  'GET /country/:code/contributors': jsonRoute(getCountryContributorStats),
};
