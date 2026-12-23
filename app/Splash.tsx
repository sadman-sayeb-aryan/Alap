"use client";
import { useEffect, useState } from "react";

// Opening animation. CSS only, so it plays at once and always clears itself.
export default function Splash() {
  const [run, setRun] = useState(0);
  // phones often keep a "closed" app asleep, so play again after a minute away
  useEffect(() => {
    let left = 0;
    const seen = () => { if (document.hidden) left = Date.now(); else if (left && Date.now() - left > 60000) setRun(n => n + 1); };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);
  return <div key={run} className="splash" aria-hidden>
    <div className="splash-stage">
      <span className="splash-say left"><i /><i /><i /></span>
      <span className="splash-say right"><i /><i /><i /></span>
      <img src="/Alap/icon-512.png" alt="" />
    </div>
    <b>{"আলাপ".normalize()}</b>
    <small>Good talk starts here.</small>
  </div>;
}
