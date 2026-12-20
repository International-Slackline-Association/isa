import { SendEmailCommand } from '@aws-sdk/client-ses';
import { ses } from '../../core/aws/clients';
import { isaToolsApi } from '../../core/external-api/isa-tools-api';
import type { Locale } from '../../core/i18n';

import verifyEmailReminderHtml from './__static/verifyEmailReminderHtml';

const text = {
  subject: {
    en: 'Verify your email address',
    es: 'Verifica tu dirección de email',
    fr: 'Vérifiez votre adresse e-mail',
    pt: 'Verifique seu endereço de e-mail',
  },
  intro: {
    en: 'Please verify your email address by clicking the button below. The link will expire in 7 days.',
    es: 'Verifica tu dirección de email haciendo clic en el botón de abajo. El enlace caduca en 7 días.',
    fr: "Veuillez vérifier votre adresse e-mail en cliquant sur le bouton ci-dessous. Le lien expire dans 7 jours.",
    pt: 'Verifique seu endereço de e-mail clicando no botão abaixo. O link expira em 7 dias.',
  },
  ignore: {
    en: 'If you did not create an account with us, please ignore this email.',
    es: 'Si no creaste una cuenta con nosotros, ignora este email.',
    fr: "Si vous n'avez pas créé de compte chez nous, ignorez cet e-mail.",
    pt: 'Se você não criou uma conta conosco, ignore este e-mail.',
  },
  button: {
    en: 'Verify your email address',
    es: 'Verificar mi email',
    fr: 'Vérifier mon adresse e-mail',
    pt: 'Verificar meu e-mail',
  },
} satisfies Record<string, Record<Locale, string>>;

// Without a page locale the page the link opens follows the reader's browser.
export const sendEmailVerificationLink = async (
  username: string,
  email: string,
  locale: Locale,
  pageLocale: Locale | undefined,
) => {
  const { token } = await isaToolsApi.signDocument({
    content: JSON.stringify({ username, email }),
    expiresInSeconds: 60 * 60 * 24 * 7,
    subject: 'account-api.slacklineinternational.org',
    createHash: false,
  });
  const verificationUrl =
    'https://account-api.slacklineinternational.org/verify/confirm-email?token=' +
    token +
    (pageLocale ? '&lang=' + pageLocale : '');

  const html = verifyEmailReminderHtml
    .replace(/{{VERIFICATION_URL}}/g, verificationUrl)
    .replace('{{LANG}}', locale)
    .replace('{{INTRO}}', text.intro[locale])
    .replace('{{IGNORE}}', text.ignore[locale])
    .replace('{{BUTTON}}', text.button[locale]);
  await ses.send(
    new SendEmailCommand({
      Destination: {
        ToAddresses: [email],
      },
      Message: {
        Body: {
          Html: {
            Charset: 'UTF-8',
            Data: html,
          },
        },
        Subject: {
          Charset: 'UTF-8',
          Data: text.subject[locale],
        },
      },
      ReplyToAddresses: ['account@slacklineinternational.org'],
      Source: '"ISA Account" <account@slacklineinternational.org>',
    }),
  );
};
