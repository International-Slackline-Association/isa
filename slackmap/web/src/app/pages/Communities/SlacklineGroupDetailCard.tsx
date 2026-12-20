import CallIcon from '@mui/icons-material/Call';
import Diversity3Icon from '@mui/icons-material/Diversity3';
import EmailIcon from '@mui/icons-material/Email';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LinkIcon from '@mui/icons-material/Link';
import TelegramIcon from '@mui/icons-material/Telegram';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { Avatar, Link, Stack, Typography } from '@mui/material';

import { communityApi } from 'app/api/community-api';
import { FeatureCard, FeatureTag } from 'app/components/FeatureCard';
import { FeatureDetailFieldLayout } from 'app/components/FeatureDetailFields/DetailFieldLayout';
import { FeatureHistoryField } from 'app/components/FeatureDetailFields/FeatureHistoryField';
import { FeatureMenuActions } from 'app/components/FeatureDetailFields/FeatureMenuActions';
import { format } from 'date-fns';
import { dateLocale } from 'dateLocale';
import { Text, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';

import { GroupsManifestText, isaMembershipLabel } from './GroupsManifestText';

const text = messages({
  slacklineGroup: { en: 'Slackline group', es: 'Grupo de slackline', fr: 'Groupe de slackline', pt: 'Grupo de slackline' },
  updated: {
    en: (date: string) => `Updated ${date}`,
    es: (date: string) => `Actualizado ${date}`,
    fr: (date: string) => `Mis à jour ${date}`,
    pt: (date: string) => `Atualizado ${date}`,
  },
  readMore: { en: 'Read more', es: 'Leer más', fr: 'En savoir plus', pt: 'Saiba mais' },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  facebookPage: { en: 'Facebook page', es: 'Página de Facebook', fr: 'Page Facebook', pt: 'Página do Facebook' },
  facebookGroup: { en: 'Facebook group', es: 'Grupo de Facebook', fr: 'Groupe Facebook', pt: 'Grupo do Facebook' },
  telegramGroup: { en: 'Telegram group', es: 'Grupo de Telegram', fr: 'Groupe Telegram', pt: 'Grupo do Telegram' },
  instagramPage: { en: 'Instagram page', es: 'Perfil de Instagram', fr: 'Compte Instagram', pt: 'Perfil do Instagram' },
  whatsappGroup: { en: 'WhatsApp group', es: 'Grupo de WhatsApp', fr: 'Groupe WhatsApp', pt: 'Grupo do WhatsApp' },
  webPage: { en: 'Web page', es: 'Página web', fr: 'Site web', pt: 'Site' },
});

interface Props {
  groupId: string;
}

// The links are written by anyone who edits the group: only http(s) is rendered, with its host shown.
const safeUrl = (url?: string) => {
  try {
    const parsed = new URL(url ?? '');
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const LinkField = (props: { icon: typeof LinkIcon; label: Text; url?: string }) => {
  const url = safeUrl(props.url);
  if (!url) return null;
  return (
    <Stack direction={'row'} spacing={1} sx={{ alignItems: 'center' }}>
      <props.icon sx={{ fontSize: 18, color: 'text.secondary' }} />
      <Link href={url.href} target="_blank" rel="noopener noreferrer nofollow ugc">
        {props.label}
      </Link>
      <Typography variant="caption" sx={{ color: (t) => t.palette.text.secondary }}>
        {url.hostname}
      </Typography>
    </Stack>
  );
};

export const SlacklineGroupDetailCard = (props: Props) => {
  const {
    data: group,
    isFetching,
    refetch,
  } = communityApi.useGetGroupDetailsQuery(props.groupId);

  return (
    <FeatureCard
      loading={isFetching || !group}
      avatar={
        <Avatar sx={{ width: 36, height: 36, bgcolor: group?.isaMembership ? appColors.isaMemberGroupColor : appColors.slacklineGroupColor }}>
          <Diversity3Icon fontSize="small" />
        </Avatar>
      }
      title={group?.name}
      tags={
        group && (
          <>
            <FeatureTag label={group.isaMembership ? isaMembershipLabel(group.isaMembership.type) : text.slacklineGroup} />
            <FeatureTag
              label={text.updated(
                format(new Date(group.lastModifiedDateTime || group.createdDateTime), 'LLL yyyy', { locale: dateLocale }),
              )}
            />
          </>
        )
      }
      actions={
        group && (
          <FeatureMenuActions
            editorPermissions={group.editorPermissions}
            feature={{ id: group.id, type: 'group' }}
            onRefreshClick={refetch}
          />
        )
      }
    >
      {group && (
        <>
          {group.isaMembership && (
            <FeatureDetailFieldLayout
              icon={<Diversity3Icon />}
              header={isaMembershipLabel(group.isaMembership.type)}
              subHeader={<GroupsManifestText type="isaMember" />}
            >
              <LinkField icon={LinkIcon} label={text.readMore} url={group.isaMembership.infoUrl} />
            </FeatureDetailFieldLayout>
          )}
          <FeatureDetailFieldLayout
            icon={<CallIcon />}
            header={text.contact}
            subHeader={!group.isaMembership && <GroupsManifestText type="groupDetail" />}
          >
            <Stack spacing={0.75}>
              {group.email && (
                <Stack direction={'row'} spacing={1} sx={{ alignItems: 'center' }}>
                  <EmailIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                  <Link href={`mailto:${encodeURIComponent(group.email)}`}>{group.email}</Link>
                </Stack>
              )}
              <LinkField icon={FacebookIcon} label={text.facebookPage} url={group.facebookPage} />
              <LinkField icon={FacebookIcon} label={text.facebookGroup} url={group.facebookGroup} />
              <LinkField icon={TelegramIcon} label={text.telegramGroup} url={group.telegram} />
              <LinkField icon={InstagramIcon} label={text.instagramPage} url={group.instagram} />
              <LinkField icon={WhatsAppIcon} label={text.whatsappGroup} url={group.whatsapp} />
              <LinkField icon={LinkIcon} label={text.webPage} url={group.webpage} />
            </Stack>
          </FeatureDetailFieldLayout>
          <FeatureHistoryField featureId={group.id} featureType={'group'} createdDateTime={group.createdDateTime} />
        </>
      )}
    </FeatureCard>
  );
};
