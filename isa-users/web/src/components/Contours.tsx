// The quiet field under the cards; SlackMap has its map there.

const width = 800;
const height = 600;
const cell = 8;

const hills: [number, number, number, number, number][] = [
  [600, 170, 110, 90, 1.0],
  [700, 430, 140, 100, 0.8],
  [380, 520, 160, 70, 0.6],
  [520, 330, 60, 50, 0.35],
  [150, 120, 120, 90, 0.55],
  [250, 360, 90, 120, 0.3],
];

const terrain = (x: number, y: number) =>
  hills.reduce((z, [hx, hy, sx, sy, h]) => z + h * Math.exp(-(((x - hx) / sx) ** 2 + ((y - hy) / sy) ** 2)), 0) +
  (y / height) * 0.12;

const levelStep = 0.07;
const levels = Array.from({ length: 15 }, (_, i) => (i + 1) * levelStep);

const cols = width / cell;
const rows = height / cell;
const z: number[][] = [];
for (let j = 0; j <= rows; j++) {
  z.push([]);
  for (let i = 0; i <= cols; i++) z[j].push(terrain(i * cell, j * cell));
}

function trace(level: number) {
  const at = (a: number, b: number) => (level - a) / (b - a);
  let d = '';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [tl, tr, br, bl] = [z[j][i], z[j][i + 1], z[j + 1][i + 1], z[j + 1][i]];
      const x = i * cell;
      const y = j * cell;
      const edges: [number, number][] = [];
      if (tl < level !== tr < level) edges.push([x + at(tl, tr) * cell, y]);
      if (tr < level !== br < level) edges.push([x + cell, y + at(tr, br) * cell]);
      if (bl < level !== br < level) edges.push([x + at(bl, br) * cell, y + cell]);
      if (tl < level !== bl < level) edges.push([x, y + at(tl, bl) * cell]);
      for (let k = 0; k + 1 < edges.length; k += 2) {
        const [a, b] = [edges[k], edges[k + 1]];
        d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      }
    }
  }
  return d;
}

const lines = levels.map((level, i) => ({ d: trace(level), index: (i + 1) % 5 === 0 }));

export function Contours() {
  return (
    <svg
      className="contours"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {lines.map((line, i) => (
        <path key={i} d={line.d} strokeWidth={line.index ? 1.4 : 0.8} />
      ))}
    </svg>
  );
}
