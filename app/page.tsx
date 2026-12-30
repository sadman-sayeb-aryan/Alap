"use client";
import Link from "next/link";
import Resume from "./Resume";

const features = [
  ["Messages", "Private chats that update live, with replies, reactions, edits and read status."],
  ["Voice", "Send a voice message, or call your friend."],
  ["Photos and files", "Share photos, videos and documents, or send a file directly between devices."],
  ["Groups", "Bring people together and settle things with a poll."],
  ["View once and disappearing", "Choose messages that don’t stay in the chat."],
];
const faq = [
  ["How do I find my friends?", "Search for their username or phone number, then send a friend request."],
  ["Are messages end-to-end encrypted?", "No. They travel over an encrypted connection, but whoever runs Alap can technically access stored messages and files. The privacy policy explains the details."],
  ["Can someone keep a view-once photo?", "Yes, they can still take a screenshot or a copy."],
  ["Are there ads or trackers?", "No. Alap has no advertising or analytics trackers, and your data isn’t sold."],
];

// the phone follows the pointer; touch screens keep the resting angle
function tilt(e: React.PointerEvent<HTMLDivElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect(), s = e.currentTarget.style;
  s.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 30 + "deg");
  s.setProperty("--rx", (.5 - (e.clientY - r.top) / r.height) * 20 + "deg");
}

export default function Home() {
  return <main className="lp">
    <Resume />
    <header className="lp-nav"><b><img src="/Alap/icon-192.png" alt="" className="logo" />Alap <span className="accent">আলাপ</span></b><a className="hide" href="#features">Features</a><a className="hide" href="#why">Why Alap</a><a className="hide" href="#faq">FAQ</a><Link href="/auth" className="btn">Sign in</Link></header>
    <section className="lp-hero">
      <div><h1>Good talk starts here.</h1>
        <p className="accent mt-4 text-xl font-bold" lang="bn">নতুন আলাপ শুরু হোক</p>
        <p className="muted mt-4 max-w-md text-lg">Private and group chats that update live, with voice, photos and files.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link className="btn !px-7 !py-3" href="/auth?mode=signup">Create account</Link><a className="chip px-7 py-3" href="#features">See what it does</a></div></div>
      <div className="stage" aria-hidden="true"><div className="phone" onPointerMove={tilt}>
        <p className="say" lang="bn">আজ বিকেলে চা?</p>
        <p className="say me">Yes! Usual place at 5?</p>
        <p className="say">Perfect. See you ☕</p>
      </div></div>
    </section>
    <section id="features"><h2>Everything in one conversation</h2><div className="lp-list">{features.map(([t, d]) => <div key={t}><h3>{t}</h3><p className="muted">{d}</p></div>)}</div></section>
    <section id="why"><h2>Why Alap</h2><p className="muted max-w-2xl text-lg">It’s built around your friends and your chats. No ads, no analytics trackers, and you can change the colours and wallpaper to suit you.</p></section>
    <section id="faq"><h2>Questions</h2>{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <footer><span>Alap <span lang="bn">আলাপ</span></span><Link href="/privacy">Privacy policy</Link><Link href="/auth">Sign in</Link></footer>
  </main>;
}
