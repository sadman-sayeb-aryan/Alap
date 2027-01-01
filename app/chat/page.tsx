"use client";
import AdminLink from "../admin/AdminLink";
import { toast } from "../Toast";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { db } from "../lib";
import Call from "./Call";
import { VideoTile, MediaView, type Viewed } from "./Media";
import Beam, { Direct, forgetDirect, forgetAllDirect } from "./Beam";
import { PasskeyCard } from "./Passkeys";
import { applyLook, ThemePicker } from "../look";
import { useRouter } from "next/navigation";
import { usePhoto } from "../photo";
import { ask, Dialog, Voice, gestures, Swipe, Shared, burstHeart, floatEmoji } from "./Extras";
import { Focus, type Action } from "./Focus";
import { Once, covers } from "./Once";
import { useChatLook, LookPicker } from "./ChatLook";
import { Help, PhoneCard } from "./Help";
type Profile = { username: string; display_name: string | null; status: string | null; avatar: string | null };
type Member = { is_admin?: boolean; last_delivered_at?: string | null; conversation_id: string; user_id: string; last_read_at: string; profiles: Profile; conversations: { title: string | null; is_group: boolean; pinned: string | null } };
type Msg = { conversation_id?: string; id: string; sender_id: string; body: string | null; file_path: string | null; file_name: string | null; file_type: string | null; reply_to: string | null; edited: boolean; created_at: string; expires_at?: string | null; once?: boolean; cover?: string | null; opened_at?: string | null; url?: string; reactions: { user_id: string; emoji: string }[]; votes: { user_id: string; option: number }[] };
type Friend = { user_id: string; friend_id: string; status: string; a: Profile; b: Profile };
type Box = { id: string; body: string | null; at: string | null; unread: number };
const urls = new Map<string, { url?: string; t: number }>();
const recent = new Map<string, Msg[]>(); // messages of chats already opened, kept while the app is running
const listText = (m: { body?: string | null; file_name?: string | null; sender_id: string }, me: string) => m.body ?? (m.file_name ? m.sender_id === me ? "You sent a message" : "Sent you a message" : null);
const clock = (d: string) => new Date(d).toLocaleTimeString([], { timeStyle: "short" });
const Av = ({ n, on, src }: { n: string; on?: boolean; src?: string | null }) => <span aria-hidden className="avatar">{src ? <img src={db.storage.from("avatars").getPublicUrl(src).data.publicUrl} alt="" className="absolute inset-0 h-full w-full rounded-[inherit] object-cover" /> : n[0]?.toUpperCase()}{on && <i className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-neutral-900 bg-green-400" />}</span>;
const sign = async (m: Msg) => {
  if (!m.file_path) return m;
  let c = urls.get(m.file_path);
  if (!c || Date.now() - c.t > 3e6) urls.set(m.file_path, c = { url: (await db.storage.from("media").createSignedUrl(m.file_path, 3600)).data?.signedUrl, t: Date.now() });
  return { ...m, url: c.url };
};

const day = (d: string) => { const x = new Date(d).toDateString(); return x === new Date().toDateString() ? "Today" : x === new Date(Date.now() - 864e5).toDateString() ? "Yesterday" : new Date(d).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }); };
const paths = {
  chats: "M4 5h16v11H9l-5 4z", phone: "M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2", friends: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-8 14-8 14 0M17 4a4 4 0 0 1 0 7M18 15c3 0 4 3 4 6", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-8 16-8 16 0",
  reply: "M9 7L4 12l5 5M4 12h9c5 0 7 3 7 7", pin: "M9 3h6l-1 6 3 4H7l3-4zM12 13v8", edit: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2 1-2 4-2-1-2 1v3h-6v-3l-2-1-2 1-2-4 2-1v-2L3 9l2-4 2 1 2-1V2h6v3l2 1 2-1 2 4-2 1z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", plus: "M12 5v14M5 12h14", back: "M15 5l-7 7 7 7",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01", exit: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  clip: "M20 11l-8 8a5 5 0 0 1-7-7l9-9a3 3 0 0 1 5 5l-9 9a1 1 0 0 1-2-2l8-8", mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  poll: "M5 20V11M12 20V4M19 20v-6", send: "M4 4l17 8-17 8 3-8zM7 12h14", smile: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14c2 3 6 3 8 0M9 9h.01M15 9h.01", stop: "M7 7h10v10H7z",
};
const Icon = ({ n }: { n: keyof typeof paths }) => <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[n]} /></svg>;
const when = (d: string) => { const x = new Date(d), days = Math.round((+new Date(new Date().toDateString()) - +new Date(x.toDateString())) / 864e5); return !days ? clock(d) : days === 1 ? "Yesterday" : x.toLocaleDateString([], { day: "numeric", month: "short" }); };

export default function Chat() {
  const router = useRouter(), [leaving, setLeaving] = useState(false);
  const [push, setPush] = useState(false), [pushBusy, setPushBusy] = useState(false), [pushNote, setPushNote] = useState("");
  const [menu, setMenu] = useState(false), [unreadOnly, setUnreadOnly] = useState(false), [emoji, setEmoji] = useState(false), [zoom, setZoom] = useState("");
  const [viewed, setViewed] = useState<Viewed>();
  const [me, setMe] = useState(""), [myName, setName] = useState("");
  const [members, setMembers] = useState<Member[]>([]), [box, setBox] = useState<Box[]>([]), [friends, setFriends] = useState<Friend[]>([]);
  const [active, setActive] = useState(""), [msgs, setMsgs] = useState<Msg[]>([]), [tab, setTab] = useState<"chats" | "calls" | "friends" | "profile">("chats");
  const [q, setQ] = useState(""), [find, setFind] = useState<string>(), [picking, setPicking] = useState(false), [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState(""), [file, setFile] = useState<File>(), [preview, setPreview] = useState("");
  const [reply, setReply] = useState<Msg>(), [edit, setEdit] = useState<Msg>(), [sel, setSel] = useState(""), [sure, setSure] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [fresh, setFresh] = useState(false);
  const [online, setOnline] = useState<{ id: string; name: string; typing: boolean }[]>([]);
  const room = useRef<RealtimeChannel | null>(null), list = useRef<HTMLDivElement>(null), bottom = useRef(true), current = useRef(""), timer = useRef<number>(undefined), seen = useRef(""), limit = useRef(100), rec = useRef<MediaRecorder | null>(null);
  const [once, setOnce] = useState(false), [cover, setCover] = useState("jamdani");
  const [group, setGroup] = useState(false), [info, setInfo] = useState(false), [recording, setRecording] = useState(false);

  const [prefs, setPrefs] = useState<Record<string, { muted: boolean; archived: boolean; cleared_at: string | null; nickname?: string | null; pinned?: boolean }>>({}), [archive, setArchive] = useState(false);
  const [ready, setReady] = useState(false);
  const load = useCallback(async () => {
    db.from("chat_prefs").select("*").then(({ data }) => setPrefs(Object.fromEntries((data ?? []).map(p => [p.conversation_id, p]))));
    const [m, i, f] = await Promise.all([
      db.from("members").select("*,profiles(username,display_name,status,avatar),conversations(title,is_group,pinned)"),
      db.rpc("inbox"),
      db.from("friends").select("user_id,friend_id,status,a:profiles!friends_user_id_fkey(username,display_name,status,avatar),b:profiles!friends_friend_id_fkey(username,display_name,status,avatar)")]);
    const e = m.error || i.error || f.error; if (e) return setErr(e.message);
    setMembers(m.data as unknown as Member[]); // the newest photos, videos and files, so the list can say "Sent you a message" for them
    const [files, who] = await Promise.all([db.from("messages").select("conversation_id,sender_id,created_at,file_name,body").is("body", null).not("file_name", "is", null).order("created_at", { ascending: false }).limit(200), db.auth.getSession()]);
    setBox((i.data as Box[]).map(b => {
      const f = files.data?.find(x => x.conversation_id === b.id && !x.body && x.file_name && Date.parse(x.created_at) === Date.parse(b.at!));
      return f ? { ...b, body: listText(f, who.data.session?.user.id ?? "") } : b;
    })); setFriends(f.data as unknown as Friend[]); db.rpc("delivered").then(() => {}); setReady(true);
  }, []);
  const [loaded, setLoaded] = useState("");
  const loadMsgs = useCallback(async (id: string) => {
    const pref = await db.from("chat_prefs").select("cleared_at").eq("conversation_id", id).maybeSingle();
    const { data, error } = await db.from("messages").select("*,reactions(user_id,emoji),votes(user_id,option)").eq("conversation_id", id).gt("created_at", pref.data?.cleared_at ?? "1970-01-01").order("created_at", { ascending: false }).limit(limit.current);
    if (error) return setErr(error.message);
    const out = await Promise.all((data as Msg[]).reverse().map(sign));
    recent.set(id, out);
    if (current.current === id) { setMsgs(out); setLoaded(id); }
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
    db.auth.getSession().then(async ({ data: { session } }) => {
      const data = { user: session?.user };
      await usePhoto(me, data.user?.email ?? "");
      const p = await db.from("profiles").select("username,display_name,status,avatar").eq("id", me).single(); setProfile(p.data ?? undefined);
    });
    navigator.serviceWorker?.register("/Alap/sw.js");
    const c = new URLSearchParams(location.search).get("c"); if (c) { history.replaceState(null, "", location.pathname); history.pushState(null, ""); setActive(c); }
    const beat = () => { if (!document.hidden) db.rpc("touch").then(() => {}); };
    beat(); const t = setInterval(beat, 60000); document.addEventListener("visibilitychange", beat);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", beat); };
  }, [me]);
  useEffect(() => {
    const go = (e: MessageEvent) => { if (e.data?.chat) { history.pushState(null, ""); setActive(e.data.chat); } };
    navigator.serviceWorker?.addEventListener("message", go);
    return () => navigator.serviceWorker?.removeEventListener("message", go);
  }, []);
  const [vanish, setVanish] = useState(0);
  useEffect(() => {
    setVanish(0); if (!active) return;
    db.from("conversations").select("*").eq("id", active).maybeSingle().then(({ data }) => { if (current.current === active) setVanish(data?.disappear_seconds ?? 0); });
    const t = setInterval(() => setMsgs(x => {
      const left = x.filter(m => !m.expires_at || +new Date(m.expires_at) > Date.now());
      if (left.length === x.length) return x;
      setTimeout(load); return left;
    }), 5000);
    return () => clearInterval(t);
  }, [active, load]);
  async function disappear(seconds: number) {
    const { error } = await db.rpc("set_disappear", { c: active, seconds });
    if (error) setErr(error.message); else setVanish(seconds);
  }
  // stay on the newest message when the keyboard opens or a photo finishes loading
  const stick = () => { if (bottom.current) requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight })); };
  useEffect(() => { const vv = window.visualViewport; vv?.addEventListener("resize", stick); return () => vv?.removeEventListener("resize", stick); }, []);
  const others0 = members.filter(m => m.conversation_id === active && m.user_id !== me);
  const peer = others0.length === 1 && !others0[0].conversations.is_group ? others0[0].user_id : "";
  useEffect(() => {
    setLastSeen(""); if (!peer) return;
    const get = () => db.from("presence").select("last_seen").eq("user_id", peer).maybeSingle().then(({ data }) => setLastSeen(data?.last_seen ?? ""));
    get(); const t = setInterval(get, 60000); return () => clearInterval(t);
  }, [peer]);
  useEffect(() => {
    db.auth.getSession().then(async ({ data: { session }, error }) => {
      const data = { user: session?.user };
      if (!session && error?.name === "AuthRetryableFetchError") return setErr("Can’t connect. Check your internet, then reopen Alap.");
      const add = new URLSearchParams(location.search).get("add"); if (add) localStorage.setItem("add", add);
      applyLook();
      if (!data.user) return void location.replace("/Alap/"); // signed out: the home page, with its sign-in buttons
      setMe(data.user.id); setName(data.user.user_metadata.username); load();
      const who = localStorage.getItem("add"); localStorage.removeItem("add");
      if (who && who !== data.user.user_metadata.username && await ask({ title: `Add ${who} as a friend?`, ok: "Add" })) db.rpc("friend", { name: who, act: "add" }).then(({ error }) => { if (error) setErr(error.message); else { setTab("friends"); load(); } });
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
      if (type === "INSERT" && row.sender_id !== me) db.rpc("delivered").then(() => {});
      if (row.conversation_id === current.current) {
        const m = await sign(row);
        if (row.conversation_id === current.current) upsert(m);
      }
      if (!boxRef.current.some(b => b.id === row.conversation_id)) return void load();
      setBox(x => x.map(b => b.id !== row.conversation_id ? b : type === "INSERT" ? { ...b, body: listText(row, me), at: row.created_at, unread: b.unread + (row.sender_id !== me && (current.current !== b.id || document.hidden) ? 1 : 0) }
        : b.at === row.created_at ? { ...b, body: listText(row, me) } : b));
    });
    on("reactions", (type, row) => { if (type === "INSERT" && row.user_id !== me && !document.hidden) floatEmoji(row.message_id, row.emoji); patch(row.message_id, m => ({ ...m, reactions: [...m.reactions.filter(x => x.user_id !== row.user_id), ...(type === "DELETE" ? [] : [row])] })); });
    on("votes", (type, row) => patch(row.message_id, m => ({ ...m, votes: [...m.votes.filter(x => x.user_id !== row.user_id), ...(type === "DELETE" ? [] : [row])] })));
    on("members", (type, row) => {
      const same = (m: Member) => m.conversation_id === row.conversation_id && m.user_id === row.user_id;
      if (type === "INSERT") load();
      else if (type === "DELETE") { setMembers(x => x.filter(m => !same(m))); if (row.user_id === me) setBox(x => x.filter(b => b.id !== row.conversation_id)); if (row.user_id === me && row.conversation_id === current.current) history.back(); }
      else setMembers(x => x.map(m => same(m) ? { ...m, ...row } : m));
    });
    on("conversations", (_, row) => { if (row.id === current.current) setVanish(row.disappear_seconds ?? 0); setMembers(x => x.map(m => m.conversation_id === row.id ? { ...m, conversations: { title: row.title, is_group: row.is_group, pinned: row.pinned } } : m)); });
    on("profiles", (_, row) => setMembers(x => x.map(m => m.user_id === row.id ? { ...m, profiles: row } : m)));
    on("friends", () => load());
    let joined = false;
    ch.subscribe(s => { if (s !== "SUBSCRIBED") return; if (joined) { load(); if (current.current) loadMsgs(current.current); } joined = true; });
    return () => { db.removeChannel(ch); };
  }, [me, load, loadMsgs]);
  useEffect(() => {
    current.current = active; bottom.current = true; seen.current = ""; limit.current = 100; setInfo(false); setEmoji(false); rec.current?.stop();
    setMsgs((recent.get(active) ?? []).filter(m => !m.expires_at || +new Date(m.expires_at) > Date.now())); setLoaded(""); setReply(undefined); setEdit(undefined); setText(""); setFile(undefined); setFind(undefined); setFresh(false); setOnce(false); setViewed(undefined);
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
  useEffect(() => { const c = current.current; if (c && msgs.length && msgs.every(m => m.conversation_id === c)) recent.set(c, msgs); }, [msgs]);
  const typing = online.filter(o => o.typing && o.id !== me).map(o => o.name).join(", ");
  useEffect(() => { if (typing && bottom.current) list.current?.scrollTo({ top: list.current.scrollHeight }); }, [typing]);
  useEffect(() => {
    if (!file) return setPreview("");
    const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u);
  }, [file]);

  const nicks: Record<string, string> = {};
  members.forEach(m => { const n = prefs[m.conversation_id]?.nickname; if (n && m.user_id !== me && !m.conversations.is_group) nicks[m.user_id] = n; });
  const nameOf = (id: string) => { const p = members.find(m => m.user_id === id)?.profiles; return nicks[id] || p?.display_name || p?.username || "Former member"; };
  const inChat = (id: string) => members.filter(m => m.conversation_id === id);
  const label = (id: string) => prefs[id]?.nickname || inChat(id)[0]?.conversations.title || inChat(id).filter(m => m.user_id !== me).map(m => nameOf(m.user_id)).join(", ") || "Empty chat";
  const chats = [...box].sort((a, b) => Number(!!prefs[b.id]?.pinned) - Number(!!prefs[a.id]?.pinned) || (b.at ?? "").localeCompare(a.at ?? "")).filter(c => label(c.id).toLowerCase().includes(q.toLowerCase()));
  const pals = friends.map(f => { const sent = f.user_id === me; return { id: sent ? f.friend_id : f.user_id, name: (sent ? f.b : f.a).username, status: f.status, sent, p: sent ? f.b : f.a }; });
  const iBlocked = pals.some(p => p.id === peer && p.status === "blocked" && p.sent);
  const pic = (id: string) => { const o = inChat(id).filter(m => m.user_id !== me); return o.length === 1 && !o[0].conversations.is_group ? o[0].profiles.avatar : null; };

  const [adding, setAdding] = useState(false), [viewing, setViewing] = useState(""), [seenAt, setSeenAt] = useState<Record<string, string>>({}), [shot, setShot] = useState("");
  const friendIds = friends.filter(f => f.status === "accepted").map(f => f.user_id === me ? f.friend_id : f.user_id).join();
  useEffect(() => {
    if (tab !== "friends" || !friendIds) return;
    const get = () => db.from("presence").select("user_id,last_seen").in("user_id", friendIds.split(",")).then(({ data }) => setSeenAt(Object.fromEntries((data ?? []).map(x => [x.user_id, x.last_seen]))));
    get(); const t = setInterval(get, 60000); return () => clearInterval(t);
  }, [tab, friendIds]);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot); }, [shot]);
  useEffect(() => setShot(""), [editing]);
  const isOn = (id: string) => !!seenAt[id] && Date.now() - +new Date(seenAt[id]) < 120000;
  async function ring(p: { id: string; name: string; p: Profile }) {
    // calls need a direct chat; this returns the existing one or makes it
    const { error } = await db.rpc("create_chat", { names: [p.name], chat_title: "" });
    if (error) return setErr(error.message);
    await load(); setViewing("");
    dispatchEvent(new CustomEvent("alap-call", { detail: { id: p.id, name: p.p.display_name || p.name } }));
  }
  async function addFriend(v: string) {
    if (!/^(\+|0)[\d\s()-]{8,}$/.test(v)) return friend(v, "add");
    const { data, error } = await db.rpc("find_phone", { p: v });
    if (error) return setErr(error.message);
    const found = data?.[0];
    if (!found) return setErr("No one has added that number yet.");
    if (await ask({ title: `Add ${found.display_name || found.name} (@${found.name}) as a friend?`, ok: "Add" })) friend(found.name, "add");
  }
  async function unfriend(name: string) {
    if (await ask({ title: `Remove ${name}?`, ok: "Remove" })) { await friend(name, "remove"); setViewing(""); }
  }
  const shownName = (p: (typeof pals)[number]) => nicks[p.id] || p.p.display_name || p.name;
  const match = pals.filter(p => `${shownName(p)} ${p.name}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => shownName(a).localeCompare(shownName(b)));
  const asks = match.filter(p => p.status === "pending"), mates = match.filter(p => p.status === "accepted"), blocked = match.filter(p => p.status === "blocked");
  const person = pals.find(p => p.id === viewing && p.status === "accepted");
  const direct = members.find(m => m.user_id === viewing && !m.conversations.is_group)?.conversation_id;
  const row = (p: (typeof pals)[number], sub: string, right: React.ReactNode, click?: () => void) => <div key={p.name} className="rise card">
    <button type="button" disabled={!click} onClick={click} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Av n={p.name} src={p.p.avatar} on={p.status === "accepted" && isOn(p.id)} />
      <span className="min-w-0"><b className="block truncate">{shownName(p)}</b><small className="muted block truncate">{sub}</small></span></button>{right}</div>;

  async function setPref(id: string, change: object) {
    const { error } = await db.from("chat_prefs").upsert({ user_id: me, conversation_id: id, ...change });
    if (error) setErr(error.message); else load();
  }
  async function wipe(id: string) {
    if (await ask({ title: "Delete this chat for you?", ok: "Delete" })) { recent.delete(id); await setPref(id, { cleared_at: new Date().toISOString(), archived: false }); if (active === id) history.back(); }
  }
  const shown = (c: Box) => { const p = prefs[c.id]; return (!p?.cleared_at || (!!c.at && new Date(c.at) > new Date(p.cleared_at))) && !!p?.archived === archive; };
  function open(id: string) {
    if (!active) history.pushState(null, ""); setActive(id);
  }
  async function start(names: string[], title = "") {
    const { data, error } = await db.rpc("create_chat", { names, chat_title: title });
    if (error) return setErr(error.message);
    setPicking(false); setPicked([]); await load(); open(data);
  }
  async function friend(name: string, act: string) {
    if (act === "block" && !await ask({ title: `Block ${name}?`, ok: "Block" })) return;
    const { error } = await db.rpc("friend", { name, act });
    if (error) setErr(error.message); else load();
  }
  function type(v: string) {
    setText(v); clearTimeout(timer.current);
    room.current?.track({ name: myName, typing: !!v });
    timer.current = window.setTimeout(() => room.current?.track({ name: myName, typing: false }), 2500);
  }
  // videos are limited to 500 MB, however they were added (picked, dropped or pasted)
  useEffect(() => {
    const video = file && (file.type.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(file.name));
    if (video && file.size > 500 * 1024 * 1024) { setFile(undefined); setErr("Videos can be up to 500 MB"); }
  }, [file]);
  // false when another transfer is still running
  function sendDirect(f: File) {
    const p = others0[0].profiles;
    const free = !dispatchEvent(new CustomEvent("alap-beam", { cancelable: true, detail: { chat: active, peer, name: p.display_name || p.username, file: f } }));
    if (free) setFile(undefined); else setErr("Wait for the current transfer to finish");
  }
  async function send() {
    if (busy || (!file && !text.trim())) return;
    const secret = once && !!peer && !edit;
    if (secret && file && !file.type.startsWith("image/")) return setErr("View once works with text and photos only");
    // too big to upload: in a one-to-one chat it goes straight to the other phone
    if (file && !edit && !secret && peer && file.size > 26214400) return sendDirect(file);
    setBusy(true); setErr("");
    if (secret) {
      let path: string | null = null;
      if (file) {
        path = `${active}/${crypto.randomUUID()}`;
        const up = await db.storage.from("once").upload(path, file);
        if (up.error) { setBusy(false); return setErr(up.error.message); }
      }
      const { error } = await db.rpc("send_once", { c: active, t: text.trim(), p: path, look: cover });
      setBusy(false);
      if (error) return setErr(error.message);
      type(""); setFile(undefined); setOnce(false); return;
    }
    let extra = {};
    if (file && !edit) {
      const path = `${active}/${crypto.randomUUID()}`;
      const up = await db.storage.from("media").upload(path, file);
      if (up.error) { setBusy(false); return setErr(/exceeded|too large/i.test(up.error.message) ? "Too big to upload. Files over 25 MB can only be sent in a one-to-one chat." : up.error.message); }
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
    if (old?.emoji !== emoji) floatEmoji(m.id, emoji);
    let { error } = old ? await db.from("reactions").delete().match({ message_id: m.id, user_id: me }) : { error: null };
    if (!error && old?.emoji !== emoji) ({ error } = await db.from("reactions").insert({ message_id: m.id, emoji }));
    if (error) return setErr(error.message);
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
    const gone = msgs.find(m => m.id === id), path = gone?.file_path;
    const { error } = await db.from("messages").delete().eq("id", id);
    if (error) return setErr(error.message);
    setMsgs(x => x.filter(m => m.id !== id)); load(); forgetDirect(gone?.file_type); toast("Message deleted");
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
    setProfile({ username: myName, ...next }); setEditing(false); load(); toast("Profile saved");
  }
  const subscription = async () => (await navigator.serviceWorker?.getRegistration("/Alap/"))?.pushManager?.getSubscription();
  async function dropPush() {
    const sub = await subscription();
    if (!sub) return;
    // stop this device first, so it goes quiet even if the server call is slow
    await sub.unsubscribe();
    const { error } = await db.rpc("drop_push", { e: sub.endpoint });
    if (error) throw error;
  }
  async function toggleNotify() {
    if (pushBusy) return;
    setPushBusy(true); setPushNote("");
    try {
      if (push) { await dropPush(); setPush(false); }
      else if (await Notification.requestPermission() !== "granted") setPushNote("Notifications are blocked. Allow them in your browser settings.");
      else {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY });
        const { error } = await db.rpc("save_push", { s: sub.toJSON() });
        if (error) { await sub.unsubscribe(); setPushNote(error.message); } else setPush(true);
      }
    } catch { setPush(!!await subscription().catch(() => null)); setPushNote("Couldn’t change notifications. On iPhone, add Alap to your Home Screen first."); }
    setPushBusy(false);
  }
  useEffect(() => {
    if (tab !== "profile") return;
    setPushNote("");
    subscription().then(s => setPush(!!s && Notification.permission === "granted")).catch(() => setPush(false));
  }, [tab]);
  async function logout() {
    if (leaving) return;
    setLeaving(true);
    // never let a slow network hold up logging out
    await Promise.race([dropPush().catch(() => {}), new Promise(done => setTimeout(done, 1500))]);
    await db.auth.signOut({ scope: "local" }).catch(() => {});
    urls.clear(); recent.clear(); await forgetAllDirect();
    router.replace("/");
  }
  async function download(m: Msg) {
    const { data, error } = await db.storage.from("media").download(m.file_path!);
    if (error) return setErr(error.message);
    const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = m.file_name!; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  async function leave() {
    if (!await ask({ title: "Exit this group?", ok: "Exit" })) return;
    const { error } = await db.from("members").delete().match({ conversation_id: active, user_id: me });
    if (error) return setErr(error.message);
    history.back(); load();
  }

  const conv = inChat(active)[0]?.conversations;
  const admin = inChat(active).find(m => m.user_id === me)?.is_admin !== false;
  const [fwd, setFwd] = useState<Msg>();
  const { look, style: lookStyle, save: saveLook } = useChatLook(me, active);
  const input = useRef<HTMLTextAreaElement>(null);
  function startReply(m: Msg) {
    setReply(m); setEdit(undefined); setSel(""); setOnce(false);
    input.current?.focus({ preventScroll: true }); // inside the tap, so phones open the keyboard
  }
  const jump = (id: string) => document.getElementById("m" + id)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  // keep the message being answered on screen, also after the keyboard has opened
  useEffect(() => {
    if (!reply) return;
    let wait: number | undefined;
    const show = () => { clearTimeout(wait); wait = window.setTimeout(() => {
      const box = list.current, el = document.getElementById("m" + reply.id); if (!box || !el) return;
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      bottom.current = false;
      box.scrollTo({ top: box.scrollTop + a.top - b.top - Math.max(8, (b.height - a.height) / 2), behavior: "smooth" });
    }, 120); };
    show(); window.visualViewport?.addEventListener("resize", show);
    return () => { clearTimeout(wait); window.visualViewport?.removeEventListener("resize", show); };
  }, [reply?.id]);
  async function forward(to: string) {
    const m = fwd; if (!m || busy) return;
    setBusy(true); setErr("");
    let extra = {};
    if (m.file_path) {
      const path = `${to}/${crypto.randomUUID()}`, got = await db.storage.from("media").download(m.file_path);
      const up = got.error ? got : await db.storage.from("media").upload(path, got.data, { contentType: m.file_type ?? undefined });
      if (up.error) { setBusy(false); setFwd(undefined); return setErr("Couldn’t forward the file: " + up.error.message); }
      extra = { file_path: path, file_name: m.file_name, file_type: m.file_type };
    }
    const { error } = await db.from("messages").insert({ conversation_id: to, body: m.body, ...extra });
    setBusy(false); setFwd(undefined);
    if (error) return setErr(error.message);
    load(); open(to);
  }
  async function rpc(fn: string, args: object) { const { error } = await db.rpc(fn, args); if (error) setErr(error.message); else load(); }
  async function invite() {
    const url = `${location.origin}/Alap/chat/?add=${myName}`;
    if (navigator.share) navigator.share({ title: "Add me on Alap", url }).catch(() => {});
    else { await navigator.clipboard.writeText(url); toast("Invite link copied"); }
  }
  async function poll() {
    const p = (await ask({ title: "New poll", fields: ["Question", "Choice 1", "Choice 2", "Choice 3 (optional)", "Choice 4 (optional)"], required: 3, ok: "Create poll" }))?.filter(Boolean);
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

  return <main className="app flex gap-2 md:gap-3">
    <aside className={`glass relative w-full shrink-0 flex-col gap-3 p-4 md:flex md:w-[22rem] ${active ? "hidden" : "flex"}`}>
      <header className="flex items-center gap-3"><div className="min-w-0 flex-1"><h1 className="text-2xl font-bold capitalize">{tab}</h1><p className="accent truncate text-sm font-semibold">@{myName}</p></div><button aria-label="Edit profile" onClick={() => { setTab("profile"); setPicking(false); setQ(""); }} className="md:hidden"><Av n={profile?.display_name || myName || "?"} src={profile?.avatar} /></button></header>
      {(tab === "chats" || tab === "friends") && <div className="flex gap-2">
        <label className="field flex min-w-0 items-center gap-2"><Icon n="search" /><input className="w-full bg-transparent outline-none" placeholder={picking ? "Search friends" : "Search"} aria-label="Search" value={q} onChange={e => setQ(e.target.value)} /></label>
        <button className="btn !px-3" aria-label={tab === "friends" ? "Add friend" : "New conversation"} aria-expanded={tab === "friends" ? adding : menu} onClick={() => tab === "friends" ? setAdding(!adding) : setMenu(!menu)}><Icon n="plus" /></button></div>}
      {menu && <div className="pop panel line absolute right-4 top-32 z-20 w-48 overflow-hidden rounded-2xl border shadow-2xl">{[false, true].map(g => <button key={String(g)} className="row w-full px-4 py-3 text-left" onClick={() => { setMenu(false); setTab("chats"); setGroup(g); setPicking(true); setPicked([]); setQ(""); }}>{g ? "New group" : "New chat"}</button>)}</div>}
      {err && !active && <button role="alert" className="pop soft rounded-xl p-2 text-sm text-rose-300" onClick={() => setErr("")}>{err} ✕</button>}
      {tab === "calls" ? <div className="scroll flex-1 space-y-1 overflow-y-auto">{(() => { let log: { peer: string; name: string; at: string; out: boolean; ok: boolean }[] = []; try { log = JSON.parse(localStorage.getItem("calls:" + me) ?? "[]"); } catch {}
          return !log.length ? <p className="muted py-10 text-center">No calls yet. Open a chat and tap the phone button.</p> : log.map(c => <div key={c.at} className="rise row flex items-center gap-3 rounded-2xl p-3"><Av n={c.name} /><span className="min-w-0 flex-1"><b className="block truncate">{c.name}</b><small className={c.ok ? "muted" : "text-rose-300"}>{c.out ? "Outgoing" : c.ok ? "Incoming" : "Missed"}, {day(c.at)} {clock(c.at)}</small></span>
            <button className="icon" aria-label={"Call " + c.name} onClick={() => dispatchEvent(new CustomEvent("alap-call", { detail: { id: c.peer, name: c.name } }))}><Icon n="phone" /></button></div>); })()}</div>
      : tab === "friends" ? <>
        {adding && <div className="pop soft space-y-2 rounded-2xl p-3">
          <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const f = e.currentTarget; addFriend(String(new FormData(f).get("n")).trim()); f.reset(); }}><input name="n" autoFocus className="field min-w-0" placeholder="Username or phone" aria-label="Friend’s username or phone number" autoCapitalize="none" required /><button className="btn">Add</button></form>
          <button className="accent w-full text-sm font-semibold" onClick={invite}>Share my invite link</button></div>}
        <div className="scroll flex-1 space-y-2 overflow-y-auto">
          {!pals.length && <p className="muted py-8 text-center">No friends yet. Press + to add one.</p>}
          {!!pals.length && !match.length && <p className="muted py-8 text-center">No one matches that search.</p>}
          {!!asks.length && <h3 className="group-title">Requests</h3>}
          {[...asks].sort((a, b) => +a.sent - +b.sent).map(p => row(p, p.sent ? "Request sent" : "Wants to be friends", p.sent
            ? <button className="chip text-xs" onClick={() => friend(p.name, "remove")}>Cancel</button>
            : <span className="flex gap-1 text-xs"><button className="chip mine" onClick={() => friend(p.name, "add")}>Accept</button><button className="chip" onClick={() => friend(p.name, "remove")}>Decline</button></span>))}
          {!!mates.length && <h3 className="group-title">Friends · {mates.length}</h3>}
          {mates.map(p => row(p, isOn(p.id) ? "Online" : p.p.status || "@" + p.name, <span className="flex gap-1">
            <button className="icon" aria-label={"Message " + p.name} onClick={() => start([p.name])}><Icon n="chats" /></button>
            <button className="icon" aria-label={"Call " + p.name} onClick={() => ring(p)}><Icon n="phone" /></button></span>, () => setViewing(p.id)))}
          {!!blocked.length && <h3 className="group-title">Blocked</h3>}
          {blocked.map(p => row(p, "@" + p.name, <button className="chip text-xs" onClick={() => friend(p.name, "remove")}>Unblock</button>))}
        </div>
      </> : tab === "profile" ? <div className="scroll flex-1 space-y-3 overflow-y-auto">
        <div className="pop hero"><span className="big"><Av n={profile?.display_name || myName || "?"} src={profile?.avatar} /></span>
          <b className="text-xl">{profile?.display_name || myName}</b><small className="accent font-semibold">@{myName}</small>
          {profile?.status && <p className="muted text-sm">{profile.status}</p>}
          <span className="mt-2 flex gap-2 text-sm"><button className="btn" disabled={!profile} onClick={() => setEditing(true)}>Edit profile</button><button className="chip" onClick={invite}>Share link</button></span></div>
        <PhoneCard me={me} />
        <PasskeyCard />
        <h3 className="group-title">Appearance</h3>
        <ThemePicker />
        <h3 className="group-title">Notifications</h3>
        <button type="button" role="switch" aria-checked={push} disabled={pushBusy} onClick={toggleNotify} className="card w-full justify-between text-sm disabled:opacity-60"><span>This device <small className="muted">{pushBusy ? "Saving…" : push ? "On" : "Off"}</small></span><span aria-hidden className="switch" /></button>
        {pushNote && <p role="alert" className="text-sm text-rose-300">{pushNote}</p>}
        <h3 className="group-title">Privacy</h3>
        <button className="card w-full justify-between text-sm" onClick={() => { setTab("friends"); setQ(""); }}>Blocked people <span className="muted">{pals.filter(p => p.status === "blocked").length} ›</span></button>
        <Help />
        <a href="/Alap/privacy/" className="card w-full justify-between text-sm">Privacy policy <span className="muted">›</span></a>
        <h3 className="group-title">Account</h3>
        <AdminLink />
        <button className="card w-full justify-between text-sm" onClick={() => { location.href = "/Alap/auth/?mode=reset"; }}>Change password <span className="muted">›</span></button>
        <button type="button" className="logout" disabled={leaving} onClick={logout}>{leaving ? <><i className="spin" /> Logging out…</> : <><Icon n="exit" /> Log out</>}</button>
      </div> : picking ? <form className="pop flex min-h-0 flex-1 flex-col gap-2" onSubmit={e => { e.preventDefault(); start(picked, String(new FormData(e.currentTarget).get("title"))); }}>
          <div className="flex justify-between"><b>{group ? "New group" : "New chat"}</b><button type="button" className="accent text-sm" onClick={() => setPicking(false)}>Cancel</button></div>
          <div className="scroll flex-1 overflow-y-auto">{pals.filter(p => p.status === "accepted" && `${shownName(p)} ${p.p.display_name ?? ""} ${p.name}`.toLowerCase().includes(q.trim().toLowerCase())).map(p => <label key={p.name} className="row flex cursor-pointer items-center gap-3 rounded-2xl p-2"><Av n={p.name} src={p.p.avatar} /><span className="flex-1 truncate">{shownName(p)}</span><input type={group ? "checkbox" : "radio"} checked={picked.includes(p.name)} onChange={e => setPicked(e.target.checked ? [...(group ? picked : []), p.name] : picked.filter(x => x !== p.name))} /></label>)}
            {!pals.some(p => p.status === "accepted") && <p className="muted">Add friends first, in the Friends tab.</p>}</div>
          {group ? <input name="title" className="field" placeholder="Group name" aria-label="Group name" required /> : <input type="hidden" name="title" value="" />}
          <button className="btn" disabled={!picked.length}>{group ? "Create group" : "Start chat"}</button></form>
      : <>
        <div className="flex gap-2 text-xs">{[false, true].map(u => <button key={String(u)} className={`chip ${unreadOnly === u ? "mine" : ""}`} aria-pressed={unreadOnly === u} onClick={() => setUnreadOnly(u)}>{u ? "Unread" : "All"}</button>)}<button className={`chip ${archive ? "mine" : ""}`} aria-pressed={archive} onClick={() => setArchive(!archive)}>Archived</button></div>
        <div className="scroll -mx-1 flex-1 space-y-1 overflow-y-auto px-1">{!chats.length && <p className="muted py-8 text-center">{ready ? "No chats yet. Press + to start one." : "Loading chats…"}</p>}
          {chats.filter(c => shown(c) && (!unreadOnly || c.unread)).map((c, i) => <Swipe key={c.id} actions={[[prefs[c.id]?.pinned ? "Unpin" : "Pin", "bg-indigo-600", () => setPref(c.id, { pinned: !prefs[c.id]?.pinned })], [prefs[c.id]?.muted ? "Unmute" : "Mute", "bg-slate-600", () => setPref(c.id, { muted: !prefs[c.id]?.muted })], [archive ? "Unarchive" : "Archive", "bg-amber-600", () => setPref(c.id, { archived: !archive })], ["Delete", "bg-rose-600", () => wipe(c.id)]]}><button onClick={() => open(c.id)} style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }} className={`rise row flex w-full items-center gap-3 rounded-2xl p-3 text-left ${c.id === active ? "current" : ""}`}><Av n={label(c.id)} src={pic(c.id)} />
            <span className="min-w-0 flex-1"><span className="flex items-baseline gap-2"><b className="min-w-0 flex-1 truncate">{label(c.id)}{prefs[c.id]?.pinned && " 📌"}{prefs[c.id]?.muted && " 🔕"}</b><small className="muted">{c.at && when(c.at)}</small></span>
              <span className="flex items-center gap-2"><span className={`min-w-0 flex-1 truncate text-sm ${c.unread ? "font-semibold" : "muted"}`}>{c.body ?? "Say hello"}</span>{c.unread > 0 && <b className="badge">{c.unread}</b>}</span></span></button></Swipe>)}</div>
      </>}
      <nav aria-label="Main" className="line -mx-4 -mb-4 grid grid-cols-4 border-t px-2 py-2 text-xs">{([["chats", "Chats", box.filter(c => c.unread && !prefs[c.id]?.muted && !prefs[c.id]?.archived).length], ["phone", "Calls", 0], ["friends", "Friends", pals.filter(p => p.status === "pending" && !p.sent).length], ["user", "Profile", 0]] as const).map(([icon, name, n]) => { const on = name.toLowerCase() === tab;
        return <button key={name} aria-current={on ? "page" : undefined} className={`tab ${on ? "on" : ""}`} onClick={() => { setAdding(false); setTab(name.toLowerCase() as typeof tab); setPicking(false); setMenu(false); setQ(""); }}><span className="relative"><Icon n={icon} />{n > 0 && <b className="badge absolute -right-3 -top-2">{n}</b>}</span>{name}</button>; })}</nav>
    </aside>
    <section onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (active) setFile(e.dataTransfer.files[0]); }} className={`glass relative min-w-0 flex-1 flex-col overflow-hidden md:flex ${active ? "flex" : "hidden"}`}>
      {!active ? <div className="rise m-auto px-6 text-center"><div className="empty-orb" aria-hidden>💬</div><p className="accent text-5xl font-extrabold">আলাপ</p><p className="muted mt-4">Pick a conversation, or start a new one.</p>{box.some(c => c.unread > 0) && <div className="mx-auto mt-6 flex w-72 max-w-full flex-col gap-2">{box.filter(c => c.unread > 0).slice(0, 3).map(c => <button key={c.id} type="button" className="jump" onClick={() => open(c.id)}><Av n={label(c.id)} src={pic(c.id)} /><b className="min-w-0 flex-1 truncate">{label(c.id)}</b><span className="badge">{c.unread}</span></button>)}</div>}<button className="btn mt-6" onClick={() => { setTab("chats"); setMenu(true); }}>Start a conversation</button></div> : <>
        <header key={active} className="slide flex items-center gap-3 border-b line soft p-3"><button className="icon md:hidden" aria-label="Back" onClick={() => history.back()}><Icon n="back" /></button><button type="button" aria-label="Open chat details" onClick={() => setInfo(true)}><Av n={label(active)} src={pic(active)} on={online.some(o => o.id !== me)} /></button>
          <div className="min-w-0 flex-1 cursor-pointer" role="button" tabIndex={0} aria-expanded={info} onClick={() => setInfo(!info)} onKeyDown={e => e.key === "Enter" && setInfo(!info)}><b className="block truncate">{label(active)}{vanish > 0 && " ⏱"}</b>{peer && <span className="muted block truncate text-xs">@{others0[0].profiles.username}</span>}<p className="text-xs accent">{typing ? <span className="animate-pulse">{typing} typing…</span> : online.some(o => o.id !== me) ? "Here now" : !lastSeen ? "" : Date.now() - +new Date(lastSeen) < 120000 ? "Online" : `Last seen ${new Date(lastSeen).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`}</p></div>
          {peer && <button className="icon" aria-label="Voice call" title="Voice call" onClick={() => dispatchEvent(new CustomEvent("alap-call", { detail: { id: peer, name: label(active) } }))}><Icon n="phone" /></button>}<button className="icon" aria-label="Search messages" onClick={() => setFind(find === undefined ? "" : undefined)}><Icon n="search" /></button><button className="icon" aria-label="Chat details" onClick={() => setInfo(!info)}><Icon n="info" /></button><button className="icon !hidden md:!grid" aria-label="Leave chat" title="Leave chat" onClick={leave}><Icon n="exit" /></button></header>
        {info && <div role="dialog" aria-label="Chat details" className="details scroll">
          <div className="flex"><button className="icon" aria-label="Close details" onClick={() => setInfo(false)}><Icon n="back" /></button></div>
          <div className="hero"><span className="big"><Av n={label(active)} src={pic(active)} /></span><b className="text-xl">{label(active)}</b>{peer && <small className="accent">@{others0[0]?.profiles.username}</small>}{peer && others0[0]?.profiles.status && <p className="muted text-sm">{others0[0].profiles.status}</p>}</div>
          {err && <button role="alert" className="text-rose-300" onClick={() => setErr("")}>{err} ✕</button>}
          <h3 className="group-title">Nickname (only you see it)</h3>
          <form key={"nick:" + active + (prefs[active]?.nickname ?? "")} className="flex gap-2" onSubmit={e => { e.preventDefault(); setPref(active, { nickname: String(new FormData(e.currentTarget).get("nick")).trim() || null }); }}><input name="nick" autoComplete="off" maxLength={40} className="field min-w-0" placeholder="Add a nickname" aria-label="Nickname" defaultValue={prefs[active]?.nickname ?? ""} /><button className="btn">Save</button></form>
          <button className="card w-full justify-between text-sm" onClick={() => setPref(active, { pinned: !prefs[active]?.pinned })}>{prefs[active]?.pinned ? "Unpin chat" : "Pin chat to top"} <span aria-hidden>📌</span></button>
          <LookPicker key={"look:" + active} look={look} save={saveLook} />
          <h3 className="group-title">Disappearing messages</h3>
          <div className="card flex-wrap">{([[0, "Off"], [3600, "1 hour"], [86400, "1 day"], [604800, "7 days"]] as const).map(([n, t]) => <button key={n} className={`chip ${vanish === n ? "mine" : ""}`} aria-pressed={vanish === n} onClick={() => disappear(n)}>{t}</button>)}
            <small className="muted w-full">New messages disappear for everyone after this time.</small></div>
          <button role="switch" aria-checked={!!prefs[active]?.muted} className="card w-full justify-between" onClick={() => setPref(active, { muted: !prefs[active]?.muted })}>Mute notifications <span aria-hidden className="switch" /></button>
          {conv?.is_group && <><h3 className="group-title">Members</h3>
            {inChat(active).map(m => <div key={m.user_id} className="card"><Av n={m.profiles.username} src={m.profiles.avatar} /><span className="min-w-0 flex-1 truncate">{nameOf(m.user_id)}{m.is_admin && <small className="accent"> Admin</small>}</span>
              {admin && m.user_id !== me && <span className="flex gap-1 text-xs">{m.is_admin === false && <button className="chip" onClick={() => rpc("group_member", { c: active, who: m.user_id, act: "admin" })}>Make admin</button>}
                <button className="chip text-rose-300" onClick={async () => { if (await ask({ title: `Remove ${nameOf(m.user_id)} from the group?`, ok: "Remove" })) rpc("group_member", { c: active, who: m.user_id, act: "remove" }); }}>Remove</button></span>}</div>)}
            <button className="underline" onClick={async () => { const t = (await ask({ title: "Rename group", fields: ["New group name"], ok: "Save" }))?.[0]; if (t) rpc("group_rename", { c: active, title: t }); }}>Rename group</button>
            {admin && <p>Add a friend: {pals.filter(p => p.status === "accepted" && !inChat(active).some(m => m.profiles.username === p.name)).map(p => <button key={p.name} className="chip m-1" onClick={() => rpc("group_add", { c: active, name: p.name })}>+ {p.name}</button>)}</p>}</>}
          <h3 className="group-title">Photos and files</h3>
          <Shared key={active} chat={active} zoom={setZoom} download={download} />
          {conv?.is_group ? <button className="logout" onClick={leave}>Exit group</button> : <>
            {peer && <button className="logout" onClick={() => friend(others0[0].profiles.username, iBlocked ? "remove" : "block")}>{iBlocked ? "Unblock" : "Block"}</button>}
            <button className="logout" onClick={() => wipe(active)}>Delete chat</button></>}
        </div>}
        {conv?.pinned && msgs.some(m => m.id === conv.pinned) && <div className="flex gap-2 mark px-4 py-2 text-sm"><span className="min-w-0 flex-1 truncate"><Icon n="pin" /> {msgs.find(m => m.id === conv.pinned)?.body || "Pinned file"}</span><button className="underline" onClick={() => rpc("pin", { c: active, m: null })}>Unpin</button></div>}
        {find !== undefined && <input autoFocus className="field" placeholder="Search recent messages" aria-label="Search messages" value={find} onChange={e => setFind(e.target.value)} />}
        {err && <button role="alert" className="p-2 text-rose-300" onClick={() => setErr("")}>{err} ✕</button>}
        <div ref={list} onLoadCapture={stick} onLoadedMetadataCapture={stick} aria-live="polite" style={lookStyle} className="flex-1 overflow-y-auto p-3 md:px-8" onScroll={e => { const x = e.currentTarget; bottom.current = x.scrollHeight - x.scrollTop - x.clientHeight < 80; if (bottom.current) setFresh(false); }}>
          {msgs.length >= limit.current && <button className="mx-auto block underline" onClick={() => { limit.current += 100; loadMsgs(active); }}>Load earlier messages</button>}
          {!msgs.length && (loaded === active ? <div className="py-10 text-center"><div className="empty-orb" aria-hidden>👋</div><p className="muted">No messages yet.</p>{!iBlocked && <button type="button" className="btn mt-3" onClick={() => { setText("Hello 👋"); input.current?.focus(); }}>Say hello</button>}</div>
            : !err && <div role="status" aria-label="Loading messages" className="skeleton">{[55, 40, 65, 35, 50, 45].map((w, i) => <i key={i} className={i % 3 === 2 ? "right" : ""} style={{ width: w + "%" }} />)}</div>)}
          {msgs.map((m, i) => { const own = m.sender_id === me, prev = msgs[i - 1], quoted = msgs.find(x => x.id === m.reply_to);
            const day = new Date(m.created_at).toDateString(), newDay = !prev || new Date(prev.created_at).toDateString() !== day, first = newDay || prev.sender_id !== m.sender_id;
            const others = inChat(active).filter(x => x.user_id !== me), read = others.length > 0 && others.every(x => new Date(x.last_read_at) >= new Date(m.created_at)), got = others.length > 0 && others.every(x => !!x.last_delivered_at && new Date(x.last_delivered_at) >= new Date(m.created_at));
            if (find && !(m.body || m.file_name || "").toLowerCase().includes(find.toLowerCase())) return null;
            const next = msgs[i + 1], last = !next || next.sender_id !== m.sender_id || new Date(next.created_at).toDateString() !== day;
            return <div key={m.id} id={"m" + m.id} className={`${first ? "mt-4" : "mt-0.5"} ${reply?.id === m.id ? "target" : ""}`}>
              {newDay && <p className="mx-auto mb-3 w-fit rounded-full soft px-3 py-1 text-xs">{day === new Date().toDateString() ? "Today" : new Date(m.created_at).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}</p>}
              {quoted && <button type="button" onClick={() => jump(quoted.id)} className={`quote ${own ? "right" : ""}`}>
                <small>↩ {own ? "You" : nameOf(m.sender_id)} replied to {quoted.sender_id === m.sender_id ? (own ? "yourself" : "themselves") : quoted.sender_id === me ? "you" : nameOf(quoted.sender_id)}</small>
                {quoted.url && quoted.file_type?.startsWith("image/") ? <img src={quoted.url} alt={quoted.file_name ?? "Photo"} /> : <span><span className="line-clamp-3">{quoted.body || quoted.file_name}</span></span>}</button>}
              <article tabIndex={0} {...gestures(() => { setSel(m.id); setSure(""); }, (x, y) => { burstHeart(x, y); if (!m.reactions.some(r => r.user_id === me && r.emoji === "❤️")) react(m, "❤️"); }, el => { const { zoom: url, kind, name } = el.dataset; if (kind) setViewed({ url: url!, kind, name: name! }); else setZoom(url!); })} onKeyDown={e => e.key === "Enter" && setSel(m.id)} className={`pop bubble ${m.once ? "once-msg" : ""} ${/^(beam:[^:]*:[^:]*:)?(image|video)\//.test(m.file_type ?? "") ? m.body ? "photo" : "photo bare" : ""} w-fit max-w-[82%] break-words px-3.5 py-2 ${own ? "ml-auto mine own" : "soft"} ${first ? "first" : ""} ${last ? "last" : ""}`}>
                {!own && first && conv?.is_group && <b className="text-xs accent">{nameOf(m.sender_id)}</b>}
                {m.file_type?.startsWith("beam:") && <Direct fileType={m.file_type} name={m.file_name ?? "file"} />}
                {m.url && (m.file_type?.startsWith("image/") ? <img src={m.url} alt={m.file_name!} data-zoom={m.url} draggable={false} className="max-h-80 cursor-zoom-in rounded-2xl" /> : m.file_type?.startsWith("video/") ? <VideoTile url={m.url} name={m.file_name ?? "video"} /> : m.file_type?.startsWith("audio/") ? <Voice src={m.url} id={m.id} /> : null)}
                {m.file_path && !/^(image|video|audio)\//.test(m.file_type ?? "") && (() => { const ext = m.file_name?.split(".").pop()?.slice(0, 4).toUpperCase() ?? "FILE", pdf = ext === "PDF";
                  return <div className="doc" onClick={e => e.stopPropagation()}>
                    <a className="flex min-w-0 flex-1 items-center gap-3" href={m.url} target="_blank" rel="noreferrer">
                      <span className={`doc-icon ${pdf ? "bg-rose-600" : "bg-slate-600"}`}>{ext}</span>
                      <span className="min-w-0 text-left"><b className="doc-name">{m.file_name}</b><small className="opacity-70">{pdf ? "PDF document" : "File"} · Tap to open</small></span></a>
                    <button type="button" className="doc-save" aria-label={"Download " + m.file_name} onClick={() => download(m)}>⬇</button></div>; })()}
                {m.once ? <Once id={m.id} cover={m.cover} own={own} opened={!!m.opened_at} /> : m.body?.startsWith("📊 ") ? <div className="min-w-52 space-y-1">{m.body.split("\n").map((o, k) => { if (!k) return <b key={k}>{o}</b>; const n = m.votes.filter(v => v.option === k).length;
                  return <button key={k} onClick={e => { e.stopPropagation(); vote(m, k); }} className="relative block w-full overflow-hidden rounded-xl soft px-3 py-1 text-left"><i className="absolute inset-y-0 left-0 mark transition-all duration-700" style={{ width: `${n / Math.max(1, inChat(active).length) * 100}%` }} /><span className="relative flex justify-between gap-3">{o}<span>{n}</span></span></button>; })}</div> : <p className="whitespace-pre-wrap">{m.body}</p>}
                <footer className={`text-right text-[11px] opacity-70 ${last || m.edited ? "" : "hidden"}`}>{clock(m.created_at)}{m.edited && " · Edited"}{own && (read ? " ✓✓ Read" : got ? " ✓✓ Delivered" : " ✓ Sent")}</footer>
              </article>
              {m.reactions.length > 0 && <p className={`reacts ${own ? "right" : ""}`}>{m.reactions.map(r => <span key={r.user_id + r.emoji} title={r.user_id === me ? "You" : nameOf(r.user_id)}>{r.emoji}</span>)}</p>}
            </div>; })}
          {typing && <p className="dots soft" aria-label="Typing"><i /><i /><i /></p>}
        </div>
        {fresh && <button className="btn absolute bottom-24 left-1/2 -translate-x-1/2" onClick={() => list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" })}>New messages ↓</button>}
        {(reply || edit) && <div className="flex items-center gap-3 px-4 py-2 text-sm">
          {reply?.url && reply.file_type?.startsWith("image/") && <img src={reply.url} alt="" className="h-12 w-12 rounded-lg object-cover" />}
          <div className="min-w-0 flex-1 cursor-pointer border-l-4 border-amber-300 pl-2" onClick={() => jump((edit ?? reply)!.id)}><b className="block text-xs">{edit ? "Editing message" : `Replying to ${reply!.sender_id === me ? "yourself" : nameOf(reply!.sender_id)}`}</b><span className="line-clamp-2 opacity-80">{(edit ?? reply)!.body || (edit ?? reply)!.file_name}</span></div>
          <button type="button" className="icon" aria-label="Cancel" onClick={() => { setReply(undefined); setEdit(undefined); setText(""); }}>✕</button></div>}
        {file && <div className="flex items-center gap-3 px-4 text-sm">{file.type.startsWith("image/") && <img src={preview} alt="" className="h-16 rounded-xl" />}<span className="min-w-0 truncate">{busy ? "Uploading…" : file.name}</span><button className="underline" onClick={() => setFile(undefined)}>Remove</button></div>}
        {emoji && <div className="pop soft mx-3 flex flex-wrap gap-1 rounded-2xl p-2 text-2xl">{["😀", "😂", "😍", "🥰", "😎", "😭", "😡", "👍", "👏", "🙏", "🔥", "🎉", "❤️", "💔", "☕", "✨"].map(x => <button key={x} type="button" className="rounded-lg px-1 transition hover:scale-125" onClick={() => type(text + x)}>{x}</button>)}</div>}
        {peer && !edit && (once || !!text.trim() || file) && <div className="flex items-center gap-2 overflow-x-auto px-3 py-1 text-sm">
          {file && !once && <button type="button" className="send-direct" disabled={busy} onClick={() => sendDirect(file)} aria-label="Send directly, not stored" title="Send directly, not stored">⚡</button>}
          {(once || !!text.trim() || file?.type.startsWith("image/")) && <button type="button" aria-pressed={once} className={`chip shrink-0 ${once ? "mine" : ""}`} onClick={() => { setOnce(!once); setReply(undefined); }}>👁 View once</button>}
          {once && Object.entries(covers).map(([k, [icon, name]]) => <button key={k} type="button" aria-pressed={cover === k} className={`chip shrink-0 ${cover === k ? "mine" : ""}`} onClick={() => setCover(k)}>{icon} {name}</button>)}</div>}
        {iBlocked && <p className="flex items-center justify-center gap-3 px-4 py-2 text-sm">You blocked this person. <button type="button" className="chip" onClick={() => friend(others0[0].profiles.username, "remove")}>Unblock</button></p>}
        <form onSubmit={e => { e.preventDefault(); setEmoji(false); send(); }} className="line flex items-end gap-1 border-t p-3">
          <button type="button" className="icon !hidden md:!grid" aria-label="Emoji" aria-expanded={emoji} onClick={() => setEmoji(!emoji)}><Icon n="smile" /></button>
          <label className="icon" title="Take a photo">📷<input type="file" accept="image/*" capture="environment" aria-label="Take a photo" className="sr-only" disabled={busy || !!edit} onChange={e => { setFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <label className="icon" title="Attach a file"><Icon n="clip" /><input type="file" aria-label="Attach a file" className="sr-only" disabled={busy || !!edit} onChange={e => { setFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
          <button type="button" className={`icon ${text && !recording ? "!hidden md:!grid" : ""} ${recording ? "animate-pulse !bg-rose-600" : ""}`} aria-label={recording ? "Stop recording" : "Record voice message"} disabled={!!edit} onClick={voice}><Icon n={recording ? "stop" : "mic"} /></button>
          <button type="button" className={`icon ${text ? "!hidden md:!grid" : ""}`} aria-label="Create poll" onClick={poll}><Icon n="poll" /></button>
          <textarea ref={input} rows={Math.min(5, text.split("\n").length)} className="field min-w-0 resize-none" aria-label="Message" placeholder="Write a message" value={text} onChange={e => type(e.target.value)}
            onPaste={e => { const f = e.clipboardData.files[0]; if (f && !edit) { e.preventDefault(); setFile(f); } }}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !matchMedia("(pointer: coarse)").matches) { e.preventDefault(); send(); } }} />
          <button onPointerDown={e => e.preventDefault()} className="btn !px-3" aria-label={edit ? "Save" : "Send"} disabled={busy}>{busy ? "…" : edit ? "Save" : <Icon n="send" />}</button>
        </form></>}
    </section>
    {editing && profile && <div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4" onClick={() => setEditing(false)}>
      <form onSubmit={saveProfile} onClick={e => e.stopPropagation()} className="sheet panel line scroll max-h-full w-full max-w-sm space-y-4 overflow-y-auto rounded-3xl border p-6">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Edit profile</h2><button type="button" className="icon" aria-label="Close" onClick={() => setEditing(false)}>✕</button></div>
        <label className="flex cursor-pointer flex-col items-center gap-2"><span className="big">{shot ? <img src={shot} alt="" className="h-24 w-24 rounded-full object-cover" /> : <Av n={profile.display_name || myName} src={profile.avatar} />}</span><span className="accent text-sm font-semibold">Change photo (up to 15 MB)</span>
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { const f = e.target.files?.[0]; if (f && f.size > 15728640) { e.target.value = ""; return setErr("Choose a photo under 15 MB."); } setShot(f ? URL.createObjectURL(f) : ""); }} /></label>
        <label className="block text-sm">Display name<input name="display_name" className="field mt-1" maxLength={40} defaultValue={profile.display_name ?? ""} placeholder={myName} /></label>
        <label className="block text-sm">Status<input name="status" className="field mt-1" maxLength={100} defaultValue={profile.status ?? ""} placeholder="What’s on your mind?" /></label>
        {err && <p role="alert" className="text-sm text-rose-300">{err}</p>}
        <button className="btn w-full">Save profile</button></form></div>}
    {person && <div className="fixed inset-0 z-40 grid place-items-center bg-black/60 p-4" onClick={() => setViewing("")}>
      <div role="dialog" aria-label={shownName(person)} onClick={e => e.stopPropagation()} className="sheet panel line scroll max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl border p-5">
        <div className="flex justify-end"><button className="icon" aria-label="Close" onClick={() => setViewing("")}>✕</button></div>
        <div className="hero"><span className="big"><Av n={person.name} src={person.p.avatar} /></span><b className="text-xl">{shownName(person)}</b><small className="accent">@{person.name}</small>
          {person.p.status && <p className="muted text-sm">{person.p.status}</p>}<small className="muted">{isOn(person.id) ? "Online" : seenAt[person.id] ? `Last seen ${when(seenAt[person.id])}` : ""}</small>
          <span className="mt-2 flex gap-2"><button className="btn" onClick={() => { setViewing(""); setTab("chats"); start([person.name]); }}>Message</button><button className="btn" onClick={() => ring(person)}>Call</button></span></div>
        {direct && <div className="text-sm"><Shared key={direct} chat={direct} zoom={setZoom} download={download} /></div>}
        <div className="flex justify-center gap-2 text-sm"><button className="chip" onClick={() => unfriend(person.name)}>Remove friend</button><button className="chip text-rose-300" onClick={async () => { await friend(person.name, "block"); }}>Block</button></div>
      </div></div>}
    {viewed && <MediaView {...viewed} close={() => setViewed(undefined)} />}
    {zoom && <button className="btn fixed bottom-6 left-1/2 z-[55] -translate-x-1/2" onClick={() => { const m = msgs.find(x => x.url === zoom); if (m) download(m); else window.open(zoom, "_blank"); }}>Save photo</button>}
    {zoom && <button aria-label="Close photo" className="fixed inset-0 z-50 grid cursor-zoom-out place-items-center bg-black/90 p-4" onClick={() => setZoom("")}><img src={zoom} alt="" className="sheet max-h-full max-w-full rounded-2xl" /></button>}
    {fwd && <div className="fixed inset-0 z-[60] grid place-items-end bg-black/60 p-3 sm:place-items-center" onClick={() => setFwd(undefined)}>
      <div role="dialog" aria-label="Forward to" className="sheet panel line scroll max-h-[70dvh] w-full max-w-sm space-y-2 overflow-y-auto rounded-3xl border p-5" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold">{busy ? "Forwarding…" : "Forward to"}</h2>
        {box.map(c => <button key={c.id} disabled={busy} className="row flex w-full items-center gap-3 rounded-2xl p-2 text-left" onClick={() => forward(c.id)}><Av n={label(c.id)} src={pic(c.id)} /><span className="min-w-0 truncate">{label(c.id)}</span></button>)}
        <button className="chip" onClick={() => setFwd(undefined)}>Cancel</button>
      </div></div>}
    {(() => { const m = msgs.find(x => x.id === sel); if (!m) return null; const own = m.sender_id === me;
      const actions: Action[] = [{ label: "Reply", icon: <Icon n="reply" />, run: () => startReply(m) },
        ...(m.once || m.file_type?.startsWith("beam:") ? [] : [{ label: "Forward", icon: "↪", run: () => setFwd(m) }]),
        { label: "Pin", icon: <Icon n="pin" />, run: () => rpc("pin", { c: active, m: m.id }) },
        ...(own && m.body && !m.once ? [{ label: "Edit", icon: <Icon n="edit" />, run: () => { setEdit(m); setReply(undefined); setFile(undefined); setText(m.body!); input.current?.focus({ preventScroll: true }); } }] : []),
        ...(own ? [{ label: sure === m.id ? "Tap again to delete" : "Delete", icon: <Icon n="trash" />, danger: true, keep: true, run: () => remove(m.id) }] : [])];
      return <Focus key={m.id} id={m.id} own={own} tint={look.out} mine={m.reactions.find(r => r.user_id === me)?.emoji} close={() => setSel("")} react={x => react(m, x)} actions={actions} />; })()}
    <Dialog />
    <Call me={me} myName={profile?.display_name || myName} />
    <Beam me={me} />
  </main>;
}
