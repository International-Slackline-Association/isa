import { useEffect, useState } from 'react';

import { fetchUserAttributes } from 'aws-amplify/auth';

import { post } from '../api';
import { locale, messages } from '../i18n';

const text = messages({
  sent: {
    en: (email: string) => `A verification link is on its way to ${email}. Click it to verify your email.`,
    es: (email: string) => `Te hemos enviado un enlace de verificación a ${email}. Haz clic en él para verificar tu email.`,
    fr: (email: string) => `Un lien de vérification a été envoyé à ${email}. Cliquez dessus pour vérifier votre adresse e-mail.`,
    pt: (email: string) => `Um link de verificação está a caminho de ${email}. Clique nele para verificar seu e-mail.`,
  },
  notVerified: {
    en: (email: string) => `Your email ${email} is not verified. Without it you cannot reset your password.`,
    es: (email: string) => `Tu email ${email} no está verificado. Sin verificarlo no puedes restablecer tu contraseña.`,
    fr: (email: string) => `Votre adresse e-mail ${email} n'est pas vérifiée. Sans cela, vous ne pouvez pas réinitialiser votre mot de passe.`,
    pt: (email: string) => `Seu e-mail ${email} não está verificado. Sem isso, você não pode redefinir sua senha.`,
  },
  send: {
    en: 'Send verification email',
    es: 'Enviar email de verificación',
    fr: "Envoyer l'e-mail de vérification",
    pt: 'Enviar e-mail de verificação',
  },
});

export function VerifyEmailBanner() {
  const [unverifiedEmail, setUnverifiedEmail] = useState<string>();
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  useEffect(() => {
    fetchUserAttributes()
      .then((attributes) => {
        if (attributes.email_verified !== 'true') setUnverifiedEmail(attributes.email);
      })
      .catch((error) => console.error(error));
  }, []);

  if (!unverifiedEmail) return null;
  const email = unverifiedEmail;

  const send = async () => {
    setState('sending');
    try {
      await post('verify/send-email', { email, locale });
      setState('sent');
    } catch {
      setState('idle');
    }
  };

  return (
    <div className="banner" role="status">
      {state === 'sent' ? (
        <span>{text.sent(email)}</span>
      ) : (
        <>
          <span>{text.notVerified(email)}</span>
          <button className="button small" onClick={send} disabled={state === 'sending'}>
            {text.send}
          </button>
        </>
      )}
    </div>
  );
}
