import { fetchAuthSession } from 'aws-amplify/auth';
import { useEffect, useState } from 'react';

import { apiBaseUrl, domain, sessionRequired } from 'app/api/constants';
import { isEmbed } from 'app/embed';

// Public.
const turnstileSiteKey = '0x4AAAAAAGDecDHSrTlBoDNO';
const sessionUrl = `${apiBaseUrl}/session`;
const expiryStorageKey = 'slackmapSessionExpiresAt';
const embedStorageKey = 'slackmapEmbedSession';
// Renew a little before the cookie runs out, so a request never races its expiry.
const renewMarginSeconds = 30 * 60;

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

type EmbedSession = { expiresAt: number; policy: string; signature: string; keyPairId: string };

// Kept in memory too, so a browser without storage still checks once per page load.
let knownExpiry = 0;
let embedSession: EmbedSession | undefined;
const readEmbedSession = () => {
  try {
    embedSession ??= JSON.parse(localStorage.getItem(embedStorageKey) ?? 'null') ?? undefined;
  } catch {}
  return embedSession;
};
const readExpiry = () => {
  if (isEmbed) return readEmbedSession()?.expiresAt ?? 0;
  try {
    return Math.max(knownExpiry, Number(localStorage.getItem(expiryStorageKey)) || 0);
  } catch {
    return knownExpiry;
  }
};
const writeExpiry = (expiresAt: number) => {
  knownExpiry = expiresAt;
  try {
    localStorage.setItem(expiryStorageKey, String(expiresAt));
  } catch {}
};
const writeEmbedSession = (session: EmbedSession) => {
  embedSession = session;
  try {
    localStorage.setItem(embedStorageKey, JSON.stringify(session));
  } catch {}
};

// Browsers drop an embedded page's cookies to other sites, so the embed carries its session in the URL,
// which CloudFront takes as a signed URL.
export const withSession = (url: string) => {
  const session = isEmbed && readEmbedSession();
  if (!session) return url;
  // Appended as they are: CloudFront's base64 is URL-safe, and URLSearchParams would encode its ~ as %7E.
  const query = `Policy=${session.policy}&Signature=${session.signature}&Key-Pair-Id=${session.keyPairId}`;
  return `${url}${url.includes('?') ? '&' : '?'}${query}`;
};

const hasSession = () => !sessionRequired || readExpiry() - renewMarginSeconds > Date.now() / 1000;

const loadTurnstile = () =>
  new Promise<Turnstile>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    script.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(script);
  });

// A card in the middle of a dimmed screen, so the check is not missed over the map.
const overlay = (message: string) => {
  const backdrop = document.createElement('div');
  Object.assign(backdrop.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    background: 'rgba(0,0,0,0.5)',
    fontFamily: 'var(--isa-font-family-body)',
  });
  const card = document.createElement('div');
  Object.assign(card.style, {
    background: 'white',
    color: '#222',
    padding: '24px',
    borderRadius: '12px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
    textAlign: 'center',
    maxWidth: '360px',
  });
  const text = document.createElement('p');
  Object.assign(text.style, { margin: '0 0 16px', fontSize: '17px', lineHeight: '1.4' });
  text.textContent = message;
  const slot = document.createElement('div');
  card.append(text, slot);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);
  return { backdrop, slot };
};

const getToken = async () => {
  if (import.meta.env.DEV) return '';
  const turnstile = await loadTurnstile();
  const { backdrop, slot } = overlay('One quick check that you are human, then the map loads.');
  // Hidden while Cloudflare decides on its own; shown only when the person has to click.
  Object.assign(backdrop.style, { opacity: '0', pointerEvents: 'none' });
  try {
    return await new Promise<string>((resolve, reject) => {
      const widgetId = turnstile.render(slot, {
        sitekey: turnstileSiteKey,
        appearance: 'interaction-only',
        'before-interactive-callback': () =>
          Object.assign(backdrop.style, { opacity: '1', pointerEvents: 'auto' }),
        callback: (token: string) => {
          turnstile.remove(widgetId);
          resolve(token);
        },
        'error-callback': () => reject(new Error('turnstile')),
      });
    });
  } finally {
    backdrop.remove();
  }
};

let failureShown = false;

export const showSessionFailure = () => {
  if (failureShown) return;
  failureShown = true;
  overlay(
    isEmbed
      ? `SlackMap couldn't start here. Reload the page or open ${domain}.`
      : `SlackMap couldn't start. Make sure cookies are allowed for ${domain}, then reload the page.`,
  );
};

const requestSession = (body: Record<string, string | boolean>, idToken?: string) =>
  fetch(sessionUrl, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify(body),
  });

const startEmbedSession = async () => {
  const host = document.referrer ? new URL(document.referrer).origin : undefined;
  const response = await requestSession({ token: await getToken(), embed: true, ...(host ? { host } : {}) });
  if (!response.ok) throw new Error(`session ${response.status}`);
  writeEmbedSession((await response.json()) as EmbedSession);
};

const startSession = async () => {
  if (isEmbed) return startEmbedSession();
  const idToken = await fetchAuthSession()
    .then((session) => session.tokens?.idToken?.toString())
    .catch(() => undefined);
  let response = idToken ? await requestSession({}, idToken) : undefined;
  if (!response || (!response.ok && response.status !== 429)) {
    response = await requestSession({ token: await getToken() });
  }
  if (!response.ok) throw new Error(`session ${response.status}`);
  const { expiresAt } = (await response.json()) as { expiresAt: number };
  writeExpiry(expiresAt);
};

let pending: Promise<void> | undefined;

// Settles once the browser holds a session cookie for the data host and the API, or the check
// failed; the requests then go out anyway and the server decides. At once where no session is required.
export const ensureSession = (renew = false): Promise<void> => {
  if (!sessionRequired || (!renew && hasSession())) return Promise.resolve();
  pending ??= startSession()
    .catch((error) => console.warn('Session not started', error))
    .finally(() => {
      pending = undefined;
    });
  return pending;
};

export const useSessionReady = () => {
  const [ready, setReady] = useState(hasSession);
  useEffect(() => {
    if (!ready) ensureSession().then(() => setReady(true));
  }, [ready]);
  return ready;
};
