import { useNavigate } from 'react-router';
import { NavLink } from 'react-router';

import Diversity3Icon from '@mui/icons-material/Diversity3';
import EmailIcon from '@mui/icons-material/Email';
import GroupIcon from '@mui/icons-material/Group';
import InfoIcon from '@mui/icons-material/Info';
import LinkIcon from '@mui/icons-material/Link';
import { Avatar, Chip, Link, Stack, Typography } from '@mui/material';

import { communityApi } from 'app/api/community-api';
import { CloseAndRefreshActions, FeatureCard, FlagAvatar } from 'app/components/FeatureCard';
import { FeatureDetailFieldLayout } from 'app/components/FeatureDetailFields/DetailFieldLayout';
import { Text, locale, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';

import { GroupsManifestText } from './GroupsManifestText';

const text = messages({
  details: { en: 'Details', es: 'Detalles', fr: 'Détails', pt: 'Detalhes' },
  unknown: { en: 'Unknown', es: 'Desconocido', fr: 'Inconnu', pt: 'Desconhecido' },
  isaMembers: {
    en: 'ISA members and partners',
    es: 'Miembros y socios de la ISA',
    fr: "Membres et partenaires de l'ISA",
    pt: 'Membros e parceiros da ISA',
  },
  isaMembersInfo: {
    en: 'Slackline organizations officially recognized by the ISA.',
    es: 'Organizaciones de slackline reconocidas oficialmente por la ISA.',
    fr: "Organisations de slackline officiellement reconnues par l'ISA.",
    pt: 'Organizações de slackline reconhecidas oficialmente pela ISA.',
  },
  readMore: { en: 'Read more', es: 'Leer más', fr: 'En savoir plus', pt: 'Saiba mais' },
  email: { en: 'Email', es: 'Email', fr: 'E-mail', pt: 'E-mail' },
  link: { en: 'Link', es: 'Enlace', fr: 'Lien', pt: 'Link' },
  noMembers: {
    en: 'There are no registered members in this country.',
    es: 'No hay miembros registrados en este país.',
    fr: "Il n'y a pas de membre enregistré dans ce pays.",
    pt: 'Não há membros registrados neste país.',
  },
  slacklineGroups: { en: 'Slackline groups', es: 'Grupos de slackline', fr: 'Groupes de slackline', pt: 'Grupos de slackline' },
  noGroups: {
    en: 'There are no slackline groups in this country.',
    es: 'No hay grupos de slackline en este país.',
    fr: "Il n'y a pas de groupe de slackline dans ce pays.",
    pt: 'Não há grupos de slackline neste país.',
  },
});

const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
// Throws on a code that is not a region; profiles may hold free text.
const regionName = (code: string) => {
  try {
    return regionNames.of(code);
  } catch {
    return undefined;
  }
};

const safeHttpUrl = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : undefined);

interface Props {
  countryCode: string;
}

export const CommunityCountryDetailCard = (props: Props) => {
  const navigate = useNavigate();

  const { data: countryDetails, isFetching } = communityApi.useGetCommunityCountryDetailsQuery(
    props.countryCode,
  );

  const onCloseClicked = () => {
    navigate('/communities');
  };

  const slacklineGroups = countryDetails?.slacklineGroups ?? [];

  const MemberSubLink = (props: { icon: any; text: Text; url?: string; groupId?: string }) => {
    if (!props.url && !props.groupId) return null;
    return (
      <Stack
        direction={'row'}
        spacing={1}
        sx={{ alignItems: 'center', '.MuiTypography-root': { fontSize: 12.5, fontWeight: 500 } }}
      >
        <props.icon sx={{ fontSize: 14, color: 'text.secondary' }} />
        {props.url && (
          <Link href={props.url} target="_blank" rel="noopener">
            <Typography>{props.text}</Typography>
          </Link>
        )}
        {props.groupId && (
          <NavLink to={`/communities/group/${props.groupId}`}>
            <Typography>{text.details}</Typography>
          </NavLink>
        )}
      </Stack>
    );
  };

  return (
    <FeatureCard
      loading={isFetching || !countryDetails}
      avatar={<FlagAvatar countryCode={props.countryCode} />}
      title={countryDetails ? (regionName(props.countryCode) ?? countryDetails.name) : text.unknown}
      actions={<CloseAndRefreshActions onClose={onCloseClicked} />}
    >
      {countryDetails && (
        <>
          <FeatureDetailFieldLayout
            icon={<Diversity3Icon />}
            header={text.isaMembers}
            subHeader={
              <Typography variant="body2">
                {text.isaMembersInfo}{' '}
                <Link href="https://www.slacklineinternational.org/members-partners/" target={'_blank'}>
                  {text.readMore}
                </Link>
              </Typography>
            }
          >
            {countryDetails.isaMembers.length > 0 ? (
              countryDetails.isaMembers.map((member) => (
                <Stack key={member.id} direction={'row'} spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Avatar sx={{ width: 32, height: 32, fontSize: 14, bgcolor: appColors.isaMemberGroupColor }}>
                    {member.name[0]}
                  </Avatar>
                  <Stack sx={{ alignItems: 'flex-start', justifyContent: 'center' }}>
                    <Typography variant="body2Bold">{member.name}</Typography>
                    <Stack direction={'row'} spacing={1.25}>
                      {member.email && (
                        <MemberSubLink icon={EmailIcon} text={text.email} url={`mailto:${encodeURIComponent(member.email)}`} />
                      )}
                      <MemberSubLink icon={InfoIcon} text={text.details} groupId={member.id} />
                      <MemberSubLink icon={LinkIcon} text={text.link} url={safeHttpUrl(member.isaMembership?.infoUrl)} />
                    </Stack>
                  </Stack>
                </Stack>
              ))
            ) : (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {text.noMembers}
              </Typography>
            )}
          </FeatureDetailFieldLayout>
          <FeatureDetailFieldLayout
            icon={<GroupIcon />}
            header={text.slacklineGroups}
            subHeader={<GroupsManifestText type="communityCountry" />}
          >
            {slacklineGroups.length > 0 ? (
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {slacklineGroups.map((group) => (
                  <Chip
                    key={group.id}
                    label={group.name}
                    size="small"
                    clickable
                    component={NavLink}
                    to={`/communities/group/${group.id}`}
                  />
                ))}
              </Stack>
            ) : (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {text.noGroups}
              </Typography>
            )}
          </FeatureDetailFieldLayout>
        </>
      )}
    </FeatureCard>
  );
};
