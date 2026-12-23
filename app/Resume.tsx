"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { db } from "./lib";

// someone who is already logged in goes straight to their chats
export default function Resume() {
  const router = useRouter();
  useEffect(() => { db.auth.getSession().then(({ data }) => { if (data.session) router.replace("/chat"); }); }, []);
  return null;
}
