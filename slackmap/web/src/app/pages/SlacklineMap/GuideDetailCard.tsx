import { useEffect } from 'react';
import { useDispatch } from 'react-redux';


import { GuideType } from '@server/core/types';
import { centerOfMass } from '@turf/turf';
import { featureApi } from 'app/api/feature-api';
import { FeatureCard, FeatureTag } from 'app/components/FeatureCard';
import { GetGuideDetailsAPIResponse, guideApi } from 'app/api/guide-api';
import { FeatureHistoryField } from 'app/components/FeatureDetailFields/FeatureHistoryField';
import { FeatureMenuActions } from 'app/components/FeatureDetailFields/FeatureMenuActions';
import { FeatureDetailInfoField } from 'app/components/FeatureDetailFields/InfoField';
import { PageItemCard, pageItemOf } from 'app/components/PageItemCard';
import { FeatureMediaField } from 'app/components/FeatureDetailFields/MediaField';
import { OutdatedInfoField } from 'app/components/FeatureDetailFields/OutdatedInfoField';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { imageUrlFromS3Key } from 'utils';

const text = messages({
  guideType: {
    en: (type: GuideType) =>
      ({
        parkingLot: 'Parking Lot',
        campingSpot: 'Camping Spot',
        accessPath: 'Access Path',
        riggingPath: 'Rigging Path',
        information: 'Information',
        other: 'Other',
      })[type],
    es: (type: GuideType) =>
      ({
        parkingLot: 'Estacionamiento',
        campingSpot: 'Zona de acampada',
        accessPath: 'Camino de acceso',
        riggingPath: 'Camino de montaje',
        information: 'Información',
        other: 'Otro',
      })[type],
    fr: (type: GuideType) =>
      ({
        parkingLot: 'Parking',
        campingSpot: 'Lieu de bivouac',
        accessPath: "Chemin d'accès",
        riggingPath: "Chemin d'installation",
        information: 'Information',
        other: 'Autre',
      })[type],
    pt: (type: GuideType) =>
      ({
        parkingLot: 'Estacionamento',
        campingSpot: 'Área de acampamento',
        accessPath: 'Trilha de acesso',
        riggingPath: 'Trilha de montagem',
        information: 'Informação',
        other: 'Outro',
      })[type],
  },
  accessGuide: { en: 'Access guide', es: 'Guía de acceso', fr: "Guide d'accès", pt: 'Guia de acesso' },
  updated: {
    en: (date: string) => `Updated ${date}`,
    es: (date: string) => `Actualizado ${date}`,
    fr: (date: string) => `Mis à jour ${date}`,
    pt: (date: string) => `Atualizado ${date}`,
  },
  description: { en: 'Description', es: 'Descripción', fr: 'Description', pt: 'Descrição' },
});

interface Props {
  guideId: string;
  onDetailsLoaded: (details: GetGuideDetailsAPIResponse) => void;
}

export const GuideDetailCard = (props: Props) => {
  const dispatch = useDispatch();

  const {
    data: guideDetails,
    isFetching,
    refetch,
  } = guideApi.useGetGuideDetailsQuery(props.guideId);

  useEffect(() => {
    if (guideDetails) {
      props.onDetailsLoaded(guideDetails);
    }
  }, [guideDetails]);

  const onRefreshClicked = () => {
    refetch();
    dispatch(featureApi.util.invalidateTags(['featureChangelogs']));
  };

  const guideCenter = guideDetails?.geoJson
    ? centerOfMass(guideDetails.geoJson).geometry.coordinates
    : undefined;

  const cover =
    guideDetails &&
    imageUrlFromS3Key(guideDetails.images?.find((i) => i.isCover)?.s3Key || guideDetails.images?.[0]?.s3Key);

  const pageItem = pageItemOf('guide', props.guideId);
  if (!guideDetails && pageItem) return <PageItemCard item={pageItem} />;

  return (
    <FeatureCard
      loading={isFetching || !guideDetails}
      image={cover || '/images/coverImageFallback.svg'}
      title={guideDetails && text.guideType(guideDetails.type)}
      tags={
        guideDetails && (
          <>
            <FeatureTag label={text.accessGuide} dot={appColors.guideFeaturesColor} />
            <FeatureTag
              label={text.updated(
                format(new Date(guideDetails.lastModifiedDateTime ?? guideDetails.createdDateTime), 'LLL yyyy', { locale: dateLocale }),
              )}
            />
          </>
        )
      }
      actions={
        guideDetails && (
          <FeatureMenuActions
            editorPermissions={guideDetails.editorPermissions}
            feature={{ id: props.guideId, type: 'guide' }}
            onRefreshClick={onRefreshClicked}
          />
        )
      }
      mapLink={guideCenter}
    >
      {guideDetails && (
        <>
          <OutdatedInfoField
            updatedDate={new Date(guideDetails.lastModifiedDateTime ?? guideDetails.createdDateTime)?.toISOString()}
          />
          <FeatureDetailInfoField header={text.description} content={guideDetails.description} skipIfEmpty infoType="description" />
          <FeatureMediaField images={guideDetails.images} />
          <FeatureHistoryField featureId={props.guideId} featureType="guide" createdDateTime={guideDetails.createdDateTime} />
        </>
      )}
    </FeatureCard>
  );
};
