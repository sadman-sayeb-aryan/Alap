"use client";
// 3D glass message panels that take turns speaking
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { CanvasTexture, PMREMGenerator, Shape, SRGBColorSpace, type Group, type LineBasicMaterial, type Texture, type WebGLRenderer } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const ORANGE = "#ff9452", BLUE = "#4f6fd6", TEAL = "#1a8c82";

const W = 3.3, H = 1.7;
const slab = (() => {
  const s = new Shape(), x = W / 2, y = H / 2, r = .42;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
})();
const edge = new Float32Array(slab.getPoints(24).flatMap(p => [p.x, p.y, 0]));

// reflections from a soft studio room, made once per canvas
const rooms = new WeakMap<WebGLRenderer, Texture>();
function useRoom() {
  const gl = useThree(s => s.gl);
  return useMemo(() => {
    let t = rooms.get(gl);
    if (!t) { const m = new PMREMGenerator(gl); t = m.fromScene(new RoomEnvironment(), .04).texture; m.dispose(); rooms.set(gl, t); }
    return t;
  }, [gl]);
}

// the message printed on each panel
const prints = new Map<string, CanvasTexture>();
function print(c: string, turn: number) {
  const key = c + turn;
  let t = prints.get(key);
  if (!t) {
    const el = document.createElement("canvas"); el.width = 660; el.height = 340;
    const g = el.getContext("2d")!, [name, line, time] = turn ? ["Rafi", "আসছি, একটু দাঁড়াও", "7:42 ✓✓"] : ["Nadia", "See you at seven?", "7:41"];
    g.fillStyle = c; g.beginPath(); g.arc(100, 108, 48, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.font = "600 44px system-ui"; g.textAlign = "center"; g.fillText(name[0], 100, 124);
    g.textAlign = "left"; g.fillText(name, 176, 122);
    g.font = "400 48px 'Hind Siliguri', system-ui"; g.fillStyle = "#e8ecfa"; g.fillText(line, 56, 230, 550);
    g.font = "400 30px system-ui"; g.fillStyle = "#98a3c7"; g.textAlign = "right"; g.fillText(time, 604, 294);
    t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; prints.set(key, t);
  }
  return t;
}

// a glass message panel; turn picks which side of the conversation it is
export function Chat({ c, turn = 0 }: { c: string; turn?: number; flip?: boolean }) {
  const all = useRef<Group>(null), rim = useRef<LineBasicMaterial>(null);
  const room = useRoom(), text = useMemo(() => print(c, turn), [c, turn]);
  useFrame(({ clock }) => {
    const speaking = Math.floor(clock.elapsedTime / 3) % 2 === turn;
    all.current!.position.z += ((speaking ? .25 : 0) - all.current!.position.z) * .04;
    rim.current!.opacity += ((speaking ? 1 : .35) - rim.current!.opacity) * .04;
  });
  return <group ref={all}>
    <mesh position={[0, 0, -.12]}>
      <extrudeGeometry args={[slab, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 10, curveSegments: 48 }]} />
      <meshPhysicalMaterial color="#1b2444" metalness={.55} roughness={.14} clearcoat={1} clearcoatRoughness={.05} envMap={room} envMapIntensity={1.1} transparent opacity={.9} />
    </mesh>
    <lineLoop position={[0, 0, .14]}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[edge, 3]} /></bufferGeometry>
      <lineBasicMaterial ref={rim} color={c} transparent opacity={.5} />
    </lineLoop>
    <mesh position={[0, 0, .15]}><planeGeometry args={[W, H]} /><meshBasicMaterial map={text} transparent depthWrite={false} toneMapped={false} /></mesh>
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
