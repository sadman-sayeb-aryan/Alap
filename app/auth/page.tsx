"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";
export default function Auth() {
  const [mode, setMode] = useState("signin"), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => setMode(new URLSearchParams(location.search).get("mode") ?? "signin"), []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (mode === "signup" && (await db.rpc("username_free", { name: f.username.toLowerCase() })).data === false) { setBusy(false); return setMsg("Username already taken. Try another one."); }
    const r = mode === "signup" ? await db.auth.signUp({ email: f.email, password: f.password, options: { data: { username: f.username.toLowerCase() } } })
      : mode === "forgot" ? await db.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin + "/Alap/auth/?mode=reset" })
      : mode === "reset" ? await db.auth.updateUser({ password: f.password })
      : await db.auth.signInWithPassword({ email: f.email, password: f.password });
    setBusy(false);
    if (r.error) return setMsg(r.error.message);
    const { data } = await db.auth.getSession();
    if (data.session) location.href = "/Alap/chat/"; else setMsg("Check your email to continue.");
  }
  const title: Record<string, string> = { signin: "Sign in", signup: "Create account", forgot: "Send reset link", reset: "Save new password" };
  return <main className="grid min-h-dvh place-items-center p-4"><form onSubmit={submit} className="glass w-full max-w-sm space-y-3 p-8">
    <h1 className="text-2xl font-bold">{title[mode]}</h1>
    {mode === "signup" && <input className="field" name="username" placeholder="Username" aria-label="Username" pattern="[A-Za-z0-9_]{3,20}" required />}
    {mode !== "reset" && <input className="field" name="email" type="email" placeholder="Email" aria-label="Email" required />}
    {mode !== "forgot" && <input className="field" name="password" type="password" placeholder="Password" aria-label="Password" minLength={8} required />}
    <button className="btn w-full" disabled={busy}>{busy ? "Working…" : title[mode]}</button>
    <p role="status" className="text-sm text-cyan-300">{msg}</p>
    <div className="flex justify-between text-sm underline">
      <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create account" : "Back to sign in"}</button>
      <button type="button" onClick={() => setMode("forgot")}>Forgot password?</button></div>
  </form></main>;
}
