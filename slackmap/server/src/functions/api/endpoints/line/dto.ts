import { DDBLineDetailTypes } from '../../../../core/db/entities/line/details/types';
import { PublicActivation, PublicActivationDates } from '../../../../core/features/activation';
import { LineTerrainEstimate } from '../../../../core/db/entities/line/terrainEstimate';
import { FeatureCollection } from 'geojson';

export const getLineDetailsResponse = (
  item: DDBLineDetailTypes['Entity'],
  editorPermissions?: {
    canDelete: boolean;
    canEdit: boolean;
  },
  activation?: PublicActivation,
  activationDates?: PublicActivationDates,
  terrainEstimate?: LineTerrainEstimate,
) => {
  return {
    id: item.lineId,
    geoJson: JSON.parse(item.geoJson) as FeatureCollection,
    name: item.name,
    description: item.description,
    createdDateTime: item.createdDateTime,
    lastModifiedDateTime: item.lastModifiedDateTime,
    type: item.type,
    creatorUserId: item.creatorUserId,
    length: item.length,
    height: item.height,
    accessInfo: item.accessInfo,
    anchorsInfo: item.anchorsInfo,
    gearInfo: item.gearInfo,
    contactInfo: item.contactInfo,
    restrictionLevel: item.restrictionLevel,
    extraInfo: item.extraInfo,
    restrictionInfo: item.restrictionInfo,
    isMeasured: item.isMeasured,
    anchorImages: item.anchorImages,
    images: item.images,
    editorPermissions,
    activation,
    activationDates,
    terrainEstimate: terrainEstimate && {
      length: terrainEstimate.length,
      length3d: terrainEstimate.length3d,
      anchorHeights: terrainEstimate.anchorHeights,
      heightDiff: terrainEstimate.heightDiff,
      maxHeight: terrainEstimate.maxHeight,
      sag: terrainEstimate.sag,
      resolution: terrainEstimate.resolution,
      profile: terrainEstimate.profile,
    },
  };
};
