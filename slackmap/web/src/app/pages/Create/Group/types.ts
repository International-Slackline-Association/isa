import { IsaMemberType } from '@server/core/types';
import { messages } from 'i18n';

const text = messages({
  facebookPage: { en: 'Facebook Page', es: 'Página de Facebook', fr: 'Page Facebook', pt: 'Página do Facebook' },
  facebookGroup: { en: 'Facebook Group', es: 'Grupo de Facebook', fr: 'Groupe Facebook', pt: 'Grupo do Facebook' },
  instagram: { en: 'Instagram', es: 'Instagram', fr: 'Instagram', pt: 'Instagram' },
  telegram: { en: 'Telegram Group', es: 'Grupo de Telegram', fr: 'Groupe Telegram', pt: 'Grupo do Telegram' },
  whatsapp: { en: 'WhatsApp Group', es: 'Grupo de WhatsApp', fr: 'Groupe WhatsApp', pt: 'Grupo do WhatsApp' },
  webpage: { en: 'Web Page', es: 'Página web', fr: 'Site web', pt: 'Site' },
});

export interface GroupDetailsForm {
  name: string;
  email?: string;
  facebookPage?: string;
  facebookGroup?: string;
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  webpage?: string;
  isaMemberType?: IsaMemberType | '';
  isaMemberInfoUrl?: string;
}

export const groupLinkFields = [
  { field: 'facebookPage', label: text.facebookPage },
  { field: 'facebookGroup', label: text.facebookGroup },
  { field: 'instagram', label: text.instagram },
  { field: 'telegram', label: text.telegram },
  { field: 'whatsapp', label: text.whatsapp },
  { field: 'webpage', label: text.webpage },
] as const;
