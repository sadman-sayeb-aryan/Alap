"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
export default function Bg() { const chat = usePathname().startsWith("/chat");
  // no 3D behind chats on phones: saves battery and keeps scrolling smooth
  if (chat && typeof window !== "undefined" && matchMedia("(max-width: 767px)").matches) return null;
  return <Scene dim={chat} />; }
