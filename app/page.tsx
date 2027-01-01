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

// cards light up where the pointer is
function glow(e: React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", e.clientX - r.left + "px");
  e.currentTarget.style.setProperty("--y", e.clientY - r.top + "px");
}

export default function Home() {
  return <main className="nx">
    <Resume />
    <header className="nx-nav"><b><img src="/Alap/icon-192.png" alt="" />Alap <span className="accent">আলাপ</span></b><a href="#features">Features</a><a href="#faq">FAQ</a><Link href="/auth" className="btn">Sign in</Link></header>
    <section className="nx-hero">
      <p className="nx-tag" lang="bn">নতুন আলাপ শুরু হোক</p>
      <h1>Good talk <em>starts here.</em></h1>
      <p className="muted">Private and group chats that update live, with voice, photos and files.</p>
      <div className="nx-cta"><Link className="btn" href="/auth?mode=signup">Create account</Link><a className="chip" href="#features">See what it does</a></div>
      <div className="nx-chat" aria-hidden="true">
        <p lang="bn">আজ বিকেলে চা?</p><p className="me">Yes! Usual place at 5?</p><p>Perfect. See you ☕</p><p className="me">On my way 🚲</p>
      </div>
    </section>
    <section id="features"><h2>Everything in one conversation</h2><div className="nx-grid">{features.map(([t, d]) => <article key={t} onPointerMove={glow}><h3>{t}</h3><p className="muted">{d}</p></article>)}
      <article onPointerMove={glow}><h3>Your look</h3><p className="muted">Change colours and wallpaper to suit you. No ads, no analytics trackers.</p></article></div></section>
    <section id="faq"><h2>Questions</h2>{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p className="muted">{a}</p></details>)}</section>
    <footer><span>Alap <span lang="bn">আলাপ</span></span><Link href="/privacy">Privacy policy</Link><Link href="/auth">Sign in</Link></footer>
  </main>;
}
