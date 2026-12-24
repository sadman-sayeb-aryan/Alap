"use client";
// Sends a file straight from one phone to the other. It is never uploaded or stored, and its bytes are not changed.
import { useEffect, useRef, useState } from "react";
import { db } from "../lib";

type Meta = { name: string; size: number; type: string };
type Sig = { kind: "ask" | "ok" | "offer" | "answer" | "no"; job: string; from: string; sdp?: string; why?: string; meta?: Meta };
type Job = { id: string; peer: string; who: string; meta: Meta; out: boolean; phase: "ask" | "wait" | "connecting" | "moving" | "done" | "failed"; got: number; note?: string };
type Sink = { write: (b: Blob) => Promise<void>; close: () => Promise<void>; abort: () => Promise<void> };

const CHUNK = 64 * 1024;
const size = (n: number) => n >= 1e9 ? (n / 1e9).toFixed(2) + " GB" : n >= 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
const gathered = (pc: RTCPeerConnection) => new Promise<void>(done => {
  if (pc.iceGatheringState === "complete") return done();
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") done(); });
  setTimeout(done, 3000);
});
// the database checks that you may reach this person, and stamps who the signal is from
const signal = async (other: string, msg: Omit<Sig, "from">) => await db.rpc("beam_signal", { other, msg }); // a request is only sent once awaited

export default function Beam({ me }: { me: string }) {
  const [job, setJob] = useState<Job>(), [url, setUrl] = useState("");
  const cur = useRef<Job | undefined>(undefined), pc = useRef<RTCPeerConnection | null>(null), file = useRef<File | null>(null);
  const sink = useRef<Sink | null>(null), result = useRef<File | null>(null), timer = useRef<number | undefined>(undefined);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  const set = (j?: Job) => { cur.current = j; setJob(j); };
  const patch = (id: string, c: Partial<Job>) => { if (cur.current?.id === id) set({ ...cur.current, ...c }); };
  const busy = () => !!cur.current && !["done", "failed"].includes(cur.current.phase);
  const waitFor = (ms: number, why: string) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => fail(why), ms); };
  function shut() {
    clearTimeout(timer.current); pc.current?.close(); pc.current = null; file.current = null;
    lock.current?.release().catch(() => {}); lock.current = null;
  }
  function fail(note: string, tell = true) {
    const j = cur.current; if (!j || !busy()) return;
    if (tell) signal(j.peer, { kind: "no", job: j.id, why: j.phase === "ask" ? "Declined" : j.out ? "The sender stopped" : "Stopped by the other person" });
    sink.current?.abort().catch(() => {}); sink.current = null;
    shut(); set({ ...j, phase: "failed", note });
  }
  function clear() {
    if (busy()) fail("Cancelled");
    if (url) URL.revokeObjectURL(url);
    result.current = null; setUrl(""); set();
  }

  function peerFor(id: string) {
    const p = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    p.onconnectionstatechange = () => { if (p.connectionState === "failed" && cur.current?.id === id) fail("The phones couldn’t reach each other. Try both on the same Wi-Fi."); };
    navigator.wakeLock?.request("screen").then(l => { if (pc.current === p) lock.current = l; else l.release(); }).catch(() => {});
    return (pc.current = p);
  }

  async function push(id: string, ch: RTCDataChannel, f: File) {
    ch.bufferedAmountLowThreshold = 1 << 20;
    const step = Math.min(CHUNK, pc.current?.sctp?.maxMessageSize || CHUNK);
    let last = 0;
    try {
      for (let at = 0; at < f.size; at += step) {
        const part = await f.slice(at, at + step).arrayBuffer();
        if (ch.bufferedAmount > 4 << 20) await new Promise<void>(go => { ch.onbufferedamountlow = () => go(); ch.addEventListener("close", () => go()); });
        if (ch.readyState !== "open" || cur.current?.id !== id) return;
        ch.send(part);
        if (Date.now() - last > 250) { last = Date.now(); patch(id, { got: at + part.byteLength }); waitFor(45000, "The transfer stopped moving"); }
      }
    } catch { fail("Couldn’t read or send the file"); }
  }

  async function offer(j: Job) {
    const p = peerFor(j.id), ch = p.createDataChannel("file");
    ch.onopen = () => { patch(j.id, { phase: "moving" }); push(j.id, ch, file.current!); };
    ch.onmessage = e => { if (e.data === "done" && cur.current?.id === j.id) { shut(); patch(j.id, { phase: "done", got: j.meta.size }); } };
    ch.onclose = () => { if (cur.current?.id === j.id) fail("The connection closed before it finished"); };
    waitFor(30000, "Couldn’t connect. Try both on the same Wi-Fi.");
    await p.setLocalDescription(await p.createOffer()); await gathered(p);
    if (pc.current === p) await signal(j.peer, { kind: "offer", job: j.id, sdp: p.localDescription!.sdp });
  }

  async function answer(j: Job, sdp: string) {
    const p = peerFor(j.id);
    p.ondatachannel = ({ channel: ch }) => {
      ch.binaryType = "arraybuffer";
      const blocks: Blob[] = []; let pile: ArrayBuffer[] = [], piled = 0, got = 0, last = 0, writing = Promise.resolve();
      const flush = () => { const b = new Blob(pile); pile = []; piled = 0; const to = sink.current; if (to) writing = writing.then(() => to.write(b)); else blocks.push(b); };
      patch(j.id, { phase: "moving" }); waitFor(45000, "The transfer stopped moving");
      ch.onmessage = async e => {
        const part = e.data as ArrayBuffer; got += part.byteLength; piled += part.byteLength; pile.push(part);
        if (got > j.meta.size) return fail("The file didn’t arrive correctly");
        if (piled >= 8 << 20 || got === j.meta.size) flush();
        if (Date.now() - last > 250) { last = Date.now(); patch(j.id, { got }); waitFor(45000, "The transfer stopped moving"); }
        if (got < j.meta.size) return;
        clearTimeout(timer.current);
        try {
          await writing;
          if (sink.current) { await sink.current.close(); sink.current = null; patch(j.id, { phase: "done", got, note: "Saved to the place you chose" }); }
          else {
            // only media keeps its type, so that nothing received can run as a page
            const type = /^(image\/(?!svg)|video\/|audio\/)/.test(j.meta.type) ? j.meta.type : "application/octet-stream";
            result.current = new File(blocks, j.meta.name, { type }); setUrl(URL.createObjectURL(result.current)); patch(j.id, { phase: "done", got });
          }
          ch.send("done");
        } catch { fail("Couldn’t save the file. Check the free space."); }
      };
      ch.onclose = () => { if (cur.current?.id === j.id && got < j.meta.size) fail("The connection closed before it finished"); };
    };
    waitFor(30000, "Couldn’t connect. Try both on the same Wi-Fi.");
    await p.setRemoteDescription({ type: "offer", sdp });
    await p.setLocalDescription(await p.createAnswer()); await gathered(p);
    if (pc.current === p) await signal(j.peer, { kind: "answer", job: j.id, sdp: p.localDescription!.sdp });
  }

  async function accept() {
    const j = cur.current!;
    // very large files go straight to disk where the browser allows it (computers)
    const pick = (window as unknown as { showSaveFilePicker?: (o: object) => Promise<{ createWritable: () => Promise<Sink> }> }).showSaveFilePicker;
    if (pick && j.meta.size > 2e8) {
      try { sink.current = await (await pick({ suggestedName: j.meta.name })).createWritable(); }
      catch { return; }
    }
    if (cur.current?.id !== j.id || cur.current.phase !== "ask") return;
    patch(j.id, { phase: "connecting" }); waitFor(30000, "No reply from the sender");
    signal(j.peer, { kind: "ok", job: j.id });
  }

  const handle = async (s: Sig) => {
    if (s.kind === "ask") {
      if (busy()) return void signal(s.from, { kind: "no", job: s.job, why: "They’re busy with another file" });
      const who = (await db.from("profiles").select("username,display_name").eq("id", s.from).maybeSingle()).data;
      if (!s.meta || busy()) return;
      if (url) { URL.revokeObjectURL(url); setUrl(""); }
      const meta = { name: String(s.meta.name).slice(0, 200) || "file", size: Number(s.meta.size), type: String(s.meta.type) };
      set({ id: s.job, peer: s.from, who: who?.display_name || who?.username || "Someone", meta, out: false, phase: "ask", got: 0 });
      navigator.vibrate?.(200); waitFor(45000, "The request expired");
      return;
    }
    const j = cur.current;
    if (!j || j.id !== s.job || j.peer !== s.from) return;
    if (s.kind === "no") fail(s.why ?? "Declined", false);
    else if (s.kind === "ok" && j.out && j.phase === "wait") { patch(j.id, { phase: "connecting" }); offer(j).catch(() => fail("Couldn’t connect")); }
    else if (s.kind === "offer" && !j.out && j.phase === "connecting" && !pc.current) answer(j, s.sdp!).catch(() => fail("Couldn’t connect"));
    else if (s.kind === "answer" && j.out) pc.current?.setRemoteDescription({ type: "answer", sdp: s.sdp }).catch(() => fail("Couldn’t connect"));
  };
  const on = useRef({ handle, fail, busy }); on.current = { handle, fail, busy };

  useEffect(() => {
    if (!me) return;
    const ch = db.channel("beam:" + me, { config: { private: true } });
    ch.on("broadcast", { event: "sig" }, ({ payload }) => on.current.handle(payload as Sig));
    db.realtime.setAuth().then(() => ch.subscribe());
    const start = async (e: Event) => {
      const d = (e as CustomEvent<{ peer: string; name: string; file: File }>).detail;
      if (on.current.busy()) return;
      const j: Job = { id: crypto.randomUUID(), peer: d.peer, who: d.name, meta: { name: d.file.name, size: d.file.size, type: d.file.type }, out: true, phase: "wait", got: 0 };
      file.current = d.file; set(j); waitFor(45000, `${d.name} didn’t answer. They need to have Alap open.`);
      const { error } = await signal(d.peer, { kind: "ask", job: j.id, meta: j.meta });
      if (error) on.current.fail("Couldn’t send the request: " + error.message, false);
    };
    const bye = () => on.current.fail("Cancelled");
    addEventListener("alap-beam", start); addEventListener("pagehide", bye);
    return () => { removeEventListener("alap-beam", start); removeEventListener("pagehide", bye); bye(); db.removeChannel(ch); };
  }, [me]);
  // warn before closing the page in the middle of a transfer
  useEffect(() => {
    if (!job || !["connecting", "moving"].includes(job.phase)) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn);
  }, [job?.phase]);

  if (!job) return null;
  const pct = job.meta.size ? Math.floor(job.got / job.meta.size * 100) : 100;
  const share = result.current && navigator.canShare?.({ files: [result.current] });
  return <div role="dialog" aria-label="Direct file transfer" className="beam panel line">
    <b className="block truncate">⚡ {job.meta.name}</b>
    <small className="muted block">{size(job.meta.size)} · {job.out ? "to" : "from"} {job.who}</small>
    <p role="status" className={`text-sm ${job.phase === "failed" ? "text-rose-300" : ""}`}>{
      job.phase === "ask" ? "Wants to send you this file directly" : job.phase === "wait" ? `Waiting for ${job.who} to accept…` : job.phase === "connecting" ? "Connecting…"
        : job.phase === "moving" ? `${job.out ? "Sending" : "Receiving"}… ${pct}%. Keep Alap open.` : job.phase === "done" ? job.note ?? (job.out ? "Delivered ✓" : "Received ✓ Save it before closing.") : job.note}</p>
    {job.phase === "moving" && <progress max={100} value={pct} aria-label="Progress" />}
    <div className="flex flex-wrap justify-end gap-2 text-sm">
      {job.phase === "ask" && <button type="button" className="btn" onClick={accept}>Accept</button>}
      {job.phase === "done" && url && <>{share && <button type="button" className="btn" onClick={() => navigator.share({ files: [result.current!] }).catch(() => {})}>Share / Save</button>}
        <a className={share ? "chip" : "btn"} href={url} download={job.meta.name}>Download</a></>}
      <button type="button" className="chip" onClick={clear}>{job.phase === "ask" ? "Decline" : busy() ? "Cancel" : "Close"}</button>
    </div>
  </div>;
}
