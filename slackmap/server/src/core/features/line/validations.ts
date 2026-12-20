import * as turf from '@turf/turf';
import { Feature, FeatureCollection, LineString } from 'geojson';
import { TranslatedError } from '../../i18n';

export const validateLineGeoJson = (
  geoJson: FeatureCollection,
  givenLength?: number,
): geoJson is FeatureCollection<LineString> => {
  if (geoJson.features.length !== 1) {
    throw new TranslatedError('Validation', {
      en: 'There must be at least 1 feature drawn',
      es: 'Debe haber al menos 1 elemento dibujado',
      fr: 'Il faut au moins 1 élément dessiné',
      pt: 'Deve haver pelo menos 1 elemento desenhado',
    });
  }
  const feature = geoJson.features[0];
  if (!isFeatureLine(feature)) {
    throw new TranslatedError('Validation', {
      en: 'Feature drawn must be a line',
      es: 'El elemento dibujado debe ser una línea',
      fr: 'L’élément dessiné doit être une ligne',
      pt: 'O elemento desenhado deve ser uma linha',
    });
  }
  if (feature.geometry?.coordinates.length > 2) {
    throw new TranslatedError('Validation', {
      en: 'Lines can NOT have more than 2 edges',
      es: 'Las líneas NO pueden tener más de 2 extremos',
      fr: 'Les lignes ne peuvent PAS avoir plus de 2 extrémités',
      pt: 'As linhas NÃO podem ter mais de 2 pontas',
    });
  }
  const drawLength = turf.length(feature, { units: 'meters' });
  if (drawLength < 5 || drawLength > 3000) {
    throw new TranslatedError('Validation', {
      en: 'Line drawn should be between 5 and 3000 meters',
      es: 'La línea dibujada debe medir entre 5 y 3000 metros',
      fr: 'La ligne dessinée doit mesurer entre 5 et 3000 mètres',
      pt: 'A linha desenhada deve ter entre 5 e 3000 metros',
    });
  }
  if (givenLength && drawLength / givenLength > 3) {
    throw new TranslatedError('Validation', {
      en: 'Lines cannot be drawn more than 3x the given length',
      es: 'Las líneas no pueden dibujarse con más de 3 veces la longitud indicada',
      fr: 'Les lignes ne peuvent pas être dessinées à plus de 3 fois la longueur indiquée',
      pt: 'As linhas não podem ser desenhadas com mais de 3 vezes o comprimento informado',
    });
  }
  return true;
};

const isFeatureLine = (feature: Feature): feature is Feature<LineString> => {
  return feature.geometry?.type === 'LineString';
};
