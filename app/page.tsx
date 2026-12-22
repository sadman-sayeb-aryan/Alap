import Link from "next/link";
export default function Home() {
  return <main className="mx-auto max-w-5xl px-6 py-24 text-center">
    <p className="mb-4 text-4xl font-bold text-amber-300">Alap · আলাপ</p>
    <h1 className="bg-gradient-to-r from-amber-300 via-pink-500 to-teal-300 bg-clip-text pb-2 text-5xl font-extrabold leading-tight text-transparent md:text-7xl">Communication, Reimagined.</h1>
    <p className="mx-auto mt-6 max-w-xl text-lg text-indigo-200">Private and group conversations, live, with your files right beside them.</p>
    <div className="mt-10 flex justify-center gap-4"><Link className="btn" href="/auth?mode=signup">Get Started</Link><Link className="glass px-5 py-2" href="/auth">Sign In</Link></div>
    <section className="mt-28 grid gap-6 md:grid-cols-3">{[["Instant","Messages, edits and read status update live."],["Private","Database rules limit each chat to its members."],["Rich","Share images, video, audio and documents."]].map(([t,d]) =>
      <article key={t} className="glass p-8 transition duration-300 hover:[transform:perspective(700px)_rotateX(8deg)_translateY(-6px)]"><h2 className="text-xl font-semibold text-cyan-300">{t}</h2><p className="mt-2 text-indigo-200">{d}</p></article>)}</section>
    <footer className="mt-24 text-sm text-indigo-300">Alap</footer>
  </main>;
}
