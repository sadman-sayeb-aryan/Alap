"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { db } from "../lib";
type Profile = { username: string; display_name: string | null; status: string | null; avatar: string | null };
type Member = { conversation_id: string; user_id: string; last_read_at: string; profiles: Profile; conversations: { title: string | null; is_group: boolean; pinned: string | null } };
type Msg = { id: string; sender_id: string; body: string | null; file_path: string | null; file_name: string | null; file_type: string | null; reply_to: string | null; edited: boolean; created_at: string; url?: string; reactions: { user_id: string; emoji: string }[]; votes: { user_id: string; option: number }[] };
type Friend = { user_id: string; friend_id: string; status: string; a: Profile; b: Profile };
type Box = { id: string; body: string | null; at: string | null; unread: number };
const themes = ["", "sunset", "forest"];
const urls = new Map<string, { url?: string; t: number }>();
const clock = (d: string) => new Date(d).toLocaleTimeString([], { timeStyle: "short" });
const Av = ({ n, on, src }: { n: string; on?: boolean; src?: string | null }) => <span aria-hidden className="avatar">{src ? <img src={db.storage.from("avatars").getPublicUrl(src).data.publicUrl} alt="" className="h-full w-full rounded-[inherit] object-cover" /> : n[0]?.toUpperCase()}{on && <i className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-neutral-900 bg-green-400" />}</span>;
const sign = async (m: Msg) => {
  if (!m.file_path) return m;
  let c = urls.get(m.file_path);
  if (!c || Date.now() - c.t > 3e6) urls.set(m.file_path, c = { url: (await db.storage.from("media").createSignedUrl(m.file_path, 3600)).data?.signedUrl, t: Date.now() });
  return { ...m, url: c.url };
};

export default function Chat() {
  const [me, setMe] = useState(""), [myName, setName] = useState("");
  const [members, setMembers] = useState<Member[]>([]), [box, setBox] = useState<Box[]>([]), [friends, setFriends] = useState<Friend[]>([]);
  const [active, setActive] = useState(""), [msgs, setMsgs] = useState<Msg[]>([]), [tab, setTab] = useState<"chats" | "friends">("chats");
  const [q, setQ] = useState(""), [find, setFind] = useState<string>(), [picking, setPicking] = useState(false), [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState(""), [file, setFile] = useState<File>(), [preview, setPreview] = useState("");
  const [reply, setReply] = useState<Msg>(), [edit, setEdit] = useState<Msg>(), [sel, setSel] = useState(""), [sure, setSure] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [fresh, setFresh] = useState(false);
  const [online, setOnline] = useState<{ id: string; name: string; typing: boolean }[]>([]);
  const room = useRef<RealtimeChannel | null>(null), list = useRef<HTMLDivElement>(null), bottom = useRef(true), current = useRef(""), timer = useRef<number>(undefined), seen = useRef(""), limit = useRef(100), rec = useRef<MediaRecorder | null>(null);
  const [group, setGroup] = useState(false), [info, setInfo] = useState(false), [recording, setRecording] = useState(false);

  const load = useCallback(async () => {
    const [m, i, f] = await Promise.all([
      db.from("members").select("conversation_id,user_id,last_read_at,profiles(username,display_name,status,avatar),conversations(title,is_group,pinned)"),
      db.rpc("inbox"),
      db.from("friends").select("user_id,friend_id,status,a:profiles!friends_user_id_fkey(username,display_name,status,avatar),b:profiles!friends_friend_id_fkey(username,display_name,status,avatar)")]);
    const e = m.error || i.error || f.error; if (e) return setErr(e.message);
    setMembers(m.data as unknown as Member[]); setBox(i.data as Box[]); setFriends(f.data as unknown as Friend[]);
  }, []);
  const loadMsgs = useCallback(async (id: string) => {
    const { data, error } = await db.from("messages").select("*,reactions(user_id,emoji),votes(user_id,option)").eq("conversation_id", id).order("created_at", { ascending: false }).limit(limit.current);
    if (error) return setErr(error.message);
    const out = await Promise.all((data as Msg[]).reverse().map(sign));
    if (current.current === id) setMsgs(out);
  }, []);

  const boxRef = useRef<Box[]>([]); boxRef.current = box;
  const patch = useCallback((id: string, fn: (m: Msg) => Msg) => setMsgs(x => x.map(m => m.id === id ? fn(m) : m)), []);
  const upsert = useCallback((m: Msg) => setMsgs(x => {
    const old = x.find(y => y.id === m.id);
    return old ? x.map(y => y === old ? { ...old, ...m } : y) : [...x, { ...m, reactions: [], votes: [] }].sort((a, b) => a.created_at.localeCompare(b.created_at));
  }), []);
  const [profile, setProfile] = useState<Profile>(), [editing, setEditing] = useState(false), [lastSeen, setLastSeen] = useState("");
  useEffect(() => {
    if (!me) return;
    db.from("profiles").select("username,display_name,status,avatar").eq("id", me).single().then(({ data }) => setProfile(data ?? undefined));
    navigator.serviceWorker?.register("/Alap/sw.js");
    const c = new URLSearchParams(location.search).get("c"); if (c) { history.replaceState(null, "", location.pathname); history.pushState(null, ""); setActive(c); }
    const beat = () => { if (!document.hidden) db.rpc("touch").then(() => {}); };
    beat(); const t = setInterval(beat, 60000); document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", beat); };
  }, [me]);
  const others0 = members.filter(m => m.conversation_id === active && m.user_id !== me);
  const peer = others0.length === 1 && !others0[0].conversations.is_group ? others0[0].user_id : "";
  useEffect(() => {
    setLastSeen(""); if (!peer) return;
    const get = () => db.from("presence").select("last_seen").eq("user_id", peer).maybeSingle().then(({ data }) => setLastSeen(data?.last_seen ?? ""));
    get(); const t = setInterval(get, 60000); return () => clearInterval(t);
  }, [peer]);
  useEffect(() => {
    db.auth.getUser().then(({ data }) => {
      const add = new URLSearchParams(location.search).get("add"); if (add) localStorage.setItem("add", add);
      document.body.dataset.theme = localStorage.getItem("theme") ?? "";
      if (!data.user) return void (location.href = "/Alap/auth/");
      setMe(data.user.id); setName(data.user.user_metadata.username); load();
      const who = localStorage.getItem("add"); localStorage.removeItem("add");
      if (who && who !== data.user.user_metadata.username && confirm(`Add ${who} as a friend?`)) db.rpc("friend", { name: who, act: "add" }).then(({ error }) => { if (error) setErr(error.message); else { setTab("friends"); load(); } });
    });
    const back = () => setActive("");
    addEventListener("popstate", back); return () => removeEventListener("popstate", back);
  }, [load]);
  useEffect(() => {
    if (!me) return;
    const ch = db.channel("db:" + crypto.randomUUID());
    const on = (table: string, fn: (type: string, row: any) => void) => ch.on("postgres_changes", { event: "*", schema: "public", table }, p => fn(p.eventType, p.eventType === "DELETE" ? p.old : p.new));
    on("messages", async (type, row) => {
      if (type === "DELETE") { setMsgs(x => x.filter(m => m.id !== row.id)); return void load(); }
      if (row.conversation_id === current.current) {
        const m = await sign(row);
        if (row.conversation_id === current.current) upsert(m);
      }
      if (!boxRef.current.some(b => b.id === row.conversation_id)) return void load();
      setBox(x => x.map(b => b.id !== row.conversation_id ? b : type === "INSERT" ? { ...b, body: row.body ?? row.file_name, at: row.created_at, unread: b.unread + (row.sender_id !== me && (current.current !== b.id || document.hidden) ? 1 : 0) }
        : b.at === row.created_at ? { ...b, body: row.body ?? row.file_name } : b));
    });
    on("reactions", (type, row) => patch(row.message_id, m => ({ ...m, reactions: [...m.reactions.filter(x => x.user_id !== row.user_id), ...(type === "DELETE" ? [] : [row])] })));
    on("votes", (type, row) => patch(row.message_id, m => ({ ...m, votes: [...m.votes.filter(x => x.user_id !== row.user_id), ...(type === "DELETE" ? [] : [row])] })));
    on("members", (type, row) => {
      const same = (m: Member) => m.conversation_id === row.conversation_id && m.user_id === row.user_id;
      if (type === "INSERT") load();
      else if (type === "DELETE") { setMembers(x => x.filter(m => !same(m))); if (row.user_id === me) setBox(x => x.filter(b => b.id !== row.conversation_id)); }
      else setMembers(x => x.map(m => same(m) ? { ...m, last_read_at: row.last_read_at } : m));
    });
    on("conversations", (_, row) => setMembers(x => x.map(m => m.conversation_id === row.id ? { ...m, conversations: { title: row.title, is_group: row.is_group, pinned: row.pinned } } : m)));
    on("profiles", (_, row) => setMembers(x => x.map(m => m.user_id === row.id ? { ...m, profiles: row } : m)));
    on("friends", () => load());
    let joined = false;
    ch.subscribe(s => { if (s !== "SUBSCRIBED") return; if (joined) { load(); if (current.current) loadMsgs(current.current); } joined = true; });
    return () => { db.removeChannel(ch); };
  }, [me, load, loadMsgs]);
  useEffect(() => {
    current.current = active; bottom.current = true; seen.current = ""; limit.current = 100; setInfo(false); rec.current?.stop();
    setMsgs([]); setReply(undefined); setEdit(undefined); setText(""); setFile(undefined); setFind(undefined); setFresh(false);
    if (!me || !active) return;
    loadMsgs(active);
    const ch = db.channel("room:" + active, { config: { private: true, presence: { key: me } } });
    ch.on("presence", { event: "sync" }, () => setOnline(Object.entries(ch.presenceState<{ name: string; typing: boolean }>()).map(([id, v]) => ({ id, ...v[v.length - 1] }))));
    db.realtime.setAuth().then(() => ch.subscribe(s => { if (s === "SUBSCRIBED") ch.track({ name: myName, typing: false }); }));
    room.current = ch;
    return () => { clearTimeout(timer.current); db.removeChannel(ch); room.current = null; setOnline([]); };
  }, [me, myName, active, loadMsgs]);
  useEffect(() => {
    const last = msgs.at(-1); if (!last) return;
    if (last.id !== seen.current) {
      if (bottom.current || last.sender_id === me) requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
      else setFresh(true);
      seen.current = last.id;
    }
    const mine = members.find(m => m.user_id === me && m.conversation_id === active);
    if (mine && !document.hidden && last.sender_id !== me && new Date(last.created_at) > new Date(mine.last_read_at))
      db.from("members").update({ last_read_at: last.created_at }).match({ conversation_id: active, user_id: me }).then(() => setBox(x => x.map(b => b.id === active ? { ...b, unread: 0 } : b)));
  }, [msgs, members, me, active, load]);
  useEffect(() => {
    if (!file) return setPreview("");
    const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u);
  }, [file]);

  const nameOf = (id: string) => members.find(m => m.user_id === id)?.profiles.display_name || members.find(m => m.user_id === id)?.profiles.username || "Former member";
  const inChat = (id: string) => members.filter(m => m.conversation_id === id);
  const label = (id: string) => inChat(id)[0]?.conversations.title || inChat(id).filter(m => m.user_id !== me).map(m => m.profiles.display_name || m.profiles.username).join(", ") || "Empty chat";
  const chats = [...box].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "")).filter(c => label(c.id).toLowerCase().includes(q.toLowerCase()));
  const pals = friends.map(f => { const sent = f.user_id === me; return { name: (sent ? f.b : f.a).username, status: f.status, sent, p: sent ? f.b : f.a }; });
  const pic = (id: string) => { const o = inChat(id).filter(m => m.user_id !== me); return o.length === 1 && !o[0].conversations.is_group ? o[0].profiles.avatar : null; };
  const typing = online.filter(o => o.typing && o.id !== me).map(o => o.name).join(", ");

  function open(id: string) {
    if (!active) history.pushState(null, ""); setActive(id);
  }
  async function start(names: string[], title = "") {
    const { data, error } = await db.rpc("create_chat", { names, chat_title: title });
    if (error) return setErr(error.message);
    setPicking(false); setPicked([]); await load(); open(data);
  }
  async function friend(name: string, act: string) {
    if (act === "block" && !confirm(`Block ${name}?`)) return;
    const { error } = await db.rpc("friend", { name, act });
    if (error) setErr(error.message); else load();
  }
  function type(v: string) {
    setText(v); clearTimeout(timer.current);
    room.current?.track({ name: myName, typing: !!v });
    timer.current = window.setTimeout(() => room.current?.track({ name: myName, typing: false }), 2500);
  }
  async function send() {
    if (busy || (!file && !text.trim())) return;
    setBusy(true); setErr("");
    let extra = {};
    if (file && !edit) {
      const path = `${active}/${crypto.randomUUID()}`;
      const up = await db.storage.from("media").upload(path, file);
      if (up.error) { setBusy(false); return setErr(up.error.message); }
      extra = { file_path: path, file_name: file.name, file_type: file.type };
    }
    const { error } = edit ? await db.from("messages").update({ body: text.trim(), edited: true }).eq("id", edit.id)
      : await db.from("messages").insert({ conversation_id: active, body: text.trim() || null, reply_to: reply?.id ?? null, ...extra });
    if (!error && edit) patch(edit.id, m => ({ ...m, body: text.trim(), edited: true }));
    setBusy(false);
    if (error) return setErr(error.message);
    type(""); setFile(undefined); setReply(undefined); setEdit(undefined);
  }
  async function react(m: Msg, emoji: string) {
    const old = m.reactions.find(r => r.user_id === me);
    if (old) await db.from("reactions").delete().match({ message_id: m.id, user_id: me });
    if (old?.emoji !== emoji) await db.from("reactions").insert({ message_id: m.id, emoji });
    patch(m.id, x => ({ ...x, reactions: [...x.reactions.filter(r => r.user_id !== me), ...(old?.emoji === emoji ? [] : [{ user_id: me, emoji }])] })); setSel("");
  }
  async function vote(m: Msg, option: number) {
    const same = m.votes.some(v => v.user_id === me && v.option === option);
    let { error } = await db.from("votes").delete().match({ message_id: m.id, user_id: me });
    if (!error && !same) ({ error } = await db.from("votes").insert({ message_id: m.id, option }));
    if (error) return setErr(error.message);
    patch(m.id, x => ({ ...x, votes: [...x.votes.filter(v => v.user_id !== me), ...(same ? [] : [{ user_id: me, option }])] }));
  }
  async function remove(id: string) {
    if (sure !== id) return setSure(id);
    const path = msgs.find(m => m.id === id)?.file_path;
    const { error } = await db.from("messages").delete().eq("id", id);
    if (error) return setErr(error.message);
    setMsgs(x => x.filter(m => m.id !== id)); load();
    if (path) { const f = await db.storage.from("media").remove([path]); urls.delete(path); if (f.error || !f.data.length) setErr("Message deleted, but its file could not be removed"); }
  }
  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), photo = f.get("photo") as File;
    let avatar = profile?.avatar ?? null;
    if (photo.size) {
      const path = `${me}/${crypto.randomUUID()}`, up = await db.storage.from("avatars").upload(path, photo);
      if (up.error) return setErr(up.error.message);
      avatar = path;
    }
    const next = { display_name: String(f.get("display_name")).trim() || null, status: String(f.get("status")).trim() || null, avatar };
    const { error } = await db.from("profiles").update(next).eq("id", me);
    if (error) return setErr(error.message);
    if (photo.size && profile?.avatar) await db.storage.from("avatars").remove([profile.avatar]);
    setProfile({ username: myName, ...next }); setEditing(false); load();
  }
  async function notify() {
    try {
      if (await Notification.requestPermission() !== "granted") return setErr("Allow notifications in your browser settings");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY });
      const { error } = await db.rpc("save_push", { s: sub.toJSON() });
      setErr(error ? error.message : "Notifications are on for this device");
    } catch { setErr("This browser can’t set up notifications. On iPhone, add Alap to your Home Screen first."); }
  }
  async function logout() {
    const sub = await (await navigator.serviceWorker?.getRegistration("/Alap/"))?.pushManager.getSubscription();
    if (sub) { await db.rpc("drop_push", { e: sub.endpoint }); await sub.unsubscribe(); }
    await db.auth.signOut(); location.href = "/Alap/";
  }
  async function download(m: Msg) {
    const { data, error } = await db.storage.from("media").download(m.file_path!);
    if (error) return setErr(error.message);
    const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = m.file_name!; a.click(); URL.revokeObjectURL(a.href);
  }
  async function leave() {
    if (!confirm("Leave this chat?")) return;
    const { error } = await db.from("members").delete().match({ conversation_id: active, user_id: me });
    if (error) return setErr(error.message);
    history.back(); load();
  }

  const conv = inChat(active)[0]?.conversations;
  async function rpc(fn: string, args: object) { const { error } = await db.rpc(fn, args); if (error) setErr(error.message); else load(); }
  async function invite() {
    const url = `${location.origin}/Alap/chat/?add=${myName}`;
    if (navigator.share) navigator.share({ title: "Add me on Alap", url }).catch(() => {});
    else { await navigator.clipboard.writeText(url); alert("Invite link copied"); }
  }
  async function poll() {
    const p = prompt("Question, then choices, separated by commas")?.split(",").map(x => x.trim()).filter(Boolean);
    if (!p) return; if (p.length < 3) return setErr("A poll needs a question and at least 2 choices");
    const { error } = await db.from("messages").insert({ conversation_id: active, body: "📊 " + p.join("\n") });
    if (error) setErr(error.message);
  }
  async function voice() {
    if (recording) return rec.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), r = new MediaRecorder(stream), parts: Blob[] = [], id = active;
      r.ondataavailable = e => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); setRecording(false); if (current.current === id) setFile(new File(parts, "Voice message", { type: r.mimeType })); };
      r.start(); rec.current = r; setRecording(true);
    } catch { setErr("Allow microphone access to record"); }
  }

  return <main className="flex h-dvh gap-3 p-2 md:p-4">
    <aside className={`glass w-full flex-col gap-3 p-4 md:flex md:w-80 ${active ? "hidden" : "flex"}`}>
      <header className="flex items-center gap-3"><button className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Edit profile" onClick={() => setEditing(!editing)}><Av n={profile?.display_name || myName || "?"} src={profile?.avatar} /><span className="min-w-0"><b className="block truncate">{profile?.display_name || "@" + myName}</b><span className="muted block truncate text-xs">{profile?.status || "Edit profile"}</span></span></button><button className="icon" title="Change colors" aria-label="Change colors" onClick={() => { const t = themes[(themes.indexOf(document.body.dataset.theme ?? "") + 1) % 3]; document.body.dataset.theme = t; localStorage.setItem("theme", t); }}>🎨</button><button className="text-sm underline" onClick={logout}>Log out</button></header>
      {editing && profile && <form onSubmit={saveProfile} className="soft space-y-2 rounded-xl p-3 text-sm">
        <label className="block">Photo (up to 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full" /></label>
        <input name="display_name" className="field" maxLength={40} defaultValue={profile.display_name ?? ""} placeholder="Display name" aria-label="Display name" />
        <input name="status" className="field" maxLength={100} defaultValue={profile.status ?? ""} placeholder="Status" aria-label="Status" />
        <div className="flex gap-3"><button className="btn">Save profile</button><button type="button" className="underline" onClick={notify}>Turn on notifications</button></div></form>}
      <nav className="flex gap-1 rounded-2xl soft p-1">{(["chats", "friends"] as const).map(t => <button key={t} onClick={() => { setTab(t); setPicking(false); }} className={`flex-1 rounded-xl py-1.5 capitalize ${tab === t ? "mark font-semibold text-neutral-900" : ""}`}>{t}{t === "friends" && pals.some(p => p.status === "pending" && !p.sent) ? " •" : ""}</button>)}</nav>
      {err && !active && <button role="alert" className="text-sm text-rose-300" onClick={() => setErr("")}>{err} ✕</button>}
      {tab === "friends" ? <>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const f = e.currentTarget; friend(String(new FormData(f).get("n")).trim(), "add"); f.reset(); }}><input name="n" className="field min-w-0" placeholder="Friend’s username" aria-label="Friend’s username" required /><button className="btn whitespace-nowrap">Add friend</button></form>
        <button className="underline" onClick={invite}>Share my invite link</button>
        <div className="flex-1 space-y-2 overflow-y-auto">{!pals.length && <p className="muted">Add a friend by username. Once they accept, chat with one tap.</p>}
          {pals.map(p => <div key={p.name} className="flex items-center gap-2 rounded-2xl soft p-2"><Av n={p.name} src={p.p.avatar} /><div className="min-w-0 flex-1"><b className="block truncate">{p.p.display_name || p.name}</b><span className="muted block truncate text-xs">@{p.name}{p.p.status && `, ${p.p.status}`}</span>
            <div className="flex gap-3 text-xs accent">
              {p.status === "accepted" && <button onClick={() => start([p.name])}>Message</button>}
              {p.status === "pending" && (p.sent ? <span>Request sent</span> : <button onClick={() => friend(p.name, "add")}>Accept</button>)}
              <button onClick={() => friend(p.name, "remove")}>{p.status === "blocked" ? "Unblock" : "Remove"}</button>
              {p.status !== "blocked" && <button onClick={() => friend(p.name, "block")}>Block</button>}</div></div></div>)}</div>
      </> : <>
        <div className="flex gap-2">{picking ? <button className="btn flex-1" onClick={() => setPicking(false)}>Cancel</button> : [false, true].map(g => <button key={String(g)} className="btn flex-1" onClick={() => { setGroup(g); setPicking(true); setPicked([]); setQ(""); }}>{g ? "👥 New group" : "New chat"}</button>)}</div>
        <input className="field" placeholder={picking ? "Search friends" : "Search chats"} aria-label="Search" value={q} onChange={e => setQ(e.target.value)} />
        {picking ? <form className="flex min-h-0 flex-1 flex-col gap-2" onSubmit={e => { e.preventDefault(); start(picked, String(new FormData(e.currentTarget).get("title"))); }}>
          <div className="flex-1 overflow-y-auto">{pals.filter(p => p.status === "accepted" && p.name.includes(q.toLowerCase())).map(p => <label key={p.name} className="flex items-center gap-3 p-2"><input type={group ? "checkbox" : "radio"} checked={picked.includes(p.name)} onChange={e => setPicked(e.target.checked ? [...(group ? picked : []), p.name] : picked.filter(x => x !== p.name))} /><Av n={p.name} />{p.name}</label>)}
            {!pals.some(p => p.status === "accepted") && <p>Add friends first, in the Friends tab.</p>}</div>
          {group ? <input name="title" className="field" placeholder="Group name" aria-label="Group name" required /> : <input type="hidden" name="title" value="" />}
          <button className="btn" disabled={!picked.length}>{group ? "Create group" : "Start chat"}</button></form>
        : <div className="flex-1 space-y-1 overflow-y-auto">{!chats.length && <p className="muted">No chats yet. Tap New chat.</p>}
          {chats.map(c => <button key={c.id} onClick={() => open(c.id)} className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:soft ${c.id === active ? "soft" : ""}`}><Av n={label(c.id)} src={pic(c.id)} />
            <span className="min-w-0 flex-1"><b className="block truncate">{label(c.id)}</b><span className="block truncate text-sm muted">{c.body ?? "Say hello"}</span></span>
            <span className="text-right text-[11px]">{c.at && clock(c.at)}{c.unread > 0 && <b className="ml-auto mt-1 block w-fit rounded-full mark px-2 text-neutral-900">{c.unread}</b>}</span></button>)}</div>}
      </>}
    </aside>
    <section onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (active) setFile(e.dataTransfer.files[0]); }} className={`glass relative min-w-0 flex-1 flex-col overflow-hidden md:flex ${active ? "flex" : "hidden"}`}>
      {!active ? <div className="m-auto text-center"><p className="text-6xl font-bold accent">আলাপ</p><p className="mt-3 muted">Choose a chat to start talking.</p></div> : <>
        <header className="flex items-center gap-3 border-b line soft p-3"><button className="icon md:hidden" aria-label="Back" onClick={() => history.back()}>←</button><Av n={label(active)} src={pic(active)} on={online.some(o => o.id !== me)} />
          <div className="min-w-0 flex-1"><b className="block truncate">{label(active)}</b><p className="text-xs accent">{typing ? <span className="animate-pulse">{typing} typing…</span> : online.some(o => o.id !== me) ? "Here now" : !lastSeen ? "" : Date.now() - +new Date(lastSeen) < 120000 ? "Online" : `Last seen ${new Date(lastSeen).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`}</p></div>
          <button className="icon" aria-label="Search messages" onClick={() => setFind(find === undefined ? "" : undefined)}>🔍</button><button className="icon" aria-label="Chat details" onClick={() => setInfo(!info)}>ⓘ</button><button className="icon" aria-label="Leave chat" title="Leave chat" onClick={leave}>🚪</button></header>
        {info && <div className="pop max-h-[45%] space-y-2 overflow-y-auto border-b line soft p-3 text-sm">
          <b>Members</b><div className="flex flex-wrap gap-3">{inChat(active).map(m => <span key={m.user_id} className="flex items-center gap-1"><Av n={m.profiles.username} src={m.profiles.avatar} /><span>{m.profiles.display_name || m.profiles.username}<small className="muted block">{m.profiles.status}</small></span></span>)}</div>
          {conv?.is_group && <>
            <button className="underline" onClick={() => { const t = prompt("New group name")?.trim(); if (t) rpc("group_rename", { c: active, title: t }); }}>Rename group</button>
            <p>Add a friend: {pals.filter(p => p.status === "accepted" && !inChat(active).some(m => m.profiles.username === p.name)).map(p => <button key={p.name} className="m-1 rounded-full soft px-3 py-1" onClick={() => rpc("group_add", { c: active, name: p.name })}>+ {p.name}</button>)}</p></>}
          <b className="block">Shared files</b>{msgs.filter(m => m.file_path).map(m => <button key={m.id} className="block underline" onClick={() => download(m)}>{m.file_name}</button>)}
        </div>}
        {conv?.pinned && msgs.some(m => m.id === conv.pinned) && <div className="flex gap-2 mark px-4 py-2 text-sm"><span className="min-w-0 flex-1 truncate">📌 {msgs.find(m => m.id === conv.pinned)?.body || "Pinned file"}</span><button className="underline" onClick={() => rpc("pin", { c: active, m: null })}>Unpin</button></div>}
        {find !== undefined && <input autoFocus className="field" placeholder="Search recent messages" aria-label="Search messages" value={find} onChange={e => setFind(e.target.value)} />}
        {err && <button role="alert" className="p-2 text-rose-300" onClick={() => setErr("")}>{err} ✕</button>}
        <div ref={list} aria-live="polite" className="flex-1 overflow-y-auto p-3 md:px-8" onScroll={e => { const x = e.currentTarget; bottom.current = x.scrollHeight - x.scrollTop - x.clientHeight < 80; if (bottom.current) setFresh(false); }}>
          {msgs.length >= limit.current && <button className="mx-auto block underline" onClick={() => { limit.current += 100; loadMsgs(active); }}>Load earlier messages</button>}
          {!msgs.length && <p className="text-center muted">No messages yet. Say hello.</p>}
          {msgs.map((m, i) => { const own = m.sender_id === me, prev = msgs[i - 1], quoted = msgs.find(x => x.id === m.reply_to);
            const day = new Date(m.created_at).toDateString(), newDay = !prev || new Date(prev.created_at).toDateString() !== day, first = newDay || prev.sender_id !== m.sender_id;
            const others = inChat(active).filter(x => x.user_id !== me), read = others.length > 0 && others.every(x => new Date(x.last_read_at) >= new Date(m.created_at));
            if (find && !(m.body || m.file_name || "").toLowerCase().includes(find.toLowerCase())) return null;
            return <div key={m.id} className={first ? "mt-4" : "mt-1"}>
              {newDay && <p className="mx-auto mb-3 w-fit rounded-full soft px-3 py-1 text-xs">{day}</p>}
              <article tabIndex={0} onClick={() => { setSel(sel === m.id ? "" : m.id); setSure(""); }} onKeyDown={e => e.key === "Enter" && setSel(m.id)} className={`pop w-fit max-w-[82%] break-words rounded-2xl px-4 py-2 shadow-lg ${own ? "ml-auto rounded-br-sm mine" : "rounded-bl-md soft"}`}>
                {!own && first && <b className="text-xs accent">{nameOf(m.sender_id)}</b>}
                {quoted && <p className="border-l-2 border-amber-300 pl-2 text-xs opacity-80">{quoted.body || quoted.file_name}</p>}
                {m.url && (m.file_type?.startsWith("image/") ? <img src={m.url} alt={m.file_name!} className="max-h-72 rounded-2xl" /> : m.file_type?.startsWith("video/") ? <video src={m.url} controls className="max-h-72 rounded-2xl" /> : m.file_type?.startsWith("audio/") ? <audio src={m.url} controls className="max-w-full" /> : null)}
                {m.file_path && <button className="block text-sm underline" onClick={() => download(m)}>⬇ {m.file_name}</button>}
                {m.body?.startsWith("📊 ") ? <div className="min-w-52 space-y-1">{m.body.split("\n").map((o, k) => { if (!k) return <b key={k}>{o}</b>; const n = m.votes.filter(v => v.option === k).length;
                  return <button key={k} onClick={e => { e.stopPropagation(); vote(m, k); }} className="relative block w-full overflow-hidden rounded-xl soft px-3 py-1 text-left"><i className="absolute inset-y-0 left-0 mark transition-all duration-700" style={{ width: `${n / Math.max(1, inChat(active).length) * 100}%` }} /><span className="relative flex justify-between gap-3">{o}<span>{n}</span></span></button>; })}</div> : <p className="whitespace-pre-wrap">{m.body}</p>}
                <footer className="text-right text-[10px] opacity-70">{clock(m.created_at)}{m.edited && " · Edited"}{own && (read ? " ✓✓ Read" : " ✓ Sent")}</footer>
              </article>
              {m.reactions.length > 0 && <p className={`text-sm ${own ? "text-right" : ""}`}>{m.reactions.map(r => r.emoji).join(" ")}</p>}
              {sel === m.id && <div className={`mt-1 flex flex-wrap gap-1 ${own ? "justify-end" : ""}`}>
                {["❤️", "😂", "👍", "😮", "😢"].map(x => <button key={x} className="icon" onClick={() => react(m, x)}>{x}</button>)}
                <button className="icon" aria-label="Reply" onClick={() => { setReply(m); setEdit(undefined); setSel(""); }}>↩</button>
                <button className="icon" aria-label="Pin" onClick={() => { rpc("pin", { c: active, m: m.id }); setSel(""); }}>📌</button>
                {own && m.body && <button className="icon" aria-label="Edit" onClick={() => { setEdit(m); setReply(undefined); setFile(undefined); setText(m.body!); setSel(""); }}>✎</button>}
                {own && <button className="icon !w-auto px-3" aria-label="Delete" onClick={() => remove(m.id)}>{sure === m.id ? "Tap to delete" : "🗑"}</button>}</div>}
            </div>; })}
        </div>
        {fresh && <button className="btn absolute bottom-24 left-1/2 -translate-x-1/2" onClick={() => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" })}>New messages ↓</button>}
        {(reply || edit) && <p className="truncate px-4 text-sm"><button className="underline" onClick={() => { setReply(undefined); setEdit(undefined); setText(""); }}>Cancel</button> {edit ? "Editing message" : `Replying to: ${reply!.body || reply!.file_name}`}</p>}
        {file && <div className="flex items-center gap-3 px-4 text-sm">{file.type.startsWith("image/") && <img src={preview} alt="" className="h-16 rounded-xl" />}<span className="min-w-0 truncate">{busy ? "Uploading…" : file.name}</span><button className="underline" onClick={() => setFile(undefined)}>Remove</button></div>}
        <form onSubmit={e => { e.preventDefault(); send(); }} className="flex items-end gap-2 p-3">
          <label className="icon" title="Attach a file">📎<input type="file" aria-label="Attach a file" className="sr-only" disabled={busy || !!edit} onChange={e => { setFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button type="button" className={`icon ${recording ? "animate-pulse !bg-rose-600" : ""}`} aria-label={recording ? "Stop recording" : "Record voice message"} disabled={!!edit} onClick={voice}>{recording ? "■" : "🎤"}</button>
          <button type="button" className="icon" aria-label="Create poll" onClick={poll}>📊</button>
          <textarea rows={Math.min(5, text.split("\n").length)} className="field min-w-0 resize-none" aria-label="Message" placeholder="Write a message" value={text} onChange={e => type(e.target.value)}
            onPaste={e => { const f = e.clipboardData.files[0]; if (f && !edit) { e.preventDefault(); setFile(f); } }}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
          <button className="btn" disabled={busy}>{busy ? "…" : edit ? "Save" : "Send"}</button>
        </form></>}
    </section>
  </main>;
}
