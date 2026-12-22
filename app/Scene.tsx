"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";
function Shapes() {
  const g = useRef<Group>(null), m = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const f = (e: PointerEvent) => { m.current = { x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 }; };
    addEventListener("pointermove", f); return () => removeEventListener("pointermove", f);
  }, []);
  useFrame((_, d) => {
    const o = g.current!; o.rotation.y += (m.current.x - o.rotation.y) * .03; o.rotation.x += (m.current.y - o.rotation.x) * .03;
    o.children.forEach((c, i) => { c.rotation.x += d * .1 * (i + 1); c.rotation.y += d * .15; });
  });
  return <group ref={g}>{[[-4,2,-2],[4,-1,-1],[2,3,-4],[-3,-3,-3]].map((p, i) =>
    <mesh key={i} position={p as [number, number, number]}>
      {i % 2 ? <torusGeometry args={[1,.3,16,48]} /> : <icosahedronGeometry args={[1.2,0]} />}
      <meshStandardMaterial color={i % 2 ? "#12d6c5" : "#ff3d81"} wireframe={i > 1} metalness={.6} roughness={.2} />
    </mesh>)}</group>;
}
export default function Scene() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return <div className="fixed inset-0 -z-10 opacity-60"><Canvas dpr={[1,1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0,0,7] }}>
    <ambientLight intensity={.6} /><pointLight position={[3,3,4]} intensity={60} color="#ffb627" /><Shapes />
  </Canvas></div>;
}
