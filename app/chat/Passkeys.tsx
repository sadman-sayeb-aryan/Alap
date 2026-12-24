"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";
import { ask } from "./Extras";

type Key = { id: string; friendly_name?: string; created_at: string };

export function PasskeyCard() {
  const [keys, setKeys] = useState<Key[]>([]), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [able, setAble] = useState(false);
  const load = () => db.auth.passkey.list().then(({ data }) => setKeys(data ?? []));
  useEffect(() => { setAble(!!window.PublicKeyCredential); load(); }, []);
  async function add() {
    setBusy(true); setNote("");
    const { error } = await db.auth.registerPasskey();
    setBusy(false);
    if (error) return setNote(/abort|not ?allowed|cancel/i.test(error.name + error.message) ? "Cancelled." : error.message);
    setNote("Done. Next time, sign in with your fingerprint or face."); load();
  }
  async function remove(id: string) {
    if (!await ask({ title: "Remove this passkey?", ok: "Remove" })) return;
    const { error } = await db.auth.passkey.delete({ passkeyId: id });
    if (error) return setNote(error.message);
    setNote(""); load();
  }
  return <>
    <h3 className="group-title">Fingerprint or face sign-in</h3>
    {keys.map((k, i) => <div key={k.id} className="card w-full justify-between text-sm">
      <span>🔑 {k.friendly_name || `Passkey ${i + 1}`}<small className="muted block">Added {new Date(k.created_at).toLocaleDateString()}</small></span>
      <button type="button" className="accent underline" onClick={() => remove(k.id)}>Remove</button></div>)}
    <button type="button" className="card w-full justify-between text-sm" disabled={busy || !able} onClick={add}><span>{busy ? "Waiting for your device…" : "Add a passkey on this device"}</span><span className="muted">＋</span></button>
    <p className="muted text-xs">{able ? "Your fingerprint or face never leaves your device. Your password still works too." : "This browser doesn’t support passkeys."}</p>
    {note && <p role="status" className="text-sm">{note}</p>}
  </>;
}
