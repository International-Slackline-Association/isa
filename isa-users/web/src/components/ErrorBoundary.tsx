import { Component, ReactNode } from 'react';

import { messages } from '../i18n';

const text = messages({
  failed: {
    en: 'Something went wrong. Unknown error.',
    es: 'Algo salió mal. Error desconocido.',
    fr: "Une erreur s'est produite. Erreur inconnue.",
    pt: 'Algo deu errado. Erro desconhecido.',
  },
});

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card error-fallback">
        <h3>{text.failed}</h3>
      </div>
    );
  }
}
