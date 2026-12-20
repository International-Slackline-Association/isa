import type { Text } from 'i18n';

export interface AppState {
  userInfo?: {
    name: string;
    surname?: string;
    email: string;
    profilePictureUrl?: string;
    isaId: string;
  };
  isUserLoggedIn?: boolean;
  authState?: AuthState;
  snackbarNotification: SnackbarNotification;
  lastMapLocation?: {
    latitude: number;
    longitude: number;
    zoom: number;
    bearing?: number;
  };
  highlightedFeature?: { id: string; type: SlacklineMapFeatureType };
}
export type SnackbarNotification = {
  message: Text;
  severity: 'success' | 'info' | 'warning' | 'error';
  duration?: number;
} | null;

export const enum AuthState {
  Loading = 'loading',
  SigningOut = 'signingOut',
  SignedOut = 'signedOut',
  SigningIn = 'signingIn',
  SignedIn = 'signedIn',
}
