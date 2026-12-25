"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Points } from "three";

const Mat = ({ c, wire }: { c: string; wire?: boolean }) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={.25} metalness={.45} roughness={.18} wireframe={wire} />;
const Bubble = ({ c }: { c: string }) => <group>
  <mesh scale={[1.25, .95, .55]}><sphereGeometry args={[1, 48, 48]} /><Mat c={c} /></mesh>
  <mesh position={[-.7, -.85, 0]} rotation={[0, 0, 2.5]}><coneGeometry args={[.3, .7, 24]} /><Mat c={c} /></mesh>
  {[-.45, 0, .45].map(x => <mesh key={x} position={[x, 0, .57]}><sphereGeometry args={[.11, 16, 16]} /><meshBasicMaterial color="#fff" /></mesh>)}
</group>;

function World() {
  const g = useRef<Group>(null), stars = useRef<Points>(null), m = useRef({ x: 0, y: 0 });
  const dots = useMemo(() => new Float32Array(900).map(() => (Math.random() - .5) * 18), []);
  useEffect(() => {
    const f = (e: PointerEvent) => { m.current = { x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 }; };
    addEventListener("pointermove", f); return () => removeEventListener("pointermove", f);
  }, []);
  useFrame(({ clock }, d) => {
    const o = g.current!, t = clock.elapsedTime;
    o.rotation.y += (m.current.x * .6 - o.rotation.y) * .04; o.rotation.x += (m.current.y * .4 - o.rotation.x) * .04;
    o.children.forEach((c, i) => {
      c.position.y = c.userData.y + Math.sin(t * .7 + i * 2) * .35;
      if (i < 2) c.rotation.y = Math.sin(t * .5 + i * 3) * .6;
      else { c.rotation.x += d * .15; c.rotation.y += d * .25; }
    });
    stars.current!.rotation.y += d * .02;
  });
  return <>
    <group ref={g}>
      <group position={[-4.3, 1.8, -1]} userData={{ y: 1.8 }}><Bubble c="#2fbf9b" /></group>
      <group position={[4.4, -1.7, -1]} userData={{ y: -1.7 }} scale={.8}><Bubble c="#5b6b82" /></group>
      <mesh position={[3.8, 2.4, -3]} userData={{ y: 2.4 }}><torusKnotGeometry args={[.8, .26, 128, 20]} /><Mat c="#3b4a61" /></mesh>
      <mesh position={[-3.6, -2.4, -2]} userData={{ y: -2.4 }}><torusGeometry args={[1, .32, 24, 64]} /><Mat c="#247a66" /></mesh>
      <mesh position={[0, 2.8, -5]} userData={{ y: 2.8 }}><icosahedronGeometry args={[1.3, 0]} /><Mat c="#2fbf9b" wire /></mesh>
    </group>
    <points ref={stars}><bufferGeometry><bufferAttribute attach="attributes-position" args={[dots, 3]} /></bufferGeometry><pointsMaterial size={.035} color="#8fa3bd" /></points>
  </>;
}
export default function Scene({ dim }: { dim: boolean }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return <div aria-hidden className={`pointer-events-none fixed inset-0 -z-10 ${dim ? "opacity-50" : "opacity-90"}`}>
    <Canvas dpr={[1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 0, 7] }}>
      <ambientLight intensity={.7} /><pointLight position={[3, 3, 4]} intensity={60} color="#dff7ef" /><pointLight position={[-5, -2, 3]} intensity={40} color="#7c9cff" /><World />
    </Canvas></div>;
}
