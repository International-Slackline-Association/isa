import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router';

import { Box, Button, Stack, Typography } from '@mui/material';

import { domain } from 'app/api/constants';
import { mapUrlSearchParams } from 'app/components/Maps/mapUtils';
import { selectLastMapLocation } from 'app/slices/app/selectors';
import { messages } from 'i18n';

const text = messages({
  intro: {
    en: 'Put this map, as you see it now, on your website. Move the map or open a country first to embed that view.',
    es: 'Pon este mapa, tal como lo ves ahora, en tu sitio web. Mueve el mapa o abre un país antes para insertar esa vista.',
    fr: "Mettez cette carte, telle que vous la voyez maintenant, sur votre site web. Déplacez la carte ou ouvrez d'abord un pays pour intégrer cette vue.",
    pt: 'Coloque este mapa, como você o vê agora, no seu site. Mova o mapa ou abra um país antes para incorporar essa visualização.',
  },
  copied: { en: 'Copied', es: 'Copiado', fr: 'Copié', pt: 'Copiado' },
  copy: { en: 'Copy code', es: 'Copiar código', fr: 'Copier le code', pt: 'Copiar código' },
});

// The embed shows no card, so a line, spot, guide or group would not bring the map to it: embed the view instead.
const embedPath = (pathname: string, search: string, view?: { longitude: number; latitude: number; zoom: number }) => {
  if (pathname.startsWith('/communities/group/')) return '/communities';
  if (/^\/(line|spot|guide)\//.test(pathname)) {
    return view ? `/?map=${mapUrlSearchParams.stringify(view.longitude, view.latitude, view.zoom)}` : '/';
  }
  return `${pathname}${search}`;
};

export const EmbedCode = () => {
  const { pathname, search } = useLocation();
  const lastMapLocation = useSelector(selectLastMapLocation);
  const [copied, setCopied] = useState(false);
  const code = `<iframe src="https://${domain}${embedPath(pathname, search, lastMapLocation)}#embed" width="100%" height="480" style="border:0" loading="lazy" title="SlackMap"></iframe>`;
  return (
    <Stack spacing={1.5}>
      <Typography variant="body2">
        {text.intro}
      </Typography>
      <Box
        component="pre"
        sx={{ m: 0, p: 1.5, bgcolor: 'action.hover', borderRadius: 1, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
      >
        {code}
      </Box>
      <Button
        variant="contained"
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}
        sx={{ alignSelf: 'flex-start' }}
      >
        {copied ? text.copied : text.copy}
      </Button>
    </Stack>
  );
};
