import { getLineDetails } from '@server/functions/api/endpoints/line/api';
import {
  CreateLinePostBody,
  UpdateLinePostBody,
} from '@server/functions/api/endpoints/line/schema';
import { baseApi } from 'store/rtk-query';
import { messages } from 'i18n';
import { showSuccessNotification } from 'utils';

import { reloadMapDataAfterWrite } from './geojson-data';

const text = messages({
  changesSaved: { en: 'Changes Saved', es: 'Cambios guardados', fr: 'Modifications enregistrées', pt: 'Alterações salvas' },
});

export type GetLineDetailsAPIResponse = Awaited<ReturnType<typeof getLineDetails>>;

export const lineApi = baseApi
  .enhanceEndpoints({
    addTagTypes: ['lineDetails', 'featureEditors'],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      getLineDetails: builder.query<GetLineDetailsAPIResponse, string>({
        query: (id) => ({ url: `line/${id}/details` }),
        providesTags: ['lineDetails', 'featureEditors'],
      }),
      createLine: builder.mutation<GetLineDetailsAPIResponse, CreateLinePostBody>({
        query: (body) => ({
          url: `line`,
          method: 'POST',
          body: body,
        }),
        async onQueryStarted(_, { dispatch, queryFulfilled }) {
          reloadMapDataAfterWrite('features', queryFulfilled);
          await queryFulfilled.then(() => {
            dispatch(showSuccessNotification(text.changesSaved));
          });
        },
      }),
      updateLine: builder.mutation<
        GetLineDetailsAPIResponse,
        { id: string; payload: UpdateLinePostBody }
      >({
        query: ({ id, payload }) => ({
          url: `line/${id}`,
          method: 'PUT',
          body: payload,
        }),
        invalidatesTags: ['lineDetails'],
        async onQueryStarted(_, { dispatch, queryFulfilled }) {
          reloadMapDataAfterWrite('features', queryFulfilled);
          await queryFulfilled.then(() => {
            dispatch(showSuccessNotification(text.changesSaved));
          });
        },
      }),
    }),
  });
