import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';

import AddIcon from '@mui/icons-material/Add';
import FollowTheSignsIcon from '@mui/icons-material/FollowTheSigns';
import GroupIcon from '@mui/icons-material/Group';
import PentagonIcon from '@mui/icons-material/Pentagon';
import { Box, Button, Fab, ListItemIcon, Menu, MenuItem } from '@mui/material';

import { useSignInDialog } from 'app/components/Dialogs/useSignInDialog';
import { SlacklineFeatureIcon } from 'app/components/Icons/SlacklineFeatureIcon';
import { mapUrlSearchParams } from 'app/components/Maps/mapUtils';
import { selectIsUserSignedIn, selectLastMapLocation } from 'app/slices/app/selectors';
import { messages } from 'i18n';
import { safeArea, shadow, ui } from 'styles/theme/ui';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

const text = messages({
  addLine: { en: 'Add a line', es: 'Agregar una línea', fr: 'Ajouter une ligne', pt: 'Adicionar uma linha' },
  addSpot: { en: 'Add a spot', es: 'Agregar un spot', fr: 'Ajouter un spot', pt: 'Adicionar um spot' },
  addGuide: {
    en: 'Add an access guide',
    es: 'Agregar una guía de acceso',
    fr: "Ajouter un guide d'accès",
    pt: 'Adicionar um guia de acesso',
  },
  addGroup: {
    en: 'Add a slackline group',
    es: 'Agregar un grupo de slackline',
    fr: 'Ajouter un groupe de slackline',
    pt: 'Adicionar um grupo de slackline',
  },
  add: { en: 'Add', es: 'Agregar', fr: 'Ajouter', pt: 'Adicionar' },
});

const items = [
  { label: text.addLine, path: '/create/line', icon: <SlacklineFeatureIcon fontSize="small" /> },
  { label: text.addSpot, path: '/create/spot', icon: <PentagonIcon fontSize="small" /> },
  { label: text.addGuide, path: '/create/guide', icon: <FollowTheSignsIcon fontSize="small" /> },
  { label: text.addGroup, path: '/communities/create/group', icon: <GroupIcon fontSize="small" /> },
];

export const AddMenu = () => {
  const navigate = useNavigate();
  const { pathname, search: currentSearch } = useLocation();
  // Next to the open blue panel a blue button would vanish.
  const besideOpenPanel = pathname === '/' || pathname === '/communities';
  const { isDesktop } = useMediaQuery();
  const lastMapLocation = useSelector(selectLastMapLocation);
  const isUserSignedIn = useSelector(selectIsUserSignedIn);
  const { SignInDialog, showSignInDialog } = useSignInDialog();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const open = (path: string) => {
    setAnchor(null);
    const params = new URLSearchParams();
    if (lastMapLocation) {
      params.set('map', mapUrlSearchParams.stringify(lastMapLocation.longitude, lastMapLocation.latitude, lastMapLocation.zoom));
    }
    const view3d = new URLSearchParams(currentSearch).get('3d');
    if (view3d && path !== '/communities/create/group') params.set('3d', view3d);
    const search = params.toString() ? `?${params.toString()}` : '';
    if (!isUserSignedIn) {
      showSignInDialog({ to: path + search });
      return;
    }
    navigate(path + search);
  };

  return (
    <>
      <SignInDialog />
      {isDesktop ? (
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{
            position: 'absolute',
            top: 12,
            right: 'calc(var(--card-inset, 0px) + 12px)',
            zIndex: 3,
            minHeight: 38,
            boxShadow: shadow.float,
            ...(besideOpenPanel && { bgcolor: '#fff', color: ui.blueDark, '&:hover': { bgcolor: ui.blueTint } }),
          }}
        >
          {text.add}
        </Button>
      ) : (
        <Fab
          color="primary"
          aria-label={text.add}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ position: 'absolute', bottom: `calc(72px + ${safeArea.bottom})`, right: 12, zIndex: 3 }}
        >
          <AddIcon />
        </Fab>
      )}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {items.map((item) => (
          <MenuItem key={item.path} onClick={() => open(item.path)}>
            <ListItemIcon sx={{ color: ui.muted }}>{item.icon}</ListItemIcon>
            <Box component="span">{item.label}</Box>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
