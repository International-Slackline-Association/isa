import { FormEvent, useState } from 'react';

import logoMinimal from '../isa-brand/logos/isa-minimal/isa-minimal-color.svg';
import logoWhite from '../isa-brand/logos/isa-wide/isa-wide-white.svg';

import { post } from '../api';
import { Icon, IconName } from '../components/Icons';
import { Popup } from '../components/Popup';
import { WorldDots } from '../components/WorldDots';

const benefits: { icon: IconName; text: string }[] = [
  { icon: 'account', text: 'Keep your ISA profile in one place' },
  { icon: 'certificate', text: 'Download your certificates as PDF' },
  { icon: 'pin', text: 'Sign in to SlackMap and other ISA apps' },
];

export function SignIn({ onSignIn }: { onSignIn: () => void }) {
  return (
    <main className="welcome">
      <section className="welcome-brand">
        <WorldDots />
        <a
          href="https://www.slacklineinternational.org"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img alt="International Slackline Association home" src={logoWhite} className="welcome-logo" />
        </a>
        <div className="welcome-pitch">
          <h1>
            One account for
            <br />
            the slackline world
          </h1>
          <ul className="benefits">
            {benefits.map((b) => (
              <li key={b.icon}>
                <span className="benefit-icon">
                  <Icon name={b.icon} size={18} />
                </span>
                {b.text}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="welcome-actions">
        <div>
          <img alt="International Slackline Association" src={logoMinimal} className="welcome-mark" />
          <h2>Welcome</h2>
          <p className="lede">Sign in, or create an account in a few seconds.</p>
          <button className="button primary large full" onClick={onSignIn}>
            Sign in or sign up
          </button>
          <div className="help-box">
            <strong>Can't sign in?</strong>
            <p className="caption">Most often the email isn't verified yet.</p>
            <Popup title="Get help" buttonClassName="button text small">
              <CannotAccessInfo />
            </Popup>
          </div>
          <p className="caption consent">
            By signing up you accept the <a href="/terms">Terms of Use</a> and the{' '}
            <a href="/privacy">Privacy Policy</a>. Your information is never sold or used for
            advertising.
          </p>
        </div>
      </section>
    </main>
  );
}

function CannotAccessInfo() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState('sending');
    try {
      await post('verify/send-email', { email: email.trim() });
      setState('sent');
    } catch {
      setState('idle');
    }
  };

  return (
    <div>
      <h2>Can't sign in or reset your password?</h2>
      <p>
        Most often your email is <b>not verified</b>: without a verified email, "Forgot password"
        cannot send you a reset code. Enter your email and we'll send you a verification link.
        Click it, then reset your password.
      </p>
      {state === 'sent' ? (
        <p className="notice">
          If an unverified account exists for this email, a verification link is on its way. Check
          your spam folder too. If your email is already verified, use "Forgot password" on the
          sign-in page.
        </p>
      ) : (
        <form className="inline-form" onSubmit={submit}>
          <input
            type="email"
            required
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="button primary" disabled={state === 'sending'}>
            Send link
          </button>
        </form>
      )}
      <p>
        Still stuck, or haven't signed up yet with this email? Contact us and include the email
        address you registered with.
      </p>
      <a
        className="button"
        href={`mailto:account@slacklineinternational.org?subject=${encodeURIComponent(
          'Cannot Access My ISA Account',
        )}&body=${encodeURIComponent('My email address is: ... \n')}`}
      >
        Contact us
      </a>
    </div>
  );
}
