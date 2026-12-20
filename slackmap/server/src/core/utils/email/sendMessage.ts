import { SendEmailCommand } from '@aws-sdk/client-ses';
import { ses } from '../../aws/clients';

import type { Locale } from '../../i18n';
import { logger } from '../../logger';
import newMessageHTML from './__static/newMessageHtml';

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

const texts = {
  T_INTRO: {
    en: 'A user wants to contact you on SlackMap.',
    es: 'Alguien quiere contactarte en SlackMap.',
    fr: 'Quelqu’un souhaite vous contacter sur SlackMap.',
    pt: 'Alguém quer entrar em contato com você no SlackMap.',
  },
  T_FROM: { en: 'From:', es: 'De:', fr: 'De :', pt: 'De:' },
  T_NAME: { en: 'Name:', es: 'Nombre:', fr: 'Nom :', pt: 'Nome:' },
  T_EMAIL: { en: 'Email:', es: 'Email:', fr: 'E-mail :', pt: 'E-mail:' },
  T_CONTEXT: { en: 'Context:', es: 'Contexto:', fr: 'Contexte :', pt: 'Contexto:' },
  T_CONTEXT_TEXT: {
    en: 'The person was browsing the following URL when they decided to contact you:',
    es: 'La persona estaba viendo esta página cuando decidió contactarte:',
    fr: 'La personne consultait cette page quand elle a décidé de vous contacter :',
    pt: 'A pessoa estava vendo esta página quando decidiu entrar em contato:',
  },
  T_MESSAGE: { en: 'Message:', es: 'Mensaje:', fr: 'Message :', pt: 'Mensagem:' },
  T_REPORT: {
    en: 'If this message is inappropriate, please report it to the slackmap@slacklineinternational.org',
    es: 'Si este mensaje es inapropiado, infórmalo a slackmap@slacklineinternational.org',
    fr: 'Si ce message est inapproprié, signalez-le à slackmap@slacklineinternational.org',
    pt: 'Se esta mensagem for inadequada, denuncie para slackmap@slacklineinternational.org',
  },
} satisfies Record<string, Record<Locale, string>>;

const subject: Record<Locale, string> = {
  en: 'You have a new message on SlackMap!',
  es: '¡Tienes un nuevo mensaje en SlackMap!',
  fr: 'Vous avez un nouveau message sur SlackMap !',
  pt: 'Você tem uma nova mensagem no SlackMap!',
};

export const sendNewMessageEmail = async (params: {
  from: {
    username: string;
    email: string;
  };
  to: {
    email: string;
  };
  context_url: string;
  message: string;
  locale: Locale;
}) => {
  if (process.env.SLACKMAP_EMAIL_DISABLED === 'true') {
    logger.info('Email skipped', { contextUrl: params.context_url });
    return;
  }
  // Every value is user-written; a replacer function keeps '$' patterns literal.
  const values: Record<string, string> = {
    SENDER_NAME: params.from.username,
    SENDER_EMAIL: params.from.email,
    CONTEXT_URL: params.context_url,
    MESSAGE: params.message,
    ...Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, text[params.locale]])),
  };
  const html = newMessageHTML.replace(/{{(\w+)}}/g, (match, key: string) =>
    key in values ? escapeHtml(values[key]) : match,
  );

  logger.debug('Sending email', { contextUrl: params.context_url });
  await ses.send(
    new SendEmailCommand({
      Destination: {
        ToAddresses: [params.to.email],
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
          Data: subject[params.locale],
        },
      },
      ReplyToAddresses: [params.from.email],
      Source: '"SlackMap" <slackmap@slacklineinternational.org>',
    }),
  );
};
