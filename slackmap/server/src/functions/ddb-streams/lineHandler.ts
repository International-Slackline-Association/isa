import { db } from '../../core/db';
import { lineDetailsDB } from '../../core/db/entities/line/details';
import { DDBLineDetailTypes } from '../../core/db/entities/line/details/types';
import { DDBAttributeItem } from '../../core/db/utils/types';
import { refreshLineGeoJsonFiles } from '../../core/features/geojson';
import { checkUserExists } from '../../core/features/isaUser';
import { deleteAllFeatureImages } from '../../core/features/mapFeature/image';
import { refreshLineTerrainEstimate } from '../../core/features/line/terrainEstimate';

export const processLineDetailsOperation = async (
  newItem: DDBAttributeItem | undefined,
  oldItem: DDBAttributeItem | undefined,
  eventName: 'INSERT' | 'MODIFY' | 'REMOVE' | undefined,
) => {
  const newLine =
    newItem && lineDetailsDB.converter.itemToEntity(newItem as DDBLineDetailTypes['Item']);
  const oldLine =
    oldItem && lineDetailsDB.converter.itemToEntity(oldItem as DDBLineDetailTypes['Item']);

  if (eventName === 'INSERT' && newLine) {
    await refreshLineGeoJsonFiles({ lineIdToUpdate: newLine.lineId });

    await checkUserExists(newLine.creatorUserId);
    await db.putFeatureEditor({
      featureId: newLine.lineId,
      featureType: 'line',
      userId: newLine.creatorUserId,
      createdDateTime: new Date().toISOString(),
      reason: 'explicit',
      type: 'owner',
    });
    await refreshLineTerrainEstimate(newLine);
  }

  if (eventName === 'MODIFY' && newLine && oldLine) {
    if (oldLine.geoJson !== newLine.geoJson) {
      await refreshLineGeoJsonFiles({ lineIdToUpdate: newLine.lineId });
      await refreshLineTerrainEstimate(newLine);
    }
  }

  if (eventName === 'REMOVE' && oldLine) {
    await db.deleteAllFeatureEditors(oldLine.lineId, 'line');
    await db.deleteAllFeatureChangelogs(oldLine.lineId, 'line');
    await db.deleteActivation('line', oldLine.lineId);
    await db.deleteActivationDates('line', oldLine.lineId);
    await db.deleteLineTerrainEstimate(oldLine.lineId);
    await deleteAllFeatureImages(oldLine.lineId);
    await refreshLineGeoJsonFiles({ lineIdToUpdate: oldLine.lineId });
  }
};
