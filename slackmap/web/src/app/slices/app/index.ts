import { PayloadAction, createSlice } from '@reduxjs/toolkit';
import { accountApi } from 'app/api/account-api';

import { AppState, AuthState, SnackbarNotification } from './types';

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
          message: 'An error occurred',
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
              (action.payload.severity === 'error' ? 'An error occurred' : ''),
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
