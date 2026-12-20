import { Box, Stack, Typography } from '@mui/material';

import { messages } from 'i18n';
import { appColors } from 'styles/theme/colors';
import { ui } from 'styles/theme/ui';

import type { MeasureResult } from './measure/measureOnGrid';

export type LineNumbers = Omit<MeasureResult, 'higherGround' | 'throughTerrain'>;

const text = messages({
  profile: {
    en: (a: string, b: string, length: string) => `Profile: anchors at ${a} and ${b}, ${length} apart`,
    es: (a: string, b: string, length: string) => `Perfil: anclajes a ${a} y ${b}, separados ${length}`,
    fr: (a: string, b: string, length: string) => `Profil : ancrages à ${a} et ${b}, espacés de ${length}`,
    pt: (a: string, b: string, length: string) => `Perfil: ancoragens a ${a} e ${b}, a ${length} de distância`,
  },
  anchorA: { en: (h: string) => `A ${h}`, es: (h: string) => `A ${h}`, fr: (h: string) => `A ${h}`, pt: (h: string) => `A ${h}` },
  anchorB: { en: (h: string) => `B ${h}`, es: (h: string) => `B ${h}`, fr: (h: string) => `B ${h}`, pt: (h: string) => `B ${h}` },
  length: { en: 'length', es: 'longitud', fr: 'longueur', pt: 'comprimento' },
  high: {
    en: 'high above ground',
    es: 'de altura sobre el suelo',
    fr: 'de hauteur au-dessus du sol',
    pt: 'de altura acima do solo',
  },
  bAboveA: { en: 'B above A', es: 'B sobre A', fr: 'B au-dessus de A', pt: 'B acima de A' },
  estimate: {
    en: (resolution: number, sag: number) =>
      `Estimated from terrain data (about ${resolution} m), bare ground: trees are not known. Rigged with ${sag} % sag; A and B are heights above sea.`,
    es: (resolution: number, sag: number) =>
      `Estimado a partir de datos del terreno (unos ${resolution} m), suelo desnudo: no se conocen los árboles. Montada con ${sag} % de catenaria; A y B son alturas sobre el nivel del mar.`,
    fr: (resolution: number, sag: number) =>
      `Estimé à partir des données de relief (environ ${resolution} m), sol nu : les arbres ne sont pas connus. Montée avec ${sag} % de flèche ; A et B sont des altitudes.`,
    pt: (resolution: number, sag: number) =>
      `Estimado a partir de dados do terreno (cerca de ${resolution} m), solo nu: as árvores não são conhecidas. Montada com ${sag} % de catenária; A e B são altitudes acima do nível do mar.`,
  },
});

const W = 600;
const H = 150;
const pad = { l: 40, r: 8, t: 10, b: 8 };

const m = (v: number) => `${Math.round(v)} m`;

export const LineProfileChart = (props: { numbers: LineNumbers; height?: number; color?: string }) => {
  const { profile, length: L, anchorHeights, sag } = props.numbers;
  const color = props.color ?? appColors.lineStrokeColor;
  const [ha, hb] = anchorHeights;
  const n = profile.length - 1;
  const sagM = sag * L;
  const lo = Math.min(...profile, ha - sagM, hb - sagM) - 5;
  const hi = Math.max(ha, hb, ...profile) + 8;
  const X = (d: number) => pad.l + (L > 0 ? d / L : 0) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const groundLine = profile.map((g, i) => `${i ? 'L' : 'M'}${X((i / n) * L).toFixed(1)},${Y(g).toFixed(1)}`).join(' ');
  const ground = `${groundLine} L${X(L)},${H} L${X(0)},${H} Z`;
  let rigged = '';
  for (let k = 0; k <= 60; k++) {
    const t = k / 60;
    const h = ha + (hb - ha) * t;
    rigged += `${k ? 'L' : 'M'}${X(t * L).toFixed(1)},${Y(h - sagM * 4 * t * (1 - t)).toFixed(1)} `;
  }
  const raw = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((v) => v >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v < hi; v += step) ticks.push(v);
  return (
    <Box>
      <Box
        component="svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={text.profile(m(ha), m(hb), m(L))}
        sx={{ width: '100%', height: props.height ?? 120, display: 'block' }}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} stroke={ui.line} vectorEffect="non-scaling-stroke" />
            <text x={pad.l - 6} y={Y(v) + 4} fill={ui.muted} fontSize="11" textAnchor="end">
              {Math.round(v)}
            </text>
          </g>
        ))}
        <path d={ground} fill={appColors.slackmapBlue} fillOpacity={0.18} />
        <path d={groundLine} stroke={appColors.slackmapBlue} strokeOpacity={0.6} strokeWidth={1.5} fill="none" vectorEffect="non-scaling-stroke" />
        <path d={rigged} stroke={color} strokeWidth={2.5} fill="none" vectorEffect="non-scaling-stroke" />
      </Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', pl: `${(pad.l / W) * 100}%` }}>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {text.anchorA(m(ha))}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {text.anchorB(m(hb))}
        </Typography>
      </Stack>
    </Box>
  );
};

export const LineNumbersRow = (props: { numbers: LineNumbers }) => {
  const { length, maxHeight, heightDiff } = props.numbers;
  const items = [
    { value: m(length), label: text.length },
    { value: m(maxHeight), label: text.high },
    { value: `${heightDiff > 0 ? '+' : ''}${Math.round(heightDiff)} m`, label: text.bAboveA },
  ];
  return (
    <Stack direction="row" sx={{ '& > * + *': { borderLeft: `1px solid ${ui.line}`, pl: 1.25 }, gap: 1.25 }}>
      {items.map((item) => (
        <Box key={item.label} sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 600, lineHeight: 1.15 }}>~{item.value}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.2, display: 'block' }}>
            {item.label}
          </Typography>
        </Box>
      ))}
    </Stack>
  );
};

export const estimateNote = (numbers: LineNumbers) =>
  text.estimate(Math.max(1, Math.round(numbers.resolution)), Math.round(numbers.sag * 1000) / 10);
