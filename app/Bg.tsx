"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
const Scene = dynamic(() => import("./Scene"), { ssr: false });
export default function Bg() { return usePathname().startsWith("/chat") ? null : <Scene />; }
