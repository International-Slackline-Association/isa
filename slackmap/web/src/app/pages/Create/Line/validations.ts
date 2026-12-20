import { Feature, LineString } from 'geojson';
import { Text, messages } from 'i18n';

const text = messages({
  drawLine: {
    en: 'You need to draw a line',
    es: 'Tienes que dibujar una línea',
    fr: 'Vous devez dessiner une ligne',
    pt: 'Você precisa desenhar uma linha',
  },
  oneLine: {
    en: 'Only 1 line feature is allowed',
    es: 'Solo se permite 1 línea',
    fr: "Une seule ligne est autorisée",
    pt: 'Só é permitida 1 linha',
  },
  onlyLineString: {
    en: 'Only LineString features are allowed',
    es: 'Solo se permiten líneas',
    fr: 'Seules les lignes sont autorisées',
    pt: 'Só são permitidas linhas',
  },
  twoPoints: {
    en: 'Lines can NOT have more than 2 edges',
    es: 'Las líneas NO pueden tener más de 2 puntos',
    fr: 'Les lignes ne peuvent PAS avoir plus de 2 points',
    pt: 'As linhas NÃO podem ter mais de 2 pontos',
  },
});

export const validateLineFeatures = (features: Feature[]): Text[] => {
  const errors: Text[] = [];
  if (features.length === 0) {
    errors.push(text.drawLine);
  }
  if (features.length > 1) {
    errors.push(text.oneLine);
  }
  for (const feature of features) {
    if (!isFeatureLine(feature)) {
      errors.push(text.onlyLineString);
    } else {
      if (feature.geometry?.coordinates.length > 2) {
        errors.push(text.twoPoints);
      }
    }
  }
  return errors;
};

const isFeatureLine = (feature: Feature): feature is Feature<LineString> => {
  return feature.geometry?.type === 'LineString';
};
