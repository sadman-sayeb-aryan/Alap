"use client";
import { useEffect, useState } from "react";
type Look = { glow: string; out: string; wall: string };
const base: Look = { glow: "#ff9452", out: "#97431f", wall: "jamdani" };
const presets: [string, string, string][] = [["Orange", "#ff9452", "#97431f"], ["Gold", "#e2b857", "#6e5520"], ["Crimson", "#ff7a6b", "#8f2f36"], ["Blue", "#5aa7ff", "#1d4a80"], ["Emerald", "#34d3a0", "#115e48"], ["Violet", "#b794ff", "#4c2f8f"], ["Rose", "#ff7eb6", "#8a2457"]];
const read = (): Look => { try { return { ...base, ...JSON.parse(localStorage.getItem("look") ?? "{}") }; } catch { return base; } };
// dark text on light accents, white on dark ones
const on = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140 ? "#14110a" : "#fff"; };
export function applyLook(l = read()) {
  const b = document.body; delete b.dataset.theme; b.dataset.wall = l.wall;
  for (const [k, v] of [["--glow", l.glow], ["--brand", l.glow], ["--on", on(l.glow)], ["--out", l.out]]) b.style.setProperty(k, v);
}
export function ThemePicker() {
  const [l, set] = useState(base);
  useEffect(() => set(read()), []);
  const save = (change: Partial<Look>) => { const next = { ...l, ...change }; set(next); applyLook(next); try { localStorage.setItem("look", JSON.stringify(next)); } catch {} };
  return <div className="card flex-col !items-stretch text-sm">
    <div className="flex flex-wrap justify-between gap-2">{presets.map(([name, glow, out]) => <button key={name} type="button" aria-label={name + " theme"} aria-pressed={l.glow === glow && l.out === out} onClick={() => save({ glow, out })} className="swatch" style={{ background: `linear-gradient(135deg,${glow} 50%,${out} 50%)` }} />)}</div>
    <label className="flex items-center justify-between">Accent colour<input type="color" className="picker" value={l.glow} onChange={e => save({ glow: e.target.value })} /></label>
    <label className="flex items-center justify-between">My message colour<input type="color" className="picker" value={l.out} onChange={e => save({ out: e.target.value })} /></label>
    <div className="flex items-center justify-between">Wallpaper<span className="flex gap-1">{["alpona", "jamdani", "dots", "plain"].map(w => <button key={w} type="button" className={`chip capitalize ${l.wall === w ? "mine" : ""}`} aria-pressed={l.wall === w} onClick={() => save({ wall: w })}>{({ alpona: "Bloom", jamdani: "Chatter" } as Record<string, string>)[w] ?? w}</button>)}</span></div>
    <button type="button" className="muted underline" onClick={() => save(base)}>Reset to default</button></div>;
}
