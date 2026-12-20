import {
  AdminGetUserCommand,
  AdminUpdateUserAttributesCommand,
} from '@aws-sdk/client-cognito-identity-provider';

import { cisProvider } from '../../../core/aws/clients';
import * as db from '../../../core/db';
import { isaToolsApi } from '../../../core/external-api/isa-tools-api';
import { type Locale, isLocale, localeFromHeaders } from '../../../core/i18n';
import { logger } from '../../../core/logger';
import { generateISAIdFromUsername } from '../../../core/utils';
import { sendEmailVerificationLink } from '../../cognito/verify';
import { type Request, html } from '../../http';
import { jsonRoute } from '../utils';

const forgotPasswordUrl =
  `https://${process.env.AUTH_DOMAIN}/forgotPassword?client_id=${process.env.ACCOUNT_CLIENT_ID}` +
  `&response_type=code&redirect_uri=${encodeURIComponent(`https://${process.env.ACCOUNT_DOMAIN}`)}`;

const text = {
  verified: {
    en: (email: string) => `${email} has been verified.`,
    es: (email: string) => `${email} ha sido verificado.`,
    fr: (email: string) => `${email} a été vérifiée.`,
    pt: (email: string) => `${email} foi verificado.`,
  },
  next: {
    en: (reset: string, signIn: string) => `You can now <a href="${reset}">reset your password</a> or <a href="${signIn}">sign in</a>.`,
    es: (reset: string, signIn: string) => `Ahora puedes <a href="${reset}">restablecer tu contraseña</a> o <a href="${signIn}">iniciar sesión</a>.`,
    fr: (reset: string, signIn: string) => `Vous pouvez maintenant <a href="${reset}">réinitialiser votre mot de passe</a> ou <a href="${signIn}">vous connecter</a>.`,
    pt: (reset: string, signIn: string) => `Agora você pode <a href="${reset}">redefinir sua senha</a> ou <a href="${signIn}">entrar</a>.`,
  },
  failed: {
    en: 'Verification failed',
    es: 'La verificación ha fallado',
    fr: 'La vérification a échoué',
    pt: 'A verificação falhou',
  },
} satisfies Record<string, Record<Locale, string | ((...args: never[]) => string)>>;

const localeOf = (request: Request, chosen: unknown): Locale =>
  isLocale(chosen) ? chosen : localeFromHeaders(request.headers);

export const verifyEmail = async (request: Request) => {
  const token = request.query.token as string;
  const locale = localeOf(request, request.query.lang);

  const { content, isVerified } = await isaToolsApi.verifySignedDocument(token);

  if (isVerified) {
    const { username, email } = JSON.parse(content);
    await cisProvider.send(
      new AdminUpdateUserAttributesCommand({
        UserPoolId: process.env.USERPOOL_ID,
        Username: username,
        UserAttributes: [
          {
            Name: 'email_verified',
            Value: 'true',
          },
        ],
      }),
    );
    logger.info('Email verified');
    return html(
      `<html lang="${locale}"><body style="font-family: sans-serif"><h3>${text.verified[locale](email)}</h3>` +
        `<p>${text.next[locale](forgotPasswordUrl, `https://${process.env.ACCOUNT_DOMAIN}`)}</p></body></html>`,
    );
  }

  return html(`<html lang="${locale}"><body><h3>${text.failed[locale]}</h3></body></html>`);
};

const maxEmailsPerDay = 3;

// Answers the same whatever the email, so it never tells whether an account exists.
export const sendVerificationEmail = async (request: Request) => {
  const email = String(request.body?.email ?? '').trim();
  if (email.length > 128 || !/^[^\s@]+@[^\s@]+$/.test(email)) return {};

  // The pool signs in by email, case-insensitively, so the email is the username here.
  const cognitoUser = await cisProvider
    .send(new AdminGetUserCommand({ UserPoolId: process.env.USERPOOL_ID, Username: email }))
    .catch((error: Error) => {
      if (error.name === 'UserNotFoundException' || error.name === 'InvalidParameterException') {
        return undefined;
      }
      throw error;
    });
  const attribute = (name: string) =>
    cognitoUser?.UserAttributes?.find((a) => a.Name === name)?.Value;
  const verified = attribute('email_verified') === 'true';
  const cognitoEmail = attribute('email');
  if (!cognitoUser?.Username || !cognitoEmail || verified) {
    logger.info('Verification email not needed', { found: Boolean(cognitoUser), verified });
    return {};
  }

  const isaId = generateISAIdFromUsername(cognitoUser.Username);
  const day = new Date().toISOString().slice(0, 10);
  if (!(await db.claimVerificationEmail(isaId, day, maxEmailsPerDay))) {
    logger.info('Verification email not sent: daily limit reached or no user record', { isaId });
    return {};
  }
  try {
    const locale = localeOf(request, request.body?.locale);
    await sendEmailVerificationLink(cognitoUser.Username, cognitoEmail, locale, locale);
    logger.info('Verification email sent', { isaId });
  } catch (error) {
    logger.error('Verification email failed', { isaId, error: (error as Error).message });
  }
  return {};
};

export const verifyRoutes = {
  'GET /verify/confirm-email': verifyEmail,
  'POST /verify/send-email': jsonRoute(sendVerificationEmail),
};
