import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ManageHistoryIcon from '@mui/icons-material/ManageHistory';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import { IconButton, Menu, MenuItem } from '@mui/material';

import { featureApi } from 'app/api/feature-api';
import { useConfirmDialog } from 'app/components/Dialogs/useConfirmDialog';
import { selectIsUserSignedIn } from 'app/slices/app/selectors';
import { messages } from 'i18n';

import { useTextBoxDialog } from '../Dialogs/useTextBoxDialog';

const text = messages({
  thisFeature: {
    en: (type: SlacklineMapFeatureType) =>
      ({ line: 'this line', spot: 'this spot', guide: 'this guide', country: 'this country', activity: 'this activity', group: 'this group' })[type],
    es: (type: SlacklineMapFeatureType) =>
      ({ line: 'esta línea', spot: 'este spot', guide: 'esta guía de acceso', country: 'este país', activity: 'esta actividad', group: 'este grupo' })[type],
    fr: (type: SlacklineMapFeatureType) =>
      ({ line: 'cette ligne', spot: 'ce spot', guide: "ce guide d'accès", country: 'ce pays', activity: 'cette activité', group: 'ce groupe' })[type],
    pt: (type: SlacklineMapFeatureType) =>
      ({ line: 'esta linha', spot: 'este spot', guide: 'este guia de acesso', country: 'este país', activity: 'esta atividade', group: 'este grupo' })[type],
  },
  deleteTitle: {
    en: (thisFeature: string) => `Delete ${thisFeature}?`,
    es: (thisFeature: string) => `¿Eliminar ${thisFeature}?`,
    fr: (thisFeature: string) => `Supprimer ${thisFeature} ?`,
    pt: (thisFeature: string) => `Excluir ${thisFeature}?`,
  },
  deleteDescription: {
    en: 'Please confirm that you want to delete this feature. This action cannot be undone',
    es: 'Confirma que quieres eliminarlo. Esta acción no se puede deshacer.',
    fr: 'Confirmez que vous voulez le supprimer. Cette action est irréversible.',
    pt: 'Confirme que você quer excluí-lo. Esta ação não pode ser desfeita.',
  },
  deleteRequestTitle: {
    en: 'Send a delete request',
    es: 'Enviar una solicitud de eliminación',
    fr: 'Envoyer une demande de suppression',
    pt: 'Enviar um pedido de exclusão',
  },
  deleteRequestDescription: {
    en: (thisFeature: string) =>
      `Only the owner of ${thisFeature} can delete it. Your name, email and reason are emailed to the owner and to the SlackMap team; the owner decides and may reply to you.`,
    es: (thisFeature: string) =>
      `Solo el propietario puede eliminar ${thisFeature}. Tu nombre, tu email y el motivo se envían por email al propietario y al equipo de SlackMap; el propietario decide y puede responderte.`,
    fr: (thisFeature: string) =>
      `Seul le propriétaire peut supprimer ${thisFeature}. Votre nom, votre e-mail et votre motif sont envoyés par e-mail au propriétaire et à l'équipe SlackMap ; le propriétaire décide et peut vous répondre.`,
    pt: (thisFeature: string) =>
      `Apenas o dono pode excluir ${thisFeature}. Seu nome, seu e-mail e o motivo são enviados por e-mail ao dono e à equipe do SlackMap; o dono decide e pode responder a você.`,
  },
  reason: { en: 'Reason', es: 'Motivo', fr: 'Motif', pt: 'Motivo' },
  send: { en: 'Send', es: 'Enviar', fr: 'Envoyer', pt: 'Enviar' },
  editorTitle: {
    en: 'Get Temporary Editor Permissions?',
    es: '¿Obtener permisos de edición temporales?',
    fr: "Obtenir des droits d'édition temporaires ?",
    pt: 'Obter permissões de edição temporárias?',
  },
  editorDescription: {
    en: 'You can get temporary permissions to edit this feature. The permissions will be revoked after 24 hours. All the edits you will make will be recorded in the history.',
    es: 'Puedes obtener permisos temporales para editarlo. Los permisos se retiran después de 24 horas. Todos los cambios que hagas quedan registrados en el historial.',
    fr: "Vous pouvez obtenir des droits temporaires pour le modifier. Les droits sont retirés après 24 heures. Toutes vos modifications sont enregistrées dans l'historique.",
    pt: 'Você pode obter permissões temporárias para editar. As permissões são retiradas após 24 horas. Todas as suas edições ficam registradas no histórico.',
  },
  refresh: { en: 'Refresh', es: 'Actualizar', fr: 'Actualiser', pt: 'Atualizar' },
  edit: { en: 'Edit', es: 'Editar', fr: 'Modifier', pt: 'Editar' },
  requestEdit: {
    en: 'Request to Edit',
    es: 'Solicitar edición',
    fr: 'Demander à modifier',
    pt: 'Pedir para editar',
  },
  requestEditSignIn: {
    en: 'Request to Edit(Sign-in)',
    es: 'Solicitar edición (inicia sesión)',
    fr: 'Demander à modifier (connexion)',
    pt: 'Pedir para editar (entrar)',
  },
  delete: { en: 'Delete', es: 'Eliminar', fr: 'Supprimer', pt: 'Excluir' },
  deleteSignIn: {
    en: 'Delete(Sign-in)',
    es: 'Eliminar (inicia sesión)',
    fr: 'Supprimer (connexion)',
    pt: 'Excluir (entrar)',
  },
});

interface Props {
  editorPermissions:
    | {
        canDelete: boolean;
        canEdit: boolean;
        canRequestEdit?: boolean;
      }
    | undefined;
  feature: {
    id: string;
    type: SlacklineMapFeatureType;
  };
  onRefreshClick: () => void;
}

export const FeatureMenuActions = (props: Props) => {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const closeMenu = () => setMenuAnchor(null);
  const navigate = useNavigate();
  const { ConfirmDialog, showConfirmDialog } = useConfirmDialog();
  const { TextBoxDialog, showTextBoxDialog } = useTextBoxDialog();
  const isSignedIn = useSelector(selectIsUserSignedIn);
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [requestEditorship] = featureApi.useRequestTemporaryEditorshipMutation();
  const [deleteFeature, { isSuccess: isDeleted }] = featureApi.useDeleteFeatureMutation();
  const [sendDeleteFeatureRequest] = featureApi.useDeleteFeatureRequestMutation();

  const isGroup = props.feature.type === 'group';
  const closePath = isGroup ? '/communities' : '/';
  const editPath = isGroup
    ? `/communities/group/${props.feature.id}/edit`
    : `/${props.feature.type}/${props.feature.id}/edit`;
  const view3d = isGroup ? null : searchParams.get('3d');
  const editTarget = { pathname: editPath, search: view3d ? `?3d=${view3d}` : '' };

  useEffect(() => {
    if (isDeleted) {
      navigate({ pathname: closePath, search: searchParams.toString() });
    }
  }, [isDeleted]);

  const onEditClick = async () => {
    closeMenu();
    navigate(editTarget);
  };

  const onDeleteClick = async () => {
    closeMenu();
    if (props.editorPermissions?.canDelete) {
      showConfirmDialog({
        title: text.deleteTitle(text.thisFeature(props.feature.type)),
        description: text.deleteDescription,
        onConfirm: () => deleteFeature({ id: props.feature.id, type: props.feature.type }),
      });
    } else {
      showTextBoxDialog({
        title: text.deleteRequestTitle,
        description: text.deleteRequestDescription(text.thisFeature(props.feature.type)),
        textBoxLabel: text.reason,
        confirmText: text.send,
        onConfirm: (reason) => {
          sendDeleteFeatureRequest({
            id: props.feature.id,
            type: props.feature.type,
            payload: { reason },
          });
        },
      });
    }
  };

  const onRequestEditorshipClick = async () => {
    closeMenu();
    showConfirmDialog({
      title: text.editorTitle,
      description: text.editorDescription,
      onConfirm: () =>
        requestEditorship({ id: props.feature.id, type: props.feature.type })
          .unwrap()
          .then(() => navigate(editTarget))
          .catch((error) => console.warn('Editorship request failed', error)),
    });
  };

  // A card opened from the member's profile closes back to it.
  const backTo = (location.state as { from?: string } | null)?.from === '/me' ? '/me' : closePath;
  const onCloseClicked = () => {
    navigate({ pathname: backTo, search: searchParams.toString() });
  };

  const onRefreshClicked = () => {
    closeMenu();
    props.onRefreshClick();
  };

  return (
    <>
      <ConfirmDialog />
      <TextBoxDialog />
      <IconButton onClick={onCloseClicked}>
        <CloseIcon />
      </IconButton>
      <IconButton aria-controls={menuAnchor ? 'cardHeaderMenu' : undefined}
        aria-haspopup="true"
        onClick={(e) => setMenuAnchor(e.currentTarget)}>
        <MoreVertIcon />
      </IconButton>
      <Menu
        id="cardHeaderMenu"
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeMenu}
        sx={{
          '& svg': {
            mr: 1,
            color: (t) => t.palette.primary.main,
          },
        }}
      >
        <MenuItem onClick={onRefreshClicked}>
          <RefreshIcon />
          {text.refresh}
        </MenuItem>
        {props.feature.type !== 'country' && [
          props.editorPermissions?.canEdit ? (
            <MenuItem key="edit" onClick={onEditClick}>
              <EditIcon />
              {text.edit}
            </MenuItem>
          ) : props.editorPermissions?.canRequestEdit === false && isSignedIn ? null : (
            <MenuItem key="request" onClick={onRequestEditorshipClick} disabled={!isSignedIn}>
              <ManageHistoryIcon />
              {isSignedIn ? text.requestEdit : text.requestEditSignIn}
            </MenuItem>
          ),
          <MenuItem key="delete" onClick={onDeleteClick} disabled={!isSignedIn}>
            <DeleteIcon />
            {isSignedIn ? text.delete : text.deleteSignIn}
          </MenuItem>,
        ]}
      </Menu>
    </>
  );
};
