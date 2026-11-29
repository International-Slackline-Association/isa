import { ReactNode } from 'react';

import { Icon } from '../components/Icons';

export function LegalPage(props: { title: string; effective: string; children: ReactNode }) {
  return (
    <main className="legal">
      <a href="/" className="button small legal-back">
        <Icon name="chevronLeft" size={18} />
        ISA Account
      </a>
      <article className="card">
        <h1>{props.title}</h1>
        <p className="caption">Effective: {props.effective}</p>
        {props.children}
      </article>
    </main>
  );
}
