"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";

const HMM = /(?<![\p{L}\p{M}])(h+u*m+|হু+ঁ?ম+)(?![\p{L}\p{M}])/giu, SIZE = 10;

// lives in chat details; counts every "Hmm" or "হুম" written in this chat
export function HmmJar({ chat, me, people, last }: { chat: string; me: string; people: { id: string; name: string }[]; last?: string }) {
  const [coins, setCoins] = useState<string[]>([]), [err, setErr] = useState("");
  useEffect(() => {
    db.from("messages").select("sender_id,body").eq("conversation_id", chat).filter("body", "imatch", "h+u*m|হু").order("created_at").then(({ data, error }) => {
      if (error) return setErr("The jar couldn’t be opened. Try again.");
      setErr(""); setCoins(data.flatMap(m => Array<string>(m.body.match(HMM)?.length ?? 0).fill(m.sender_id)));
    });
  }, [chat, last]);
  const count = (list: string[], id: string) => list.filter(x => x === id).length;
  const start = coins.length - coins.length % SIZE, jar = coins.slice(start);
  const full = start ? coins.slice(start - SIZE, start) : [];
  const top = Math.max(0, ...people.map(p => count(full, p.id))), losers = people.filter(p => count(full, p.id) === top);
  return <section className="soft rounded-2xl p-4 text-center">
    <b>🫙 Hmm jar</b>
    <div className="jar" role="img" aria-label={`${jar.length} of ${SIZE} coins`} style={{ background: `linear-gradient(to top,#f5c51844 ${jar.length * 100 / SIZE}%,transparent 0)` }}>{jar.map((id, i) => <i key={i} className={id === me ? "mine-coin" : ""}>🪙</i>)}</div>
    <p className="text-sm">{jar.length} of {SIZE}</p>
    <p className="text-sm">{people.map(p => `${p.name}: ${count(jar, p.id)}`).join(" · ")}</p>
    {top > 0 && <p className="mt-2 text-sm">Last full jar: {losers.length > 1 ? "a tie, share the cha ☕" : `${losers[0].name} owes a cha ☕`}</p>}
    {err && <p role="alert" className="text-sm">{err}</p>}
  </section>;
}
