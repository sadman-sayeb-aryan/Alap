"use client";
import { useEffect, useState } from "react";
// @ts-ignore: no type package installed for react-dom
import { createPortal } from "react-dom";
import { db } from "../lib";
import { ask } from "./Extras";

export const WORD = "🪙 Jar word\n";
const SIZE = 10, BASE = "h+u*m+|হু+ঁ?ম+";
type Props = { chat: string; me: string; people: { id: string; name: string }[]; last?: string };
type Vote = { user_id: string; option: number };
// a word counts once everyone else in the chat has agreed
const agreed = (sender: string, votes: Vote[], members: number) => votes.filter(v => v.user_id !== sender && v.option === 1).length >= Math.max(1, members - 1);

function useJar({ chat, me, people, last }: Props) {
  const [data, setData] = useState<{ coins: { by: string; word: string }[]; words: string[] }>();
  useEffect(() => {
    if (!people.length) return;
    (async () => {
      const asked = await db.from("messages").select("sender_id,body,created_at,votes(user_id,option)").eq("conversation_id", chat).like("body", WORD + "%");
      if (!asked.data) return;
      const added = asked.data.filter(m => agreed(m.sender_id, m.votes, people.length)).map(m => ({ word: m.body.slice(WORD.length), since: m.created_at }));
      const safe = added.map(a => a.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const found = await db.from("messages").select("sender_id,body,created_at").eq("conversation_id", chat).filter("body", "imatch", ["h+u*m", "হু", ...safe].join("|")).order("created_at");
      if (!found.data) return;
      const match = new RegExp(`(?<![\\p{L}\\p{M}])(${[BASE, ...safe].join("|")})(?![\\p{L}\\p{M}])`, "giu");
      const coins = found.data.filter(m => !m.body.startsWith(WORD)).flatMap(m => ((m.body.match(match) ?? []) as string[])
        .filter(w => new RegExp(`^(${BASE})$`, "i").test(w) || added.some(a => a.word.toLowerCase() === w.toLowerCase() && m.created_at > a.since))
        .map(word => ({ by: m.sender_id, word })));
      setData({ coins, words: [...new Set(added.map(a => a.word))] });
    })();
  }, [chat, last, people.length]);
  const coins = data?.coins, all = coins?.map(c => c.by) ?? [], rounds = Math.floor(all.length / SIZE), start = rounds * SIZE;
  const count = (list: string[], id: string) => list.filter(x => x === id).length;
  const full = all.slice(start - SIZE, start), top = Math.max(0, ...people.map(p => count(full, p.id)));
  const losers = people.filter(p => count(full, p.id) === top), other = people.find(p => p.id !== me)?.name;
  const owes = !rounds ? "" : losers.length > 1 ? "It’s a tie. Share the cha!" : losers[0]?.id === me ? (people.length === 2 ? `You owe ${other} a cha!` : "You owe a cha!") : people.length === 2 ? `${losers[0]?.name} owes you a cha!` : `${losers[0]?.name} owes a cha!`;
  return { ready: !!coins, words: data?.words ?? [], jar: coins?.slice(start) ?? [], rounds, owes, count };
}

export function HmmJar(props: Props) {
  const { jar, rounds, owes, count, words } = useJar(props), [err, setErr] = useState("");
  async function suggest() {
    const word = (await ask({ title: "Add a word to the jar", fields: ["Word or short phrase"], ok: "Ask to add" }))?.[0]?.trim();
    if (!word) return;
    if (word.length > 20) return setErr("Keep it to 20 letters or fewer.");
    const { error } = await db.from("messages").insert({ conversation_id: props.chat, body: WORD + word });
    setErr(error ? error.message : "Sent. It counts once they agree.");
  }
  return <section className="jar-card">
    <div className="jar-lid" />
    <div className="jar" role="img" aria-label={`${jar.length} of ${SIZE} coins`}>
      {jar.map((c, i) => <i key={i} className={c.by === props.me ? "coin" : "coin rose"} style={{ animationDelay: i * 60 + "ms", rotate: (i % 3 - 1) * 12 + "deg" }}>{Array.from(c.word).slice(0, 4).join("")}</i>)}
    </div>
    <div className="jar-bar"><i style={{ width: jar.length * 100 / SIZE + "%" }} /></div>
    <p className="text-sm">{SIZE - jar.length} more until someone owes a cha</p>
    <div className="flex justify-center gap-2 text-sm">{props.people.map(p => <span key={p.id} className="jar-score"><i className={p.id === props.me ? "dot" : "dot rose"} />{p.name} <b>{count(jar.map(c => c.by), p.id)}</b></span>)}</div>
    <p className="text-xs opacity-80">Counting: {["Hmm", "হুম", ...words].join(", ")}</p>
    <button type="button" className="chip" onClick={suggest}>+ Add a word</button>
    {err && <p role="status" className="text-xs">{err}</p>}
    {!!rounds && <p className="text-sm opacity-80">Last jar: {owes}</p>}
  </section>;
}

// pops up once on each phone every time the jar fills
export function ChaPop(props: Props) {
  const { ready, rounds, owes } = useJar(props), [open, setOpen] = useState(false);
  const key = "cha:" + props.chat;
  useEffect(() => {
    if (!ready || !props.people.length) return;
    try {
      const seen = Number(localStorage.getItem(key) ?? 0);
      if (rounds > seen) setOpen(true);
      localStorage.setItem(key, String(rounds));
    } catch {}
  }, [ready, rounds]);
  if (!open) return null;
  return createPortal(<div className="overlay cha-back" onClick={() => setOpen(false)}>
    {Array.from({ length: 18 }, (_, i) => <i key={i} aria-hidden className="coin rain" style={{ left: (i * 37) % 95 + "%", animationDelay: (i % 9) * .25 + "s" }}>হুম</i>)}
    <div role="dialog" aria-label="The jar is full" className="cha-card" onClick={e => e.stopPropagation()}>
      <div className="cup" aria-hidden><i /><i /><i />☕</div>
      <p className="text-sm">The jar is full!</p>
      <h2>{owes}</h2>
      <button type="button" autoFocus onClick={() => setOpen(false)}>ঠিক আছে</button>
    </div>
  </div>, document.body);
}

export function WordCard({ body, sender, votes, me, members, vote }: { body: string; sender: string; votes: Vote[]; me: string; members: number; vote: (k: number) => void }) {
  const yes = agreed(sender, votes, members), mine = votes.find(v => v.user_id === me)?.option;
  return <div className="min-w-48 space-y-1 text-center">
    <small>🪙 New word for the jar</small><b className="block text-lg">{body.slice(WORD.length)}</b>
    {yes ? <small>✓ Agreed. It counts now.</small> : sender === me ? <small>Waiting for them to agree…</small>
      : <span className="flex justify-center gap-2">{["Agree", "No"].map((t, i) => <button key={t} type="button" aria-pressed={mine === i + 1} className={mine === i + 1 ? "btn" : "chip"} onClick={e => { e.stopPropagation(); vote(i + 1); }}>{t}</button>)}</span>}
  </div>;
}
