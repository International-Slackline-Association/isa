import * as turf from '@turf/turf';
import { Feature, FeatureCollection, Polygon } from 'geojson';
import { TranslatedError } from '../../i18n';

export const validateSpotGeoJson = (
  geoJson: FeatureCollection,
): geoJson is FeatureCollection<Polygon> => {
  if (geoJson.features.length === 0) {
    throw new TranslatedError('Validation', {
      en: 'There must be at least 1 feature drawn',
      es: 'Debe haber al menos 1 elemento dibujado',
      fr: 'Il faut au moins 1 élément dessiné',
      pt: 'Deve haver pelo menos 1 elemento desenhado',
    });
  }
  for (const feature of geoJson.features) {
    if (!isFeatureSpot(feature)) {
      throw new TranslatedError('Validation', {
      en: 'Feature drawn must be a polygon',
      es: 'El elemento dibujado debe ser un polígono',
      fr: 'L’élément dessiné doit être un polygone',
      pt: 'O elemento desenhado deve ser um polígono',
    });
    }
    if (feature.geometry?.coordinates.length > 50) {
      throw new TranslatedError('Validation', {
      en: 'Spots can NOT have more than 50 edges',
      es: 'Los spots NO pueden tener más de 50 lados',
      fr: 'Les spots ne peuvent PAS avoir plus de 50 côtés',
      pt: 'Os spots NÃO podem ter mais de 50 lados',
    });
    }
    const area = turf.area(feature);
    if (area < 100 || area > 500000) {
      throw new TranslatedError('Validation', {
      en: 'Spot drawn should be between 100 and 500000(0.5 square kilometer) square meters',
      es: 'El spot dibujado debe medir entre 100 y 500 000 metros cuadrados (0,5 km²)',
      fr: 'Le spot dessiné doit mesurer entre 100 et 500 000 mètres carrés (0,5 km²)',
      pt: 'O spot desenhado deve ter entre 100 e 500.000 metros quadrados (0,5 km²)',
    });
    }
  }
  return true;
};

const isFeatureSpot = (feature: Feature): feature is Feature<Polygon> => {
  return feature.geometry?.type === 'Polygon';
};
