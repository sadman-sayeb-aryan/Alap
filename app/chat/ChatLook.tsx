"use client";
import { useEffect, useState } from "react";

export type Look = { wall?: string; out?: string };
const walls: [string, string][] = [["Default", ""],
  ["Ocean", "linear-gradient(160deg,#0ea5e944,#1e3a8a55)"], ["Sunset", "linear-gradient(160deg,#f9731644,#be185d55)"],
  ["Forest", "linear-gradient(160deg,#22c55e33,#064e3b66)"], ["Night", "radial-gradient(circle,#ffffff33 1px,transparent 1.5px) 0 0/24px 24px"],
  ["Lavender", "linear-gradient(160deg,#a78bfa44,#312e8166)"], ["Love", "radial-gradient(at 20% 15%,#fb718555,transparent 55%),radial-gradient(at 85% 85%,#c026d344,transparent 55%)"],
  ["Aurora", "radial-gradient(at 10% 0,#2dd4bf55,transparent 50%),radial-gradient(at 90% 40%,#818cf855,transparent 50%),radial-gradient(at 30% 100%,#22c55e33,transparent 50%)"],
  ["Stripes", "repeating-linear-gradient(45deg,#ffffff0d 0 2px,transparent 2px 14px)"]];
const colours = ["", "#0f766e", "#2563eb", "#7c3aed", "#db2777", "#c2410c", "#b91c1c", "#15803d", "#475569", "#8a6d1d"];

// message text is white, so a very light colour is darkened until it can be read
function readable(hex: string) {
  const n = parseInt(hex.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255];
  const k = Math.min(1, 130 / (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] || 1));
  return "#" + rgb.map(v => Math.round(v * k).toString(16).padStart(2, "0")).join("");
}
const paint = (l: Look) => ({ ...(l.wall ? { background: `${l.wall}, #0c1127` } : {}), ...(l.out ? { "--out": l.out } : {}) }) as React.CSSProperties;

// shrink a photo so it fits in this browser's storage
async function shrink(file: File) {
  const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", .72);
}

export function useChatLook(me: string, chat: string) {
  const key = `alap-look:${me}:${chat}`;
  const [state, set] = useState<{ key: string; look: Look }>({ key: "", look: {} });
  useEffect(() => { let look: Look = {}; try { look = JSON.parse(localStorage.getItem(key) ?? "{}"); } catch {} set({ key, look }); }, [key]);
  const look = state.key === key ? state.look : {};
  function save(change: Look) {
    const next = { ...look, ...change };
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { return false; }
    set({ key, look: next }); return true;
  }
  return { look, style: paint(look), save };
}

export function LookPicker({ look, save }: { look: Look; save: (v: Look) => boolean }) {
  const [note, setNote] = useState("");
  const apply = (v: Look) => setNote(save(v) ? "" : "Couldn’t save. This browser’s storage is full or blocked.");
  const photo = look.wall?.includes("url(");
  async function pick(file?: File) {
    if (!file) return;
    try { apply({ wall: `linear-gradient(#0007,#0007),url(${await shrink(file)}) center/cover no-repeat` }); }
    catch { setNote("Couldn’t read that photo. Try a JPG or PNG."); }
  }
  return <>
    <h3 className="group-title">Chat theme (this chat only)</h3>
    <div aria-hidden className="look-preview" style={paint(look)}><p className="bubble soft">How does this look?</p><p className="bubble own">Looks lovely!</p></div>
    <b className="text-sm">Bubble colour</b>
    <div className="flex flex-wrap items-center gap-3">{colours.map(c => <button key={c} type="button" aria-label={c || "Default colour"} aria-pressed={(look.out ?? "") === c} onClick={() => apply({ out: c || undefined })} className="swatch" style={{ background: c || "var(--brand)" }} />)}
      <label className="chip cursor-pointer">Custom<input type="color" className="sr-only" value={look.out ?? "#0f766e"} onChange={e => apply({ out: readable(e.target.value) })} /></label></div>
    <b className="text-sm">Wallpaper</b>
    <div className="grid grid-cols-5 gap-2">{walls.map(([name, v]) => <button key={name} type="button" aria-pressed={(look.wall ?? "") === v} onClick={() => apply({ wall: v || undefined })} className="wall-tile"><i style={paint({ wall: v })} />{name}</button>)}
      <label className="wall-tile cursor-pointer" aria-current={photo ? "true" : undefined}><i style={photo ? paint({ wall: look.wall }) : undefined}>{photo ? "" : "＋"}</i>Photo<input type="file" accept="image/*" className="sr-only" onChange={e => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label></div>
    {note && <p role="alert" className="text-sm text-rose-300">{note}</p>}
  </>;
}
