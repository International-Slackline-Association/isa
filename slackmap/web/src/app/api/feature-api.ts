import {
  deleteFeature,
  deleteFeatureRequest,
  getFeatureChangelogs,
  requestTemporaryEditorship,
} from '@server/functions/api/endpoints/feature/api';
import { DeleteFeatureRequestPostBody } from '@server/functions/api/endpoints/feature/schema';
import { baseApi } from 'store/rtk-query';
import { messages } from 'i18n';
import { showSuccessNotification } from 'utils';

import { reloadMapDataAfterWrite } from './geojson-data';

const text = messages({
  editorshipGranted: {
    en: 'Editorship Granted',
    es: 'Permiso de edición concedido',
    fr: 'Droits de modification accordés',
    pt: 'Permissão de edição concedida',
  },
  featureDeleted: { en: 'Feature Deleted', es: 'Elemento eliminado', fr: 'Élément supprimé', pt: 'Item excluído' },
  deleteRequestSent: {
    en: 'Delete Request Sent',
    es: 'Solicitud de eliminación enviada',
    fr: 'Demande de suppression envoyée',
    pt: 'Pedido de exclusão enviado',
  },
});

type GetFeatureChangelogsResponse = Awaited<ReturnType<typeof getFeatureChangelogs>>;
type RequestTemporaryEditorshipResponse = Awaited<ReturnType<typeof requestTemporaryEditorship>>;
type DeleteFeatureAPIResponse = Awaited<ReturnType<typeof deleteFeature>>;
type DeleteFeatureRequestAPIResponse = Awaited<ReturnType<typeof deleteFeatureRequest>>;

export const featureApi = baseApi
  .enhanceEndpoints({
    addTagTypes: ['featureChangelogs', 'featureEditors'],
  })
  .injectEndpoints({
    endpoints: (builder) => ({
      getChangelogs: builder.query<
        GetFeatureChangelogsResponse,
        {
          id: string;
          type: SlacklineMapFeatureType;
          cursor?: string;
        }
      >({
        query: (params) => ({
          url: `feature/${params.id}/${params.type}/changelogs?cursor=${params.cursor}`,
        }),
        providesTags: ['featureChangelogs'],
        serializeQueryArgs: ({ queryArgs, endpointName }) => {
          return endpointName + queryArgs.id;
        },
        merge: (currentCache, newResponse) => {
          const items = currentCache.items.concat(newResponse.items);
          const uniqueItems = items.reduce(
            (acc, item) => {
              if (!acc.find((i) => i.date === item.date)) {
                acc.push(item);
              }
              return acc;
            },
            [] as typeof items,
          );

          currentCache.items = uniqueItems;
          currentCache.pagination = newResponse.pagination;
        },
        forceRefetch({ currentArg, previousArg }) {
          return currentArg?.cursor !== previousArg?.cursor || currentArg?.id !== previousArg?.id;
        },
      }),
      requestTemporaryEditorship: builder.mutation<
        RequestTemporaryEditorshipResponse,
        { id: string; type: SlacklineMapFeatureType }
      >({
        query: (params) => ({
          url: `feature/${params.id}/${params.type}/requestTemporaryEditorship`,
          method: 'PUT',
        }),
        invalidatesTags: ['featureEditors'],
        async onQueryStarted(_, { dispatch, queryFulfilled }) {
          await queryFulfilled.then(() => {
            dispatch(showSuccessNotification(text.editorshipGranted));
          });
        },
      }),
      deleteFeature: builder.mutation<
        DeleteFeatureAPIResponse,
        { id: string; type: SlacklineMapFeatureType }
      >({
        query: (params) => ({
          url: `feature/${params.id}/${params.type}`,
          method: 'DELETE',
        }),
        async onQueryStarted({ type }, { dispatch, queryFulfilled }) {
          reloadMapDataAfterWrite(type === 'group' ? 'groups' : 'features', queryFulfilled);
          await queryFulfilled.then(() => {
            dispatch(showSuccessNotification(text.featureDeleted));
          });
        },
      }),
      deleteFeatureRequest: builder.mutation<
        DeleteFeatureRequestAPIResponse,
        { id: string; type: SlacklineMapFeatureType; payload: DeleteFeatureRequestPostBody }
      >({
        query: (params) => ({
          url: `feature/${params.id}/${params.type}/deleteRequest`,
          method: 'POST',
          body: params.payload,
        }),
        invalidatesTags: [],
        async onQueryStarted(_, { dispatch, queryFulfilled }) {
          await queryFulfilled.then(() => {
            dispatch(showSuccessNotification(text.deleteRequestSent));
          });
        },
      }),
    }),
  });
