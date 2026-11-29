import { MouseEvent, useEffect, useRef, useState } from 'react';

import logoWhite from '../isa-brand/logos/isa-wide/isa-wide-white.svg';

import { User } from '../api';
import { navigate } from '../router';
import { Avatar } from './Avatar';
import { Icon, IconName } from './Icons';
import { showError, showSuccess } from './Toast';

interface Props {
  user: User;
  path: string;
  onSignOut: () => void;
}

const links: { title: string; href: string; icon: IconName }[] = [
  { title: 'Profile', href: '/user/profile', icon: 'account' },
  { title: 'Certificates', href: '/user/certificates', icon: 'certificate' },
];

const apps: { title: string; href: string; icon: IconName }[] = [
  { title: 'SlackMap', href: 'https://slackmap.com', icon: 'pin' },
  { title: 'SportHub', href: 'https://slacklinesport.org', icon: 'trophy' },
  { title: 'SlackData', href: 'https://www.slackdata.org', icon: 'chart' },
];

const contactHref = `mailto:account@slacklineinternational.org?subject=${encodeURIComponent('ISA Account Contact')}`;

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
        <img alt="International Slackline Association home" src={logoWhite} />
      </a>
      <ProfileRow user={props.user} onSignOut={props.onSignOut} />
      <p className="section-title">Your account</p>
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
      <p className="section-title">ISA apps</p>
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
        <a href={contactHref}>Contact</a>
        <a href="/terms">Terms</a>
        <a href="/privacy">Privacy</a>
        <a
          href="https://github.com/International-Slackline-Association/isa"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open source
        </a>
      </div>
      <p className="copyright">© International Slackline Association</p>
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
      () => showSuccess('ISA ID copied'),
      (error) => {
        console.error(error);
        showError(`Could not copy. Your ISA ID: ${user.userId}`);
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
          aria-label="Account"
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
                  Copy ISA ID
                </button>
              </li>
              <li>
                <a href={contactHref} onClick={() => setMenuOpen(false)}>
                  <Icon name="email" size={18} />
                  Contact ISA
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
                    Open {app.title}
                  </a>
                </li>
              ))}
              <li>
                <hr />
              </li>
              <li>
                <button onClick={onSignOut}>
                  <Icon name="logout" size={18} />
                  Sign out
                </button>
              </li>
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
