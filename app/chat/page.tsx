"use client";
import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { db } from "../lib";
type Member = { conversation_id: string; user_id: string; last_read_at: string; profiles: { username: string }; conversations: { title: string | null } };
type Msg = { id: string; sender_id: string; body: string | null; file_path: string | null; file_name: string | null; file_type: string | null; reply_to: string | null; edited: boolean; created_at: string; url?: string };

export default function Chat() {
  const [me, setMe] = useState(""), [myName, setName] = useState(""), [members, setMembers] = useState<Member[]>([]);
  const [active, setActive] = useState(""), [msgs, setMsgs] = useState<Msg[]>([]), [q, setQ] = useState("");
  const [text, setText] = useState(""), [reply, setReply] = useState<Msg>(), [edit, setEdit] = useState<Msg>();
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const [online, setOnline] = useState<{ id: string; name: string; typing: boolean }[]>([]);
  const room = useRef<RealtimeChannel>(null), end = useRef<HTMLDivElement>(null), current = useRef("");

  const loadMembers = useCallback(async () => {
    const { data, error } = await db.from("members").select("conversation_id,user_id,last_read_at,profiles(username),conversations(title)");
    if (error) setErr(error.message); else setMembers(data as unknown as Member[]);
    setLoading(false);
  }, []);
  const loadMsgs = useCallback(async (id: string) => {
    const { data, error } = await db.from("messages").select("*").eq("conversation_id", id).order("created_at", { ascending: false }).limit(100);
    if (error) return setErr(error.message);
    const list = await Promise.all((data as Msg[]).reverse().map(async m => m.file_path ? { ...m, url: (await db.storage.from("media").createSignedUrl(m.file_path, 3600, { download: false })).data?.signedUrl } : m));
    if (current.current === id) setMsgs(list);
  }, []);

  useEffect(() => {
    db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return void (location.href = "/Alap/auth/");
      setMe(data.user.id); setName(data.user.user_metadata.username); loadMembers();
    });
  }, [loadMembers]);

  useEffect(() => {
    if (!me) return;
    current.current = active; setMsgs([]); setReply(undefined); setEdit(undefined); setText("");
    if (active) loadMsgs(active);
    const changes = db.channel("db")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => { if (current.current) loadMsgs(current.current); })
      .on("postgres_changes", { event: "*", schema: "public", table: "members" }, loadMembers).subscribe();
    const ch = db.channel("room:" + (active || "lobby"), { config: { presence: { key: me } } });
    ch.on("presence", { event: "sync" }, () => setOnline(Object.entries(ch.presenceState<{ name: string; typing: boolean }>()).map(([id, v]) => ({ id, ...v[v.length - 1] }))))
      .subscribe(s => { if (s === "SUBSCRIBED") ch.track({ name: myName, typing: false }); });
    room.current = ch;
    return () => { db.removeChannel(changes); db.removeChannel(ch); setOnline([]); };
  }, [me, myName, active, loadMsgs, loadMembers]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
    const last = msgs.filter(m => m.sender_id !== me).at(-1);
    const mine = members.find(m => m.user_id === me && m.conversation_id === active);
    if (last && mine && new Date(last.created_at) > new Date(mine.last_read_at))
      db.from("members").update({ last_read_at: last.created_at }).match({ conversation_id: active, user_id: me }).then(loadMembers);
  }, [msgs, members, me, active, loadMembers]);

  const nameOf = (id: string) => members.find(m => m.user_id === id)?.profiles.username ?? "";
  const label = (id: string) => { const all = members.filter(m => m.conversation_id === id); return all[0]?.conversations.title || all.filter(m => m.user_id !== me).map(m => m.profiles.username).join(", "); };
  const chats = [...new Set(members.map(m => m.conversation_id))].filter(id => label(id).toLowerCase().includes(q.toLowerCase()));

  async function newChat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form);
    const names = [...new Set(String(f.get("names")).toLowerCase().split(",").map(s => s.trim()).filter(Boolean))];
    const { data, error } = await db.rpc("create_chat", { names, chat_title: f.get("title") });
    if (error) return setErr(error.message);
    form.reset(); await loadMembers(); setActive(data);
  }
  async function send(file?: File) {
    if (busy || (!file && !text.trim())) return;
    setBusy(true); setErr("");
    let extra = {};
    if (file) {
      const path = `${active}/${crypto.randomUUID()}`;
      const up = await db.storage.from("media").upload(path, file);
      if (up.error) { setBusy(false); return setErr(up.error.message); }
      extra = { file_path: path, file_name: file.name, file_type: file.type };
    }
    const { error } = edit && !file ? await db.from("messages").update({ body: text.trim(), edited: true }).eq("id", edit.id)
      : await db.from("messages").insert({ conversation_id: active, body: file ? null : text.trim(), reply_to: reply?.id ?? null, ...extra });
    setBusy(false);
    if (error) return setErr(error.message);
    if (!file) setText("");
    setReply(undefined); setEdit(undefined); room.current?.track({ name: myName, typing: false }); loadMsgs(active);
  }
  async function download(m: Msg) {
    const { data, error } = await db.storage.from("media").download(m.file_path!);
    if (error) return setErr(error.message);
    const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = m.file_name!; a.click(); URL.revokeObjectURL(a.href);
  }
  async function remove(id: string) {
    const { error } = await db.from("messages").delete().eq("id", id);
    if (error) setErr(error.message); else loadMsgs(active);
  }
  const typing = online.filter(o => o.typing && o.id !== me).map(o => o.name).join(", ");

  return <main className="flex h-dvh gap-3 p-3">
    <aside className={`glass w-full flex-col gap-3 overflow-y-auto p-4 md:flex md:w-72 ${active ? "hidden" : "flex"}`}>
      <b className="text-lg">@{myName}</b>
      <input className="field" placeholder="Search conversations" aria-label="Search conversations" value={q} onChange={e => setQ(e.target.value)} />
      {loading ? <p>Loading…</p> : !chats.length && <p className="text-indigo-300">No conversations found. Start one below.</p>}
      {chats.map(id => <button key={id} onClick={() => setActive(id)} className={`rounded-xl p-3 text-left hover:bg-white/10 ${id === active ? "bg-violet-600/40" : ""}`}>{label(id)}</button>)}
      <form onSubmit={newChat} className="mt-auto space-y-2"><input className="field" name="names" placeholder="Usernames, comma separated" aria-label="Usernames" required /><input className="field" name="title" placeholder="Group name (optional)" aria-label="Group name" /><button className="btn w-full">Start chat</button></form>
      <button onClick={async () => { await db.auth.signOut(); location.href = "/Alap/"; }}>Log out</button>
    </aside>
    <section className={`glass min-w-0 flex-1 flex-col md:flex ${active ? "flex" : "hidden"}`}>
      {err && <p role="alert" className="p-3 text-rose-300">{err} <button className="underline" onClick={() => setErr("")}>Dismiss</button></p>}
      {!active ? <p className="m-auto">Choose a conversation to start messaging.</p> : <>
        <header className="flex items-center gap-3 border-b border-white/10 p-4"><button className="md:hidden" onClick={() => setActive("")}>Back</button><div><b>{label(active)}</b>
          <p className="text-xs text-cyan-300">{typing ? `${typing} typing…` : `${online.filter(o => o.id !== me).map(o => o.name).join(", ") || "No one else"} viewing now`}</p></div></header>
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {!msgs.length && <p className="text-center text-indigo-300">No messages yet. Say hello.</p>}
          {msgs.map(m => { const own = m.sender_id === me, quoted = msgs.find(x => x.id === m.reply_to);
            const read = members.filter(x => x.conversation_id === active && x.user_id !== me).every(x => new Date(x.last_read_at) >= new Date(m.created_at));
            return <motion.article key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`w-fit max-w-[80%] break-words rounded-2xl p-3 ${own ? "ml-auto bg-gradient-to-br from-blue-600 to-violet-700" : "bg-white/10"}`}>
              {!own && <b className="text-xs text-cyan-300">{nameOf(m.sender_id)}</b>}
              {quoted && <p className="border-l-2 border-cyan-300 pl-2 text-xs opacity-70">{quoted.body || quoted.file_name}</p>}
              {m.url && (m.file_type?.startsWith("image/") ? <img src={m.url} alt={m.file_name!} className="max-h-60 rounded-lg" />
                : m.file_type?.startsWith("video/") ? <video src={m.url} controls className="max-h-60" />
                : m.file_type?.startsWith("audio/") ? <audio src={m.url} controls className="max-w-full" /> : null)}
              {m.file_path && <button className="block underline" onClick={() => download(m)}>Download {m.file_name}</button>}
              <p>{m.body}</p>
              <footer className="flex flex-wrap gap-2 text-[11px] opacity-70"><time>{new Date(m.created_at).toLocaleTimeString([], { timeStyle: "short" })}</time>{m.edited && <span>Edited</span>}{own && <span>{read ? "Read" : "Sent"}</span>}
                <button onClick={() => { setReply(m); setEdit(undefined); }}>Reply</button>
                {own && m.body && <button onClick={() => { setEdit(m); setReply(undefined); setText(m.body!); }}>Edit</button>}
                {own && <button onClick={() => remove(m.id)}>Delete</button>}</footer>
            </motion.article>; })}
          <div ref={end} />
        </div>
        {(reply || edit) && <p className="px-4 text-sm">{edit ? "Editing message" : `Replying to: ${reply!.body || reply!.file_name}`} <button className="underline" onClick={() => { setReply(undefined); setEdit(undefined); setText(""); }}>Cancel</button></p>}
        <form onSubmit={e => { e.preventDefault(); send(); }} className="flex gap-2 p-3">
          <label className="btn cursor-pointer focus-within:ring-2">Attach<input type="file" className="sr-only" disabled={busy} onChange={e => { send(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <input className="field min-w-0" aria-label="Message" placeholder="Write a message" value={text} onChange={e => { setText(e.target.value); room.current?.track({ name: myName, typing: !!e.target.value }); }} />
          <button className="btn" disabled={busy}>{busy ? "Sending…" : edit ? "Save" : "Send"}</button>
        </form></>}
    </section>
  </main>;
}
