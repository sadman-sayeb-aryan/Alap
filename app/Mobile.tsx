"use client";
import { useEffect, useState } from "react";

export default function Mobile() {
  const [prompt, setPrompt] = useState<any>(), [ios, setIos] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    // keep the screen above the on-screen keyboard. With no keyboard the CSS fills the whole screen,
    // because some phones report a visible height that is shorter than the screen
    const fit = () => {
      if (!vv || vv.scale > 1.01) return;
      const root = document.documentElement, keyboard = window.innerHeight - vv.height > 150;
      root.classList.toggle("typing", keyboard);
      if (keyboard) { root.style.setProperty("--app-h", vv.height + "px"); root.style.setProperty("--app-top", vv.offsetTop + "px"); }
      else { root.style.removeProperty("--app-h"); root.style.removeProperty("--app-top"); }
      if (document.querySelector("main.app")) scrollTo(0, 0);
    };
    fit(); vv?.addEventListener("resize", fit); vv?.addEventListener("scroll", fit);
    const installed = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    const later = localStorage.getItem("no-install");
    const ask = (e: Event) => { e.preventDefault(); if (!later) setPrompt(e); };
    addEventListener("beforeinstallprompt", ask);
    if (!installed && !later && /iPhone|iPad|iPod/.test(navigator.userAgent)) setIos(true);
    return () => { vv?.removeEventListener("resize", fit); vv?.removeEventListener("scroll", fit); removeEventListener("beforeinstallprompt", ask); };
  }, []);
  const close = () => { localStorage.setItem("no-install", "1"); setPrompt(undefined); setIos(false); };
  if (!prompt && !ios) return null;
  return <div className="sheet panel line fixed inset-x-3 top-[calc(env(safe-area-inset-top)+.75rem)] z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl border p-3 text-sm shadow-2xl">
    <img src="/Alap/icon-192.png" alt="" className="h-10 w-10 rounded-xl" />
    <p className="min-w-0 flex-1">{ios ? "Install Alap: tap Share, then “Add to Home Screen”." : "Install Alap on your phone."}</p>
    {prompt && <button className="btn" onClick={() => { prompt.prompt(); close(); }}>Install</button>}
    <button className="icon" aria-label="Not now" onClick={close}>✕</button></div>;
}
