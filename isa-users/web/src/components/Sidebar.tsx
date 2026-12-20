import { MouseEvent, useEffect, useRef, useState } from 'react';

import logoWhite from '../isa-brand/logos/isa-wide/isa-wide-white.svg';

import { User } from '../api';
import { Text, messages } from '../i18n';
import { navigate } from '../router';
import { Avatar } from './Avatar';
import { Icon, IconName } from './Icons';
import { LanguageSelect } from './LanguageSelect';
import { showError, showSuccess } from './Toast';

const text = messages({
  home: {
    en: 'International Slackline Association home',
    es: 'Inicio de la International Slackline Association',
    fr: "Accueil de l'International Slackline Association",
    pt: 'Página inicial da International Slackline Association',
  },
  profile: { en: 'Profile', es: 'Perfil', fr: 'Profil', pt: 'Perfil' },
  certificates: {
    en: 'Certificates',
    es: 'Certificados',
    fr: 'Certificats',
    pt: 'Certificados',
  },
  yourAccount: {
    en: 'Your account',
    es: 'Tu cuenta',
    fr: 'Votre compte',
    pt: 'Sua conta',
  },
  isaApps: { en: 'ISA apps', es: 'Apps de la ISA', fr: 'Applis ISA', pt: 'Apps da ISA' },
  contactSubject: {
    en: 'ISA Account Contact',
    es: 'Contacto Cuenta ISA',
    fr: 'Contact Compte ISA',
    pt: 'Contato Conta ISA',
  },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  terms: { en: 'Terms', es: 'Condiciones', fr: 'Conditions', pt: 'Termos' },
  privacy: { en: 'Privacy', es: 'Privacidad', fr: 'Confidentialité', pt: 'Privacidade' },
  openSource: {
    en: 'Open source',
    es: 'Código abierto',
    fr: 'Open source',
    pt: 'Código aberto',
  },
  copyright: {
    en: '© International Slackline Association',
    es: '© International Slackline Association',
    fr: '© International Slackline Association',
    pt: '© International Slackline Association',
  },
  idCopied: {
    en: 'ISA ID copied',
    es: 'ISA ID copiado',
    fr: 'ISA ID copié',
    pt: 'ISA ID copiado',
  },
  copyFailed: {
    en: (id: string) => `Could not copy. Your ISA ID: ${id}`,
    es: (id: string) => `No se pudo copiar. Tu ISA ID: ${id}`,
    fr: (id: string) => `Copie impossible. Votre ISA ID : ${id}`,
    pt: (id: string) => `Não foi possível copiar. Seu ISA ID: ${id}`,
  },
  account: { en: 'Account', es: 'Cuenta', fr: 'Compte', pt: 'Conta' },
  copyId: {
    en: 'Copy ISA ID',
    es: 'Copiar ISA ID',
    fr: "Copier l'ISA ID",
    pt: 'Copiar ISA ID',
  },
  contactIsa: {
    en: 'Contact ISA',
    es: 'Contactar con la ISA',
    fr: "Contacter l'ISA",
    pt: 'Contatar a ISA',
  },
  openApp: {
    en: (app: string) => `Open ${app}`,
    es: (app: string) => `Abrir ${app}`,
    fr: (app: string) => `Ouvrir ${app}`,
    pt: (app: string) => `Abrir ${app}`,
  },
  signOut: { en: 'Sign out', es: 'Cerrar sesión', fr: 'Se déconnecter', pt: 'Sair' },
});


interface Props {
  user: User;
  path: string;
  onSignOut: () => void;
}

const links: { title: Text; href: string; icon: IconName }[] = [
  { title: text.profile, href: '/user/profile', icon: 'account' },
  { title: text.certificates, href: '/user/certificates', icon: 'certificate' },
];

const apps: { title: string; href: string; icon: IconName }[] = [
  { title: 'SlackMap', href: 'https://slackmap.com', icon: 'pin' },
  { title: 'SportHub', href: 'https://slacklinesport.org', icon: 'trophy' },
  { title: 'SlackData', href: 'https://www.slackdata.org', icon: 'chart' },
];

const contactHref = `mailto:account@slacklineinternational.org?subject=${encodeURIComponent(text.contactSubject)}`;

export function Sidebar(props: Props) {
  const followLink = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <nav className="panel">
      <a
        className="panel-logo"
        href="https://www.slacklineinternational.org"
        target="_blank"
        rel="noopener noreferrer"
      >
        <img alt={text.home} src={logoWhite} />
      </a>
      <ProfileRow user={props.user} onSignOut={props.onSignOut} />
      <p className="section-title">{text.yourAccount}</p>
      <ul className="nav-links">
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              className={props.path === link.href ? 'active' : ''}
              onClick={(e) => followLink(e, link.href)}
            >
              <Icon name={link.icon} size={20} />
              {link.title}
            </a>
          </li>
        ))}
      </ul>
      <p className="section-title">{text.isaApps}</p>
      <ul className="nav-links apps">
        {apps.map((app) => (
          <li key={app.href}>
            <a href={app.href} target="_blank" rel="noopener noreferrer">
              <Icon name={app.icon} size={20} />
              {app.title}
              <span className="trailing">
                <Icon name="openInNew" size={16} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <div className="panel-footer">
        <Footer />
      </div>
    </nav>
  );
}

export function Footer() {
  return (
    <>
      <div className="footer-links">
        <a href={contactHref}>{text.contact}</a>
        <a href="/terms">{text.terms}</a>
        <a href="/privacy">{text.privacy}</a>
        <a
          href="https://github.com/International-Slackline-Association/isa"
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.openSource}
        </a>
      </div>
      <LanguageSelect />
      <p className="copyright">{text.copyright}</p>
    </>
  );
}

function ProfileRow({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [menuOpen]);

  const copyId = () => {
    setMenuOpen(false);
    navigator.clipboard.writeText(user.userId).then(
      () => showSuccess(text.idCopied),
      (error) => {
        console.error(error);
        showError(text.copyFailed(user.userId));
      },
    );
  };

  return (
    <div className="profile-row">
      <Avatar user={user} />
      <div className="profile-row-text">
        <span className="profile-row-name">
          {user.name} {user.surname}
        </span>
        <span className="mono">{user.userId}</span>
      </div>
      <div className="menu-anchor" ref={menuRef}>
        <button
          className="icon-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-haspopup="true"
          aria-expanded={menuOpen}
          aria-label={text.account}
        >
          <Icon name="more" size={20} />
        </button>
        {menuOpen && (
          <>
            <div className="menu-backdrop" onClick={() => setMenuOpen(false)} />
            <ul className="menu end sheet">
              <li>
                <button onClick={copyId}>
                  <Icon name="copy" size={18} />
                  {text.copyId}
                </button>
              </li>
              <li>
                <a href={contactHref} onClick={() => setMenuOpen(false)}>
                  <Icon name="email" size={18} />
                  {text.contactIsa}
                </a>
              </li>
              {apps.map((app) => (
                <li key={app.href} className="menu-app">
                  <a
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name={app.icon} size={18} />
                    {text.openApp(app.title)}
                  </a>
                </li>
              ))}
              <li>
                <hr />
              </li>
              <li>
                <button onClick={onSignOut}>
                  <Icon name="logout" size={18} />
                  {text.signOut}
                </button>
              </li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
