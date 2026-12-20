import { useEffect, useState } from 'react';

import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';

import { PopupDialog } from 'app/components/Dialogs/PopupDialog';
import { Text, messages } from 'i18n';
import { ui } from 'styles/theme/ui';

import { AnonymousDrawing, NamedDrawing, slides } from './drawings';

const text = messages({
  back: { en: 'Back', es: 'Atrás', fr: 'Retour', pt: 'Voltar' },
  theChoice: { en: 'The choice', es: 'La elección', fr: 'Le choix', pt: 'A escolha' },
  slide: {
    en: (n: number) => `Slide ${n}`,
    es: (n: number) => `Diapositiva ${n}`,
    fr: (n: number) => `Diapositive ${n}`,
    pt: (n: number) => `Slide ${n}`,
  },
  chooseNow: { en: 'Choose now', es: 'Elegir ahora', fr: 'Choisir maintenant', pt: 'Escolher agora' },
  next: { en: 'Next', es: 'Siguiente', fr: 'Suivant', pt: 'Próximo' },
  howItWorks: {
    en: 'How does this work?',
    es: '¿Cómo funciona?',
    fr: 'Comment ça marche ?',
    pt: 'Como funciona?',
  },
  activate: {
    en: (name: string) => `Activate ${name}`,
    es: (name: string) => `Activar ${name}`,
    fr: (name: string) => `Activer ${name}`,
    pt: (name: string) => `Ativar ${name}`,
  },
  description: {
    en: 'Show it as rigged now, for whoever needs to know. You stay out of it.',
    es: 'Muéstralo como montado ahora, para quien necesite saberlo. Tú quedas al margen.',
    fr: 'Signalez-le comme monté maintenant, pour qui doit le savoir. Vous restez en dehors.',
    pt: 'Mostre como montado agora, para quem precisa saber. Você fica de fora.',
  },
  default: { en: 'Default', es: 'Por defecto', fr: 'Par défaut', pt: 'Padrão' },
  anonymous: { en: 'Anonymous', es: 'Anónimo', fr: 'Anonyme', pt: 'Anônimo' },
  cantKnow: {
    en: 'SlackMap can’t know it’s you',
    es: 'SlackMap no puede saber que eres tú',
    fr: 'SlackMap ne peut pas savoir que c’est vous',
    pt: 'O SlackMap não tem como saber que é você',
  },
  withMyName: { en: 'With my name', es: 'Con mi nombre', fr: 'Avec mon nom', pt: 'Com meu nome' },
  nameShows: {
    en: 'Your name shows on it',
    es: 'Tu nombre aparece',
    fr: 'Votre nom apparaît',
    pt: 'Seu nome aparece',
  },
});

export type ActivationMode = 'anonymous' | 'named';

interface Props {
  open: boolean;
  featureName: string;
  anonymousUnavailable?: Text;
  onClose: () => void;
  onChoose: (mode: ActivationMode) => void;
}

const Choice = (props: {
  drawing: React.ReactNode;
  title: Text;
  line: Text;
  tag?: Text;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <ButtonBase
    disabled={props.disabled}
    onClick={props.onClick}
    sx={{
      flex: 1,
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: 0.25,
      p: 1.25,
      pb: 1.5,
      borderRadius: '14px',
      border: `1.5px solid ${ui.line}`,
      textAlign: 'center',
      transition: 'border-color 120ms, background-color 120ms',
      '&:hover': { borderColor: ui.blue, bgcolor: ui.blueTint },
      '&.Mui-disabled': { opacity: 0.5 },
    }}
  >
    <Box sx={{ display: 'flex', justifyContent: 'center' }}>{props.drawing}</Box>
    <Typography variant="caption" sx={{ fontWeight: 600, color: ui.blue, visibility: props.tag ? 'visible' : 'hidden' }}>
      {props.tag ?? '·'}
    </Typography>
    <Typography variant="subtitle1">{props.title}</Typography>
    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
      {props.line}
    </Typography>
  </ButtonBase>
);

const HowItWorks = (props: { onBack: () => void }) => {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const last = index === slides.length - 1;
  const go = (next: number) => setIndex(Math.max(0, Math.min(slides.length - 1, next)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index]);

  let startX: number | undefined;
  return (
    <Stack spacing={1.5}>
      <Box
        sx={{ textAlign: 'center', touchAction: 'pan-y' }}
        onPointerDown={(e) => (startX = e.clientX)}
        onPointerUp={(e) => {
          if (startX === undefined) return;
          const dx = e.clientX - startX;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        {slide.drawing}
        <Typography sx={{ mt: 1.25, fontSize: 15, lineHeight: 1.4, minHeight: 64, '& b': { fontWeight: 600 } }}>
          {slide.text}
        </Typography>
        {slide.link && (
          <Button href={slide.link.href} target="_blank" rel="noreferrer" size="small" sx={{ mt: 0.5 }}>
            {slide.link.label} ↗
          </Button>
        )}
        {slide.aside && (
          <Typography
            variant="caption"
            component="p"
            sx={{ display: 'inline-block', mt: 1, px: 1.25, py: 0.25, borderRadius: 999, bgcolor: ui.fill, color: 'text.secondary' }}
          >
            {slide.aside}
          </Typography>
        )}
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Button onClick={index ? () => go(index - 1) : props.onBack} startIcon={<ArrowBackIcon />}>
          {index ? text.back : text.theChoice}
        </Button>
        <Stack direction="row" spacing={0.75}>
          {slides.map((_, i) => (
            <Box
              key={i}
              component="button"
              aria-label={text.slide(i + 1)}
              onClick={() => go(i)}
              sx={{
                width: i === index ? 20 : 8,
                height: 8,
                p: 0,
                border: 0,
                borderRadius: 4,
                cursor: 'pointer',
                transition: 'width 150ms',
                bgcolor: i === index ? ui.blue : ui.line,
              }}
            />
          ))}
        </Stack>
        <Button variant="contained" onClick={last ? props.onBack : () => go(index + 1)}>
          {last ? text.chooseNow : text.next}
        </Button>
      </Stack>
    </Stack>
  );
};

export const ActivateDialog = (props: Props) => {
  const [explaining, setExplaining] = useState(false);
  useEffect(() => {
    if (props.open) setExplaining(false);
  }, [props.open]);

  return (
    <PopupDialog
      open={props.open}
      onClose={props.onClose}
      width={440}
      title={explaining ? text.howItWorks : text.activate(props.featureName)}
      description={!explaining && text.description}
    >
      {explaining ? (
        <HowItWorks onBack={() => setExplaining(false)} />
      ) : (
        <>
          <Stack direction="row" spacing={1.25}>
            <Choice
              drawing={<AnonymousDrawing />}
              tag={text.default}
              title={text.anonymous}
              line={props.anonymousUnavailable ?? text.cantKnow}
              disabled={Boolean(props.anonymousUnavailable)}
              onClick={() => props.onChoose('anonymous')}
            />
            <Choice
              drawing={<NamedDrawing />}
              title={text.withMyName}
              line={text.nameShows}
              onClick={() => props.onChoose('named')}
            />
          </Stack>
          <Button onClick={() => setExplaining(true)} sx={{ alignSelf: 'center' }}>
            {text.howItWorks}
          </Button>
        </>
      )}
    </PopupDialog>
  );
};
