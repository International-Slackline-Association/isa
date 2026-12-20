import { Feature } from 'geojson';

import { GroupDetailsForm, groupLinkFields } from './types';
import { Text, messages } from 'i18n';

const text = messages({
  placeGroup: {
    en: 'You need to put a point where the group meets',
    es: 'Tienes que marcar un punto donde se reúne el grupo',
    fr: 'Vous devez placer un point là où le groupe se retrouve',
    pt: 'Você precisa marcar um ponto onde o grupo se encontra',
  },
  onePoint: {
    en: 'Only 1 point is allowed',
    es: 'Solo se permite 1 punto',
    fr: 'Un seul point est autorisé',
    pt: 'Só é permitido 1 ponto',
  },
  required: { en: 'Required', es: 'Obligatorio', fr: 'Obligatoire', pt: 'Obrigatório' },
  invalidEmail: {
    en: 'Not a valid email',
    es: 'No es un email válido',
    fr: "Ce n'est pas une adresse e-mail valide",
    pt: 'Não é um e-mail válido',
  },
  invalidLink: {
    en: 'Not a valid link',
    es: 'No es un enlace válido',
    fr: "Ce n'est pas un lien valide",
    pt: 'Não é um link válido',
  },
  needContact: {
    en: 'Add at least one way to reach the group',
    es: 'Agrega al menos una forma de contactar al grupo',
    fr: 'Ajoutez au moins un moyen de joindre le groupe',
    pt: 'Adicione pelo menos uma forma de contato com o grupo',
  },
});

export const validateGroupFeatures = (features: Feature[]): Text[] => {
  if (features.length === 0) {
    return [text.placeGroup];
  }
  if (features.length > 1 || features[0].geometry?.type !== 'Point') {
    return [text.onePoint];
  }
  return [];
};

export const cleanGroupValues = (values: GroupDetailsForm) => {
  const text = (v?: string) => v?.trim() || undefined;
  const link = (v?: string) => {
    const t = text(v);
    return t && !/^https?:\/\//i.test(t) ? `https://${t}` : t;
  };
  const links = Object.fromEntries(
    groupLinkFields.map(({ field }) => [field, link(values[field])]),
  ) as Pick<GroupDetailsForm, (typeof groupLinkFields)[number]['field']>;
  return {
    name: values.name.trim(),
    email: text(values.email),
    ...links,
    isaMemberType: values.isaMemberType || undefined,
    isaMemberInfoUrl: values.isaMemberType ? link(values.isaMemberInfoUrl) : undefined,
  };
};

export const validateGroupValues = (values: GroupDetailsForm) => {
  const errors: Partial<Record<keyof GroupDetailsForm, Text>> = {};
  const cleaned = cleanGroupValues(values);
  if (!cleaned.name) errors.name = text.required;
  if (cleaned.email && !/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]{2,}$/.test(cleaned.email)) {
    errors.email = text.invalidEmail;
  }
  for (const { field } of [...groupLinkFields, { field: 'isaMemberInfoUrl' as const }]) {
    const value = cleaned[field];
    if (!value) continue;
    try {
      new URL(value);
    } catch {
      errors[field] = text.invalidLink;
    }
  }
  if (!cleaned.email && groupLinkFields.every(({ field }) => !cleaned[field])) {
    errors.email = text.needContact;
  }
  return errors;
};
