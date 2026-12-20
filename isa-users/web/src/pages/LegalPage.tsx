import { ReactNode } from 'react';

import { Icon } from '../components/Icons';
import { Text, locale, messages } from '../i18n';

const text = messages({
  account: { en: 'ISA Account', es: 'Cuenta ISA', fr: 'Compte ISA', pt: 'Conta ISA' },
  effective: {
    en: (date: string) => `Effective: ${date}`,
    es: (date: string) => `Vigente desde: ${date}`,
    fr: (date: string) => `En vigueur : ${date}`,
    pt: (date: string) => `Em vigor desde: ${date}`,
  },
  englishOnly: {
    en: '',
    es: 'Este texto solo está disponible en inglés.',
    fr: "Ce texte n'est disponible qu'en anglais.",
    pt: 'Este texto está disponível apenas em inglês.',
  },
});

export function LegalPage(props: { title: Text; effective: string; children: ReactNode }) {
  return (
    <main className="legal">
      <a href="/" className="button small legal-back">
        <Icon name="chevronLeft" size={18} />
        {text.account}
      </a>
      <article className="card">
        <h1>{props.title}</h1>
        <p className="caption">{text.effective(
            new Date(props.effective).toLocaleDateString(locale, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'UTC',
            }),
          )}</p>
        {text.englishOnly && <p className="caption">{text.englishOnly}</p>}
        {props.children}
      </article>
    </main>
  );
}
