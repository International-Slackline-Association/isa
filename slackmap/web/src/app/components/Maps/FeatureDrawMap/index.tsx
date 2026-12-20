import { ReactNode, useRef, useState } from 'react';
import type { ViewState } from 'react-map-gl/mapbox';

import { Box } from '@mui/material';

import type { Feature } from 'geojson';

import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { useMediaQuery } from 'utils/hooks/useMediaQuery';

import { useFormStep, useLeaveEditing } from '../../FeatureFormLayout';

import type { DraftKind, DrawHandlers, DrawSurface } from '../Draw/draft';
import { Draw2D } from '../Draw/Draw2D';
import { DrawTool } from '../Draw/DrawTool';
import { Map3DLayer, useMap3dMode } from '../Map3D/Map3DLayer';
import { measureLine } from '../Map3D/measure/measureLine';
import { ModeToggle } from '../Map3D/ModeToggle';
import { DrawableMap } from '../SlacklineMap/DrawableMap';

const text = messages({
  done: { en: 'Done', es: 'Listo', fr: 'Terminé', pt: 'Pronto' },
  next: { en: 'Next', es: 'Siguiente', fr: 'Suivant', pt: 'Próximo' },
});

const drawings: Record<'line' | 'spot' | 'guide' | 'group', { kinds: DraftKind[]; color: string }> = {
  line: { kinds: ['line'], color: appColors.lineStrokeColor },
  spot: { kinds: ['area'], color: appColors.spotFillColor },
  guide: { kinds: ['path', 'point', 'area'], color: appColors.guideFeaturesColor },
  group: { kinds: ['point'], color: appColors.slacklineGroupColor },
};

type Props = {
  type: keyof typeof drawings;
  features: Feature[];
  onChange: (features: Feature[]) => void;
  // The saved geometry when editing: the map starts on it, and the drawing shows it as a ghost.
  saved?: Feature[];
  initialViewState?: Partial<ViewState>;
  enteredLength?: number;
  // The feature being edited, hidden from the map's own data while drawn.
  hiddenId?: string;
  // The communities map is flat: its pages draw in 2D only.
  flatOnly?: boolean;
  sources?: ReactNode;
  showGeocoder?: boolean;
};

export const FeatureDrawMap = (props: Props) => {
  const { isDesktop } = useMediaQuery();
  const mode = useMap3dMode();
  const is3d = mode.is3d && !props.flatOnly;
  const { kinds, color } = drawings[props.type];
  const { step, setStep, editing } = useFormStep();
  const { ConfirmDialog, requestLeave } = useLeaveEditing({ hasChanges: props.features.length > 0, isCreateMode: !editing, noun: props.type });
  const [surface2d, setSurface2d] = useState<DrawSurface>();
  const [surface3d, setSurface3d] = useState<DrawSurface>();
  const handlers = useRef<DrawHandlers>(undefined);
  const active = isDesktop || step === 'map';

  return (
    <>
      <ConfirmDialog />
      {/* Under 3D the 2D map's own controls would show through. */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          '& .mapboxgl-control-container': { visibility: is3d ? 'hidden' : undefined },
          '& .mapboxgl-ctrl-top-left': { top: 56 },
        }}
      >
        <DrawableMap
          initialViewState={props.initialViewState}
          fitTo={props.saved}
          hiddenId={props.hiddenId}
          sources={props.sources}
          showGeocoder={props.showGeocoder}
          onView={mode.on2dView}
          jumpTo={mode.jumpTo}
        >
          <Draw2D phone={!isDesktop} handlers={handlers} onSurface={setSurface2d} />
        </DrawableMap>
      </Box>
      {!props.flatOnly && (
        <Map3DLayer
          camera={mode.camera}
          phone={!isDesktop}
          leave={mode.leave}
          onCameraIdle={mode.onIdle}
          onExit={mode.exit}
          controlsBottom={{ xs: 96, lg: 34 }}
          hiddenId={props.hiddenId}
          drawing={{ focus: active, handlers, onSurface: setSurface3d }}
        />
      )}
      <DrawTool
        surface={is3d ? surface3d : surface2d}
        phone={!isDesktop}
        handlers={handlers}
        measure={measureLine}
        edit={{
          features: props.features,
          original: props.saved ?? [],
          kinds,
          color,
          enteredLength: props.enteredLength,
          focus: active,
          onChange: props.onChange,
          // Creating, the map is the first step: back leaves the page. Editing, it is reached from the details.
          onBack: () => (editing ? setStep('details') : requestLeave()),
          nextLabel: editing ? text.done : text.next,
          canNext: editing || props.features.length > 0,
          onNext: () => setStep('details'),
        }}
      />
      {mode.available && !props.flatOnly && active && (
        <ModeToggle
          is3d={is3d}
          canEnter={mode.canEnter}
          onChange={mode.setMode}
          sx={{ left: 'calc(var(--panel-inset, 0px) + (100% - var(--panel-inset, 0px) - var(--card-inset, 0px)) / 2)', top: 12 }}
        />
      )}
    </>
  );
};
