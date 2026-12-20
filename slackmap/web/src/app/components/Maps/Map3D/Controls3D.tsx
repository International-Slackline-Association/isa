import { ReactNode, useState } from 'react';

import AddIcon from '@mui/icons-material/Add';
import MenuIcon from '@mui/icons-material/Menu';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NavigationIcon from '@mui/icons-material/Navigation';
import RemoveIcon from '@mui/icons-material/Remove';
import { ButtonBase, FormControlLabel, Popover, Stack, Switch } from '@mui/material';

import { Text, messages } from 'i18n';
import { shadow, ui } from 'styles/theme/ui';

import type { Quality } from './engine/tiles';

const text = messages({
  zoomIn: { en: 'Zoom in', es: 'Acercar', fr: 'Zoom avant', pt: 'Aproximar' },
  zoomOut: { en: 'Zoom out', es: 'Alejar', fr: 'Zoom arrière', pt: 'Afastar' },
  resetNorth: { en: 'Reset north', es: 'Orientar al norte', fr: 'Réorienter au nord', pt: 'Apontar para o norte' },
  locate: { en: 'Find my location', es: 'Buscar mi ubicación', fr: 'Me localiser', pt: 'Encontrar minha localização' },
  viewOptions: { en: 'View options', es: 'Opciones de vista', fr: 'Options d’affichage', pt: 'Opções de visualização' },
  hdOff: {
    en: 'Off: faster, coarser terrain and photos',
    es: 'Desactivado: más rápido, relieve y fotos más toscos',
    fr: 'Désactivé : plus rapide, relief et photos plus grossiers',
    pt: 'Desligado: mais rápido, relevo e fotos menos detalhados',
  },
  hd: { en: 'HD', es: 'HD', fr: 'HD', pt: 'HD' },
  contours: { en: 'Contours', es: 'Curvas de nivel', fr: 'Courbes de niveau', pt: 'Curvas de nível' },
  satellite: { en: 'Satellite', es: 'Satélite', fr: 'Satellite', pt: 'Satélite' },
});

const Group = (props: { children: ReactNode }) => (
  <Stack
    sx={{
      bgcolor: '#fff',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: shadow.float,
      '& > * + *': { borderTop: `1px solid ${ui.line}` },
    }}
  >
    {props.children}
  </Stack>
);

const Button = (props: { label: Text; onClick: (el: HTMLElement) => void; children: ReactNode; pressed?: boolean }) => (
  <ButtonBase
    title={props.label}
    aria-label={props.label}
    aria-pressed={props.pressed}
    onClick={(e) => props.onClick(e.currentTarget)}
    sx={{
      width: 34,
      height: 34,
      color: props.pressed ? '#fff' : ui.text,
      bgcolor: props.pressed ? ui.text : undefined,
      '&:hover': { bgcolor: props.pressed ? ui.text : ui.fill },
    }}
  >
    {props.children}
  </ButtonBase>
);

export type ViewOptions = { quality: Quality; contours: boolean; photos: boolean };

// The same stack as the 2D map's controls, at the same place.
export const Controls3D = (props: {
  heading: number;
  showZoom: boolean;
  bottom: string | number | object;
  view: ViewOptions;
  onView: (view: Partial<ViewOptions>) => void;
  onNorth: () => void;
  onZoom: (factor: number) => void;
  onLocate: () => void;
}) => {
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const { view } = props;
  return (
    <Stack
      spacing={1.25}
      sx={{ position: 'absolute', zIndex: 2, right: 'calc(var(--card-inset, 0px) + 10px)', bottom: props.bottom, alignItems: 'flex-end' }}
    >
      <Group>
        {props.showZoom && (
          <>
            <Button label={text.zoomIn} onClick={() => props.onZoom(0.6)}>
              <AddIcon fontSize="small" />
            </Button>
            <Button label={text.zoomOut} onClick={() => props.onZoom(1 / 0.6)}>
              <RemoveIcon fontSize="small" />
            </Button>
          </>
        )}
        <Button label={text.resetNorth} onClick={props.onNorth}>
          <NavigationIcon fontSize="small" sx={{ transform: `rotate(${-props.heading}deg)`, color: props.heading ? ui.blue : undefined }} />
        </Button>
      </Group>
      <Group>
        <Button label={text.locate} onClick={props.onLocate}>
          <MyLocationIcon fontSize="small" />
        </Button>
      </Group>
      <Group>
        <Button label={text.viewOptions} pressed={Boolean(menu)} onClick={setMenu}>
          <MenuIcon fontSize="small" />
        </Button>
      </Group>
      <Popover
        anchorEl={menu}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: -1, p: 1.5, borderRadius: '12px', minWidth: 220 } } }}
      >
        <Stack spacing={1}>
          <FormControlLabel
            labelPlacement="start"
            title={text.hdOff}
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.quality === 'hd'} onChange={(e) => props.onView({ quality: e.target.checked ? 'hd' : 'light' })} />}
            label={text.hd}
          />
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.contours} onChange={(e) => props.onView({ contours: e.target.checked })} />}
            label={text.contours}
          />
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.photos} onChange={(e) => props.onView({ photos: e.target.checked })} />}
            label={text.satellite}
          />
        </Stack>
      </Popover>
    </Stack>
  );
};
