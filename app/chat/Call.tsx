"use client";
import { useEffect, useRef, useState } from "react";
import { db } from "../lib";
type Sig = { kind: "offer" | "answer" | "end"; call: string; from: string; name: string; sdp?: string; why?: string };
type State = { id: string; peer: string; name: string; phase: "calling" | "ringing" | "connecting" | "live" | "over"; offer?: string; note?: string; out?: boolean };

async function signal(to: string, payload: Sig) {
  await db.realtime.setAuth();
  const ch = db.channel("call:" + to, { config: { private: true } });
  await ch.send({ type: "broadcast", event: "sig", payload });
  await db.removeChannel(ch);
}
// wait until network routes are collected, so one message carries everything
const gathered = (pc: RTCPeerConnection) => new Promise<void>(done => {
  if (pc.iceGatheringState === "complete") return done();
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") done(); });
  setTimeout(done, 3000);
});

export default function Call({ me, myName }: { me: string; myName: string }) {
  const [call, setCall] = useState<State>(), [muted, setMuted] = useState(false), [secs, setSecs] = useState(0);
  const cur = useRef<State | undefined>(undefined), pc = useRef<RTCPeerConnection | null>(null), mic = useRef<MediaStream | null>(null), audio = useRef<HTMLAudioElement>(null);
  const set = (c?: State) => { cur.current = c; setCall(c); };
  const msg = (kind: Sig["kind"], id: string, extra: Partial<Sig> = {}): Sig => ({ kind, call: id, from: me, name: myName, ...extra });

  const mark = (id: string, status: string) => db.from("calls").update({ status }).eq("id", id).then(() => {});
  function finish(note: string, tell = true) {
    const c = cur.current; if (!c || c.phase === "over") return;
    if (tell) {
      signal(c.peer, msg("end", c.id));
      if (c.out || c.phase !== "ringing" || note !== "No answer") mark(c.id, !c.out && c.phase === "ringing" ? "declined" : "ended");
    }
    try { const k = "calls:" + me; localStorage.setItem(k, JSON.stringify([{ peer: c.peer, name: c.name, at: new Date().toISOString(), out: !!c.out, ok: c.phase === "live" }, ...JSON.parse(localStorage.getItem(k) ?? "[]")].slice(0, 30))); } catch {}
    pc.current?.close(); pc.current = null;
    mic.current?.getTracks().forEach(t => t.stop()); mic.current = null;
    set({ ...c, phase: "over", note });
    setTimeout(() => { if (cur.current?.id === c.id) set(); }, 2000);
  }
  async function connect(id: string) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (cur.current?.id !== id || cur.current.phase === "over") { stream.getTracks().forEach(t => t.stop()); return null; }
    mic.current = stream; setMuted(false); setSecs(0);
    const p = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    stream.getTracks().forEach(t => p.addTrack(t, stream));
    p.ontrack = e => { if (audio.current) { audio.current.srcObject = e.streams[0]; audio.current.play().catch(() => {}); } };
    p.onconnectionstatechange = () => {
      if (p.connectionState === "connected" && cur.current?.id === id) set({ ...cur.current, phase: "live" });
      if (p.connectionState === "failed") finish("Couldn’t connect on this network");
    };
    return (pc.current = p);
  }
  async function dial(peer: string, name: string) {
    if (cur.current && cur.current.phase !== "over") return;
    const id = crypto.randomUUID(); set({ id, peer, name, phase: "calling", out: true });
    try {
      const p = await connect(id); if (!p) return;
      await p.setLocalDescription(await p.createOffer()); await gathered(p);
      if (pc.current !== p) return;
      await db.from("calls").insert({ id, callee: peer, sdp: p.localDescription!.sdp });
      await signal(peer, msg("offer", id, { sdp: p.localDescription!.sdp }));
    } catch { finish("Allow microphone access to call", false); }
  }
  async function accept() {
    const c = cur.current!; set({ ...c, phase: "connecting" });
    try {
      const row = await db.from("calls").select("status").eq("id", c.id).maybeSingle();
      if (row.data && row.data.status !== "ringing") return finish("Call ended", false);
      mark(c.id, "answered");
      const p = await connect(c.id); if (!p) return;
      await p.setRemoteDescription({ type: "offer", sdp: c.offer });
      await p.setLocalDescription(await p.createAnswer()); await gathered(p);
      if (pc.current === p) await signal(c.peer, msg("answer", c.id, { sdp: p.localDescription!.sdp }));
    } catch { finish("Couldn’t answer. Check microphone access."); }
  }
  const handlers = useRef({ dial, finish }); handlers.current = { dial, finish };

  useEffect(() => {
    if (!me) return;
    const ch = db.channel("call:" + me, { config: { private: true } });
    ch.on("broadcast", { event: "sig" }, async ({ payload }) => {
      const s = payload as Sig;
      if (s.kind === "offer") {
        if (cur.current?.id === s.call) return;
        // trust the database, not the sender: only a real call to me can ring
        const row = (await db.from("calls").select("caller,sdp,status").eq("id", s.call).eq("callee", me).maybeSingle()).data;
        if (!row || row.status !== "ringing") return;
        const who = (await db.from("profiles").select("username,display_name").eq("id", row.caller).single()).data;
        const c = cur.current;
        if (c?.id === s.call) return;
        if (c && c.phase !== "over") { signal(row.caller, msg("end", s.call, { why: "Busy on another call" })); mark(s.call, "declined"); }
        else set({ id: s.call, peer: row.caller, name: who?.display_name || who?.username || "Alap", phase: "ringing", offer: row.sdp });
        return;
      }
      const c = cur.current;
      if (c?.id !== s.call) return;
      if (s.kind === "end") handlers.current.finish(s.why ?? "Call ended", false);
      else if (c.phase === "calling") { set({ ...c, phase: "connecting" }); pc.current?.setRemoteDescription({ type: "answer", sdp: s.sdp }); }
    });
    db.realtime.setAuth().then(() => ch.subscribe());
    // a call that started while Alap was closed or in the background
    const check = async () => {
      if (document.hidden || (cur.current && cur.current.phase !== "over")) return;
      const row = (await db.rpc("pending_call")).data?.[0];
      if (!row || cur.current?.id === row.id) return;
      const who = (await db.from("profiles").select("username,display_name").eq("id", row.caller).single()).data;
      if (!cur.current || cur.current.phase === "over") set({ id: row.id, peer: row.caller, name: who?.display_name || who?.username || "Alap", phase: "ringing", offer: row.sdp });
    };
    check(); document.addEventListener("visibilitychange", check); navigator.serviceWorker?.addEventListener("message", check);
    const start = (e: Event) => { const d = (e as CustomEvent).detail; handlers.current.dial(d.id, d.name); };
    const bye = () => handlers.current.finish("Call ended");
    const gone = (e: PageTransitionEvent) => { if (!e.persisted) bye(); };
    addEventListener("alap-call", start); addEventListener("pagehide", gone);
    return () => { document.removeEventListener("visibilitychange", check); navigator.serviceWorker?.removeEventListener("message", check); removeEventListener("alap-call", start); removeEventListener("pagehide", gone); bye(); db.removeChannel(ch); };
  }, [me, myName]);

  const phase = call?.phase;
  const [mini, setMini] = useState(false);
  useEffect(() => setMini(false), [call?.id]);
  const [photo, setPhoto] = useState("");
  useEffect(() => {
    setPhoto(""); if (!call?.peer) return;
    db.from("profiles").select("avatar").eq("id", call.peer).maybeSingle().then(({ data }) => { if (data?.avatar) setPhoto(db.storage.from("avatars").getPublicUrl(data.avatar).data.publicUrl); });
  }, [call?.peer]);
  useEffect(() => {
    if (phase === "live") { const from = Date.now(), t = setInterval(() => setSecs(Math.floor((Date.now() - from) / 1000)), 1000); return () => clearInterval(t); }
    if (phase !== "ringing" && phase !== "calling" && phase !== "connecting") return;
    const limit = setTimeout(() => handlers.current.finish(phase === "connecting" ? "Couldn’t connect" : "No answer"), phase === "connecting" ? 30000 : 45000);
    let ctx: AudioContext | undefined, tone: ReturnType<typeof setInterval> | undefined;
    if (phase !== "connecting") try {
      ctx = new AudioContext();
      const beep = () => { const o = ctx!.createOscillator(), g = ctx!.createGain(); o.frequency.value = phase === "ringing" ? 660 : 440; g.gain.value = .08; o.connect(g).connect(ctx!.destination); o.start(); o.stop(ctx!.currentTime + .7); };
      beep(); tone = setInterval(beep, 2000);
    } catch {}
    return () => { clearTimeout(limit); clearInterval(tone); ctx?.close(); };
  }, [phase]);

  return <>
    <audio ref={audio} autoPlay />
    {call && mini && phase !== "over" && <div className="callbar">
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setMini(false)}><b className="block truncate">{call.name}</b>
        <small>{phase === "live" ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "Connecting…"} · Tap to return</small></button>
      {phase === "live" && <button type="button" className="chip" aria-pressed={muted} onClick={() => { mic.current?.getAudioTracks().forEach(t => (t.enabled = muted)); setMuted(!muted); }}>{muted ? "Unmute" : "Mute"}</button>}
      <button type="button" className="chip !bg-rose-600" onClick={() => finish("Call ended")}>End</button></div>}
    {call && (!mini || phase === "over") && <div role="dialog" aria-label="Voice call" className="callscreen fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-20 text-center">
      {phase !== "ringing" && phase !== "over" && <button type="button" className="chip absolute left-4 top-[calc(env(safe-area-inset-top)+1rem)]" onClick={() => setMini(true)}>⌄ Minimize</button>}
      <div><h2 className="truncate text-3xl font-bold">{call.name}</h2>
        <p role="status" className="muted mt-2">{phase === "calling" ? "Calling…" : phase === "ringing" ? "Incoming voice call" : phase === "connecting" ? "Connecting…" : phase === "live" ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : call.note}</p></div>
      <span className={`avatar !h-44 !w-44 text-6xl ${phase === "ringing" || phase === "calling" ? "rings" : ""}`}>{photo ? <img src={photo} alt="" className="absolute inset-0 h-full w-full rounded-full object-cover" /> : call.name[0]?.toUpperCase()}</span>
      <div className="flex h-20 gap-10">{phase !== "over" && <>
        {phase === "ringing" && <button className="round bg-emerald-500" onClick={accept}>Accept</button>}
        {phase === "live" && <button className="round bg-white/15" aria-pressed={muted} onClick={() => { mic.current?.getAudioTracks().forEach(t => (t.enabled = muted)); setMuted(!muted); }}>{muted ? "Unmute" : "Mute"}</button>}
        <button className="round bg-rose-600" onClick={() => finish("Call ended")}>{phase === "ringing" ? "Decline" : "End"}</button></>}</div>
    </div>}
  </>;
}
