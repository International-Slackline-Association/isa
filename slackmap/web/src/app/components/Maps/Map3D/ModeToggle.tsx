import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import TerrainIcon from '@mui/icons-material/Terrain';
import { Box, ButtonBase } from '@mui/material';

import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { shadow, ui } from 'styles/theme/ui';

const text = messages({
  mapView: { en: 'Map view', es: 'Vista del mapa', fr: 'Vue de la carte', pt: 'Visualização do mapa' },
});

export const ModeToggle = (props: { is3d: boolean; canEnter: boolean; onChange: (to3d: boolean) => void; sx?: object }) => {
  const shown = props.is3d || props.canEnter;

  const segment = (label: '2D' | '3D', on: boolean, onClick: () => void) => {
    const Icon = label === '2D' ? MapOutlinedIcon : TerrainIcon;
    return (
    <ButtonBase
      aria-pressed={on}
      onClick={onClick}
      sx={{
        px: { xs: 1.5, lg: 2 },
        gap: 0.5,
        height: 36,
        fontSize: 14,
        fontWeight: 800,
        color: on ? '#fff' : ui.muted,
        bgcolor: on ? appColors.slackmapBlue : 'transparent',
        transition: 'background-color 200ms, color 200ms',
      }}
    >
      <Icon sx={{ fontSize: 18 }} aria-hidden />
      {label}
    </ButtonBase>
    );
  };

  return (
    <Box
      aria-hidden={!shown || undefined}
      sx={{
        position: 'absolute',
        zIndex: 5,
        transform: 'translateX(-50%)',
        display: 'flex',
        opacity: shown ? 1 : 0,
        visibility: shown ? 'visible' : 'hidden',
        transition: 'opacity 200ms ease, visibility 200ms',
        ...props.sx,
      }}
    >
      <Box role="group" aria-label={text.mapView} sx={{ display: 'flex', borderRadius: 999, overflow: 'hidden', bgcolor: '#fff', boxShadow: shadow.float }}>
        {segment('2D', !props.is3d, () => props.is3d && props.onChange(false))}
        {segment('3D', props.is3d, () => !props.is3d && props.onChange(true))}
      </Box>
    </Box>
  );
};
