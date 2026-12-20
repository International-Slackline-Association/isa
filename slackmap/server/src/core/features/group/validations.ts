import countriesJson from '../../../../data/countryInfoDict.json';
import { FeatureCollection, Point } from 'geojson';
import { TranslatedError } from '../../i18n';

export const validateGroupGeoJson = (geoJson: FeatureCollection) => {
  const feature = geoJson.features[0];
  if (geoJson.features.length !== 1 || feature?.geometry?.type !== 'Point') {
    throw new TranslatedError('Validation', {
      en: 'A group must have exactly 1 point',
      es: 'Un grupo debe tener exactamente 1 punto',
      fr: 'Un groupe doit avoir exactement 1 point',
      pt: 'Um grupo deve ter exatamente 1 ponto',
    });
  }
  const [lng, lat] = (feature.geometry as Point).coordinates;
  if (!(Math.abs(lng) <= 180 && Math.abs(lat) <= 90) || (lng === 0 && lat === 0)) {
    throw new TranslatedError('Validation', {
      en: 'Invalid coordinates',
      es: 'Coordenadas no válidas',
      fr: 'Coordonnées invalides',
      pt: 'Coordenadas inválidas',
    });
  }
  return true;
};

export const validateGroupCountry = (country: string) => {
  if (!countriesJson[country as keyof typeof countriesJson]) {
    throw new TranslatedError('Validation', {
      en: `Groups in ${country} are not supported yet`,
      es: `Los grupos en ${country} aún no están disponibles`,
      fr: `Les groupes en ${country} ne sont pas encore pris en charge`,
      pt: `Grupos em ${country} ainda não são suportados`,
    });
  }
  return country;
};
