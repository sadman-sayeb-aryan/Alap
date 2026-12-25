"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { db } from "../lib";
import { keepPhoto } from "../photo";
const Flower = dynamic(() => import("../Flower"), { ssr: false });
type Mode = "signin" | "signup" | "forgot" | "reset";
const text: Record<Mode, [string, string, string]> = {
  signin: ["Welcome back", "Sign in to see your chats.", "Sign in"],
  signup: ["Create your account", "Pick a username your friends can find.", "Create account"],
  forgot: ["Reset your password", "We’ll email you a reset link.", "Send reset link"],
  reset: ["Choose a new password", "Use at least 8 characters.", "Save new password"],
};

export default function Auth() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin"), [busy, setBusy] = useState(false), [show, setShow] = useState(false), [caps, setCaps] = useState(false);
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [name, setName] = useState(""), [phone, setPhone] = useState("");
  const [free, setFree] = useState<boolean>(), [note, setNote] = useState<{ ok: boolean; t: string }>(), [resend, setResend] = useState(false);
  const [photo, setPhoto] = useState<File>(), [preview, setPreview] = useState("");
  useEffect(() => {
    if (!photo) return setPreview("");
    const u = URL.createObjectURL(photo); setPreview(u); return () => URL.revokeObjectURL(u);
  }, [photo]);

  useEffect(() => {
    const m = new URLSearchParams(location.search).get("mode") as Mode | null;
    if (m && m in text) setMode(m);
    if (m !== "reset") db.auth.getSession().then(({ data }) => { if (data.session) router.replace("/chat"); });
    router.prefetch("/chat");
  }, []);
  const valid = /^[a-z0-9_]{3,20}$/.test(name);
  useEffect(() => {
    setFree(undefined); if (mode !== "signup" || !valid) return;
    let live = true;
    const t = setTimeout(async () => { const { data } = await db.rpc("username_free", { name }); if (live && typeof data === "boolean") setFree(data); }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [name, mode, valid]);

  const go = (m: Mode) => { setMode(m); setNote(undefined); setPassword(""); setResend(false); };
  const score = [password.length >= 8, password.length >= 12, /[a-z]/.test(password) && /[A-Z]/.test(password), /[\d\W_]/.test(password)].filter(Boolean).length;
  const fresh = mode === "signup" || mode === "reset";
  const back = () => location.origin + "/Alap/auth/";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "signup" && free === false) return setNote({ ok: false, t: "That username is taken. Try another one." });
    setBusy(true); setNote(undefined); setResend(false);
    try {
      if (mode === "signup" && photo) await keepPhoto(photo, email).catch(() => {});
      const r = mode === "signup" ? await db.auth.signUp({ email, password, options: { data: { username: name, phone: phone.trim() }, emailRedirectTo: back() } })
        : mode === "forgot" ? await db.auth.resetPasswordForEmail(email, { redirectTo: back() + "?mode=reset" })
        : mode === "reset" ? await db.auth.updateUser({ password })
        : await db.auth.signInWithPassword({ email, password });
      if (r.error) {
        const m = r.error.message;
        if (/not confirmed/i.test(m)) setResend(true);
        setNote({ ok: false, t: /invalid login/i.test(m) ? "Wrong email or password." : m });
      } else if (mode === "forgot") setNote({ ok: true, t: "If that email has an account, a reset link is on its way." });
      else if ((await db.auth.getSession()).data.session) return router.replace("/chat");
      else { setResend(true); setNote({ ok: true, t: `Check ${email} for a confirmation link.` }); }
    } catch { setNote({ ok: false, t: "Couldn’t connect. Check your internet and try again." }); }
    setBusy(false);
  }
  async function passkey() {
    setBusy(true); setNote(undefined); setResend(false);
    const { error } = await db.auth.signInWithPasskey();
    if (!error) return router.replace("/chat");
    setNote({ ok: false, t: /abort|not ?allowed|cancel/i.test(error.name + error.message) ? "Passkey sign-in was cancelled." : "Couldn’t sign in with a passkey. Use your password, then add a passkey in Profile." });
    setBusy(false);
  }
  async function again() {
    const { error } = await db.auth.resend({ type: "signup", email, options: { emailRedirectTo: back() } });
    setNote(error ? { ok: false, t: error.message } : { ok: true, t: "Confirmation email sent again." });
  }

  // the card leans toward the mouse, and lies flat while you type
  const lean = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    e.currentTarget.style.setProperty("--ry", (e.clientX / innerWidth - .5) * 7 + "deg");
    e.currentTarget.style.setProperty("--rx", (.5 - e.clientY / innerHeight) * 5 + "deg");
  };

  return <main onPointerMove={lean} className="auth grid min-h-dvh place-items-center p-4">
    <div data-mode={mode} className="glass grid w-full max-w-4xl overflow-hidden md:grid-cols-2">
      <aside aria-hidden className="garden relative flex h-52 flex-col justify-between overflow-hidden p-6 md:h-auto md:p-10">
        <div className="absolute inset-0"><Flower bloom={mode === "signup" ? 1 : mode === "signin" ? .75 : .2} /></div>
        <p className="relative text-2xl font-extrabold md:text-3xl">Alap · আলাপ</p>
        <p className="relative">{mode === "signup" ? "নতুন বন্ধু, নতুন আলাপ" : mode === "signin" ? "আবার দেখা হলো" : "চিন্তা নেই, ফিরে আসুন"}</p>
      </aside>
      <section className="p-7 md:p-10">
        <Link href="/" className="muted text-sm underline">Back to home</Link>
        {(mode === "signin" || mode === "signup") && <div className="soft mt-5 flex gap-1 rounded-full p-1">{(["signin", "signup"] as const).map(m =>
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`flex-1 rounded-full py-2 font-semibold transition ${mode === m ? "mine" : ""}`}>{text[m][2]}</button>)}</div>}
        <h1 className="mt-6 text-3xl font-extrabold">{text[mode][0]}</h1>
        <p className="muted mt-1">{text[mode][1]}</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && <label className="flex cursor-pointer items-center gap-3 text-sm">
            <span className="avatar !h-16 !w-16 overflow-hidden text-2xl">{preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : "+"}</span>
            <span className="accent font-semibold">{photo ? "Change photo" : "Add a profile photo (optional)"}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f && f.size > 15728640) return setNote({ ok: false, t: "Choose a photo under 15 MB." }); setPhoto(f); }} /></label>}
          {mode === "signup" && <label className="block text-sm">Username
            <input className="field mt-1 text-base" value={name} onChange={e => setName(e.target.value.toLowerCase().replace(/\s/g, ""))} autoComplete="username" autoCapitalize="none" pattern="[a-z0-9_]{3,20}" required />
            <span role="status" className={`mt-1 block ${free === false ? "text-rose-300" : free ? "text-teal-300" : "muted"}`}>{!valid ? "3 to 20 letters, numbers or underscores" : free === false ? "Taken, try another" : free ? "Available ✓" : "Checking…"}</span></label>}
          {mode === "signup" && <label className="block text-sm">Phone number (optional)
            <input className="field mt-1 text-base" type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" pattern="[+0-9][0-9 \(\)\-]{9,19}" placeholder="01XXXXXXXXX" />
            <span className="muted mt-1 block">Friends who type this number can find you.</span></label>}
          {mode !== "reset" && <label className="block text-sm">Email
            <input className="field mt-1 text-base" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>}
          {mode !== "forgot" && <div className="text-sm"><label htmlFor="pw">Password</label>
            <div className="relative mt-1"><input id="pw" className="field pr-16 text-base" type={show ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} onKeyUp={e => setCaps(e.getModifierState("CapsLock"))} autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 8 : undefined} required />
              <button type="button" onClick={() => setShow(!show)} className="accent absolute inset-y-0 right-4 font-semibold">{show ? "Hide" : "Show"}</button></div>
            {caps && <p className="mt-1 text-amber-300">Caps Lock is on</p>}
            {fresh && password && <><div className="mt-2 flex gap-1">{[1, 2, 3, 4].map(i => <i key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? ["bg-rose-400", "bg-amber-300", "bg-lime-300", "bg-teal-300"][score - 1] : "soft"}`} />)}</div>
              <p className="muted mt-1">{password.length < 8 ? `${8 - password.length} more characters needed` : ["", "Fair", "Good", "Strong", "Very strong"][score]}</p></>}</div>}
          {mode === "signin" && <button type="button" onClick={() => go("forgot")} className="accent block text-sm underline">Forgot password?</button>}
          <button className="btn w-full py-3" disabled={busy}>{busy ? <><i className="spin" /> Please wait…</> : text[mode][2]}</button>
          {mode === "signin" && <button type="button" className="chip w-full py-3 font-semibold" disabled={busy} onClick={passkey}>🔑 Sign in with fingerprint or face</button>}
          {note && <p role="alert" className={`soft rounded-2xl p-3 text-sm ${note.ok ? "text-teal-300" : "text-rose-300"}`}>{note.t}</p>}
          {resend && <button type="button" onClick={again} className="accent text-sm underline">Resend confirmation email</button>}
          {(mode === "forgot" || mode === "reset") && <button type="button" onClick={() => go("signin")} className="block text-sm underline">Back to sign in</button>}
        </form>
      </section>
    </div>
  </main>;
}
