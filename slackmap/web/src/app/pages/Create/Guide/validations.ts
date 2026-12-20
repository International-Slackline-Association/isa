import { Feature } from 'geojson';
import { Text, messages } from 'i18n';

const text = messages({
  drawFeature: {
    en: 'You need to draw a feature',
    es: 'Tienes que dibujar algo en el mapa',
    fr: 'Vous devez dessiner un élément',
    pt: 'Você precisa desenhar um elemento',
  },
  maxPoints: {
    en: 'Guides can NOT have more than 100 edges',
    es: 'Las guías de acceso NO pueden tener más de 100 puntos',
    fr: "Les guides d'accès ne peuvent PAS avoir plus de 100 points",
    pt: 'Os guias de acesso NÃO podem ter mais de 100 pontos',
  },
});

export const validateGuideFeatures = (features: Feature[]): Text[] => {
  const errors: Text[] = [];
  if (features.length === 0) {
    errors.push(text.drawFeature);
  }
  for (const feature of features) {
    if ('coordinates' in feature.geometry) {
      if (feature.geometry?.coordinates.length > 100) {
        errors.push(text.maxPoints);
      }
    }
  }
  return errors;
};
