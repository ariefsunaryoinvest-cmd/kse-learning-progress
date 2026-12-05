// Grafik garis sederhana (SVG, tanpa pustaka). Sumbu Y = rata-rata skor 1–5 per penilaian yang sudah disetujui.
export function ProgressChart({ points }: { points: { label: string; value: number }[] }) {
  const W = 420, H = 170, L = 28, R = 12, T = 12, B = 30;
  const x = (i: number) => (points.length <= 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (points.length - 1));
  const y = (v: number) => T + ((5 - v) * (H - T - B)) / 4;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
      aria-label={`Grafik perkembangan: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#E6E0EA" strokeWidth="1" />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#77727B">{v}</text>
        </g>
      ))}
      {points.length > 1 && <path d={path} fill="none" stroke="#0080B0" strokeWidth="2.5" strokeLinejoin="round" />}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r="5" fill="#0080B0" stroke="#fff" strokeWidth="2" />
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10" fill="#77727B">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}
