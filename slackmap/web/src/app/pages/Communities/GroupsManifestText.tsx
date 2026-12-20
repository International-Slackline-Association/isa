import { Link, Typography } from '@mui/material';

import { IsaMemberType } from '@server/core/types';
import { messages } from 'i18n';

const text = messages({
  memberType: {
    en: (type: IsaMemberType) =>
      ({ active: 'Active Member', observer: 'Observer Member', associate: 'Associate Member', partner: 'Partner' })[type],
    es: (type: IsaMemberType) =>
      ({ active: 'Miembro activo', observer: 'Miembro observador', associate: 'Miembro asociado', partner: 'Socio' })[type],
    fr: (type: IsaMemberType) =>
      ({ active: 'Membre actif', observer: 'Membre observateur', associate: 'Membre associé', partner: 'Partenaire' })[type],
    pt: (type: IsaMemberType) =>
      ({ active: 'Membro ativo', observer: 'Membro observador', associate: 'Membro associado', partner: 'Parceiro' })[type],
  },
  membership: {
    en: (type: IsaMemberType) =>
      ({ active: 'ISA Active Member', observer: 'ISA Observer Member', associate: 'ISA Associate Member', partner: 'ISA Partner' })[type],
    es: (type: IsaMemberType) =>
      ({
        active: 'Miembro activo de la ISA',
        observer: 'Miembro observador de la ISA',
        associate: 'Miembro asociado de la ISA',
        partner: 'Socio de la ISA',
      })[type],
    fr: (type: IsaMemberType) =>
      ({
        active: "Membre actif de l'ISA",
        observer: "Membre observateur de l'ISA",
        associate: "Membre associé de l'ISA",
        partner: "Partenaire de l'ISA",
      })[type],
    pt: (type: IsaMemberType) =>
      ({
        active: 'Membro ativo da ISA',
        observer: 'Membro observador da ISA',
        associate: 'Membro associado da ISA',
        partner: 'Parceiro da ISA',
      })[type],
  },
  communityCountry: {
    en: 'Slackline groups are added and kept up to date by the community. Sign in to add your group with the + button, or open a group to update it.',
    es: 'Los grupos de slackline los agrega y mantiene al día la comunidad. Inicia sesión para agregar tu grupo con el botón +, o abre un grupo para actualizarlo.',
    fr: 'Les groupes de slackline sont ajoutés et tenus à jour par la communauté. Connectez-vous pour ajouter votre groupe avec le bouton +, ou ouvrez un groupe pour le mettre à jour.',
    pt: 'Os grupos de slackline são adicionados e mantidos em dia pela comunidade. Entre para adicionar seu grupo com o botão +, ou abra um grupo para atualizá-lo.',
  },
  groupDetail: {
    en: 'The information about this group is managed by the community. If it is outdated, sign in and use "Request to Edit" from the menu to update it.',
    es: 'La información de este grupo la gestiona la comunidad. Si está desactualizada, inicia sesión y usa "Solicitar edición" en el menú para actualizarla.',
    fr: "Les informations sur ce groupe sont gérées par la communauté. Si elles sont dépassées, connectez-vous et utilisez « Demander à modifier » dans le menu pour les mettre à jour.",
    pt: 'As informações deste grupo são mantidas pela comunidade. Se estiverem desatualizadas, entre e use "Pedir para editar" no menu para atualizá-las.',
  },
  isaMember: {
    en: 'Recognized by the International Slackline Association and managed by ISA. To change it, contact',
    es: 'Reconocido por la International Slackline Association y gestionado por la ISA. Para cambiarlo, escribe a',
    fr: "Reconnu par l'International Slackline Association et géré par l'ISA. Pour le modifier, écrivez à",
    pt: 'Reconhecido pela International Slackline Association e gerido pela ISA. Para alterar, escreva para',
  },
  aboutMembers: {
    en: 'About ISA members',
    es: 'Sobre los miembros de la ISA',
    fr: "À propos des membres de l'ISA",
    pt: 'Sobre os membros da ISA',
  },
});

interface Props {
  type: 'communityCountry' | 'groupDetail' | 'isaMember';
}

export const isaMemberTypeLabel = (type: IsaMemberType) => text.memberType(type);

export const isaMembershipLabel = (type: IsaMemberType) => text.membership(type);

export const GroupsManifestText = (props: Props) => {
  if (props.type === 'communityCountry') {
    return (
      <Typography variant="body2">
        {text.communityCountry}
      </Typography>
    );
  } else if (props.type === 'groupDetail') {
    return (
      <Typography variant="body2">
        {text.groupDetail}
      </Typography>
    );
  } else if (props.type === 'isaMember') {
    return (
      <Typography variant="body2">
        {text.isaMember}{' '}
        <Link href="mailto:slackmap@slacklineinternational.org">
          slackmap@slacklineinternational.org
        </Link>
        .{' '}
        <Link href="https://www.slacklineinternational.org/members-partners/" target="_blank">
          {text.aboutMembers}
        </Link>
      </Typography>
    );
  }
  return null;
};
