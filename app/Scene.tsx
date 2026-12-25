"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Points } from "three";
import { Lights, Chat, ORANGE, BLUE, TEAL } from "./Talk";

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

// home page: a conversation that grows with each section
function Journey({ still, phone }: { still: boolean; phone: boolean }) {
  const main = useRef<Group>(null), rings = useRef<Group>(null), friends = useRef<Group>(null), pair = useRef<Group>(null), fall = useRef<Group>(null);
  const p = useRef(0), invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    const redraw = () => invalidate();
    addEventListener("scroll", redraw, { passive: true });
    return () => removeEventListener("scroll", redraw);
  }, [invalidate]);
  useFrame(({ clock, viewport, pointer }, dt) => {
    const r = document.querySelector(".story")?.getBoundingClientRect();
    const goal = r ? Math.min(1, Math.max(0, -r.top / (r.height - innerHeight || 1))) : 0;
    p.current = still ? goal : p.current + (goal - p.current) * (1 - Math.exp(-4.5 * dt));
    const at = p.current * 4, t = still ? 0 : clock.elapsedTime;
    const near = (i: number) => Math.max(0, 1 - Math.abs(at - i));
    const root = main.current!.parent!;
    root.position.set(phone ? 0 : viewport.width * .23, phone ? viewport.height * .2 : 0, 0);
    root.scale.setScalar(phone ? Math.min(.55, viewport.width / 7) : Math.min(1, viewport.width / 11));
    root.rotation.set(still ? -.3 : -.3 + pointer.y * .15, still ? 0 : pointer.x * .25, 0);
    main.current!.rotation.y = Math.sin(t * .5) * .25 + Math.sin(at * Math.PI) * .5;
    main.current!.scale.setScalar(Math.max(0, 1 - near(2) * .35 - near(3) - near(4)));
    rings.current!.children.forEach((c, i) => c.scale.setScalar(near(2) * (1 + Math.sin(t * 2.5 - i) * .06)));
    friends.current!.children.forEach((c, i) => { c.position.z = Math.sin(t + i) * .4; });
    friends.current!.scale.setScalar(near(3));
    pair.current!.scale.setScalar(near(4));
    pair.current!.children[0].position.x = -1.2 - (1 - near(4)) * 4;
    pair.current!.children[1].position.x = 1.2 + (1 - near(4)) * 4;
    fall.current!.children.forEach((c, i) => {
      c.position.y = 6 - ((t * (.35 + i % 3 * .12) + i * 1.7 + at * 2) % 12);
      c.rotation.set(t * .4 + i, t * .3, i);
    });
  });
  return <>
    <Lights />
    <group>
      <group ref={main}>
        <group position={[-.9, 1.1, 0]}><Chat c={BLUE} /></group>
        <group position={[.9, -1.1, .6]}><Chat c={ORANGE} turn={1} flip /></group>
      </group>
      <group ref={rings}>{[0, 1, 2].map(i => <mesh key={i}><torusGeometry args={[2.5 + i * .5, .025, 8, 96]} /><meshBasicMaterial color={i % 2 ? "#4fd1c5" : "#ff9452"} /></mesh>)}</group>
      <group ref={friends}>{[0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2 + Math.PI / 2;
        return <group key={i} position={[Math.cos(a) * 2.3, Math.sin(a) * 2.3, 0]} scale={.55}><Chat c={[ORANGE, BLUE, TEAL][i % 3]} turn={i % 2} flip={Math.cos(a) > 0} /></group>; })}</group>
      <group ref={pair}>
        <group position={[-1.2, .5, 0]} scale={.75}><Chat c={BLUE} /></group>
        <group position={[1.2, -.5, .3]} scale={.75}><Chat c={ORANGE} turn={1} flip /></group>
      </group>
    </group>
    <group ref={fall}>{Array.from({ length: phone ? 5 : 10 }, (_, i) =>
      <group key={i} position={[((i * 3.7) % 14) - 7, 0, -4 - i % 4]} scale={.22}><Chat c={[ORANGE, BLUE, TEAL][i % 3]} turn={i % 2} /></group>)}</group>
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
