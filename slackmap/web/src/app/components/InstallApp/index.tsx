import { ReactNode, useState } from 'react';
import { useSelector } from 'react-redux';

import AddBoxOutlinedIcon from '@mui/icons-material/AddBoxOutlined';
import InstallMobileIcon from '@mui/icons-material/InstallMobile';
import IosShareIcon from '@mui/icons-material/IosShare';
import MenuIcon from '@mui/icons-material/Menu';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Box, Button, Stack, ThemeProvider, Typography, useMediaQuery as useMuiMediaQuery } from '@mui/material';

import { PopupDialog } from 'app/components/Dialogs/PopupDialog';
import { isReturningFromSignIn } from 'app/signIn';
import { selectIsUserSignedIn } from 'app/slices/app/selectors';
import { Text, messages } from 'i18n';
import { theme } from 'styles/theme';
import { radius, shadow, ui } from 'styles/theme/ui';
import { useAppLocalStorage } from 'utils/hooks/useAppLocalStorage';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

import { ManualSteps, useInstallWay } from './install';

const text = messages({
  tapShare: { en: 'Tap Share', es: 'Toca Compartir', fr: 'Touchez Partager', pt: 'Toque em Compartilhar' },
  addToHomeScreen: {
    en: 'Scroll down, tap Add to Home Screen',
    es: 'Desplázate hacia abajo y toca Agregar a inicio',
    fr: "Faites défiler vers le bas, touchez Sur l'écran d'accueil",
    pt: 'Role para baixo e toque em Adicionar à Tela de Início',
  },
  safariShare: {
    en: 'Tap Share in the toolbar',
    es: 'Toca Compartir en la barra de herramientas',
    fr: "Touchez Partager dans la barre d'outils",
    pt: 'Toque em Compartilhar na barra de ferramentas',
  },
  safariMenu: {
    en: 'Tap ••• next to the address bar',
    es: 'Toca ••• junto a la barra de direcciones',
    fr: "Touchez ••• à côté de la barre d'adresse",
    pt: 'Toque em ••• ao lado da barra de endereço',
  },
  chromeShare: {
    en: 'Tap Share in the address bar',
    es: 'Toca Compartir en la barra de direcciones',
    fr: "Touchez Partager dans la barre d'adresse",
    pt: 'Toque em Compartilhar na barra de endereço',
  },
  edgeMenu: {
    en: 'Tap ••• at the bottom',
    es: 'Toca ••• en la parte inferior',
    fr: 'Touchez ••• en bas',
    pt: 'Toque em ••• na parte inferior',
  },
  firefoxIosMenu: {
    en: 'Tap the menu ☰',
    es: 'Toca el menú ☰',
    fr: 'Touchez le menu ☰',
    pt: 'Toque no menu ☰',
  },
  firefoxAndroidMenu: {
    en: 'Tap the menu ⋮',
    es: 'Toca el menú ⋮',
    fr: 'Touchez le menu ⋮',
    pt: 'Toque no menu ⋮',
  },
  firefoxAndroidAdd: {
    en: 'Tap Add app to Home screen',
    es: 'Toca Agregar app a la pantalla de inicio',
    fr: "Touchez Ajouter l'appli à l'écran d'accueil",
    pt: 'Toque em Adicionar app à tela inicial',
  },
  install: { en: 'Install SlackMap', es: 'Instalar SlackMap', fr: 'Installer SlackMap', pt: 'Instalar o SlackMap' },
  browserAdds: {
    en: 'Your browser adds it to the home screen from its menu.',
    es: 'Tu navegador lo agrega a la pantalla de inicio desde su menú.',
    fr: "Votre navigateur l'ajoute à l'écran d'accueil depuis son menu.",
    pt: 'Seu navegador o adiciona à tela inicial pelo menu dele.',
  },
  gotIt: { en: 'Got it', es: 'Entendido', fr: 'Compris', pt: 'Entendi' },
  installApp: { en: 'Install app', es: 'Instalar app', fr: "Installer l'appli", pt: 'Instalar app' },
  addToHome: {
    en: 'Add SlackMap to your home screen',
    es: 'Agrega SlackMap a tu pantalla de inicio',
    fr: "Ajoutez SlackMap à votre écran d'accueil",
    pt: 'Adicione o SlackMap à sua tela inicial',
  },
  opensFull: {
    en: 'Opens full screen, one tap from your lines.',
    es: 'Se abre en pantalla completa, a un toque de tus líneas.',
    fr: 'S’ouvre en plein écran, à un geste de vos lignes.',
    pt: 'Abre em tela cheia, a um toque das suas linhas.',
  },
  notNow: { en: 'Not now', es: 'Ahora no', fr: 'Pas maintenant', pt: 'Agora não' },
  installShort: { en: 'Install', es: 'Instalar', fr: 'Installer', pt: 'Instalar' },
});

type Step = { text: Text; icon: ReactNode };

const share: Step = { text: text.tapShare, icon: <IosShareIcon /> };
const addToHomeScreen: Step = {
  text: text.addToHomeScreen,
  icon: <AddBoxOutlinedIcon />,
};

const stepsOf: Record<ManualSteps, Step[]> = {
  safari: [{ text: text.safariShare, icon: <IosShareIcon /> }, addToHomeScreen],
  safariMenu: [{ text: text.safariMenu, icon: <MoreHorizIcon /> }, share, addToHomeScreen],
  chromeIos: [{ text: text.chromeShare, icon: <IosShareIcon /> }, addToHomeScreen],
  edgeIos: [{ text: text.edgeMenu, icon: <MoreHorizIcon /> }, share, addToHomeScreen],
  firefoxIos: [{ text: text.firefoxIosMenu, icon: <MenuIcon /> }, share, addToHomeScreen],
  firefoxAndroid: [
    { text: text.firefoxAndroidMenu, icon: <MoreVertIcon /> },
    { text: text.firefoxAndroidAdd, icon: <AddBoxOutlinedIcon /> },
  ],
};

const StepsDialog = (props: { steps: ManualSteps; open: boolean; onClose: () => void }) => (
  <PopupDialog
    open={props.open}
    onClose={props.onClose}
    title={text.install}
    description={text.browserAdds}
    actions={
      <Button variant="contained" onClick={props.onClose}>
        {text.gotIt}
      </Button>
    }
  >
    <Stack component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {stepsOf[props.steps].map((step, i) => (
        <Stack
          key={step.text}
          component="li"
          direction="row"
          spacing={1.25}
          sx={{
            alignItems: 'center',
            py: 1,
            borderTop: i ? `1px solid ${ui.line}` : undefined,
          }}
        >
          <Box
            sx={{
              flex: 'none',
              width: 24,
              height: 24,
              borderRadius: '50%',
              bgcolor: ui.fill,
              display: 'grid',
              placeItems: 'center',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            {i + 1}
          </Box>
          <Typography variant="body2" sx={{ flex: 1 }}>
            {step.text}
          </Typography>
          <Box
            sx={{
              flex: 'none',
              display: 'grid',
              placeItems: 'center',
              width: 32,
              height: 28,
              borderRadius: '8px',
              bgcolor: ui.fill,
              color: ui.text,
              '& .MuiSvgIcon-root': { fontSize: 18 },
            }}
          >
            {step.icon}
          </Box>
        </Stack>
      ))}
    </Stack>
  </PopupDialog>
);

const useInstall = () => {
  const way = useInstallWay();
  const { isDesktop } = useMediaQuery();
  // Width alone lets a narrow desktop window through.
  const isTouch = useMuiMediaQuery('(pointer: coarse)');
  const [stepsOpen, setStepsOpen] = useState(false);
  return {
    available: !isDesktop && isTouch && way !== undefined,
    install: () => {
      if (way?.kind === 'prompt') return way.prompt();
      // iPhone saves the address shown as the app's start page, so the app opens on the plain map.
      window.history.replaceState(window.history.state, '', '/');
      setStepsOpen(true);
    },
    dialog: way?.kind === 'steps' && (
      <StepsDialog steps={way.steps} open={stepsOpen} onClose={() => setStepsOpen(false)} />
    ),
  };
};

export const InstallButton = () => {
  const { available, install, dialog } = useInstall();
  return (
    <>
      {available && (
        <Button
          variant="outlined"
          size="small"
          startIcon={<InstallMobileIcon />}
          onClick={install}
          sx={{ minHeight: 30, px: 1.5, fontSize: 13 }}
        >
          {text.installApp}
        </Button>
      )}
      {dialog}
    </>
  );
};

export const InstallHint = (props: { bottom: string }) => {
  const { available, install, dialog } = useInstall();
  const isSignedIn = useSelector(selectIsUserSignedIn);
  const seen = useAppLocalStorage('install.hintSeen', false);
  const show = available && isReturningFromSignIn && isSignedIn && !seen.value;

  return (
    <ThemeProvider theme={theme}>
      {show && (
        <Box
          role="dialog"
          aria-label={text.install}
          sx={{
            position: 'fixed',
            left: 12,
            right: 12,
            bottom: props.bottom,
            zIndex: 5,
            p: 1.5,
            bgcolor: '#fff',
            borderRadius: `${radius.card}px`,
            boxShadow: shadow.float,
          }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <Box
              component="img"
              src="/icon-192.png"
              alt=""
              sx={{ flex: 'none', width: 40, height: 40, borderRadius: '10px' }}
            />
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {text.addToHome}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>
                {text.opensFull}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 1.25 }}>
            <Button variant="outlined" size="small" onClick={() => seen.set(true)}>
              {text.notNow}
            </Button>
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                seen.set(true);
                install();
              }}
            >
              {text.installShort}
            </Button>
          </Stack>
        </Box>
      )}
      {dialog}
    </ThemeProvider>
  );
};
