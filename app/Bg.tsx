"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
const Talk = dynamic(() => import("./Talk3d"), { ssr: false });
export default function Bg() { const path = usePathname(), chat = path.startsWith("/chat");
  // no 3D behind chats on phones: saves battery and keeps scrolling smooth
  // decided after loading, so the server and the phone render the same first page
  const [show, setShow] = useState(false);
  useEffect(() => setShow(!(chat && matchMedia("(max-width: 767px)").matches)), [chat]);
  if (!show) return null;
  return chat ? <Scene dim /> : <Talk dim={false} />; }
