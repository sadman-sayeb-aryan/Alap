"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Resume from "./Resume";

const scenes = [
  ["Hello", "Good talk starts here.", "Private and group chats that update live, with photos, voice messages and files."],
  ["Messages", "Say it, see it arrive.", "Messages, edits and read status appear as they happen."],
  ["Voice", "Sometimes text isn’t enough.", "Send a voice message, or call your friend."],
  ["Groups", "Bring the whole adda.", "Make a group, run a poll and settle where to meet."],
  ["Join", "Your people are waiting.", "Only the people in a chat can read it."],
];

const Join = () => <div className="flex flex-wrap gap-3"><Link className="btn" href="/auth?mode=signup">Create account</Link><Link className="chip px-5 py-2" href="/auth">Sign in</Link></div>;
export default function Home() {
  const [at, setAt] = useState(0);
  const story = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const move = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = story.current; if (!el) return;
        const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1)));
        el.style.setProperty("--p", String(p));
        setAt(Math.round(p * (scenes.length - 1)));
      });
    };
    // ripple where a mouse or finger touches the page
    const ripple = (e: PointerEvent) => {
      const d = document.createElement("i"); d.className = "ripple";
      d.style.left = e.clientX + "px"; d.style.top = e.clientY + "px";
      document.body.appendChild(d); setTimeout(() => d.remove(), 900);
    };
    move();
    addEventListener("scroll", move, { passive: true }); addEventListener("resize", move); addEventListener("pointerdown", ripple);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", move); removeEventListener("resize", move); removeEventListener("pointerdown", ripple); };
  }, []);
  const go = (i: number) => {
    const el = story.current; if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * i / (scenes.length - 1);
    scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return <main className="mx-auto max-w-6xl px-5">
    <Resume />
    <header className="nav"><Link href="/" className="text-xl font-extrabold">Alap <span className="accent">আলাপ</span></Link><Link href="/auth" className="chip px-4 py-2 text-sm">Sign in</Link></header>
    <span className="progress" style={{ transform: `scaleX(${at / (scenes.length - 1)})` }} aria-hidden />
    <div ref={story} className="story md:grid md:grid-cols-2 md:gap-12">
      <div>{scenes.map(([name, title, body], i) =>
        <section key={name} className={`scene flex min-h-[100dvh] flex-col justify-end pb-10 pt-6 md:justify-center ${at === i ? "on" : ""}`}>
          {i === 0 && <p className="mb-3 font-bold accent">নতুন আলাপ শুরু হোক</p>}
          {i === 0 ? <h1 className="title">{title}</h1> : <h2 className="title">{title}</h2>}
          <p className="muted mt-4 max-w-md text-lg">{body}</p>
          {(i === 0 || i === 4) && <div className="mt-7"><Join /></div>}
          {i === 0 && <button className="hint muted mt-6 w-fit text-sm" onClick={() => go(1)}>Scroll to explore ↓</button>}
        </section>)}</div>
    </div>
    <nav aria-label="Sections" className="fixed right-2 top-1/2 z-20 flex -translate-y-1/2 flex-col items-end gap-2">
      {scenes.map(([name], i) => <button key={name} aria-label={name} aria-current={at === i} onClick={() => go(i)} className="rail" />)}
    </nav>
  </main>;
}
