import React, { useEffect, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router';


import { countryApi } from 'app/api/country-api';
import { CloseAndRefreshActions, FeatureCard, FeatureStats, FlagAvatar } from 'app/components/FeatureCard';
import { getSlacklinePointFeaturesOfCountry, useMapDataVersion } from 'app/api/geojson-data';
import { locale, messages } from 'i18n';

import { CountryHistoryField } from '../../components/FeatureDetailFields/CountryHistoryField';

const text = messages({
  lines: { en: 'Lines', es: 'Líneas', fr: 'Lignes', pt: 'Linhas' },
  spots: { en: 'Spots', es: 'Spots', fr: 'Spots', pt: 'Spots' },
  accessGuides: { en: 'Access guides', es: 'Guías de acceso', fr: "Guides d'accès", pt: 'Guias de acesso' },
  unknown: { en: 'Unknown', es: 'Desconocido', fr: 'Inconnu', pt: 'Desconhecido' },
});

const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
// Throws on a code that is not a region; profiles may hold free text.
const regionName = (code: string) => {
  try {
    return regionNames.of(code);
  } catch {
    return undefined;
  }
};

interface Props {
  countryCode: string;
  onChangelogClick: (featureId: string, featureType: SlacklineMapFeatureType) => void;
  onChangelogHover: (featureId?: string, featureType?: SlacklineMapFeatureType) => void;
}

export const CountryDetailCard = (props: Props) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [statsInfo, setStatsInfo] = React.useState<{
    lineCount: number;
    spotCount: number;
    guideCount: number;
  }>({
    lineCount: 0,
    spotCount: 0,
    guideCount: 0,
  });
  const {
    data: countryDetails,
    isFetching,
    refetch,
  } = countryApi.useGetCountryDetailsQuery(props.countryCode);

  const dataVersion = useMapDataVersion('features');
  useEffect(() => {
    const loadStats = async () => {
      const points = await getSlacklinePointFeaturesOfCountry(props.countryCode);
      setStatsInfo(points.stats);
    };
    loadStats();
  }, [props.countryCode, setStatsInfo, dataVersion]);

  const onCloseClicked = () => {
    navigate({ pathname: '/' });
  };

  const onRefreshClicked = () => {
    refetch();
    dispatch(countryApi.util.invalidateTags(['countryDetails', 'countryChangelogs']));
  };

  const stats = useMemo(
    () => [
      {
        label: text.lines,
        value: statsInfo.lineCount,
      },
      {
        label: text.spots,
        value: statsInfo.spotCount,
      },
      {
        label: text.accessGuides,
        value: statsInfo.guideCount,
      },
    ],
    [statsInfo],
  );

  return (
    <FeatureCard
      loading={isFetching || !countryDetails}
      avatar={<FlagAvatar countryCode={props.countryCode} />}
      title={countryDetails ? (regionName(props.countryCode) ?? countryDetails.name) : text.unknown}
      actions={<CloseAndRefreshActions onClose={onCloseClicked} onRefresh={onRefreshClicked} />}
    >
      <FeatureStats items={stats.map((stat) => ({ value: stat.value, label: stat.label }))} />
      <CountryHistoryField
        code={props.countryCode}
        onChangelogClick={props.onChangelogClick}
        onChangelogHover={props.onChangelogHover}
      />
    </FeatureCard>
  );
};
