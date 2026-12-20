import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { accountApi } from 'app/api/account-api';
import { Text, messages } from 'i18n';

import { AppState, AuthState, SnackbarNotification } from './types';

const text = messages({
  anError: {
    en: 'An error occurred',
    es: 'Ocurrió un error',
    fr: 'Une erreur est survenue',
    pt: 'Ocorreu um erro',
  },
});

const initialState: AppState = {
  authState: AuthState.Loading,
  snackbarNotification: null,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    updateAuthState(state, action: PayloadAction<AuthState>) {
      state.authState = action.payload;
    },

    updateLastMapLocation(
      state,
      action: PayloadAction<{
        latitude: number;
        longitude: number;
        zoom: number;
        bearing?: number;
      }>,
    ) {
      state.lastMapLocation = action.payload;
    },
    updateHighlightedFeature(
      state,
      action: PayloadAction<{ id: string; type: SlacklineMapFeatureType } | undefined>,
    ) {
      state.highlightedFeature = action.payload;
    },
    updateSnackbarNotification(state, action: PayloadAction<SnackbarNotification | 'error'>) {
      let notification: SnackbarNotification;
      if (action.payload === 'error') {
        notification = {
          message: text.anError,
          severity: 'error',
          duration: 3000,
        };
      } else {
        if (!action.payload) {
          notification = null;
        } else {
          notification = {
            message:
              action.payload.message ||
              (action.payload.severity === 'error' ? text.anError : ('' as Text)),
            severity: action.payload.severity,
            duration: action.payload.duration,
          };
        }
      }
      state.snackbarNotification = notification;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      accountApi.endpoints.getBasicDetails.matchFulfilled,
      (state, { payload }) => {
        state.userInfo = payload;
      },
    );
  },
});

export const { actions: appActions } = appSlice;

export default appSlice.reducer;
