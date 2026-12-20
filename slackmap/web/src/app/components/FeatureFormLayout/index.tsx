import React, { createContext, useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import EditIcon from '@mui/icons-material/Edit';
import { Box, Button, Typography } from '@mui/material';

import { length } from '@turf/turf';
import type { Feature } from 'geojson';

import { useConfirmDialog } from 'app/components/Dialogs/useConfirmDialog';
import { mapControlsSx } from 'styles/theme/panelTheme';
import { radius, safeArea, shadow, ui } from 'styles/theme/ui';

type Step = 'map' | 'details';
const StepContext = createContext<{ step: Step; setStep: (step: Step) => void; editing: boolean }>({
  step: 'details',
  setStep: () => {},
  editing: false,
});

export const useFormStep = () => useContext(StepContext);

export const useLeaveEditing = (props: { hasChanges: boolean; isCreateMode: boolean; noun: string }) => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { ConfirmDialog, showConfirmDialog } = useConfirmDialog();
  const backTo = pathname.endsWith('/edit') ? pathname.slice(0, -'/edit'.length) : pathname.startsWith('/communities') ? '/communities' : '/';
  const leave = () => navigate({ pathname: backTo, search });
  const requestLeave = () =>
    props.hasChanges
      ? showConfirmDialog({
          title: props.isCreateMode ? `Discard this ${props.noun}?` : 'Discard your changes?',
          description: props.isCreateMode
            ? `What you drew and wrote for this ${props.noun} will be lost.`
            : 'Your edits will be lost. The saved version stays as it was.',
          confirmText: 'Discard',
          cancelText: 'Keep editing',
          destructive: true,
          onConfirm: leave,
        })
      : leave();
  return { ConfirmDialog, requestLeave };
};

const m = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} km` : `${Math.round(v)} m`);

const DrawingStatus = (props: { noun: string; features: Feature[]; onMap: () => void }) => {
  const line = props.noun === 'line' ? props.features.find((f) => f.geometry?.type === 'LineString') : undefined;
  const drawn = props.features.length > 0;
  const noun = props.noun.charAt(0).toUpperCase() + props.noun.slice(1);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1, borderBottom: `1px solid ${ui.line}`, minHeight: 48 }}>
      <Typography variant="body2" sx={{ flex: 1, fontWeight: 700, color: drawn ? ui.text : ui.muted }}>
        {drawn ? `${noun} on the map ✓${line ? ` · ${m(length(line, { units: 'meters' }))}` : ''}` : `Draw the ${props.noun} on the map`}
      </Typography>
      <Button size="small" startIcon={<EditIcon />} onClick={props.onMap} sx={{ display: { lg: 'none' } }}>
        {drawn ? 'Edit on map' : 'Draw on map'}
      </Button>
    </Box>
  );
};

export const FeatureFormLayout = (props: {
  map: React.ReactNode;
  form: React.ReactNode;
  editing?: boolean;
  drawing: { noun: string; features: Feature[] };
}) => {
  const [step, setStep] = useState<Step>(props.editing ? 'details' : 'map');
  const onMap = step === 'map';
  return (
    <StepContext.Provider value={{ step, setStep, editing: Boolean(props.editing) }}>
      <Box
        sx={{
          position: 'relative',
          height: '100%',
          // Not `hidden`: the form moved out of view would make it scrollable.
          overflow: 'clip',
          '--card-inset': { xs: '0px', lg: 'max(30vw, 352px)' },
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            ...mapControlsSx,
            '& .mapboxgl-ctrl-top-left': { marginLeft: 'var(--panel-inset, 0px)' },
            '& .mapboxgl-ctrl-top-right': { marginRight: 'var(--card-inset, 0px)' },
            '& .mapboxgl-ctrl-bottom-right': { marginRight: 'var(--card-inset, 0px)' },
          }}
        >
          {props.map}
        </Box>
        <Box
          aria-hidden={onMap || undefined}
          sx={{
            position: 'absolute',
            zIndex: 4,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: shadow.float,
            top: { xs: 0, lg: 12 },
            bottom: { xs: 0, lg: 12 },
            right: { xs: 0, lg: 12 },
            left: { xs: 0, lg: 'auto' },
            width: { lg: 'calc(max(30vw, 352px) - 12px)' },
            borderRadius: { xs: 0, lg: `${radius.card}px` },
            pb: { xs: safeArea.bottom, lg: 0 },
            bgcolor: 'background.paper',
            transition: 'transform 300ms ease, visibility 300ms',
            transform: { xs: onMap ? 'translateY(110%)' : 'none', lg: 'none' },
            visibility: { xs: onMap ? 'hidden' : 'visible', lg: 'visible' },
          }}
        >
          <DrawingStatus noun={props.drawing.noun} features={props.drawing.features} onMap={() => setStep('map')} />
          <Box sx={{ flex: 1, minHeight: 0 }}>{props.form}</Box>
        </Box>
      </Box>
    </StepContext.Provider>
  );
};
