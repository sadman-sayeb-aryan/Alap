"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";
type Data = { stats: Record<string, number>; users: { id: string; username: string; email: string; created_at: string; banned: boolean }[]; feedback: { id: number; username: string; message: string; created_at: string }[] };
type More = { users: Record<string, string>; chats: { id: string; title: string; people: string | null; messages: number }[] };
const TABS = ["Overview", "Users", "Chats", "Feedback"];
const day = (d: string) => new Date(d).toLocaleDateString();

export default function Admin() {
  const [data, setData] = useState<Data>(), [err, setErr] = useState(""), [find, setFind] = useState(""), [more, setMore] = useState<More>(), [tab, setTab] = useState("Overview");
  async function load() {
    const r = await db.rpc("admin_data");
    if (r.error) setErr("This page is only for the site admin. Sign in with the admin account."); else setData(r.data as Data);
    const d = await db.rpc("admin_details"); if (!d.error) setMore(d.data as More);
  }
  async function act(fn: string, args: object) {
    const r = await db.rpc(fn, args);
    if (r.error) setErr(r.error.message); else { setErr(""); load(); }
  }
  useEffect(() => { load(); }, []);
  return <main className="mx-auto h-dvh max-w-2xl space-y-4 overflow-y-auto p-4">
    <h1 className="text-2xl font-bold">Admin panel</h1>
    <a className="accent underline" href="/Alap/chat/">Back to chats</a>
    {err && <p role="alert">{err}</p>}
    {!data ? !err && <><p className="sr-only">Loading</p><div className="skeleton" /><div className="skeleton" /></> : <>
      <nav className="tabs" aria-label="Admin sections">{TABS.map(t => <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>{t}</button>)}</nav>
      {tab === "Overview" && <div className="grid grid-cols-2 gap-3">{Object.entries(data.stats).map(([k, v]) => <div key={k} className="stat"><b>{v}</b><span className="muted">{k}</span></div>)}</div>}
      {tab === "Users" && <>
      <input className="field w-full" placeholder="Search username or email" value={find} onChange={e => setFind(e.target.value)} />
      {data.users.filter(u => (u.username + " " + u.email).toLowerCase().includes(find.toLowerCase())).map(u =>
        <div key={u.id} className="soft flex items-center gap-2 rounded-xl p-3">
          <div className="min-w-0 flex-1"><b>{u.username}</b>{u.banned && " (banned)"}<p className="muted truncate text-sm">{u.email} · joined {day(u.created_at)}</p><p className="muted text-sm">{more?.users[u.id]}</p></div>
          {u.email.toLowerCase() !== "sadmansayebaryan@gmail.com" && <button className="chip" onClick={() => { if (confirm(`${u.banned ? "Unban" : "Ban"} ${u.username}?`)) act("admin_ban", { who: u.id, ban: !u.banned }); }}>{u.banned ? "Unban" : "Ban"}</button>}
        </div>)}
      </>}
      {tab === "Chats" && <>
        {!more && <div className="skeleton" />}
        {more && !more.chats.length && <p className="muted">No chats yet.</p>}
      {more?.chats.map(c => <div key={c.id} className="soft rounded-xl p-3"><b>{c.title}</b><p className="muted text-sm">{c.people} · {c.messages} messages</p></div>)}
      </>}
      {tab === "Feedback" && <>
      {!data.feedback.length && <p className="muted">No feedback yet.</p>}
      {data.feedback.map(f => <div key={f.id} className="soft rounded-xl p-3">
        <p className="whitespace-pre-wrap break-words">{f.message}</p>
        <p className="muted text-sm">{f.username} · {day(f.created_at)}</p>
        <button className="chip" onClick={() => { if (confirm("Delete this feedback?")) act("admin_delete_feedback", { f: f.id }); }}>Delete</button>
      </div>)}
      </>}
    </>}
  </main>;
}
