
import FollowTheSignsIcon from '@mui/icons-material/FollowTheSigns';
import PentagonIcon from '@mui/icons-material/Pentagon';
import { Avatar, Box, Stack, Typography } from '@mui/material';

import { SlacklineFeatureIcon } from 'app/components/Icons/SlacklineFeatureIcon';
import { Text, messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { useAppLocalStorage } from 'utils/hooks/useAppLocalStorage';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

import { TutorialDialog } from './TutorialDialog';

const text = messages({
  explore: { en: 'Explore the map', es: 'Explora el mapa', fr: 'Explorez la carte', pt: 'Explore o mapa' },
  slacklines: { en: 'Slacklines', es: 'Slacklines', fr: 'Slacklines', pt: 'Slacklines' },
  spots: { en: 'Spots', es: 'Spots', fr: 'Spots', pt: 'Spots' },
  accessGuides: { en: 'Access Guides', es: 'Guías de acceso', fr: "Guides d'accès", pt: 'Guias de acesso' },
  countries: { en: 'Countries', es: 'Países', fr: 'Pays', pt: 'Países' },
  clickFeatures: {
    en: 'You can click on any of these features to see more information about them.',
    es: 'Puedes hacer clic en cualquiera de estos elementos para ver más información.',
    fr: "Vous pouvez cliquer sur chacun de ces éléments pour en savoir plus.",
    pt: 'Você pode clicar em qualquer um desses itens para ver mais informações.',
  },
  hint: {
    en: 'Hint: Click on the country flags to filter the features and see the activities within the country.',
    es: 'Consejo: haz clic en las banderas de los países para filtrar los elementos y ver la actividad dentro del país.',
    fr: "Astuce : cliquez sur les drapeaux des pays pour filtrer les éléments et voir l'activité dans le pays.",
    pt: 'Dica: clique nas bandeiras dos países para filtrar os itens e ver as atividades no país.',
  },
  addWhatYouKnow: {
    en: 'Add what you know',
    es: 'Agrega lo que conoces',
    fr: 'Ajoutez ce que vous connaissez',
    pt: 'Adicione o que você conhece',
  },
  lines: { en: '- Lines', es: '- Líneas', fr: '- Lignes', pt: '- Linhas' },
  linesAre: {
    en: ' are the slacklines on the map.',
    es: ' son las slacklines del mapa.',
    fr: ' sont les slacklines sur la carte.',
    pt: ' são as slacklines no mapa.',
  },
  spotsItem: { en: '- Spots', es: '- Spots', fr: '- Spots', pt: '- Spots' },
  spotsAre: {
    en: ' are the areas that are slacklining zones.',
    es: ' son las zonas donde se practica slackline.',
    fr: ' sont les zones où se pratique la slackline.',
    pt: ' são as áreas onde se pratica slackline.',
  },
  guidesItem: {
    en: '- Access Guides',
    es: '- Guías de acceso',
    fr: "- Guides d'accès",
    pt: '- Guias de acesso',
  },
  guidesAre: {
    en: ' are the visual helpers, like access trails, camping spot, parking lots, etc.',
    es: ' son ayudas visuales, como senderos de acceso, zonas de acampada, estacionamientos, etc.',
    fr: ' sont des aides visuelles, comme les sentiers d’accès, les lieux de bivouac, les parkings, etc.',
    pt: ' são ajudas visuais, como trilhas de acesso, áreas de acampamento, estacionamentos etc.',
  },
});

const Item = (props: { color: string; label: Text }) => {
  const { isDesktop } = useMediaQuery();
  return (
    <Stack spacing={0.5} direction={'row'} sx={{ alignItems: 'center' }}>
      <Box
        sx={{
          width: isDesktop ? '10px' : '5px',
          height: isDesktop ? '10px' : '5px',
          bgcolor: props.color,
          borderRadius: '50%',
        }}
      />
      <Typography variant={'caption'} sx={{ fontSize: isDesktop ? 'auto' : '0.6rem' }}>
        {props.label}
      </Typography>
    </Stack>
  );
};

const TutorialPage = (props: { img: string; title: Text; children: React.ReactNode }) => {
  return (
    <Stack
      spacing={2.5}
      sx={{
        maxHeight: { xs: '60vh', lg: '62vh' },
        overflowY: 'scroll',
      }}
    >
      <img
        src={props.img}
        style={{
          maxWidth: '100%',
          objectFit: 'contain',
          borderRadius: 12,
        }}
        alt={''}
      />
      <Stack spacing={1.5} sx={{ px: 2, alignItems: 'center', textAlign: 'center' }}>
        <Typography variant="h5">
          {props.title}
        </Typography>
        {props.children}
      </Stack>
    </Stack>
  );
};

export const welcomeTutorialPages = [
  <TutorialPage
    key={'tutorial-0'}
    img={'/images/tutorials/map-features.png'}
    title={text.explore}
  >
    <Stack spacing={1} direction={'row'} sx={{ alignItems: 'center' }}>
      <Item color={appColors.lineStrokeColor} label={text.slacklines} />
      <Item color={appColors.spotFillColor} label={text.spots} />
      <Item color={appColors.guideFeaturesColor} label={text.accessGuides} />
      <Item color={appColors.countryColor} label={text.countries} />
    </Stack>
    <Typography variant="subtitle2">
      {text.clickFeatures} <br />
    </Typography>
    <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
      {text.hint}
    </Typography>
  </TutorialPage>,
  <TutorialPage
    key={'tutorial-1'}
    img={'/images/tutorials/feature-types.svg'}
    title={text.addWhatYouKnow}
  >
    <Stack spacing={2} direction={'row'} sx={{ alignItems: 'center' }}>
      <Avatar sx={{ bgcolor: appColors.lineStrokeColor }}>
        <SlacklineFeatureIcon />
      </Avatar>
      <Avatar sx={{ bgcolor: appColors.spotFillColor }}>
        <PentagonIcon />
      </Avatar>
      <Avatar sx={{ bgcolor: appColors.guideFeaturesColor }}>
        <FollowTheSignsIcon />
      </Avatar>
    </Stack>
    <Typography variant="subtitle2">
      <b>{text.lines}</b>
      {text.linesAre} <br /> <br />
      <b>{text.spotsItem}</b>
      {text.spotsAre} <br /> <br />
      <b>{text.guidesItem}</b>
      {text.guidesAre}
    </Typography>
  </TutorialPage>,
];

export const WelcomeTutorial = () => {
  const isWelcomeSeen = useAppLocalStorage('tutorial.welcomeSeen', false);

  if (isWelcomeSeen.value) return null;

  return <TutorialDialog pages={welcomeTutorialPages} onClose={() => isWelcomeSeen.set(true)} />;
};
