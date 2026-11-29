const land: [cx: number, cy: number, rx: number, ry: number][] = [
  [85, 68, 46, 30],
  [150, 28, 14, 10],
  [108, 104, 12, 12],
  [128, 150, 21, 40],
  [205, 60, 20, 14],
  [212, 126, 27, 40],
  [245, 94, 14, 12],
  [288, 62, 64, 30],
  [266, 106, 11, 14],
  [316, 116, 14, 9],
  [336, 165, 24, 15],
];

const step = 7;
const dots: { x: number; y: number; onLand: boolean }[] = [];
for (let y = step / 2; y < 220; y += step) {
  for (let x = step / 2; x < 400; x += step) {
    const onLand = land.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
    dots.push({ x, y, onLand });
  }
}

export function WorldDots() {
  return (
    <svg className="world-dots" viewBox="0 0 400 220" aria-hidden="true">
      {dots.map((d) => (
        <circle
          key={`${d.x},${d.y}`}
          cx={d.x}
          cy={d.y}
          r={d.onLand ? 1.4 : 0.8}
          fill="#fff"
          opacity={d.onLand ? 0.2 : 0.06}
        />
      ))}
    </svg>
  );
}
