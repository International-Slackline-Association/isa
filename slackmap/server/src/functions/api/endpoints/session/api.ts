import { issueSession } from '../../../../core/features/session';
import { logger } from '../../../../core/logger';
import { Request, Route, json } from '../../../http';

// Only the origin, so a host page's path or query never reaches the log.
const hostOrigin = (host: unknown) => {
  try {
    return typeof host === 'string' && host ? new URL(host).origin : undefined;
  } catch {
    return undefined;
  }
};

const createSession = async (req: Request) => {
  const embed = req.body?.embed === true;
  const { cookies, values, expiresAt } = await issueSession(req.body?.token, req.headers, Boolean(req.user));
  if (!embed) return { ...json({ expiresAt }), multiValueHeaders: { 'Set-Cookie': cookies } };
  logger.info('Embed session', { host: hostOrigin(req.body?.host) ?? null });
  return json({
    expiresAt,
    policy: values['CloudFront-Policy'],
    signature: values['CloudFront-Signature'],
    keyPairId: values['CloudFront-Key-Pair-Id'],
  });
};

export const sessionRoutes: Record<string, Route> = {
  'POST /session': createSession,
};
