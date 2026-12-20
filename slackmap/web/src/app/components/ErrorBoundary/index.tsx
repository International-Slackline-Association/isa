import { Component, FC, ReactNode } from 'react';

import { Alert, Backdrop, Stack, Typography } from '@mui/material';

import { messages } from 'i18n';

const text = messages({
  title: {
    en: 'An unexpected error occured in your browser',
    es: 'Ocurrió un error inesperado en tu navegador',
    fr: 'Une erreur inattendue est survenue dans votre navigateur',
    pt: 'Ocorreu um erro inesperado no seu navegador',
  },
  notified: {
    en: 'We have been notified of the error and will investigate it as soon as possible.',
    es: 'Hemos sido notificados del error y lo investigaremos lo antes posible.',
    fr: "Nous avons été informés de l'erreur et l'examinerons dès que possible.",
    pt: 'Fomos notificados do erro e vamos investigá-lo o mais rápido possível.',
  },
  writeTo: { en: 'Write to ', es: 'Escribe a ', fr: 'Écrivez à ', pt: 'Escreva para ' },
  ifHelp: {
    en: ' if you need help.',
    es: ' si necesitas ayuda.',
    fr: " si vous avez besoin d'aide.",
    pt: ' se precisar de ajuda.',
  },
  errorMessage: {
    en: 'Error message: ',
    es: 'Mensaje de error: ',
    fr: "Message d'erreur : ",
    pt: 'Mensagem de erro: ',
  },
});

const contact = 'slackmap@slacklineinternational.org';

interface FallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

function ErrorBoundyFallBack({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <Backdrop
      sx={{ p: 2 }}
      open={true}
      onClick={() => {
        resetErrorBoundary();
      }}
    >
      <Alert severity="error" sx={{ alignItems: 'center' }}>
        <Stack spacing={2}>
          <Typography variant="body2Bold">{text.title}</Typography>
          <Typography variant="body2">
            {text.notified} <br />
            {text.writeTo}
            <b>{contact}</b>
            {text.ifHelp}
          </Typography>
          <Typography variant="body2">
            <b>{text.errorMessage}</b>
            {error.message}
          </Typography>
        </Stack>
      </Alert>
    </Backdrop>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.log('Error: ', error);
  }

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <ErrorBoundyFallBack
          error={error}
          resetErrorBoundary={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}

export function withErrorBoundry<P extends object>(WrappedComponent: FC<P>) {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}
