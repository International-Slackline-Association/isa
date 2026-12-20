import { FeatureCollection, Geometry } from 'geojson';

import { hasGeometryCoordinates } from '../geojson/utils';
import { TranslatedError } from '../../i18n';

export const validateGuideGeoJson = (geoJson: FeatureCollection<Geometry>) => {
  if (geoJson.features.length === 0) {
    throw new TranslatedError('Validation', {
      en: 'There must be at least 1 feature drawn',
      es: 'Debe haber al menos 1 elemento dibujado',
      fr: 'Il faut au moins 1 élément dessiné',
      pt: 'Deve haver pelo menos 1 elemento desenhado',
    });
  }
  for (const feature of geoJson.features) {
    if (hasGeometryCoordinates(feature.geometry) && feature.geometry?.coordinates.length > 100) {
      throw new TranslatedError('Validation', {
      en: 'Guides features can NOT have more than 100 edges',
      es: 'Los elementos de una guía NO pueden tener más de 100 puntos',
      fr: 'Les éléments d’un guide ne peuvent PAS avoir plus de 100 points',
      pt: 'Os elementos de um guia NÃO podem ter mais de 100 pontos',
    });
    }
  }
  return true;
};
