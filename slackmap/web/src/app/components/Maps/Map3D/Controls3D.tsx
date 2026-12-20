import { ReactNode, useState } from 'react';

import AddIcon from '@mui/icons-material/Add';
import MenuIcon from '@mui/icons-material/Menu';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NavigationIcon from '@mui/icons-material/Navigation';
import RemoveIcon from '@mui/icons-material/Remove';
import { ButtonBase, FormControlLabel, Popover, Stack, Switch } from '@mui/material';

import { shadow, ui } from 'styles/theme/ui';

import type { Quality } from './engine/tiles';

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

const Button = (props: { label: string; onClick: (el: HTMLElement) => void; children: ReactNode; pressed?: boolean }) => (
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
            <Button label="Zoom in" onClick={() => props.onZoom(0.6)}>
              <AddIcon fontSize="small" />
            </Button>
            <Button label="Zoom out" onClick={() => props.onZoom(1 / 0.6)}>
              <RemoveIcon fontSize="small" />
            </Button>
          </>
        )}
        <Button label="Reset north" onClick={props.onNorth}>
          <NavigationIcon fontSize="small" sx={{ transform: `rotate(${-props.heading}deg)`, color: props.heading ? ui.blue : undefined }} />
        </Button>
      </Group>
      <Group>
        <Button label="Find my location" onClick={props.onLocate}>
          <MyLocationIcon fontSize="small" />
        </Button>
      </Group>
      <Group>
        <Button label="View options" pressed={Boolean(menu)} onClick={setMenu}>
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
            title="Off: faster, coarser terrain and photos"
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.quality === 'hd'} onChange={(e) => props.onView({ quality: e.target.checked ? 'hd' : 'light' })} />}
            label="HD"
          />
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.contours} onChange={(e) => props.onView({ contours: e.target.checked })} />}
            label="Contours"
          />
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, justifyContent: 'space-between', '& .MuiFormControlLabel-label': { fontWeight: 600 } }}
            control={<Switch checked={view.photos} onChange={(e) => props.onView({ photos: e.target.checked })} />}
            label="Satellite"
          />
        </Stack>
      </Popover>
    </Stack>
  );
};
