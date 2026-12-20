import { useEffect, useState } from 'react';

import { Text, messages } from '../i18n';
import { Icon } from './Icons';

const text = messages({
  close: { en: 'Close', es: 'Cerrar', fr: 'Fermer', pt: 'Fechar' },
});

type Message = { text: Text; kind: 'success' | 'error' };

let setMessage: ((message: Message | null) => void) | undefined;

export function showError(message: Text) {
  setMessage?.({ text: message, kind: 'error' });
}

export function showSuccess(message: Text) {
  setMessage?.({ text: message, kind: 'success' });
}

export function Toast() {
  const [message, set] = useState<Message | null>(null);

  useEffect(() => {
    setMessage = set;
    return () => {
      setMessage = undefined;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => set(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  return (
    <div className={`toast ${message.kind}`} role="alert">
      <Icon name={message.kind === 'error' ? 'error' : 'check'} size={20} />
      <span>{message.text}</span>
      <button className="icon-button" onClick={() => set(null)} aria-label={text.close}>
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
