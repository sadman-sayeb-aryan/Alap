"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";

export const covers: Record<string, [string, string]> = { jamdani: ["🪷", "Jamdani"], night: ["🌙", "Night"], love: ["💌", "Love letter"], gift: ["🎁", "Surprise"], secret: ["🤫", "Top secret"], vault: ["🔒", "Locked vault"] };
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
  if (shown) return <div className={`once-open once-${cover}`} onClick={e => e.stopPropagation()} onContextMenu={e => { e.preventDefault(); e.stopPropagation(); }} onTouchStart={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()} onTouchEnd={e => e.stopPropagation()}>
    {shown.url && <img src={shown.url} alt="Photo" draggable={false} onLoad={() => setReady(true)} />}
    {shown.body && <p>{shown.body}</p>}
    {ready && <i className="once-bar" style={{ animationDuration: SECONDS + "s" }} />}
  </div>;
  return <>
    <button type="button" disabled={own || gone} onClick={open} className={`once once-${cover} ${gone ? "used" : ""}`}>
      <span aria-hidden>{gone ? "✓" : icon}</span>{gone ? "Opened" : own ? "Sent" : "Tap to open"}
    </button>
    {err && <small role="alert" className="block">{err}</small>}
  </>;
}
