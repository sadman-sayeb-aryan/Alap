"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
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
      <group position={[-4.3, 1.8, -1]} userData={{ y: 1.8 }}><Bubble c="#ff9452" /></group>
      <group position={[4.4, -1.7, -1]} userData={{ y: -1.7 }} scale={.8}><Bubble c="#4f6fd6" /></group>
      <mesh position={[3.8, 2.4, -3]} userData={{ y: 2.4 }}><torusKnotGeometry args={[.8, .26, 128, 20]} /><Mat c="#2c3f86" /></mesh>
      <mesh position={[-3.6, -2.4, -2]} userData={{ y: -2.4 }}><torusGeometry args={[1, .32, 24, 64]} /><Mat c="#1a8c82" /></mesh>
      <mesh position={[0, 2.8, -5]} userData={{ y: 2.8 }}><icosahedronGeometry args={[1.3, 0]} /><Mat c="#ff9452" wire /></mesh>
    </group>
    <points ref={stars}><bufferGeometry><bufferAttribute attach="attributes-position" args={[dots, 3]} /></bufferGeometry><pointsMaterial size={.035} color="#8fa3bd" /></points>
  </>;
}

// home page: the camera flies through five stations as you scroll
const GAP = 9;
function Journey({ still, phone }: { still: boolean; phone: boolean }) {
  const all = useRef<Group>(null), p = useRef(0), mouse = useRef(0);
  const invalidate = useThree(s => s.invalidate);
  const dots = useMemo(() => new Float32Array(phone ? 600 : 1500).map((_, i) => i % 3 === 2 ? 8 - Math.random() * 52 : (Math.random() - .5) * 20), [phone]);
  useEffect(() => {
    const move = (e: PointerEvent) => { mouse.current = e.clientX / innerWidth - .5; };
    const redraw = () => invalidate();
    addEventListener("pointermove", move); addEventListener("scroll", redraw, { passive: true });
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", redraw); };
  }, [invalidate]);
  useFrame(({ clock, camera, viewport }, dt) => {
    const r = document.querySelector(".story")?.getBoundingClientRect();
    const goal = r ? Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1))) : 0;
    p.current = still ? goal : p.current + (goal - p.current) * (1 - Math.exp(-4.5 * dt));
    const at = p.current * 4, t = still ? 0 : clock.elapsedTime;
    camera.position.set(Math.sin(at * Math.PI / 2) * .8 + (still ? 0 : mouse.current), 0, 7 - at * GAP);
    camera.lookAt(0, 0, camera.position.z - 7);
    const side = phone ? 0 : Math.min(3.1, 7 * Math.tan(25 * Math.PI / 180) * viewport.aspect * .48);
    all.current!.children.forEach((station, i) => {
      station.position.x = side;
      station.rotation.y = Math.sin(t * .4 + i) * .3;
      station.children.forEach((c, j) => {
        c.position.y = c.userData.y + Math.sin(t * .9 + j * 1.7) * .14;
        if (c.userData.ring) c.scale.setScalar(1 + Math.sin(t * 2.4 - j) * .09);
        // the two friends start apart and meet at the end
        if (c.userData.side) c.position.x = c.userData.side * (i === 4 ? 1 + Math.max(0, 4 - at) * 2 : 2.4);
      });
    });
  });
  const place = (i: number): [number, number, number] => [0, phone ? -2.3 : i === 4 ? -2 : 0, -i * GAP];
  const small = phone ? .45 : 1;
  const bubble = (key: number, c: string, x: number, y: number, z: number, s: number, side?: number) =>
    <group key={key} position={[x, y, z]} scale={side === -1 ? [-s, s, s] : s} userData={{ y, side }}><Bubble c={c} /></group>;
  return <>
    <fog attach="fog" args={["#080c1c", 8, 19]} />
    <pointLight position={[-5, 3, 4]} color="#ffb48a" intensity={30} distance={60} />
    <group ref={all}>
      <group position={place(0)} scale={small}>{bubble(0, "#ff9452", -2.4, 1.7, 0, .7, 1)}{bubble(1, "#4f6fd6", 2.4, -1.7, -.5, .6, -1)}</group>
      <group position={place(1)} scale={small}>{[0, 1, 2, 3].map(j => bubble(j, j % 2 ? "#ff9452" : "#4f6fd6", j % 2 ? 2.3 : -2.3, 2.1 - j * 1.4, -j * .4, .5))}</group>
      <group position={place(2)} scale={small}>{[0, 1, 2, 3].map(j =>
        <mesh key={j} position={[0, 0, -j * .5]} userData={{ y: 0, ring: true }}><torusGeometry args={[1.6 + j * .45, .05, 12, 96]} /><Mat c={j % 2 ? "#1a8c82" : "#ff9452"} /></mesh>)}</group>
      <group position={place(3)} scale={small}>{[0, 1, 2, 3, 4, 5].map(j => { const a = j / 6 * Math.PI * 2;
        return bubble(j, ["#ff9452", "#4f6fd6", "#1a8c82"][j % 3], Math.cos(a) * 2.5, Math.sin(a) * 2.3, Math.sin(a * 2) * .6, .45); })}</group>
      <group position={place(4)} scale={small}>{bubble(0, "#ff9452", -1, 0, 0, .65, 1)}{bubble(1, "#4f6fd6", 1, 0, 0, .65, -1)}</group>
    </group>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[dots, 3]} /></bufferGeometry><pointsMaterial size={.045} color="#ffc9a3" /></points>
  </>;
}
export default function Scene({ dim, home }: { dim: boolean; home: boolean }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 767px)").matches;
  return <div aria-hidden className={`pointer-events-none fixed inset-0 -z-10 ${dim ? "opacity-50" : "opacity-90"}`}>
    <Canvas key={home ? "home" : "other"} dpr={phone ? 1 : [1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 0, 7], fov: home ? 50 : 75 }}>
      <ambientLight intensity={.7} /><pointLight position={[3, 3, 4]} intensity={60} color="#ffe6d5" /><pointLight position={[-5, -2, 3]} intensity={40} color="#7c9cff" />{home ? <Journey still={still} phone={phone} /> : <World />}
    </Canvas></div>;
}
