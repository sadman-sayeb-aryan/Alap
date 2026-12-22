"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
export default function Bg() { return <Scene dim={usePathname().startsWith("/chat")} />; }
