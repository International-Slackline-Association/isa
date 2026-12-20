import { Fragment, ReactNode } from 'react';

import type { ChangelogField } from '@server/core/features/mapFeature/changelog';
import type { MapFeatureChangelogAction, MapFeatureType } from '@server/core/types';

import { Locale, locale, messages } from 'i18n';

type Noun = { a: string; the: string; ofThe: string; forThe: string; activated: string };

// Articles and agreement differ per language and per kind of feature.
const nouns: Record<Locale, Record<MapFeatureType, Noun>> = {
  en: {
    line: { a: 'a line', the: 'the line', ofThe: 'of the line', forThe: 'for the line', activated: 'activated' },
    spot: { a: 'a spot', the: 'the spot', ofThe: 'of the spot', forThe: 'for the spot', activated: 'activated' },
    guide: { a: 'an access guide', the: 'the access guide', ofThe: 'of the access guide', forThe: 'for the access guide', activated: 'activated' },
    group: { a: 'a group', the: 'the group', ofThe: 'of the group', forThe: 'for the group', activated: 'activated' },
  },
  es: {
    line: { a: 'una línea', the: 'la línea', ofThe: 'de la línea', forThe: 'de la línea', activated: 'activada' },
    spot: { a: 'un spot', the: 'el spot', ofThe: 'del spot', forThe: 'del spot', activated: 'activado' },
    guide: { a: 'una guía de acceso', the: 'la guía de acceso', ofThe: 'de la guía de acceso', forThe: 'de la guía de acceso', activated: 'activada' },
    group: { a: 'un grupo', the: 'el grupo', ofThe: 'del grupo', forThe: 'del grupo', activated: 'activado' },
  },
  fr: {
    line: { a: 'une ligne', the: 'la ligne', ofThe: 'de la ligne', forThe: 'pour la ligne', activated: 'activée' },
    spot: { a: 'un spot', the: 'le spot', ofThe: 'du spot', forThe: 'pour le spot', activated: 'activé' },
    guide: { a: "un guide d'accès", the: "le guide d'accès", ofThe: "du guide d'accès", forThe: "pour le guide d'accès", activated: 'activé' },
    group: { a: 'un groupe', the: 'le groupe', ofThe: 'du groupe', forThe: 'pour le groupe', activated: 'activé' },
  },
  pt: {
    line: { a: 'uma linha', the: 'a linha', ofThe: 'da linha', forThe: 'da linha', activated: 'ativada' },
    spot: { a: 'um spot', the: 'o spot', ofThe: 'do spot', forThe: 'do spot', activated: 'ativado' },
    guide: { a: 'um guia de acesso', the: 'o guia de acesso', ofThe: 'do guia de acesso', forThe: 'do guia de acesso', activated: 'ativado' },
    group: { a: 'um grupo', the: 'o grupo', ofThe: 'do grupo', forThe: 'do grupo', activated: 'ativado' },
  },
};

// With its article in es/fr/pt, so a list of several fields reads right ("el nombre y la descripción").
const fieldNames: Record<ChangelogField, Record<Locale, string>> = {
  name: { en: 'name', es: 'el nombre', fr: 'le nom', pt: 'o nome' },
  type: { en: 'type', es: 'el tipo', fr: 'le type', pt: 'o tipo' },
  types: { en: 'types', es: 'los tipos', fr: 'les types', pt: 'os tipos' },
  geoJson: { en: 'coordinates', es: 'las coordenadas', fr: 'les coordonnées', pt: 'as coordenadas' },
  description: { en: 'description', es: 'la descripción', fr: 'la description', pt: 'a descrição' },
  length: { en: 'length', es: 'la longitud', fr: 'la longueur', pt: 'o comprimento' },
  height: { en: 'height', es: 'la altura', fr: 'la hauteur', pt: 'a altura' },
  anchorsInfo: { en: 'anchor', es: 'los anclajes', fr: 'les ancrages', pt: 'as ancoragens' },
  gearInfo: { en: 'gear', es: 'el material', fr: 'le matériel', pt: 'o equipamento' },
  accessInfo: { en: 'access', es: 'el acceso', fr: 'l’accès', pt: 'o acesso' },
  contactInfo: { en: 'contact', es: 'el contacto', fr: 'le contact', pt: 'o contato' },
  restrictionLevel: { en: 'restriction level', es: 'el nivel de restricción', fr: 'le niveau de restriction', pt: 'o nível de restrição' },
  restrictionInfo: { en: 'restriction info', es: 'los detalles de la restricción', fr: 'les détails de la restriction', pt: 'os detalhes da restrição' },
  extraInfo: { en: 'additional details', es: 'los detalles adicionales', fr: 'les informations complémentaires', pt: 'os detalhes adicionais' },
  anchorImages: { en: 'anchor images', es: 'las fotos de anclajes', fr: 'les photos des ancrages', pt: 'as fotos das ancoragens' },
  images: { en: 'images', es: 'las fotos', fr: 'les photos', pt: 'as fotos' },
  country: { en: 'country', es: 'el país', fr: 'le pays', pt: 'o país' },
  email: { en: 'email', es: 'el email', fr: 'l’e-mail', pt: 'o e-mail' },
  facebookPage: { en: 'Facebook page', es: 'la página de Facebook', fr: 'la page Facebook', pt: 'a página do Facebook' },
  facebookGroup: { en: 'Facebook group', es: 'el grupo de Facebook', fr: 'le groupe Facebook', pt: 'o grupo do Facebook' },
  instagram: { en: 'Instagram', es: 'el Instagram', fr: 'l’Instagram', pt: 'o Instagram' },
  telegram: { en: 'Telegram', es: 'el Telegram', fr: 'le Telegram', pt: 'o Telegram' },
  whatsapp: { en: 'WhatsApp', es: 'el WhatsApp', fr: 'le WhatsApp', pt: 'o WhatsApp' },
  webpage: { en: 'web page', es: 'la página web', fr: 'le site web', pt: 'o site' },
  isaMemberType: { en: 'ISA membership', es: 'la membresía ISA', fr: 'l’adhésion ISA', pt: 'a filiação à ISA' },
  isaMemberInfoUrl: { en: 'ISA membership link', es: 'el enlace de información de membresía', fr: 'le lien d’information sur l’adhésion', pt: 'o link de informações da filiação' },
};


const text = messages({
  created: {
    en: (n: Noun) => `{who} has created ${n.a}{where}.`,
    es: (n: Noun) => `{who} creó ${n.a}{where}.`,
    fr: (n: Noun) => `{who} a créé ${n.a}{where}.`,
    pt: (n: Noun) => `{who} criou ${n.a}{where}.`,
  },
  createdThe: {
    en: (n: Noun) => `{who} has created ${n.the}.`,
    es: (n: Noun) => `{who} creó ${n.the}.`,
    fr: (n: Noun) => `{who} a créé ${n.the}.`,
    pt: (n: Noun) => `{who} criou ${n.the}.`,
  },
  updatedDetails: {
    en: (n: Noun) => `{who} updated the {fields} ${n.ofThe}{where}.`,
    es: (n: Noun) => `{who} actualizó {fields} ${n.ofThe}{where}.`,
    fr: (n: Noun) => `{who} a mis à jour {fields} ${n.ofThe}{where}.`,
    pt: (n: Noun) => `{who} atualizou {fields} ${n.ofThe}{where}.`,
  },
  grantedTemporaryEditor: {
    en: (n: Noun) => `{who} has been granted temporary editor rights ${n.forThe}{where}.`,
    es: (n: Noun) => `{who} recibió permisos temporales de edición ${n.forThe}{where}.`,
    fr: (n: Noun) => `{who} a reçu des droits d’édition temporaires ${n.forThe}{where}.`,
    pt: (n: Noun) => `{who} recebeu permissão temporária de edição ${n.forThe}{where}.`,
  },
  activated: {
    en: (n: Noun) => `{who} activated ${n.a}{where}.`,
    es: (n: Noun) => `{who} activó ${n.a}{where}.`,
    fr: (n: Noun) => `{who} a activé ${n.a}{where}.`,
    pt: (n: Noun) => `{who} ativou ${n.a}{where}.`,
  },
  activatedThe: {
    en: (n: Noun) => `{who} activated ${n.the}.`,
    es: (n: Noun) => `{who} activó ${n.the}.`,
    fr: (n: Noun) => `{who} a activé ${n.the}.`,
    pt: (n: Noun) => `{who} ativou ${n.the}.`,
  },
  activatedAnonymously: {
    en: (n: Noun, subject: string) => `${subject}{where} was ${n.activated} anonymously.`,
    es: (n: Noun, subject: string) => `${subject}{where} fue ${n.activated} de forma anónima.`,
    fr: (n: Noun, subject: string) => `${subject}{where} a été ${n.activated} anonymement.`,
    pt: (n: Noun, subject: string) => `${subject}{where} foi ${n.activated} anonimamente.`,
  },
  updatedOwners: {
    en: (n: Noun) => `{who} changed the owner ${n.ofThe}{where}.`,
    es: (n: Noun) => `{who} cambió el propietario ${n.ofThe}{where}.`,
    fr: (n: Noun) => `{who} a changé le propriétaire ${n.ofThe}{where}.`,
    pt: (n: Noun) => `{who} mudou o proprietário ${n.ofThe}{where}.`,
  },
  // No preposition in French and Portuguese: it changes by country (au Brésil, no Brasil).
  inCountry: { en: ' in {country}', es: ' en {country}', fr: ' ({country})', pt: ' ({country})' },
  and: { en: ', and ', es: ' y ', fr: ' et ', pt: ' e ' },
  details: { en: 'details', es: 'los detalles', fr: 'les détails', pt: 'os detalhes' },
  unknownUser: { en: 'Unknown User', es: 'Usuario desconocido', fr: 'Utilisateur inconnu', pt: 'Usuário desconhecido' },
});

const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
const countryName = (code: string) => {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const fieldsText = (paths: ChangelogField[] | undefined) => {
  const names = (paths ?? []).map((p) => fieldNames[p][locale]);
  if (names.length === 0) return text.details;
  return names.slice(0, -1).join(', ') + (names.length > 1 ? text.and : '') + names[names.length - 1];
};

const fill = (template: string, parts: Record<string, ReactNode>) =>
  template.split(/(\{\w+\})/).map((piece, i) => {
    const key = piece.match(/^\{(\w+)\}$/)?.[1];
    return <Fragment key={i}>{key && key in parts ? parts[key] : piece}</Fragment>;
  });

// `global`: the list spans countries; `country`: one country's list; `feature`: one feature's history.
export const ChangelogText = (props: {
  changelog: {
    actionType: MapFeatureChangelogAction;
    featureType: MapFeatureType;
    anonymous: boolean;
    countryCode: string;
    updatedPaths?: ChangelogField[];
    user?: { fullname: string };
  };
  scope: 'global' | 'country' | 'feature';
}) => {
  const c = props.changelog;
  const n = nouns[locale][c.featureType];
  const country = props.scope === 'global' ? countryName(c.countryCode) : undefined;
  const parts: Record<string, ReactNode> = {
    who: <b>{c.user?.fullname ?? text.unknownUser}</b>,
    fields: <b>{fieldsText(c.updatedPaths)}</b>,
    where: country ? fill(text.inCountry, { country: <b>{country}</b> }) : '',
  };
  const one = props.scope === 'feature';
  const template =
    c.actionType === 'created'
      ? one
        ? text.createdThe(n)
        : text.created(n)
      : c.actionType === 'activated'
        ? c.anonymous
          ? text.activatedAnonymously(n, capitalize(one ? n.the : n.a))
          : one
            ? text.activatedThe(n)
            : text.activated(n)
        : c.actionType === 'updatedDetails'
          ? text.updatedDetails(n)
          : c.actionType === 'grantedTemporaryEditor'
            ? text.grantedTemporaryEditor(n)
            : text.updatedOwners(n);
  return <>{fill(template, parts)}</>;
};
