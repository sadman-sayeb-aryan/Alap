"use client";
import { useEffect, useState } from "react";
type Look = { glow: string; out: string; wall: string };
const base: Look = { glow: "#93a5ff", out: "#3a46a0", wall: "dots" };
const presets: [string, string, string][] = [["Indigo", "#93a5ff", "#3a46a0"], ["Gold", "#e2b857", "#6e5520"], ["Crimson", "#ff7a6b", "#8f2f36"], ["Blue", "#5aa7ff", "#1d4a80"], ["Violet", "#b794ff", "#4c2f8f"], ["Rose", "#ff7eb6", "#8a2457"]];
const read = (): Look => { try { const l = { ...base, ...JSON.parse(localStorage.getItem("look") ?? "{}") }; return ["#34d399", "#2fbf9b"].includes(l.glow) ? { ...l, glow: base.glow, out: base.out } : l; } catch { return base; } };
// dark text on light accents, white on dark ones
const on = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 140 ? "#14110a" : "#fff"; };
export function applyLook(l = read()) {
  const b = document.body; delete b.dataset.theme; b.dataset.wall = l.wall;
  for (const [k, v] of [["--glow", l.glow], ["--brand", l.glow], ["--on", on(l.glow)], ["--out", l.out]]) b.style.setProperty(k, v);
}
function applyMode(m: string) {
  document.documentElement.dataset.mode = m === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : m;
}
export function ThemePicker() {
  const [mode, setMode] = useState("system");
  useEffect(() => { try { setMode(localStorage.getItem("mode") ?? "system"); } catch {} }, []);
  const pick = (m: string) => { setMode(m); applyMode(m); try { localStorage.setItem("mode", m); } catch {} };
  const [l, set] = useState(base);
  useEffect(() => set(read()), []);
  const save = (change: Partial<Look>) => { const next = { ...l, ...change }; set(next); applyLook(next); try { localStorage.setItem("look", JSON.stringify(next)); } catch {} };
  return <div className="card flex-col !items-stretch text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">Appearance<span className="flex gap-1">{["system", "light", "dark"].map(m => <button key={m} type="button" className={`chip capitalize ${mode === m ? "mine" : ""}`} aria-pressed={mode === m} onClick={() => pick(m)}>{m}</button>)}</span></div>
    <div className="flex flex-wrap justify-between gap-2">{presets.map(([name, glow, out]) => <button key={name} type="button" aria-label={name + " theme"} aria-pressed={l.glow === glow && l.out === out} onClick={() => save({ glow, out })} className="swatch" style={{ background: `linear-gradient(135deg,${glow} 50%,${out} 50%)` }} />)}</div>
    <label className="flex items-center justify-between">Accent colour<input type="color" className="picker" value={l.glow} onChange={e => save({ glow: e.target.value })} /></label>
    <label className="flex items-center justify-between">My message colour<input type="color" className="picker" value={l.out} onChange={e => save({ out: e.target.value })} /></label>
    <div className="flex flex-wrap items-center justify-between gap-2">Wallpaper<span className="flex flex-wrap gap-1">{["alpona", "jamdani", "dots", "plain"].map(w => <button key={w} type="button" className={`chip capitalize ${l.wall === w ? "mine" : ""}`} aria-pressed={l.wall === w} onClick={() => save({ wall: w })}>{({ alpona: "Bloom", jamdani: "Chatter" } as Record<string, string>)[w] ?? w}</button>)}</span></div>
    <button type="button" className="muted underline" onClick={() => save(base)}>Reset to default</button></div>;
}
