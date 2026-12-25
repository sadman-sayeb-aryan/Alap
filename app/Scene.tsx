"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Points } from "three";
import { Lights, Chat, ORANGE, BLUE, TEAL } from "./Talk";

const Mat = ({ c, wire }: { c: string; wire?: boolean }) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={.25} metalness={.45} roughness={.18} wireframe={wire} />;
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
      <group position={[-4.3, 1.8, -1]} userData={{ y: 1.8 }}><Chat c="#ff9452" turn={0} /></group>
      <group position={[4.4, -1.7, -1]} userData={{ y: -1.7 }} scale={.8}><Chat c="#4f6fd6" turn={1} /></group>
      <mesh position={[3.8, 2.4, -3]} userData={{ y: 2.4 }}><torusKnotGeometry args={[.8, .26, 128, 20]} /><Mat c="#2c3f86" /></mesh>
      <mesh position={[-3.6, -2.4, -2]} userData={{ y: -2.4 }}><torusGeometry args={[1, .32, 24, 64]} /><Mat c="#1a8c82" /></mesh>
      <mesh position={[0, 2.8, -5]} userData={{ y: 2.8 }}><icosahedronGeometry args={[1.3, 0]} /><Mat c="#ff9452" wire /></mesh>
    </group>
    <points ref={stars}><bufferGeometry><bufferAttribute attach="attributes-position" args={[dots, 3]} /></bufferGeometry><pointsMaterial size={.035} color="#8fa3bd" /></points>
  </>;
}

// home page: message panels floating in depth around the headline
const panels = [ // x, y (as a share of the screen), depth, size, tilt
  [-.36, .24, -.5, .72, .35], [.36, .27, -1.5, .7, -.4], [-.34, -.25, -1.8, .75, .3],
  [.35, -.23, 0, .72, -.3], [-.12, .42, -5, .7, .15], [.14, -.43, -4, .7, -.2],
];
function Journey({ still, phone }: { still: boolean; phone: boolean }) {
  const all = useRef<Group>(null), invalidate = useThree(s => s.invalidate);
  useEffect(() => {
    const redraw = () => invalidate();
    addEventListener("scroll", redraw, { passive: true });
    return () => removeEventListener("scroll", redraw);
  }, [invalidate]);
  useFrame(({ clock, viewport, pointer }) => {
    const t = still ? 0 : clock.elapsedTime, down = scrollY / innerHeight;
    all.current!.children.forEach((c, i) => {
      // phones keep the panels above and below the text
      const [x, y, z, size, tilt] = panels[i];
      c.position.set(x * viewport.width * (phone ? .8 : 1), y * viewport.height * (phone ? 1.05 : 1) + Math.sin(t * .6 + i * 2) * .15 + down * (1.5 - z * .3), z);
      c.scale.setScalar(size * (phone ? Math.min(.6, viewport.width / 6) : Math.min(1, viewport.width / 10)));
      c.rotation.set(still ? 0 : -pointer.y * .15, tilt + (still ? 0 : pointer.x * .25 + Math.sin(t * .4 + i) * .1), 0);
    });
  });
  return <>
    <Lights />
    <group ref={all}>{panels.map((_, i) => <group key={i}><Chat c={[BLUE, ORANGE, TEAL][i % 3]} turn={i % 2} /></group>)}</group>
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
