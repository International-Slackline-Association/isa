import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { centerOfMass } from '@turf/turf';
import { featureApi } from 'app/api/feature-api';
import { FeatureCard, FeatureStats, FeatureTag } from 'app/components/FeatureCard';
import { GetLineDetailsAPIResponse, lineApi } from 'app/api/line-api';
import { FeatureContactField } from 'app/components/FeatureDetailFields/FeatureContactField';
import { FeatureHistoryField } from 'app/components/FeatureDetailFields/FeatureHistoryField';
import { FeatureMenuActions } from 'app/components/FeatureDetailFields/FeatureMenuActions';
import { FeatureDetailInfoField } from 'app/components/FeatureDetailFields/InfoField';
import { PageItemCard, pageItemOf } from 'app/components/PageItemCard';
import { FeatureMediaField } from 'app/components/FeatureDetailFields/MediaField';
import { OutdatedInfoField } from 'app/components/FeatureDetailFields/OutdatedInfoField';
import { FeatureDetailRestrictionField } from 'app/components/FeatureDetailFields/RestrictionField';
import { ActivationField } from 'app/components/LineActivation/ActivationField';
import { ActiveSpotNote } from 'app/components/LineActivation/ActiveSpotNote';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { imageUrlFromS3Key } from 'utils';
import { LineTerrainSection } from 'app/components/Maps/Map3D/LineTerrainSection';

const text = messages({
  noName: { en: 'No name', es: 'Sin nombre', fr: 'Sans nom', pt: 'Sem nome' },
  active: { en: 'Active', es: 'Activa', fr: 'Active', pt: 'Ativa' },
  line: { en: 'Line', es: 'Línea', fr: 'Ligne', pt: 'Linha' },
  updated: {
    en: (date: string) => `Updated ${date}`,
    es: (date: string) => `Actualizado ${date}`,
    fr: (date: string) => `Mis à jour ${date}`,
    pt: (date: string) => `Atualizado ${date}`,
  },
  length: { en: 'length', es: 'longitud', fr: 'longueur', pt: 'comprimento' },
  height: { en: 'height', es: 'altura', fr: 'hauteur', pt: 'altura' },
  measured: { en: 'Measured', es: 'Medida', fr: 'Mesurée', pt: 'Medida' },
  approx: { en: 'Approx.', es: 'Aprox.', fr: 'Approx.', pt: 'Aprox.' },
  accuracy: { en: 'accuracy', es: 'precisión', fr: 'précision', pt: 'precisão' },
  notMeasured: { en: 'not measured', es: 'sin medir', fr: 'non mesurée', pt: 'não medida' },
  thisLine: { en: 'this line', es: 'esta línea', fr: 'cette ligne', pt: 'esta linha' },
  description: { en: 'Description', es: 'Descripción', fr: 'Description', pt: 'Descrição' },
  anchors: { en: 'Anchors', es: 'Anclajes', fr: 'Ancrages', pt: 'Ancoragens' },
  access: { en: 'Access', es: 'Acceso', fr: 'Accès', pt: 'Acesso' },
  gear: { en: 'Gear', es: 'Material', fr: 'Matériel', pt: 'Equipamento' },
  additionalDetails: {
    en: 'Additional details',
    es: 'Detalles adicionales',
    fr: 'Informations complémentaires',
    pt: 'Detalhes adicionais',
  },
});

interface Props {
  lineId: string;
  onDetailsLoaded: (details: GetLineDetailsAPIResponse) => void;
}

export const LineDetailCard = (props: Props) => {
  const dispatch = useDispatch();

  const { data: lineDetails, isFetching, refetch } = lineApi.useGetLineDetailsQuery(props.lineId);

  useEffect(() => {
    if (lineDetails) {
      props.onDetailsLoaded(lineDetails);
    }
  }, [lineDetails]);

  const onRefreshClicked = () => {
    refetch();
    dispatch(featureApi.util.invalidateTags(['featureChangelogs']));
  };

  const lineCenter = lineDetails?.geoJson
    ? centerOfMass(lineDetails.geoJson).geometry.coordinates
    : undefined;

  const cover =
    lineDetails &&
    imageUrlFromS3Key(lineDetails.images?.find((i) => i.isCover)?.s3Key || lineDetails.images?.[0]?.s3Key);

  const pageItem = pageItemOf('line', props.lineId);
  if (!lineDetails && pageItem) return <PageItemCard item={pageItem} />;

  return (
    <FeatureCard
      loading={isFetching || !lineDetails}
      image={cover || '/images/coverImageFallback.svg'}
      title={lineDetails?.name || text.noName}
      tags={
        lineDetails && (
          <>
            {lineDetails.activation && lineDetails.activation.from <= Date.now() / 1000 && <FeatureTag label={text.active} color="active" />}
            <FeatureTag label={capitalize(lineDetails.type) || text.line} dot={appColors.lineStrokeColor} />
            <FeatureTag
              label={text.updated(
                format(new Date(lineDetails.lastModifiedDateTime ?? lineDetails.createdDateTime), 'LLL yyyy', { locale: dateLocale }),
              )}
            />
          </>
        )
      }
      actions={
        lineDetails && (
          <FeatureMenuActions
            editorPermissions={lineDetails.editorPermissions}
            feature={{ id: props.lineId, type: 'line' }}
            onRefreshClick={onRefreshClicked}
          />
        )
      }
      mapLink={lineCenter}
    >
      {lineDetails && (
        <>
          <FeatureStats
            items={[
              { value: `${lineDetails.length || '?'} m`, label: text.length },
              { value: `${lineDetails.height || '?'} m`, label: text.height },
              { value: lineDetails.isMeasured ? text.measured : text.approx, label: lineDetails.isMeasured ? text.accuracy : text.notMeasured },
            ]}
          />
          <ActivationField
            target={{ type: 'line', id: props.lineId }}
            featureName={lineDetails.name || text.thisLine}
            activation={lineDetails.activation}
            activationDates={lineDetails.activationDates}
            onChanged={refetch}
          />
          <LineTerrainSection estimate={lineDetails.terrainEstimate} />
          <ActiveSpotNote lineGeoJson={lineDetails.geoJson} />
          <FeatureDetailRestrictionField level={lineDetails.restrictionLevel} restrictionInfo={lineDetails.restrictionInfo} />
          <OutdatedInfoField
            updatedDate={new Date(lineDetails.lastModifiedDateTime ?? lineDetails.createdDateTime)?.toISOString()}
          />
          <FeatureDetailInfoField header={text.description} content={lineDetails.description} skipIfEmpty infoType="description" />
          <FeatureDetailInfoField header={text.anchors} content={lineDetails.anchorsInfo} skipIfEmpty infoType="anchors" />
          <FeatureDetailInfoField header={text.access} content={lineDetails.accessInfo} skipIfEmpty infoType="access" />
          <FeatureDetailInfoField header={text.gear} content={lineDetails.gearInfo} skipIfEmpty infoType="gear" />
          <FeatureContactField
            content={lineDetails.contactInfo}
            contactUserId={lineDetails.creatorUserId}
            feature={{ id: lineDetails.id, type: 'line' }}
          />
          <FeatureDetailInfoField header={text.additionalDetails} content={lineDetails.extraInfo} skipIfEmpty infoType="additional" />
          <FeatureMediaField images={lineDetails.anchorImages} type={'anchor-images'} />
          <FeatureMediaField images={lineDetails.images} />
          <FeatureHistoryField featureId={props.lineId} featureType="line" createdDateTime={lineDetails.createdDateTime} />
        </>
      )}
    </FeatureCard>
  );
};

const capitalize = (s?: string) => s && s.charAt(0).toUpperCase() + s.slice(1);
