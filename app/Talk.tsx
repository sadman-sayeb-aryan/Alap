"use client";
// 3D chat bubbles that take turns "typing"
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Shape, type Group } from "three";

export const ORANGE = "#ff9452", BLUE = "#4f6fd6", TEAL = "#1a8c82";

// turn: which half of the back-and-forth this bubble speaks in
export function Chat({ c, turn = 0, flip }: { c: string; turn?: number; flip?: boolean }) {
  const all = useRef<Group>(null), dots = useRef<Group>(null);
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(-1.1, -.75);
    s.lineTo(-1.35, -1.3); s.lineTo(-.4, -.85); s.lineTo(1, -.85);
    s.quadraticCurveTo(1.6, -.85, 1.6, -.25); s.lineTo(1.6, .35);
    s.quadraticCurveTo(1.6, .95, 1, .95); s.lineTo(-1, .95);
    s.quadraticCurveTo(-1.6, .95, -1.6, .35); s.lineTo(-1.6, -.25);
    s.quadraticCurveTo(-1.6, -.65, -1.1, -.75);
    return s;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, speaking = Math.floor(t / 2.2) % 2 === turn;
    all.current!.scale.setScalar(all.current!.scale.x + ((speaking ? 1.08 : .95) - all.current!.scale.x) * .08);
    dots.current!.children.forEach((d, i) => { d.position.y = .05 + (speaking ? Math.max(0, Math.sin(t * 7 - i * .9)) * .22 : 0); });
  });
  return <group ref={all}>
    <mesh scale={[flip ? -1 : 1, 1, 1]} position={[0, 0, -.2]}>
      <extrudeGeometry args={[shape, { depth: .4, bevelEnabled: true, bevelSize: .12, bevelThickness: .14, bevelSegments: 5, curveSegments: 24 }]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={.22} roughness={.22} metalness={.35} />
    </mesh>
    <group ref={dots}>{[-.6, 0, .6].map(x => <mesh key={x} position={[x, .05, .42]}><sphereGeometry args={[.17, 20, 20]} /><meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={.5} /></mesh>)}</group>
  </group>;
}

export const Lights = () => <><ambientLight intensity={.8} /><directionalLight position={[3, 4, 6]} intensity={1.6} /><pointLight position={[-4, -2, 3]} color="#6f8cff" intensity={25} /></>;

function Sway({ still }: { still: boolean }) {
  const g = useRef<Group>(null);
  useFrame(({ clock, pointer }) => { if (!still) g.current!.rotation.set(-pointer.y * .2, pointer.x * .35 + Math.sin(clock.elapsedTime * .6) * .18, 0); });
  return <group ref={g}>
    <group position={[-.8, .75, 0]} scale={.8}><Chat c={BLUE} /></group>
    <group position={[.9, -.85, .5]} scale={.8}><Chat c={ORANGE} turn={1} flip /></group>
  </group>;
}

// used beside the sign-in form
export default function Talk() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return <Canvas dpr={[1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 0, 6], fov: 50 }}>
    <Lights /><Sway still={still} />
  </Canvas>;
}
