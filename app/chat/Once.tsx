"use client";
import { useEffect, useRef, useState } from "react";
import { db } from "../lib";

export const covers: Record<string, [string, string]> = { jamdani: ["🪷", "Jamdani"], night: ["🌙", "Night"], love: ["💌", "Love letter"], gift: ["🎁", "Surprise"], secret: ["🤫", "Top secret"], vault: ["🔒", "Locked vault"] };
const SECONDS = 4;
type Secret = { body?: string; path?: string; photo?: ImageBitmap };

export function Once({ id, cover, own, opened }: { id: string; cover?: string | null; own: boolean; opened: boolean }) {
  const [secret, setSecret] = useState<Secret>(), [busy, setBusy] = useState(false), [used, setUsed] = useState(false), [err, setErr] = useState("");
  const got = useRef<Secret | undefined>(undefined), loading = useRef(false), seen = useRef(false), alive = useRef(true);
  const [icon, name] = covers[cover ?? ""] ?? covers.jamdani;
  const photo = secret?.photo, text = !!secret && !secret.path;

  async function load() {
    if (loading.current || got.current?.photo || (got.current && !got.current.path)) return;
    loading.current = true; setBusy(true); setErr("");
    try {
      if (!got.current) {
        const { data, error } = await db.rpc("open_once", { m: id });
        if (error) return setErr(error.message);
        got.current = { body: data.body, path: data.path };
      }
      const s = got.current!;
      if (s.path) {
        const file = await db.storage.from("once").download(s.path);
        if (file.error) throw file.error;
        // kept as pixels, never as a picture with an address, so there is nothing to save or open
        got.current = { ...s, photo: await createImageBitmap(file.data) };
      }
      if (alive.current) setSecret(got.current);
    } catch { setErr("Couldn’t load. Tap to try again."); }
    finally { loading.current = false; setBusy(false); }
  }
  // on screen for the first time: delete the photo from storage, then mark the message as opened
  const consume = () => {
    if (seen.current) return;
    seen.current = true;
    const path = got.current?.path;
    // the file goes first, because permission to delete it ends once it is marked as opened
    (path ? db.storage.from("once").remove([path]) : Promise.resolve()).then(() => db.rpc("finish_once", { m: id })).then(() => {});
  };
  const done = () => { got.current?.photo?.close(); got.current = undefined; setSecret(undefined); setUsed(true); };

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!secret) return;
    let view: HTMLDivElement | undefined;
    if (photo) { // full screen, added to the page itself so that no chat panel can clip it
      view = document.createElement("div");
      const canvas = document.createElement("canvas"), bar = document.createElement("i");
      view.className = "once-view"; view.oncontextmenu = e => e.preventDefault();
      canvas.width = photo.width; canvas.height = photo.height;
      canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "View once photo");
      canvas.getContext("2d")!.drawImage(photo, 0, 0);
      bar.className = "once-bar"; bar.style.animationDuration = SECONDS + "s";
      view.append(bar, canvas);
      if (secret.body) { const p = document.createElement("p"); p.textContent = secret.body; view.append(p); }
      document.body.append(view);
    }
    consume();
    const t = window.setTimeout(done, SECONDS * 1000);
    // leaving the app closes it at once
    const hide = () => { if (document.hidden) done(); };
    document.addEventListener("visibilitychange", hide);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", hide); view?.remove(); };
  }, [secret]);

  const stop = (e: React.SyntheticEvent) => e.stopPropagation(), block = (e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); };
  if (text) return <div className={`once-open once-${cover}`} onClick={stop} onContextMenu={block} onTouchStart={stop} onTouchMove={stop} onTouchEnd={stop}>
    <p>{secret!.body}</p><i className="once-bar" style={{ animationDuration: SECONDS + "s" }} /></div>;
  const gone = !secret && !busy && (used || (opened && !got.current));
  return <div className="once-tap" onClick={stop} onContextMenu={block} onTouchStart={stop} onTouchMove={stop} onTouchEnd={stop}>
    <button type="button" disabled={own || gone || busy || !!secret} className={`once once-${cover} ${gone ? "used" : ""}`} onClick={load}>
      <span aria-hidden>{gone ? "✓" : icon}</span>{gone ? "Opened" : own ? "Sent" : busy ? "Loading…" : "Tap to view"}
    </button>
    {err && <small role="alert" className="block">{err}</small>}
  </div>;
}
