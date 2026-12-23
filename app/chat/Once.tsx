"use client";
import { useEffect, useState } from "react";
// @ts-ignore: no type package installed for react-dom
import { createPortal } from "react-dom";
import { db } from "../lib";

export const covers: Record<string, [string, string]> = { jamdani: ["🪷", "Jamdani"], night: ["🌙", "Night"], love: ["💌", "Love letter"], gift: ["🎁", "Surprise"] };
const SECONDS = 4;

export function Once({ id, cover, own, opened }: { id: string; cover?: string | null; own: boolean; opened: boolean }) {
  const [shown, setShown] = useState<{ body?: string; url?: string }>(), [ready, setReady] = useState(false), [used, setUsed] = useState(false), [err, setErr] = useState("");
  const [icon, name] = covers[cover ?? ""] ?? covers.jamdani;
  const gone = opened || used;
  async function open(e: React.MouseEvent) {
    e.stopPropagation(); setUsed(true); setReady(false); setErr("");
    const { data, error } = await db.rpc("open_once", { m: id });
    if (error) return setErr(error.message);
    if (!data.path) { setShown({ body: data.body }); return setReady(true); }
    const file = await db.storage.from("once").download(data.path);
    if (file.error) return setErr("The photo could not be loaded");
    setShown({ body: data.body, url: URL.createObjectURL(file.data) });
  }
  const close = () => { if (shown?.url) URL.revokeObjectURL(shown.url); setShown(undefined); };
  useEffect(() => {
    if (!shown) return;
    const hide = () => document.hidden && close();
    document.addEventListener("visibilitychange", hide);
    const t = ready ? window.setTimeout(close, SECONDS * 1000) : 0;
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", hide); };
  }, [shown, ready]);
  return <>
    <button type="button" disabled={own || gone} onClick={open} className={`once once-${cover} ${gone ? "used" : ""}`}>
      <span aria-hidden className="text-3xl">{gone ? "✓" : icon}</span>
      <b>{gone ? "Opened" : own ? `${name} · sent` : "Tap to open"}</b>
      <small>{gone ? "View once" : "View once · 4 seconds"}</small>
    </button>
    {err && <small role="alert" className="block">{err}</small>}
    {shown && createPortal(<div role="dialog" aria-label="View once message" className={`once-view once-${cover}`} onClick={e => e.stopPropagation()} onContextMenu={e => e.preventDefault()}>
      <div className="once-card">
        {shown.url && <img src={shown.url} alt="View once photo" draggable={false} onLoad={() => setReady(true)} />}
        {shown.body && <p>{shown.body}</p>}
        {ready && <i className="once-bar" style={{ animationDuration: SECONDS + "s" }} />}
      </div>
    </div>, document.body)}
  </>;
}
