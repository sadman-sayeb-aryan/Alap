"use client";
import { useEffect, useRef, useState } from "react";

// a video in the chat: just its first frame and a play button. Tapping opens it full screen
export function VideoTile({ url, name }: { url: string; name: string }) {
  return <button type="button" className="video-tile" data-zoom={url} data-kind="video" data-name={name} aria-label="Play video" onKeyDown={e => e.stopPropagation()}>
    <video src={url + "#t=0.1"} muted playsInline preload="metadata" tabIndex={-1} /><span aria-hidden>▶</span></button>;
}

export type Viewed = { url: string; name: string; kind: string };
export function MediaView({ url, name, kind, close }: Viewed & { close: () => void }) {
  const [file, setFile] = useState<File>(), [err, setErr] = useState(""), shut = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let alive = true;
    // fetched while you watch, so that the save sheet on phones can open the moment you tap
    fetch(url).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => alive && setFile(new File([b], name, { type: b.type })), () => alive && setErr("Couldn’t prepare the download. Close and try again."));
    shut.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key);
    return () => { alive = false; removeEventListener("keydown", key); };
  }, [url]);
  function save() {
    if (!file) return;
    // phones: the share sheet has "Save Video"; computers: a normal download
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) return void navigator.share({ files: [file] }).catch(() => {});
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  return <div role="dialog" aria-label={kind === "video" ? "Video" : "Photo"} className="media-view">
    <div className="media-bar">
      <button ref={shut} type="button" className="chip" onClick={close}>✕ Close</button>
      <button type="button" className="btn" disabled={!file} onClick={save}>{file ? "⬇ Download" : "Preparing…"}</button></div>
    {kind === "video" ? <video src={url} controls autoPlay playsInline /> : <img src={url} alt={name} />}
    {err && <p role="alert">{err}</p>}
  </div>;
}
