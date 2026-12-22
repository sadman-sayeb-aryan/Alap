import Link from "next/link";
export default function Home() {
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <section className="grid min-h-[75dvh] items-center gap-14 md:grid-cols-2">
      <div><p className="text-3xl font-bold text-amber-300">Alap · আলাপ</p>
        <h1 className="mt-4 bg-gradient-to-r from-amber-200 via-pink-400 to-teal-300 bg-clip-text pb-2 text-5xl font-extrabold leading-tight text-transparent md:text-7xl">Good talk starts here.</h1>
        <p className="muted mt-5 max-w-md text-lg">Private and group chats that update live, with photos, voice messages and files.</p>
        <div className="mt-9 flex flex-wrap gap-4"><Link className="btn" href="/auth?mode=signup">Create account</Link><Link className="glass px-5 py-2" href="/auth">Sign in</Link></div></div>
      <div aria-hidden className="tilt glass space-y-4 p-7 text-lg">
        <p className="float soft w-fit rounded-3xl rounded-bl-sm px-5 py-3">চা খাবে? ☕</p>
        <p className="float mine ml-auto w-fit rounded-3xl rounded-br-sm px-5 py-3 [animation-delay:1s]">Yes! Five minutes.</p>
        <p className="float soft w-fit rounded-3xl rounded-bl-sm px-5 py-3 [animation-delay:2s]">Usual place ❤️</p></div>
    </section>
    <section className="mt-12 grid gap-6 md:grid-cols-3">{[["Live", "Messages, edits and read status appear as they happen."], ["Private", "Only the people in a chat can read it."], ["Expressive", "Send voice messages, polls, photos and reactions."]].map(([t, d]) =>
      <article key={t} className="glass lift p-7"><h2 className="text-xl font-semibold text-teal-300">{t}</h2><p className="muted mt-2">{d}</p></article>)}</section>
  </main>;
}
