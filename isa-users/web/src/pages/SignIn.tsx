import { FormEvent, useState } from 'react';

import logoMinimal from '../isa-brand/logos/isa-minimal/isa-minimal-color.svg';
import logoWhite from '../isa-brand/logos/isa-wide/isa-wide-white.svg';

import { post } from '../api';
import { Icon, IconName } from '../components/Icons';
import { LanguageSelect } from '../components/LanguageSelect';
import { Popup } from '../components/Popup';
import { WorldDots } from '../components/WorldDots';
import { Text, locale, messages } from '../i18n';

const text = messages({
  home: {
    en: 'International Slackline Association home',
    es: 'Inicio de la International Slackline Association',
    fr: "Accueil de l'International Slackline Association",
    pt: 'Página inicial da International Slackline Association',
  },
  isa: {
    en: 'International Slackline Association',
    es: 'International Slackline Association',
    fr: 'International Slackline Association',
    pt: 'International Slackline Association',
  },
  benefitProfile: {
    en: 'Keep your ISA profile in one place',
    es: 'Tu perfil ISA en un solo lugar',
    fr: 'Votre profil ISA en un seul endroit',
    pt: 'Seu perfil ISA em um só lugar',
  },
  benefitCertificates: {
    en: 'Download your certificates as PDF',
    es: 'Descarga tus certificados en PDF',
    fr: 'Téléchargez vos certificats en PDF',
    pt: 'Baixe seus certificados em PDF',
  },
  benefitApps: {
    en: 'Sign in to SlackMap and other ISA apps',
    es: 'Inicia sesión en SlackMap y otras apps de la ISA',
    fr: 'Connectez-vous à SlackMap et aux autres applis ISA',
    pt: 'Entre no SlackMap e em outros apps da ISA',
  },
  pitchLine1: {
    en: 'One account for',
    es: 'Una cuenta para',
    fr: 'Un seul compte pour',
    pt: 'Uma conta para',
  },
  pitchLine2: {
    en: 'the slackline world',
    es: 'el mundo del slackline',
    fr: 'le monde de la slackline',
    pt: 'o mundo do slackline',
  },
  welcome: {
    en: 'Welcome',
    es: 'Te damos la bienvenida',
    fr: 'Bienvenue',
    pt: 'Boas-vindas',
  },
  lede: {
    en: 'Sign in, or create an account in a few seconds.',
    es: 'Inicia sesión o crea una cuenta en unos segundos.',
    fr: 'Connectez-vous ou créez un compte en quelques secondes.',
    pt: 'Entre ou crie uma conta em poucos segundos.',
  },
  signIn: {
    en: 'Sign in or sign up',
    es: 'Iniciar sesión o registrarse',
    fr: "Se connecter ou s'inscrire",
    pt: 'Entrar ou cadastrar-se',
  },
  cannotSignIn: {
    en: "Can't sign in?",
    es: '¿No puedes iniciar sesión?',
    fr: 'Impossible de vous connecter ?',
    pt: 'Não consegue entrar?',
  },
  notVerifiedHint: {
    en: "Most often the email isn't verified yet.",
    es: 'Casi siempre es porque el email aún no está verificado.',
    fr: "Le plus souvent, l'adresse e-mail n'est pas encore vérifiée.",
    pt: 'Na maioria das vezes, o e-mail ainda não foi verificado.',
  },
  getHelp: {
    en: 'Get help',
    es: 'Obtener ayuda',
    fr: "Obtenir de l'aide",
    pt: 'Obter ajuda',
  },
  consentBefore: {
    en: 'By signing up you accept the',
    es: 'Al registrarte aceptas las',
    fr: 'En vous inscrivant, vous acceptez les',
    pt: 'Ao se cadastrar, você aceita os',
  },
  terms: {
    en: 'Terms of Use',
    es: 'Condiciones de uso',
    fr: "Conditions d'utilisation",
    pt: 'Termos de uso',
  },
  and: { en: 'and the', es: 'y la', fr: 'et la', pt: 'e a' },
  privacy: {
    en: 'Privacy Policy',
    es: 'Política de privacidad',
    fr: 'Politique de confidentialité',
    pt: 'Política de privacidade',
  },
  consentAfter: {
    en: '. Your information is never sold or used for advertising.',
    es: '. Tus datos nunca se venden ni se usan para publicidad.',
    fr: '. Vos informations ne sont jamais vendues ni utilisées à des fins publicitaires.',
    pt: '. Seus dados nunca são vendidos nem usados para publicidade.',
  },
  helpTitle: {
    en: "Can't sign in or reset your password?",
    es: '¿No puedes iniciar sesión o restablecer tu contraseña?',
    fr: 'Impossible de vous connecter ou de réinitialiser votre mot de passe ?',
    pt: 'Não consegue entrar ou redefinir sua senha?',
  },
  // "Forgot password" stays in English: it names the link on the sign-in page, which is English only.
  helpBody: {
    en: 'Most often your email is not verified: without a verified email, "Forgot password" cannot send you a reset code. Enter your email and we\'ll send you a verification link. Click it, then reset your password.',
    es: 'Casi siempre tu email no está verificado: sin un email verificado, "Forgot password" no puede enviarte un código para restablecer la contraseña. Escribe tu email y te enviaremos un enlace de verificación. Haz clic en él y luego restablece tu contraseña.',
    fr: "Le plus souvent, votre adresse e-mail n'est pas vérifiée : sans adresse vérifiée, « Forgot password » ne peut pas vous envoyer de code de réinitialisation. Saisissez votre adresse e-mail et nous vous enverrons un lien de vérification. Cliquez dessus, puis réinitialisez votre mot de passe.",
    pt: 'Na maioria das vezes, seu e-mail não está verificado: sem um e-mail verificado, "Forgot password" não consegue enviar um código de redefinição. Digite seu e-mail e enviaremos um link de verificação. Clique nele e depois redefina sua senha.',
  },
  helpSent: {
    en: 'If an unverified account exists for this email, a verification link is on its way. Check your spam folder too. If your email is already verified, use "Forgot password" on the sign-in page.',
    es: 'Si existe una cuenta sin verificar con este email, te llegará un enlace de verificación. Revisa también la carpeta de spam. Si tu email ya está verificado, usa "Forgot password" en la página de inicio de sesión.',
    fr: 'Si un compte non vérifié existe pour cette adresse, un lien de vérification est en route. Vérifiez aussi vos spams. Si votre adresse est déjà vérifiée, utilisez « Forgot password » sur la page de connexion.',
    pt: 'Se existir uma conta não verificada com este e-mail, um link de verificação está a caminho. Confira também a pasta de spam. Se seu e-mail já estiver verificado, use "Forgot password" na página de login.',
  },
  yourEmail: {
    en: 'Your email',
    es: 'Tu email',
    fr: 'Votre e-mail',
    pt: 'Seu e-mail',
  },
  sendLink: {
    en: 'Send link',
    es: 'Enviar enlace',
    fr: 'Envoyer le lien',
    pt: 'Enviar link',
  },
  stillStuck: {
    en: "Still stuck, or haven't signed up yet with this email? Contact us and include the email address you registered with.",
    es: '¿Sigues sin poder entrar o aún no te has registrado con este email? Escríbenos e indica el email con el que te registraste.',
    fr: "Toujours bloqué, ou pas encore inscrit avec cette adresse ? Contactez-nous en indiquant l'adresse e-mail utilisée lors de l'inscription.",
    pt: 'Ainda sem acesso, ou ainda não se cadastrou com este e-mail? Fale conosco e informe o e-mail com que você se cadastrou.',
  },
  contactSubject: {
    en: 'Cannot Access My ISA Account',
    es: 'No puedo acceder a mi cuenta ISA',
    fr: "Impossible d'accéder à mon compte ISA",
    pt: 'Não consigo acessar minha conta ISA',
  },
  contactBody: {
    en: 'My email address is: ... \n',
    es: 'Mi dirección de email es: ... \n',
    fr: 'Mon adresse e-mail est : ... \n',
    pt: 'Meu endereço de e-mail é: ... \n',
  },
  contactUs: {
    en: 'Contact us',
    es: 'Contáctanos',
    fr: 'Nous contacter',
    pt: 'Fale conosco',
  },
});

const benefits: { icon: IconName; text: Text }[] = [
  { icon: 'account', text: text.benefitProfile },
  { icon: 'certificate', text: text.benefitCertificates },
  { icon: 'pin', text: text.benefitApps },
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
          <img alt={text.home} src={logoWhite} className="welcome-logo" />
        </a>
        <div className="welcome-pitch">
          <h1>
            {text.pitchLine1}
            <br />
            {text.pitchLine2}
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
          <img alt={text.isa} src={logoMinimal} className="welcome-mark" />
          <h2>{text.welcome}</h2>
          <p className="lede">{text.lede}</p>
          <button className="button primary large full" onClick={onSignIn}>
            {text.signIn}
          </button>
          <div className="help-box">
            <strong>{text.cannotSignIn}</strong>
            <p className="caption">{text.notVerifiedHint}</p>
            <Popup title={text.getHelp} buttonClassName="button text small">
              <CannotAccessInfo />
            </Popup>
          </div>
          <p className="caption consent">
            {text.consentBefore} <a href="/terms">{text.terms}</a> {text.and}{' '}
            <a href="/privacy">{text.privacy}</a>
            {text.consentAfter}
          </p>
          <LanguageSelect />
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
      await post('verify/send-email', { email: email.trim(), locale });
      setState('sent');
    } catch {
      setState('idle');
    }
  };

  return (
    <div>
      <h2>{text.helpTitle}</h2>
      <p>{text.helpBody}</p>
      {state === 'sent' ? (
        <p className="notice">{text.helpSent}</p>
      ) : (
        <form className="inline-form" onSubmit={submit}>
          <input
            type="email"
            required
            placeholder={text.yourEmail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button type="submit" className="button primary" disabled={state === 'sending'}>
            {text.sendLink}
          </button>
        </form>
      )}
      <p>{text.stillStuck}</p>
      <a
        className="button"
        href={`mailto:account@slacklineinternational.org?subject=${encodeURIComponent(
          text.contactSubject,
        )}&body=${encodeURIComponent(text.contactBody)}`}
      >
        {text.contactUs}
      </a>
    </div>
  );
}
