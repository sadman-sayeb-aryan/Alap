"use client";
import { useEffect, useRef, useState } from "react";
import { db } from "../lib";
type Ask = { title: string; fields?: string[]; required?: number; ok: string; done: (v: string[] | null) => void };
let show: (a: Ask) => void;
export const ask = (a: Omit<Ask, "done">) => new Promise<string[] | null>(done => show({ ...a, done }));

export function Dialog() {
  const [a, set] = useState<Ask>();
  useEffect(() => { show = set; }, []);
  if (!a) return null;
  const end = (v: string[] | null) => { set(undefined); a.done(v); };
  return <div className="fixed inset-0 z-[60] grid place-items-start justify-items-center overflow-y-auto bg-black/60 p-3 pt-16 sm:place-items-center sm:pt-3" onClick={() => end(null)}>
    <form role="dialog" aria-label={a.title} className="sheet panel line max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl border p-6" onClick={e => e.stopPropagation()}
      onSubmit={e => { e.preventDefault(); end([...new FormData(e.currentTarget).values()].map(x => String(x).trim())); }}>
      <h2 className="text-xl font-bold">{a.title}</h2>
      {a.fields?.map((f, i) => <input key={f} name={f} className="field" placeholder={f} aria-label={f} autoFocus={!i} required={i < (a.required ?? 1)} />)}
      <div className="flex justify-end gap-2"><button type="button" className="chip" onClick={() => end(null)}>Cancel</button><button className="btn">{a.ok}</button></div>
    </form></div>;
}

export function Voice({ src, id }: { src: string; id: string }) {
  const el = useRef<HTMLAudioElement>(null), [on, setOn] = useState(false), [t, setT] = useState(0), [len, setLen] = useState(0);
  const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const known = () => { const d = el.current!.duration; if (isFinite(d)) setLen(d); };
  return <div className="flex items-center gap-3 py-1" onClick={e => e.stopPropagation()}>
    <audio ref={el} src={src} preload="metadata" onLoadedMetadata={known} onDurationChange={known}
      onPlay={() => setOn(true)} onPause={() => setOn(false)} onTimeUpdate={() => setT(el.current!.currentTime)} onEnded={() => setT(0)} />
    <button type="button" className="play" aria-label={on ? "Pause voice message" : "Play voice message"} onClick={() => on ? el.current!.pause() : el.current!.play()}>{on ? "❚❚" : "▶"}</button>
    <span aria-hidden className="flex h-8 items-center gap-[3px]">{Array.from({ length: 28 }, (_, i) =>
      <i key={i} className="w-[3px] rounded-full bg-current" style={{ height: 6 + (id.charCodeAt(i % id.length) * (i + 3)) % 22, opacity: len && i / 28 < t / len ? 1 : .4 }} />)}</span>
    <small className="tabular-nums">{time(on || t ? t : len)}</small>
  </div>;
}

// short-lived decorations: added to the page, then removed when their animation is over
function spark(cls: string, text: string, x: number, y: number, vars: Record<string, string> = {}) {
  const el = document.createElement("span");
  el.className = cls; el.textContent = text; el.setAttribute("aria-hidden", "true");
  el.style.left = x + "px"; el.style.top = y + "px";
  for (const k in vars) el.style.setProperty(k, vars[k]);
  el.addEventListener("animationend", () => el.remove());
  setTimeout(() => el.remove(), 3000);
  document.body.append(el);
}
export function burstHeart(x: number, y: number) {
  spark("fx fx-heart", "❤️", x, y);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, d = 55 + Math.random() * 45;
    spark("fx fx-bit", i % 3 ? "❤️" : "💖", x, y, { "--x": `${Math.cos(a) * d}px`, "--y": `${Math.sin(a) * d}px` });
  }
}
export function floatEmoji(id: string, emoji: string) {
  const r = document.querySelector(`#m${CSS.escape(id)} article`)?.getBoundingClientRect();
  if (!r || r.bottom < 0 || r.top > innerHeight) return;
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < 7; i++) spark("fx fx-float", emoji, x + (i ? (Math.random() - .5) * 90 : 0), y, {
    "--x": `${(Math.random() - .5) * 120}px`, "--rise": `${-(y * (i ? .4 + Math.random() * .5 : .95))}px`,
    "--size": i ? `${1.1 + Math.random()}rem` : "3rem", "--delay": `${i * 90}ms`,
  });
}

let x = 0, y = 0, hold: number | undefined, single: number | undefined, tap = 0, tapped: EventTarget | null = null, skip = false, axis = "";
export function gestures(open: () => void, heart: (x: number, y: number) => void, view: (el: HTMLElement) => void) {
  const stop = () => clearTimeout(hold);
  const reset = (el: HTMLElement) => { stop(); el.style.translate = ""; el.style.removeProperty("--pull"); };
  return {
    onTouchStart: (e: React.TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; axis = (e.target as Element).closest("video") ? "y" : ""; skip = false; hold = window.setTimeout(() => { skip = true; navigator.vibrate?.(15); open(); }, 450); },
    onTouchMove: (e: React.TouchEvent<HTMLElement>) => {
      const dx = e.touches[0].clientX - x, dy = Math.abs(e.touches[0].clientY - y);
      if (Math.abs(dx) > 10 || dy > 10) { stop(); axis ||= dx > dy ? "x" : "y"; }
      if (axis !== "x") return;
      const pull = Math.max(0, Math.min(dx, 72)), el = e.currentTarget;
      if (pull > 55 && parseFloat(el.style.translate || "0") <= 55) navigator.vibrate?.(10);
      el.style.translate = `${pull}px`; el.style.setProperty("--pull", String(Math.min(1, pull / 55)));
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => { const far = parseFloat(e.currentTarget.style.translate || "0") > 55; reset(e.currentTarget); if (far) { skip = true; open(); } },
    onTouchCancel: (e: React.TouchEvent<HTMLElement>) => reset(e.currentTarget),
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); stop(); open(); },
    // the click that ends a long press must not press whatever is inside the bubble
    onClickCapture: (e: React.MouseEvent) => { if (skip) { skip = false; e.preventDefault(); e.stopPropagation(); } },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      clearTimeout(single);
      if (tapped === e.currentTarget && Date.now() - tap < 300) { tap = 0; heart(e.clientX, e.clientY); return; }
      tap = Date.now(); tapped = e.currentTarget;
      // a photo or video waits a moment before opening, so that a double tap can still reach it
      const media = (e.target as Element).closest<HTMLElement>("[data-zoom]");
      if (media) single = window.setTimeout(() => view(media), 300);
    },
  };
}

export function Swipe({ children, actions }: { children: React.ReactNode; actions: [string, string, () => void][] }) {
  const [dx, setDx] = useState(0), s = useRef({ x: 0, y: 0, from: 0, moved: false }), W = 260;
  return <div className="relative shrink-0 overflow-hidden rounded-2xl" onContextMenu={e => { e.preventDefault(); setDx(dx ? 0 : -W); }}
    onTouchStart={e => { s.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, from: dx, moved: false }; }}
    onTouchMove={e => { const x = e.touches[0].clientX - s.current.x, y = e.touches[0].clientY - s.current.y;
      if (Math.abs(x) > 10 && Math.abs(x) > Math.abs(y)) s.current.moved = true;
      if (s.current.moved) setDx(Math.max(-W, Math.min(0, s.current.from + x))); }}
    onTouchEnd={() => { if (s.current.moved) setDx(d => d < -W / 3 ? -W : 0); }}
    onClickCapture={e => { if (s.current.moved) { s.current.moved = false; e.stopPropagation(); } }}>
    {dx < 0 && <div className="absolute inset-y-0 right-0 flex" style={{ width: W }}>{actions.map(([label, color, run]) =>
      <button key={label} className={`flex-1 text-xs font-semibold text-white ${color}`} onClick={() => { setDx(0); run(); }}>{label}</button>)}</div>}
    <div style={{ translate: `${dx}px`, touchAction: "pan-y", transition: "translate .2s" }}>{children}</div>
  </div>;
}

type F = { id: string; file_path: string; file_name: string; file_type: string | null; url?: string };
export function Shared({ chat, zoom, download }: { chat: string; zoom: (u: string) => void; download: (m: any) => void }) {
  const [files, set] = useState<F[]>();
  useEffect(() => {
    (async () => {
      const p = await db.from("chat_prefs").select("cleared_at").eq("conversation_id", chat).maybeSingle();
      let q = db.from("messages").select("id,file_path,file_name,file_type").eq("conversation_id", chat).not("file_path", "is", null).order("created_at", { ascending: false }).limit(200);
      if (p.data?.cleared_at) q = q.gt("created_at", p.data.cleared_at);
      const rows = ((await q).data ?? []) as F[];
      set(await Promise.all(rows.map(async f => f.file_type?.startsWith("image/") ? { ...f, url: (await db.storage.from("media").createSignedUrl(f.file_path, 3600)).data?.signedUrl } : f)));
    })();
  }, [chat]);
  if (!files) return <p className="muted">Loading shared files…</p>;
  const pics = files.filter(f => f.url), docs = files.filter(f => !f.url);
  return <div className="space-y-2"><b className="block">Photos</b>
    {pics.length ? <div className="grid grid-cols-3 gap-1 sm:grid-cols-5">{pics.map(f => <button key={f.id} onClick={() => zoom(f.url!)}><img src={f.url} alt={f.file_name} className="aspect-square w-full rounded-lg object-cover" /></button>)}</div> : <p className="muted">No photos yet.</p>}
    <b className="block">Documents and media</b>
    {docs.length ? docs.map(f => <button key={f.id} className="soft block w-full truncate rounded-xl px-3 py-2 text-left" onClick={() => download(f)}>⬇ {f.file_name}</button>) : <p className="muted">No documents yet.</p>}</div>;
}
