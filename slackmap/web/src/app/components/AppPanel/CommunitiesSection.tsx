import { useEffect, useState } from 'react';

import { Box, Stack, Typography } from '@mui/material';

import { getCommunityMapStats, useMapDataVersion } from 'app/api/geojson-data';
import { Text, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';

const text = messages({
  intro: {
    en: 'Find people to slackline with. Click a group on the map, or a country for all of its groups.',
    es: 'Encuentra gente con quien hacer slackline. Haz clic en un grupo del mapa, o en un país para ver todos sus grupos.',
    fr: 'Trouvez des gens avec qui faire de la slackline. Cliquez sur un groupe sur la carte, ou sur un pays pour voir tous ses groupes.',
    pt: 'Encontre pessoas para praticar slackline. Clique em um grupo no mapa, ou em um país para ver todos os seus grupos.',
  },
  members: {
    en: (count: number) => `${count} ISA members & partners`,
    es: (count: number) => `${count} miembros y socios de la ISA`,
    fr: (count: number) => `${count} membres et partenaires de l'ISA`,
    pt: (count: number) => `${count} membros e parceiros da ISA`,
  },
  groups: {
    en: (count: number) => `${count} slackline groups`,
    es: (count: number) => `${count} grupos de slackline`,
    fr: (count: number) => `${count} groupes de slackline`,
    pt: (count: number) => `${count} grupos de slackline`,
  },
  countries: {
    en: (count: number) => `in ${count} countries`,
    es: (count: number) => `en ${count} países`,
    fr: (count: number) => `dans ${count} pays`,
    pt: (count: number) => `em ${count} países`,
  },
});

const Count = (props: { color: string; label: Text }) => (
  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: props.color }} />
    <Typography variant="body2">{props.label}</Typography>
  </Stack>
);

export const CommunitiesSection = () => {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getCommunityMapStats>>>();
  const dataVersion = useMapDataVersion('groups');

  useEffect(() => {
    getCommunityMapStats().then(setStats);
  }, [dataVersion]);

  return (
    <Stack spacing={1.5} sx={{ mt: 1.75 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {text.intro}
      </Typography>
      {stats && (
        <Stack spacing={0.75}>
          <Count
            color={appColors.isaMemberGroupColor}
            label={text.members(stats.isaMembersCount)}
          />
          <Count color={appColors.slacklineGroupColor} label={text.groups(stats.slacklineGroupsCount)} />
          <Count color={appColors.countryColor} label={text.countries(stats.countryCount)} />
        </Stack>
      )}
    </Stack>
  );
};
