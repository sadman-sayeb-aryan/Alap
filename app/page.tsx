import Link from "next/link";
export default function Home() {
  return <main className="mx-auto grid min-h-dvh max-w-5xl items-center gap-12 px-6 py-12 md:grid-cols-2">
    <div><p className="accent text-2xl font-semibold">Alap · আলাপ</p>
      <h1 className="mt-3 text-5xl font-extrabold leading-tight md:text-6xl">Good talk starts here.</h1>
      <p className="muted mt-5 max-w-md text-lg">Private and group chats that update live, with photos, voice messages and files.</p>
      <div className="mt-8 flex items-center gap-5"><Link className="btn" href="/auth?mode=signup">Create account</Link><Link className="accent underline" href="/auth">Sign in</Link></div></div>
    <div aria-hidden className="space-y-3 text-lg">
      <p className="glass w-fit rounded-bl-sm px-5 py-3">চা খাবে? ☕</p>
      <p className="mine ml-auto w-fit rounded-2xl rounded-br-sm px-5 py-3">Yes! Five minutes.</p>
      <p className="glass w-fit rounded-bl-sm px-5 py-3">Usual place.</p></div>
  </main>;
}
