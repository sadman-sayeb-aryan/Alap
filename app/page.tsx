"use client";
import Link from "next/link";
import Resume from "./Resume";

const features = [
  ["Messages", "Edits and read status appear as they happen."],
  ["Voice", "Send a voice message, or call your friend."],
  ["Groups", "Make a group and run a poll."],
];

export default function Home() {
  return <main className="story">
    <Resume />
    <header className="alap-nav"><Link href="/" className="text-xl font-extrabold">Alap <span className="accent">আলাপ</span></Link><Link href="/auth" className="chip px-4 py-2 text-sm">Sign in</Link></header>
    <section className="alap-hero flex min-h-[100dvh] flex-col items-center justify-center px-5 text-center">
      <p className="rise accent mb-4 font-bold">নতুন আলাপ শুরু হোক</p>
      <h1 className="title rise max-w-3xl">Good talk starts here.</h1>
      <p className="muted rise mt-5 max-w-md text-lg">Private and group chats that update live, with photos, voice messages and files.</p>
      <div className="rise mt-8 flex flex-wrap justify-center gap-3"><Link className="btn !px-7 !py-3" href="/auth?mode=signup">Create account</Link><Link className="chip px-7 py-3" href="/auth">Sign in</Link></div>
    </section>
    <section className="mx-auto grid max-w-4xl gap-4 px-5 pb-24 md:grid-cols-3">{features.map(([t, d]) =>
      <div key={t} className="glass lift p-5"><h2 className="text-lg font-bold accent">{t}</h2><p className="muted mt-1">{d}</p></div>)}
      <p className="muted text-center text-sm md:col-span-3"><Link href="/privacy" className="underline">Privacy policy</Link></p>
    </section>
  </main>;
}
