"use client";
import { useEffect, useRef, useState } from "react";
type Ask = { title: string; fields?: string[]; required?: number; ok: string; done: (v: string[] | null) => void };
let show: (a: Ask) => void;
export const ask = (a: Omit<Ask, "done">) => new Promise<string[] | null>(done => show({ ...a, done }));

export function Dialog() {
  const [a, set] = useState<Ask>();
  useEffect(() => { show = set; }, []);
  if (!a) return null;
  const end = (v: string[] | null) => { set(undefined); a.done(v); };
  return <div className="fixed inset-0 z-[60] grid place-items-end bg-black/60 p-3 sm:place-items-center" onClick={() => end(null)}>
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

let x = 0, y = 0, hold: number | undefined, tap = 0, skip = false;
export function gestures(open: () => void, reply: () => void, heart: () => void) {
  const stop = () => clearTimeout(hold);
  return {
    onTouchStart: (e: React.TouchEvent) => { x = e.touches[0].clientX; y = e.touches[0].clientY; skip = false; hold = window.setTimeout(() => { skip = true; navigator.vibrate?.(15); open(); }, 450); },
    onTouchMove: (e: React.TouchEvent<HTMLElement>) => {
      const dx = e.touches[0].clientX - x, dy = Math.abs(e.touches[0].clientY - y);
      if (Math.abs(dx) > 10 || dy > 10) stop();
      e.currentTarget.style.translate = dx > 10 && dy < 30 ? `${Math.min(dx, 70)}px` : "";
    },
    onTouchEnd: (e: React.TouchEvent<HTMLElement>) => { stop(); if (parseInt(e.currentTarget.style.translate) > 55) { skip = true; reply(); } e.currentTarget.style.translate = ""; },
    onTouchCancel: (e: React.TouchEvent<HTMLElement>) => { stop(); e.currentTarget.style.translate = ""; },
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); open(); },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      if (skip) return void (skip = false);
      if (Date.now() - tap < 300) {
        heart(); const s = document.createElement("span"); s.textContent = "❤️"; s.className = "burst"; e.currentTarget.append(s); setTimeout(() => s.remove(), 700); tap = 0;
      } else tap = Date.now();
    },
  };
}
