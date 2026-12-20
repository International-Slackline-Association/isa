import { db } from '../../../../core/db';
import { genericFeatureFromItem } from '../../../../core/features/mapFeature';
import {
  addTemporaryEditorChangelogToFeature,
  getChangelogsOfFeature,
} from '../../../../core/features/mapFeature/changelog';
import {
  addTemporaryEditorToMapFeature,
  canDeleteFeature,
  validateMapFeatureEditor,
} from '../../../../core/features/mapFeature/editors';
import { GenericMapFeatureItemType } from '../../../../core/features/mapFeature/types';
import { MapFeatureType } from '../../../../core/types';
import { getUserDetails } from '../../../../core/features/isaUser';
import { logger } from '../../../../core/logger';
import { sendDeleteRequestEmail } from '../../../../core/utils/email/sendDeleteRequest';

import { Request } from '../../../http';
import {
  constructPaginationResponse,
  destructPaginationQueryParam,
  jsonRoute,
  validateApiPayload,
  verifyRequestClaims,
} from '../../utils';
import { deleteFeatureRequestSchema } from './schema';
import { webUrl } from '../../../../core/domain';
import { TranslatedError, thisFeature } from '../../../../core/i18n';

export const getFeatureChangelogs = async (
  req: Request<{ id: string; type: MapFeatureType }>,
) => {
  const { cursor } = destructPaginationQueryParam(req.query);

  const { changelogs, lastEvaluatedKey } = await getChangelogsOfFeature(
    req.params.id,
    req.params.type,
    {
      limit: 20,
      startKey: cursor,
    },
  );

  return { items: changelogs, pagination: constructPaginationResponse(lastEvaluatedKey) };
};

const getFeatureItem = async (id: string, type: MapFeatureType) => {
  let item: GenericMapFeatureItemType | null;
  switch (type) {
    case 'line':
      item = await db.getLineDetails(id);
      break;
    case 'spot':
      item = await db.getSpotDetails(id);
      break;
    case 'guide':
      item = await db.getGuideDetails(id);
      break;
    case 'group':
      item = await db.getGroupDetails(id);
      break;
    default:
      throw new Error('Invalid feature type');
  }
  if (!item) {
    throw new Error(`NotFound: ${type} ${id} not found`);
  }
  return item;
};

const featureUrl = (id: string, type: MapFeatureType) =>
  type === 'group'
    ? `${webUrl}/communities/group/${id}`
    : `${webUrl}/${type}/${id}`;

export const requestTemporaryEditorship = async (
  req: Request<{ id: string; type: MapFeatureType }>,
) => {
  const requestClaims = verifyRequestClaims(req);
  const featureId = req.params.id;
  const featureType = req.params.type;

  const item = await getFeatureItem(featureId, featureType);
  if ('isaMemberType' in item && item.isaMemberType) {
    throw new TranslatedError('Forbidden', {
      en: 'Groups recognized by ISA are edited by ISA only',
      es: 'Los grupos reconocidos por la ISA solo los edita la ISA',
      fr: 'Les groupes reconnus par l’ISA sont modifiés par l’ISA uniquement',
      pt: 'Grupos reconhecidos pela ISA são editados apenas pela ISA',
    });
  }
  const feature = genericFeatureFromItem(item);

  // A temporary grant would replace an owner's permanent one.
  if (await validateMapFeatureEditor(feature.id, feature.type, requestClaims.isaId)) {
    throw new TranslatedError('Validation', {
      en: `You can already edit this ${feature.type}`,
      es: `Ya puedes editar ${thisFeature.es[feature.type]}`,
      fr: `Vous pouvez déjà modifier ${thisFeature.fr[feature.type]}`,
      pt: `Você já pode editar ${thisFeature.pt[feature.type]}`,
    });
  }
  await addTemporaryEditorToMapFeature(feature.id, feature.type, requestClaims.isaId);
  await addTemporaryEditorChangelogToFeature(
    feature.id,
    feature.type,
    requestClaims.isaId,
    new Date(),
    feature.country,
  );

  logger.info(`added temporary editor for ${feature.type}`, {
    userId: req.user?.isaId,
    featureId,
    featureType,
  });
  return {};
};

export const deleteFeature = async (
  req: Request<{ id: string; type: MapFeatureType }>,
) => {
  const editor = await validateMapFeatureEditor(req.params.id, req.params.type, req.user?.isaId, {
    shouldThrow: true,
  });
  if (!canDeleteFeature(editor)) {
    throw new TranslatedError('Forbidden', {
      en: 'Only explicit editors can delete a feaure',
      es: 'Solo los editores pueden eliminar un elemento',
      fr: 'Seuls les éditeurs peuvent supprimer un élément',
      pt: 'Apenas editores podem excluir um elemento',
    });
  }
  switch (req.params.type) {
    case 'line':
      await db.deleteLine(req.params.id);
      break;
    case 'spot':
      await db.deleteSpot(req.params.id);
      break;
    case 'guide':
      await db.deleteGuide(req.params.id);
      break;
    case 'group':
      await db.deleteGroup(req.params.id);
      break;
    default:
      throw new Error('Invalid feature type');
  }

  logger.info(`deleted ${req.params.type}`, {
    userId: req.user?.isaId,
    id: req.params.id,
  });
  return {};
};

export const deleteFeatureRequest = async (
  req: Request<{ id: string; type: MapFeatureType }>,
) => {
  const { isaId } = verifyRequestClaims(req);
  const body = validateApiPayload(req.body, deleteFeatureRequestSchema);
  const { id, type } = req.params;
  await getFeatureItem(id, type);

  const requester = await getUserDetails(isaId, { includeEmail: true });
  if (!requester?.email) {
    throw new TranslatedError('Validation', {
      en: 'Your account has no email to answer to',
      es: 'Tu cuenta no tiene un email al que responder',
      fr: 'Votre compte n’a pas d’e-mail auquel répondre',
      pt: 'Sua conta não tem um e-mail para resposta',
    });
  }
  // The owners are the editors who can delete it.
  const owners = (await db.getFeatureEditors(id, type)).filter(canDeleteFeature);
  const ownerDetails = await Promise.all(
    owners.map((o) => getUserDetails(o.userId, { includeEmail: true })),
  );
  const ownerEmails = ownerDetails.map((u) => u?.email).filter((e): e is string => Boolean(e));

  await sendDeleteRequestEmail({
    requester: { name: requester.fullname, email: requester.email },
    ownerEmails,
    featureType: type,
    featureUrl: featureUrl(id, type),
    reason: body.reason,
  });

  logger.info('sent delete request', {
    userId: isaId,
    featureId: id,
    featureType: type,
    ownerCount: ownerEmails.length,
  });
  return {};
};

export const featureRoutes = {
  'GET /feature/:id/:type/changelogs': jsonRoute(getFeatureChangelogs),
  'PUT /feature/:id/:type/requestTemporaryEditorship': jsonRoute(requestTemporaryEditorship),
  'POST /feature/:id/:type/deleteRequest': jsonRoute(deleteFeatureRequest),
  'DELETE /feature/:id/:type': jsonRoute(deleteFeature),
};
