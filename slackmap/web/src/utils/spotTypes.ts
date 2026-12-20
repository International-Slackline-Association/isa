import { SpotType } from '@server/core/types';
import { Text, messages } from 'i18n';

const text = messages({
  highline: { en: 'Highline', es: 'Highline', fr: 'Highline', pt: 'Highline' },
  waterline: { en: 'Waterline', es: 'Waterline', fr: 'Waterline', pt: 'Waterline' },
  park: { en: 'Park', es: 'Parque', fr: 'Parc', pt: 'Parque' },
  indoor: { en: 'Indoor', es: 'Interior', fr: 'Intérieur', pt: 'Indoor' },
});

export const spotTypeOptions: { value: SpotType; label: Text }[] = [
  { value: 'highline', label: text.highline },
  { value: 'waterline', label: text.waterline },
  { value: 'park', label: text.park },
  { value: 'indoor', label: text.indoor },
];
