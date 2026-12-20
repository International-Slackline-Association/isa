import { area } from '@turf/turf';
import { Feature, Polygon } from 'geojson';
import { Text, locale, messages } from 'i18n';

const text = messages({
  drawPolygon: {
    en: 'You need to draw a polygon',
    es: 'Tienes que dibujar un polígono',
    fr: 'Vous devez dessiner un polygone',
    pt: 'Você precisa desenhar um polígono',
  },
  onlyPolygon: {
    en: 'Only Polygon features are allowed',
    es: 'Solo se permiten polígonos',
    fr: 'Seuls les polygones sont autorisés',
    pt: 'Só são permitidos polígonos',
  },
  maxPoints: {
    en: 'Spots can NOT have more than 50 edges',
    es: 'Los spots NO pueden tener más de 50 lados',
    fr: 'Les spots ne peuvent PAS avoir plus de 50 côtés',
    pt: 'Os spots NÃO podem ter mais de 50 lados',
  },
  areaRange: {
    en: (min: string, max: string) => `Spot drawn should be between ${min} and ${max} square meters`,
    es: (min: string, max: string) => `El spot dibujado debe medir entre ${min} y ${max} metros cuadrados`,
    fr: (min: string, max: string) => `Le spot dessiné doit mesurer entre ${min} et ${max} mètres carrés`,
    pt: (min: string, max: string) => `O spot desenhado deve ter entre ${min} e ${max} metros quadrados`,
  },
});

export const validateSpotFeatures = (features: Feature[]): Text[] => {
  const errors: Text[] = [];
  if (features.length === 0) {
    errors.push(text.drawPolygon);
  }
  for (const feature of features) {
    if (!isFeatureSpot(feature)) {
      errors.push(text.onlyPolygon);
    } else {
      if (feature.geometry?.coordinates.length > 50) {
        errors.push(text.maxPoints);
      }
      const aream2 = area(feature);
      if (aream2 < 100 || aream2 > 500000) {
        errors.push(text.areaRange((100).toLocaleString(locale), (500000).toLocaleString(locale)));
      }
    }
  }
  return errors;
};

const isFeatureSpot = (feature: Feature): feature is Feature<Polygon> => {
  return feature.geometry?.type === 'Polygon';
};
