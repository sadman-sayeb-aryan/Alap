"use client";
// 3D shiuli flower. "bloom" goes from 0 (bud) to 1 (open).
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

export function Shiuli({ bloom }: { bloom: () => number }) {
  const petals = useRef<Group>(null), now = useRef(.2);
  useFrame((_, dt) => {
    now.current += (bloom() - now.current) * Math.min(1, dt * 4);
    petals.current?.children.forEach(p => { p.children[0].rotation.x = (1 - now.current) * 1.35 + .18; });
  });
  return <group>
    <group ref={petals}>{Array.from({ length: 7 }, (_, i) =>
      <group key={i} rotation={[0, 0, i / 7 * Math.PI * 2]}><group>
        <mesh position={[0, 1.05, 0]} rotation={[0, .35, 0]} scale={[.46, 1, .1]}><sphereGeometry args={[1, 32, 32]} /><meshStandardMaterial color="#fff8f0" emissive="#ffd9c2" emissiveIntensity={.22} roughness={.4} metalness={.1} /></mesh>
      </group></group>)}</group>
    <mesh><sphereGeometry args={[.42, 32, 32]} /><meshStandardMaterial color="#ff8a3c" emissive="#ff6a1a" emissiveIntensity={.5} roughness={.35} /></mesh>
    <mesh position={[0, 0, .2]}><torusGeometry args={[.3, .08, 16, 48]} /><meshStandardMaterial color="#ffb15c" emissive="#ff8a3c" emissiveIntensity={.4} /></mesh>
    <mesh position={[0, 0, -.8]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.2, .08, 1.5, 24]} /><meshStandardMaterial color="#f0701f" /></mesh>
  </group>;
}

export const Lights = () => <><ambientLight intensity={.8} /><directionalLight position={[3, 4, 6]} intensity={1.6} /><pointLight position={[-4, -2, 3]} color="#6f8cff" intensity={25} /></>;

function Spin({ children, still }: { children: React.ReactNode; still: boolean }) {
  const g = useRef<Group>(null), m = useRef({ x: 0, y: 0 });
  useFrame(({ clock, pointer }) => {
    if (still || !g.current) return;
    m.current.x += (pointer.x - m.current.x) * .05; m.current.y += (pointer.y - m.current.y) * .05;
    g.current.rotation.set(-.35 - m.current.y * .35, m.current.x * .5 + Math.sin(clock.elapsedTime * .5) * .2, clock.elapsedTime * .12);
  });
  return <group ref={g} rotation={[-.35, 0, 0]}>{children}</group>;
}

// used beside the sign-in form
export default function Flower({ bloom }: { bloom: number }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return <Canvas key={still ? bloom : 0} dpr={[1, 1.5]} camera={{ position: [0, 0, 6], fov: 50 }}>
    <Lights /><Spin still={still}><Shiuli bloom={() => bloom} /></Spin>
  </Canvas>;
}
