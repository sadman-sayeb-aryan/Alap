"use client";
import { useEffect, useState } from "react";

export const toast = (text: string) => dispatchEvent(new CustomEvent("alap-toast", { detail: text }));

export default function Toaster() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => { setText((e as CustomEvent<string>).detail); clearTimeout(timer); timer = setTimeout(() => setText(""), 2600); };
    addEventListener("alap-toast", show);
    return () => { removeEventListener("alap-toast", show); clearTimeout(timer); };
  }, []);
  return <div role="status" className="toast-area">{text && <p key={text} className="toast">✓ {text}</p>}</div>;
}
