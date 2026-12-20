import React, { useState } from 'react';

import Button from '@mui/material/Button';

import { ResumeAction, signIn } from 'app/signIn';
import { messages } from 'i18n';
import isaLogo from 'isa-brand/logos/isa-wide/isa-wide-color.svg';

import { PopupDialog } from './PopupDialog';

const text = messages({
  isaName: {
    en: 'International Slackline Association',
    es: 'International Slackline Association',
    fr: 'International Slackline Association',
    pt: 'International Slackline Association',
  },
  title: {
    en: 'Sign in to continue',
    es: 'Inicia sesión para continuar',
    fr: 'Connectez-vous pour continuer',
    pt: 'Entre para continuar',
  },
  description: {
    en: "SlackMap uses your ISA account. If you don't have one, creating it takes a few seconds.",
    es: 'SlackMap usa tu cuenta ISA. Si no tienes una, crearla toma unos segundos.',
    fr: "SlackMap utilise votre compte ISA. Si vous n'en avez pas, le créer prend quelques secondes.",
    pt: 'O SlackMap usa sua conta ISA. Se você não tem uma, criá-la leva poucos segundos.',
  },
  signIn: {
    en: 'Sign in or sign up',
    es: 'Inicia sesión o regístrate',
    fr: 'Se connecter ou créer un compte',
    pt: 'Entrar ou criar conta',
  },
});

type Target = { to?: string; resume?: ResumeAction };

export const useSignInDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [target, setTarget] = useState<Target>({});

  const SignInDialog: React.FC = () => (
    <PopupDialog
      open={isOpen}
      onClose={() => setIsOpen(false)}
      width={380}
      centered
      image={<img src={isaLogo} alt={text.isaName} style={{ width: 200, maxWidth: '70%' }} />}
      title={text.title}
      description={text.description}
      actions={
        <Button variant="contained" onClick={() => signIn(target)}>
          {text.signIn}
        </Button>
      }
    />
  );

  const showSignInDialog = (afterSignIn: Target = {}) => {
    setTarget(afterSignIn);
    setIsOpen(true);
  };

  return { SignInDialog, showSignInDialog };
};
