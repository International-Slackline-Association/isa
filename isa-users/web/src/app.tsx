import { ComponentType, useEffect } from 'react';

import { User, useFetch } from './api';
import { useAuth } from './auth';
import { Contours } from './components/Contours';
import { Footer, Sidebar } from './components/Sidebar';
import { Spinner } from './components/Spinner';
import { Toast } from './components/Toast';
import { VerifyEmailBanner } from './components/VerifyEmailBanner';
import { Certificates } from './pages/Certificates';
import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { Profile } from './pages/Profile';
import { SignIn } from './pages/SignIn';
import { TermsAndConditions } from './pages/TermsAndConditions';
import { rememberProfileLanguage } from './i18n';
import { navigate, usePath } from './router';

const pages: Record<string, ComponentType<{ user: User; refetchUser: () => void }>> = {
  '/user/profile': Profile,
  '/user/certificates': Certificates,
};

const publicPages: Record<string, ComponentType> = {
  '/privacy': PrivacyPolicy,
  '/terms': TermsAndConditions,
};

export function App() {
  const path = usePath();
  const PublicPage = publicPages[path];
  return PublicPage ? <PublicPage /> : <AccountApp />;
}

function AccountApp() {
  const auth = useAuth();

  return (
    <>
      {auth.state === 'loading' ? (
        <FullPageSpinner />
      ) : auth.state === 'signedOut' ? (
        <SignIn onSignIn={auth.signIn} />
      ) : (
        <SignedIn onSignOut={auth.signOut} />
      )}
      <Toast />
    </>
  );
}

function SignedIn({ onSignOut }: { onSignOut: () => void }) {
  const { data: user, refetch } = useFetch<User>('user/details');
  const path = usePath();
  const Page = pages[path];

  useEffect(() => {
    if (!Page) navigate('/user/profile', { replace: true });
  }, [Page]);

  useEffect(() => {
    if (user) rememberProfileLanguage(user.language);
  }, [user]);

  if (!user?.email || !Page) return <FullPageSpinner />;

  return (
    <>
      <Contours />
      <Sidebar user={user} path={path} onSignOut={onSignOut} />
      <main className="page">
        <VerifyEmailBanner />
        <Page user={user} refetchUser={refetch} />
        <footer className="page-footer">
          <Footer />
        </footer>
      </main>
    </>
  );
}

function FullPageSpinner() {
  return (
    <div className="full-page-spinner">
      <Spinner size={48} />
    </div>
  );
}
