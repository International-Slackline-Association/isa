import React, { createContext, useContext, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import EditIcon from '@mui/icons-material/Edit';
import { Box, Button, Typography } from '@mui/material';

import { length } from '@turf/turf';
import type { Feature } from 'geojson';

import { useConfirmDialog } from 'app/components/Dialogs/useConfirmDialog';
import { locale, messages } from 'i18n';
import { mapControlsSx } from 'styles/theme/panelTheme';
import { radius, safeArea, shadow, ui } from 'styles/theme/ui';

export type FeatureNoun = 'line' | 'spot' | 'guide' | 'group';

const text = messages({
  discardNew: {
    en: (noun: FeatureNoun) =>
      ({ line: 'Discard this line?', spot: 'Discard this spot?', guide: 'Discard this access guide?', group: 'Discard this group?' })[noun],
    es: (noun: FeatureNoun) =>
      ({ line: '¿Descartar esta línea?', spot: '¿Descartar este spot?', guide: '¿Descartar esta guía de acceso?', group: '¿Descartar este grupo?' })[noun],
    fr: (noun: FeatureNoun) =>
      ({ line: 'Abandonner cette ligne ?', spot: 'Abandonner ce spot ?', guide: "Abandonner ce guide d'accès ?", group: 'Abandonner ce groupe ?' })[noun],
    pt: (noun: FeatureNoun) =>
      ({ line: 'Descartar esta linha?', spot: 'Descartar este spot?', guide: 'Descartar este guia de acesso?', group: 'Descartar este grupo?' })[noun],
  },
  discardNewDescription: {
    en: (noun: FeatureNoun) =>
      ({
        line: 'What you drew and wrote for this line will be lost.',
        spot: 'What you drew and wrote for this spot will be lost.',
        guide: 'What you drew and wrote for this access guide will be lost.',
        group: 'What you drew and wrote for this group will be lost.',
      })[noun],
    es: (noun: FeatureNoun) =>
      ({
        line: 'Se perderá lo que dibujaste y escribiste para esta línea.',
        spot: 'Se perderá lo que dibujaste y escribiste para este spot.',
        guide: 'Se perderá lo que dibujaste y escribiste para esta guía de acceso.',
        group: 'Se perderá lo que dibujaste y escribiste para este grupo.',
      })[noun],
    fr: (noun: FeatureNoun) =>
      ({
        line: 'Ce que vous avez dessiné et écrit pour cette ligne sera perdu.',
        spot: 'Ce que vous avez dessiné et écrit pour ce spot sera perdu.',
        guide: "Ce que vous avez dessiné et écrit pour ce guide d'accès sera perdu.",
        group: 'Ce que vous avez dessiné et écrit pour ce groupe sera perdu.',
      })[noun],
    pt: (noun: FeatureNoun) =>
      ({
        line: 'O que você desenhou e escreveu para esta linha será perdido.',
        spot: 'O que você desenhou e escreveu para este spot será perdido.',
        guide: 'O que você desenhou e escreveu para este guia de acesso será perdido.',
        group: 'O que você desenhou e escreveu para este grupo será perdido.',
      })[noun],
  },
  discardChanges: {
    en: 'Discard your changes?',
    es: '¿Descartar tus cambios?',
    fr: 'Abandonner vos modifications ?',
    pt: 'Descartar suas alterações?',
  },
  discardChangesDescription: {
    en: 'Your edits will be lost. The saved version stays as it was.',
    es: 'Se perderán tus cambios. La versión guardada queda como estaba.',
    fr: 'Vos modifications seront perdues. La version enregistrée reste inchangée.',
    pt: 'Suas alterações serão perdidas. A versão salva continua como estava.',
  },
  discard: { en: 'Discard', es: 'Descartar', fr: 'Abandonner', pt: 'Descartar' },
  keepEditing: {
    en: 'Keep editing',
    es: 'Seguir editando',
    fr: 'Continuer la modification',
    pt: 'Continuar editando',
  },
  drawn: {
    en: (noun: FeatureNoun) =>
      ({ line: 'Line on the map ✓', spot: 'Spot on the map ✓', guide: 'Access guide on the map ✓', group: 'Group on the map ✓' })[noun],
    es: (noun: FeatureNoun) =>
      ({ line: 'Línea en el mapa ✓', spot: 'Spot en el mapa ✓', guide: 'Guía de acceso en el mapa ✓', group: 'Grupo en el mapa ✓' })[noun],
    fr: (noun: FeatureNoun) =>
      ({ line: 'Ligne sur la carte ✓', spot: 'Spot sur la carte ✓', guide: "Guide d'accès sur la carte ✓", group: 'Groupe sur la carte ✓' })[noun],
    pt: (noun: FeatureNoun) =>
      ({ line: 'Linha no mapa ✓', spot: 'Spot no mapa ✓', guide: 'Guia de acesso no mapa ✓', group: 'Grupo no mapa ✓' })[noun],
  },
  drawIt: {
    en: (noun: FeatureNoun) =>
      ({
        line: 'Draw the line on the map',
        spot: 'Draw the spot on the map',
        guide: 'Draw the access guide on the map',
        group: 'Draw the group on the map',
      })[noun],
    es: (noun: FeatureNoun) =>
      ({
        line: 'Dibuja la línea en el mapa',
        spot: 'Dibuja el spot en el mapa',
        guide: 'Dibuja la guía de acceso en el mapa',
        group: 'Marca el grupo en el mapa',
      })[noun],
    fr: (noun: FeatureNoun) =>
      ({
        line: 'Dessinez la ligne sur la carte',
        spot: 'Dessinez le spot sur la carte',
        guide: "Dessinez le guide d'accès sur la carte",
        group: 'Placez le groupe sur la carte',
      })[noun],
    pt: (noun: FeatureNoun) =>
      ({
        line: 'Desenhe a linha no mapa',
        spot: 'Desenhe o spot no mapa',
        guide: 'Desenhe o guia de acesso no mapa',
        group: 'Marque o grupo no mapa',
      })[noun],
  },
  editOnMap: { en: 'Edit on map', es: 'Editar en el mapa', fr: 'Modifier sur la carte', pt: 'Editar no mapa' },
  drawOnMap: { en: 'Draw on map', es: 'Dibujar en el mapa', fr: 'Dessiner sur la carte', pt: 'Desenhar no mapa' },
});

type Step = 'map' | 'details';
const StepContext = createContext<{ step: Step; setStep: (step: Step) => void; editing: boolean }>({
  step: 'details',
  setStep: () => {},
  editing: false,
});

export const useFormStep = () => useContext(StepContext);

export const useLeaveEditing = (props: { hasChanges: boolean; isCreateMode: boolean; noun: FeatureNoun }) => {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { ConfirmDialog, showConfirmDialog } = useConfirmDialog();
  const backTo = pathname.endsWith('/edit') ? pathname.slice(0, -'/edit'.length) : pathname.startsWith('/communities') ? '/communities' : '/';
  const leave = () => navigate({ pathname: backTo, search });
  const requestLeave = () =>
    props.hasChanges
      ? showConfirmDialog({
          title: props.isCreateMode ? text.discardNew(props.noun) : text.discardChanges,
          description: props.isCreateMode ? text.discardNewDescription(props.noun) : text.discardChangesDescription,
          confirmText: text.discard,
          cancelText: text.keepEditing,
          destructive: true,
          onConfirm: leave,
        })
      : leave();
  return { ConfirmDialog, requestLeave };
};

const m = (v: number) =>
  v >= 1000
    ? `${(v / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
    : `${Math.round(v).toLocaleString(locale)} m`;

const DrawingStatus = (props: { noun: FeatureNoun; features: Feature[]; onMap: () => void }) => {
  const line = props.noun === 'line' ? props.features.find((f) => f.geometry?.type === 'LineString') : undefined;
  const drawn = props.features.length > 0;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1, borderBottom: `1px solid ${ui.line}`, minHeight: 48 }}>
      <Typography variant="body2" sx={{ flex: 1, fontWeight: 700, color: drawn ? ui.text : ui.muted }}>
        {drawn ? `${text.drawn(props.noun)}${line ? ` · ${m(length(line, { units: 'meters' }))}` : ''}` : text.drawIt(props.noun)}
      </Typography>
      <Button size="small" startIcon={<EditIcon />} onClick={props.onMap} sx={{ display: { lg: 'none' } }}>
        {drawn ? text.editOnMap : text.drawOnMap}
      </Button>
    </Box>
  );
};

export const FeatureFormLayout = (props: {
  map: React.ReactNode;
  form: React.ReactNode;
  editing?: boolean;
  drawing: { noun: FeatureNoun; features: Feature[] };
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
