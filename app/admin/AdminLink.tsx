"use client";
import { useEffect, useState } from "react";
import { db } from "../lib";

export default function AdminLink() {
  const [ok, setOk] = useState(false);
  useEffect(() => { db.rpc("is_site_admin").then(({ data }) => setOk(data === true)); }, []);
  return ok ? <button className="card w-full justify-between text-sm" onClick={() => { location.href = "/Alap/admin/"; }}>Admin panel <span className="muted">›</span></button> : null;
}
