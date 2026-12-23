"use client";
import { useEffect, useRef } from "react";

export type Action = { label: string; icon: React.ReactNode; run: () => void; danger?: boolean; keep?: boolean };

// Messenger-style menu: the chosen message stays sharp, with reactions above it and actions below
export function Focus({ id, own, mine, tint, close, react, actions }: { id: string; own: boolean; mine?: string; tint?: string; close: () => void; react: (emoji: string) => void; actions: Action[] }) {
  const copy = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null), pressed = useRef(false);
  useEffect(() => {
    const el = document.querySelector(`#m${CSS.escape(id)} article`)?.cloneNode(true) as HTMLElement | undefined;
    if (!el) return;
    el.classList.remove("pop"); el.removeAttribute("style"); el.removeAttribute("tabindex");
    el.querySelectorAll("audio").forEach(a => a.remove());
    copy.current?.replaceChildren(el);
  }, [id]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); if (document.activeElement === document.body) before?.focus({ preventScroll: true }); };
  }, []);
  return <div ref={box} tabIndex={-1} role="dialog" aria-label="Message options" className={`focus ${own ? "right" : ""}`} style={(tint ? { "--out": tint } : {}) as React.CSSProperties}
    // close only on a new press, so the finger lifting after a long press leaves the menu open
    onPointerDown={() => { pressed.current = true; }} onClick={() => { if (pressed.current) close(); }} onContextMenu={e => e.preventDefault()}>
    <div className="focus-reacts panel line" onClick={e => e.stopPropagation()}>{["❤️", "😂", "👍", "😮", "😢", "😡"].map((x, i) =>
      <button key={x} type="button" aria-label={"React " + x} aria-pressed={mine === x} style={{ animationDelay: `${i * 35}ms` }} onClick={() => { close(); react(x); }}>{x}</button>)}</div>
    <div ref={copy} inert className="focus-copy" />
    <div className="focus-actions panel line" onClick={e => e.stopPropagation()}>{actions.map(a =>
      <button key={a.label} type="button" className={a.danger ? "text-rose-300" : ""} onClick={() => { if (!a.keep) close(); a.run(); }}>{a.label}<span aria-hidden>{a.icon}</span></button>)}</div>
  </div>;
}
