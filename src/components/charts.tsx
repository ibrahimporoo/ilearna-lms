/** Hand-rolled SVG charts (no chart dependency). */
export function BarChart({ data, color = "#0d9488" }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (<div className="space-y-2">{data.map((d) => (
    <div key={d.label} className="flex items-center gap-3 text-sm">
      <span className="w-36 shrink-0 truncate font-medium text-slate-600">{d.label}</span>
      <svg className="h-4 flex-1" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label={`${d.label}: ${d.value}`}>
        <rect width="100" height="10" rx="2" fill="#f5f5f4" /><rect width={(d.value / max) * 100} height="10" rx="2" fill={color} />
      </svg><span className="w-12 text-end font-semibold">{d.value.toLocaleString()}</span>
    </div>))}</div>);
}
export function LineChart({ data }: { data: number[] }) {
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${36 - ((v - min) / Math.max(1, max - min)) * 30}`).join(" ");
  return (<svg viewBox="0 0 100 40" className="h-28 w-full" role="img" aria-label={`Sales trend ${data.join(", ")}`}>
    <polyline points={pts} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinejoin="round" />
    {data.map((v, i) => <circle key={i} cx={(i / (data.length - 1)) * 100} cy={36 - ((v - min) / Math.max(1, max - min)) * 30} r="1.8" fill="#f59e0b" />)}
  </svg>);
}
export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = Math.max(1, parts.reduce((s, p) => s + p.value, 0));
  const offsets = parts.map((_, i) => parts.slice(0, i).reduce((s, p) => s + p.value / total, 0));
  const R = 34, C = 2 * Math.PI * R;
  return (<div className="flex items-center gap-4">
    <svg viewBox="0 0 84 84" className="h-28 w-28 -rotate-90" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(", ")}>
      {parts.map((p, i) => <circle key={p.label} cx="42" cy="42" r={R} fill="none" stroke={p.color} strokeWidth="12" strokeDasharray={`${(p.value / total) * C} ${C}`} strokeDashoffset={-offsets[i] * C} />)}
    </svg>
    <ul className="text-sm space-y-1">{parts.map((p) => <li key={p.label}><span className="inline-block h-3 w-3 rounded-sm me-2" style={{ background: p.color }} />{p.label}: <b>{p.value}</b></li>)}</ul>
  </div>);
}
