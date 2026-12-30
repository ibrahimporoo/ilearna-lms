import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 }; export const contentType = "image/png";
export const alt = "iLearna — Industrial Learning Association";
export default function Og() {
  return new ImageResponse((<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0b2440", color: "white", fontFamily: "sans-serif" }}>
    <div style={{ display: "flex", fontSize: 92, fontWeight: 800 }}>i<span style={{ color: "#14b8a6" }}>Learna</span></div>
    <div style={{ fontSize: 40, color: "#f59e0b", marginTop: 16 }}>Optimize Your Learning &amp; Lead Your Industry</div>
    <div style={{ fontSize: 30, marginTop: 24, color: "#cbd5e1" }}>HAZOP · Process Safety · Asset Integrity — Recorded, Live &amp; Tracks</div>
  </div>), size);
}
