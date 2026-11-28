import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router';

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LogoutIcon from '@mui/icons-material/Logout';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import {
  Avatar,
  Box,
  Button,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  ThemeProvider,
  Typography,
} from '@mui/material';

import { accountApi } from 'app/api/account-api';
import { meApi } from 'app/api/me-api';
import { appActions } from 'app/slices/app';
import { selectIsUserSignedIn } from 'app/slices/app/selectors';
import { AuthState } from 'app/slices/app/types';
import { signIn } from 'app/signIn';
import { theme } from 'styles/theme';

import { LoadingIndicator } from '../LoadingIndicator';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const countsLine = (activations: number, features: number) =>
  `${plural(activations, 'activation')} · ${features} on the map`;

export const Profile = (props: { onPage?: boolean }) => {
  const isSignedIn = useSelector(selectIsUserSignedIn);

  const { data: userInfo, isFetching } = accountApi.useGetBasicDetailsQuery(undefined, {
    skip: !isSignedIn,
  });

  const { data: mine } = meApi.useGetMyActivationsQuery(undefined, { skip: !isSignedIn, refetchOnMountOrArgChange: true });
  const { data: features } = meApi.useGetMyFeaturesQuery(undefined, { skip: !isSignedIn, refetchOnMountOrArgChange: true });
  const location = useLocation();
  const navigate = useNavigate();

  const dispatch = useDispatch();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

  const name: string = userInfo?.name ?? '';
  const surname: string = userInfo?.surname || '';

  const signInClicked = () => {
    dispatch(appActions.updateAuthState(AuthState.SigningIn));
    signIn();
  };

  const signOutClicked = () => {
    setMenuAnchor(null);
    dispatch(appActions.updateAuthState(AuthState.SigningOut));
  };

  return !isSignedIn ? (
    <Button fullWidth variant="contained" onClick={signInClicked}>
      Sign in or sign up
    </Button>
  ) : isFetching ? (
    <LoadingIndicator />
  ) : (
    <Stack
      direction="row"
      spacing={1.25}
      onClick={props.onPage ? undefined : () => navigate('/me')}
      sx={{
        alignItems: 'center',
        p: 0.75,
        borderRadius: '14px',
        bgcolor: 'action.hover',
        ...(props.onPage ? {} : { cursor: 'pointer', '&:hover': { bgcolor: 'action.selected' } }),
      }}
    >
      {props.onPage && (
        <IconButton aria-label="Back" size="small" onClick={() => (location.key === 'default' ? navigate('/') : navigate(-1))}>
          <ChevronLeftIcon fontSize="small" />
        </IconButton>
      )}
      <Avatar src={userInfo?.profilePictureUrl || ''} alt="" sx={{ width: 36, height: 36, fontSize: 14, fontWeight: 600 }}>
        {name.substring(0, 1)}
        {surname.substring(0, 1)}
      </Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2Bold" noWrap>
          {name} {surname}
        </Typography>
        {!props.onPage && mine && features && (
          <Typography variant="caption" noWrap sx={{ display: 'block', color: 'text.secondary' }}>
            {countsLine(mine.activations.length, features.features.length)}
          </Typography>
        )}
      </Box>
      {props.onPage ? (
        <IconButton aria-label="Account" size="small" onClick={(e) => setMenuAnchor(e.currentTarget)}>
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      ) : (
        <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
      )}
      <ThemeProvider theme={theme}>
        <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
          <MenuItem
            component="a"
            href="https://account.slacklineinternational.org"
            target="_blank"
            rel="noopener"
            onClick={() => setMenuAnchor(null)}
          >
            <ListItemIcon>
              <OpenInNewIcon fontSize="small" />
            </ListItemIcon>
            Your ISA profile
          </MenuItem>
          <MenuItem onClick={signOutClicked}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            Sign out
          </MenuItem>
        </Menu>
      </ThemeProvider>
    </Stack>
  );
};
