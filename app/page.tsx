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

const Say = ({ me, i, children }: { me?: boolean; i: number; children: React.ReactNode }) =>
  <div className={`say w-fit max-w-[85%] rounded-3xl px-4 py-2 ${me ? "mine ml-auto rounded-br-sm" : "soft rounded-bl-sm"}`} style={{ animationDelay: i * .25 + "s" }}>{children}</div>;
const Join = () => <div className="flex flex-wrap gap-3"><Link className="btn" href="/auth?mode=signup">Create account</Link><Link className="chip px-5 py-2" href="/auth">Sign in</Link></div>;
const Wave = () => <span className="wave" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ animationDelay: (i % 6) * .12 + "s" }} />)}</span>;

function Demo({ n }: { n: number }) {
  if (n === 2) return <><Say i={0}><span className="flex items-center gap-3">▶ <Wave /> 0:07</span></Say><Say me i={2}>Calling you now 📞</Say></>;
  if (n === 3) return <><Say i={0}><b>Where today?</b></Say>{[["Tea stall", 75], ["Rooftop", 25]].map(([t, v], i) =>
    <div key={t} className="say soft relative overflow-hidden rounded-xl px-4 py-2" style={{ animationDelay: .25 + i * .2 + "s" }}><span className="fill" style={{ width: v + "%" }} /><span className="relative flex justify-between"><span>{t}</span><span>{v}%</span></span></div>)}<Say me i={4}>Done. See you ❤️</Say></>;
  if (n === 4) return <div className="say space-y-4 py-4 text-center"><p className="text-4xl font-extrabold accent">আলাপ</p><div className="flex justify-center"><Join /></div></div>;
  return <><Say i={0}>চা খাবে? ☕</Say><Say me i={1}>Yes! Five minutes.</Say>{n === 1 && <><Say i={2}>Usual place ❤️</Say><Say me i={3}>On my way <span className="opacity-70">✓✓</span></Say></>}</>;
}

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
    // the chat card tilts toward the mouse or finger
    const tilt = (e: PointerEvent) => {
      story.current?.style.setProperty("--ry", (e.clientX / innerWidth - .5) * 16 + "deg");
      story.current?.style.setProperty("--rx", (.5 - e.clientY / innerHeight) * 10 + "deg");
    };
    addEventListener("pointermove", tilt);
    move();
    addEventListener("scroll", move, { passive: true }); addEventListener("resize", move); addEventListener("pointerdown", ripple);
    return () => { cancelAnimationFrame(frame); removeEventListener("pointermove", tilt); removeEventListener("scroll", move); removeEventListener("resize", move); removeEventListener("pointerdown", ripple); };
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
      <div className="stage sticky top-0 z-10 flex h-[48dvh] items-center md:order-2 md:h-[100dvh]">
        <div key={at} className="glass phone relative mx-auto w-full max-w-sm space-y-3 p-5">
          <Demo n={at} />
        </div>
      </div>
      <div>{scenes.map(([name, title, body], i) =>
        <section key={name} className={`scene flex min-h-[52dvh] flex-col justify-center py-6 md:min-h-[100dvh] ${at === i ? "on" : ""}`}>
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
