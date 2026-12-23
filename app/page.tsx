import Link from "next/link";
import Resume from "./Resume";
export default function Home() {
  return <main className="mx-auto max-w-6xl px-6 py-12">
    <Resume />
    <section className="grid min-h-[75dvh] items-center gap-14 md:grid-cols-2">
      <div><p className="text-3xl font-bold accent">Alap · আলাপ</p>
        <h1 className="mt-4 pb-2 text-5xl font-extrabold leading-tight md:text-7xl">Good talk starts here.</h1>
        <p className="muted mt-5 max-w-md text-lg">Private and group chats that update live, with photos, voice messages and files.</p>
        <div className="mt-9 flex flex-wrap gap-4"><Link className="btn" href="/auth?mode=signup">Create account</Link><Link className="glass px-5 py-2" href="/auth">Sign in</Link></div></div>
      <div aria-hidden className="tilt glass space-y-4 p-7 text-lg">
        <p className="float soft w-fit rounded-3xl rounded-bl-sm px-5 py-3">চা খাবে? ☕</p>
        <p className="float mine ml-auto w-fit rounded-3xl rounded-br-sm px-5 py-3 [animation-delay:1s]">Yes! Five minutes.</p>
        <p className="float soft w-fit rounded-3xl rounded-bl-sm px-5 py-3 [animation-delay:2s]">Usual place ❤️</p>
        <p className="float mine ml-auto flex w-fit items-center gap-3 rounded-3xl px-5 py-3">▶ <span className="tracking-tighter">▂▅▇▃▆▂▇▅▃▂</span> 0:07</p>
        <div className="float soft w-64 space-y-2 rounded-3xl p-4 text-base [animation-delay:1.5s]"><b>Where today?</b><p className="mark rounded-xl px-3 py-1">Tea stall · 3</p><p className="soft rounded-xl px-3 py-1">Rooftop · 1</p><p className="text-right">❤️ 😂</p></div></div>
    </section>
    <section className="mt-12 grid gap-6 md:grid-cols-3">{[["Live", "Messages, edits and read status appear as they happen."], ["Private", "Only the people in a chat can read it."], ["Expressive", "Send voice messages, polls, photos and reactions."]].map(([t, d]) =>
      <article key={t} className="glass lift p-7"><h2 className="text-xl font-semibold accent">{t}</h2><p className="muted mt-2">{d}</p></article>)}</section>
  </main>;
}
