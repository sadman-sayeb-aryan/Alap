"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";
import { ask } from "./Extras";

export function PhoneCard({ me }: { me: string }) {
  const [num, setNum] = useState(""), [note, setNote] = useState("");
  useEffect(() => { db.from("phones").select("number").eq("user_id", me).maybeSingle().then(({ data }) => setNum(data?.number ?? "")); }, [me]);
  async function save(p: string) {
    const { error } = await db.rpc("set_phone", { p });
    if (error) return setNote(error.message);
    const { data } = await db.from("phones").select("number").eq("user_id", me).maybeSingle();
    setNum(data?.number ?? ""); setNote("");
  }
  return <>
    <h3 className="group-title">Phone number</h3>
    <button type="button" className="card w-full justify-between text-sm" onClick={async () => { const v = await ask({ title: "Your phone number", fields: ["01XXXXXXXXX"], ok: "Save" }); if (v) save(v[0]); }}>
      <span>{num ? "+" + num : "Add your number"}</span><span className="muted">›</span></button>
    <p className="muted text-xs">People who type your exact number can find you.</p>
    {num && <button type="button" className="accent text-sm underline" onClick={() => save("")}>Remove number</button>}
    {note && <p role="alert" className="text-sm text-rose-300">{note}</p>}
  </>;
}

const faq = [
  ["How do I add a friend?", "Open Friends, press + and type their username or phone number."],
  ["Why can’t I find someone by number?", "They need to add their number in their Profile first. Type the whole number."],
  ["I’m not getting notifications", "Turn on This device under Notifications, and allow notifications in your browser. On iPhone, add Alap to your Home Screen first."],
  ["How do I block someone?", "Open their profile from Friends and choose Block."],
];

export function Help() {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!text.trim()) return;
    setBusy(true);
    const { error } = await db.from("feedback").insert({ message: text.trim() });
    setBusy(false);
    if (error) return setNote("Couldn’t send. Check your connection and try again.");
    setText(""); setNote("Feedback sent. Thank you.");
  }
  return <>
    <h3 className="group-title">Help &amp; Feedback</h3>
    {faq.map(([q, a]) => <details key={q} className="soft rounded-2xl p-3 text-sm"><summary className="cursor-pointer font-semibold">{q}</summary><p className="muted mt-2">{a}</p></details>)}
    <form onSubmit={send} className="space-y-2">
      <textarea className="field w-full text-base" rows={3} maxLength={2000} value={text} onChange={e => { setText(e.target.value); setNote(""); }} placeholder="Report a problem or suggest something" aria-label="Your feedback" />
      <button className="btn" disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send feedback"}</button>
      {note && <p role="status" className="text-sm">{note}</p>}
    </form>
  </>;
}
