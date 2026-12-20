import { SendEmailCommand } from '@aws-sdk/client-ses';
import { ses } from '../../aws/clients';
import type { Locale } from '../../i18n';
import { logger } from '../../logger';

const isaAddress = 'slackmap@slacklineinternational.org';

// No date or hour in the text: the server does not know the member's time zone.
const texts = {
  ending: {
    en: (featureName: string) => ({
      subject: `${featureName} ends soon on SlackMap`,
      body: `Your activation of ${featureName} ends within about a day. If it stays up, extend it; if it is down, deactivate it:`,
    }),
    es: (featureName: string) => ({
      subject: `${featureName} termina pronto en SlackMap`,
      body: `Tu activación de ${featureName} termina en aproximadamente un día. Si sigue montada, extiéndela; si ya está desmontada, desactívala:`,
    }),
    fr: (featureName: string) => ({
      subject: `${featureName} se termine bientôt sur SlackMap`,
      body: `Votre activation de ${featureName} se termine dans environ un jour. Si elle reste montée, prolongez-la ; si elle est démontée, désactivez-la :`,
    }),
    pt: (featureName: string) => ({
      subject: `${featureName} termina em breve no SlackMap`,
      body: `Sua ativação de ${featureName} termina em cerca de um dia. Se continuar montada, estenda; se já foi desmontada, desative:`,
    }),
  },
  datesRunningOut: {
    en: (featureName: string) => ({
      subject: `The last date for ${featureName} is coming up`,
      body: `The last of your dates for ${featureName} on SlackMap is within a week. If you meet there again, add more dates:`,
    }),
    es: (featureName: string) => ({
      subject: `Se acerca la última fecha de ${featureName}`,
      body: `La última de tus fechas para ${featureName} en SlackMap es dentro de una semana. Si vuelven a reunirse allí, añade más fechas:`,
    }),
    fr: (featureName: string) => ({
      subject: `La dernière date pour ${featureName} approche`,
      body: `La dernière de vos dates pour ${featureName} sur SlackMap est dans moins d'une semaine. Si vous vous y retrouvez encore, ajoutez d'autres dates :`,
    }),
    pt: (featureName: string) => ({
      subject: `A última data de ${featureName} está chegando`,
      body: `A última das suas datas para ${featureName} no SlackMap é daqui a menos de uma semana. Se vocês se encontrarem lá de novo, adicione mais datas:`,
    }),
  },
} satisfies Record<string, Record<Locale, (featureName: string) => { subject: string; body: string }>>;

const greeting: Record<Locale, (name: string) => string> = {
  en: (name) => `Hi ${name},`,
  es: (name) => `Hola ${name}:`,
  fr: (name) => `Bonjour ${name},`,
  pt: (name) => `Olá ${name},`,
};

const why: Record<Locale, string> = {
  en: 'You get this because you activated it with your name. To stop these emails, untick "Email me" on its page.',
  es: 'Recibes esto porque lo activaste con tu nombre. Para dejar de recibir estos emails, desmarca el aviso por email en su página.',
  fr: "Vous recevez ceci parce que vous l'avez activé avec votre nom. Pour ne plus recevoir ces e-mails, décochez le rappel par e-mail sur sa page.",
  pt: 'Você recebe isto porque ativou com seu nome. Para parar de receber estes e-mails, desmarque o aviso por e-mail na página.',
};

export const sendActivationReminderEmail = async (params: {
  kind: keyof typeof texts;
  to: { name: string; email: string };
  featureName: string;
  featureUrl: string;
  locale: Locale;
}) => {
  if (process.env.SLACKMAP_EMAIL_DISABLED === 'true') {
    logger.info('Email skipped', { featureUrl: params.featureUrl, kind: params.kind });
    return;
  }
  const { subject, body } = texts[params.kind][params.locale](params.featureName);
  const text = [
    greeting[params.locale](params.to.name),
    '',
    body,
    params.featureUrl,
    '',
    why[params.locale],
  ].join('\n');

  await ses.send(
    new SendEmailCommand({
      Destination: { ToAddresses: [params.to.email] },
      Message: {
        Subject: { Charset: 'UTF-8', Data: subject },
        Body: { Text: { Charset: 'UTF-8', Data: text } },
      },
      Source: `"SlackMap" <${isaAddress}>`,
    }),
  );
  logger.info('Activation reminder sent', { featureUrl: params.featureUrl, kind: params.kind });
};
