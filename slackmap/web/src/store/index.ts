import {
  Middleware,
  MiddlewareAPI,
  configureStore,
  isRejectedWithValue,
} from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import appReducer from 'app/slices/app';
import { messages } from 'i18n';
import { showErrorNotification } from 'utils';

import { baseApi, isaAccountApi } from './rtk-query';

const text = messages({
  error: {
    en: (message: string) => `Error: ${message}`,
    es: (message: string) => `Error: ${message}`,
    fr: (message: string) => `Erreur : ${message}`,
    pt: (message: string) => `Erro: ${message}`,
  },
  anError: {
    en: 'An error occurred',
    es: 'Ocurrió un error',
    fr: 'Une erreur est survenue',
    pt: 'Ocorreu um erro',
  },
});

const rtkQueryErrorLogger: Middleware = (api: MiddlewareAPI) => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    const serverMessage = (action?.payload as any)?.data?.message;
    // The server answers in the page's language (Accept-Language).
    api.dispatch(showErrorNotification(serverMessage ? text.error(serverMessage) : text.anError));
  }

  return next(action);
};

export const store = configureStore({
  reducer: {
    api: baseApi.reducer,
    isaAccountApi: isaAccountApi.reducer,
    app: appReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat([baseApi.middleware, isaAccountApi.middleware, rtkQueryErrorLogger]),
  devTools: import.meta.env.DEV,
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
