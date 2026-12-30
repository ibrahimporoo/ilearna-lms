const P: Record<string, string> = {
  play: "M8 5v14l11-7z", live: "M12 8a4 4 0 100 8 4 4 0 000-8zm-7.5-2.5a9 9 0 000 13M19.5 5.5a9 9 0 010 13",
  track: "M4 19V5m0 14h16M8 15l3-4 3 2 4-6", users: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8",
  star: "M12 2l3 6.6 7 .8-5.2 4.8L18.3 21 12 17.5 5.7 21l1.5-6.8L2 9.4l7-.8z",
  cart: "M3 3h2l2.4 12.4A2 2 0 009.4 17H18a2 2 0 001.95-1.57L21.6 7H6M9 21a1 1 0 100-2 1 1 0 000 2zm9 0a1 1 0 100-2 1 1 0 000 2z",
  heart: "M12 21C7 16.5 3 13.3 3 9.3A4.8 4.8 0 0112 6a4.8 4.8 0 019 3.3c0 4-4 7.2-9 11.7z",
  book: "M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5zM4 19.5A2.5 2.5 0 006.5 22H20v-5",
  chat: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
  chart: "M3 3v18h18M8 17V9m5 8V5m5 12v-6", shield: "M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z",
  factory: "M2 20h20M4 20V9l5 3V9l5 3V4h6v16", clock: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2",
  check: "M20 6L9 17l-5-5", bell: "M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M10.3 21a2 2 0 003.4 0",
  calendar: "M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM16 2v4M8 2v4M3 10h18",
  award: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14L7 22l5-3 5 3-1.5-8",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3",
  menu: "M4 6h16M4 12h16M4 18h16",
  x: "M18 6L6 18M6 6l12 12",
  arrow: "M5 12h14M13 6l6 6-6 6",
  chevron: "M6 9l6 6 6-6",
  filter: "M22 3H2l8 9.5V19l4 2v-8.5z",
  layers: "M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5",
  target: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z",
  spark: "M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1",
  globe: "M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z",
};
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name] ?? P.book} /></svg>);
}
export function Logo() {
  return (<span className="inline-flex items-center gap-2">
    <svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#0b2440"/><path d="M10 34V18l9 6v-6l9 6V12h10v22z" fill="#14b8a6"/><circle cx="38" cy="12" r="4" fill="#f59e0b"/></svg>
    <span className="text-[1.35rem] font-extrabold tracking-tight text-slate-950">i<span className="text-teal-700">Learna</span></span>
  </span>);
}
