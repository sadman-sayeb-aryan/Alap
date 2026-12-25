"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, PMREMGenerator, Shape, SRGBColorSpace, type Group } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// one conversation, in order: [name, message, time]
const talk = [
  ["Nadia", "Are you free today?", "7:40"],
  ["Aryan", "হ্যাঁ, বলো কী হয়েছে?", "7:41 ✓✓"],
  ["Nadia", "চলো দেখা করি", "7:41"],
  ["Aryan", "Sure! Where?", "7:42 ✓✓"],
  ["Nadia", "The usual place ☕", "7:43"],
  ["Aryan", "আসছি, ১০ মিনিট", "7:43 ✓✓"],
];
// Nadia on the left, Aryan on the right: [x, y] as a share of the screen
const wide: [number, number][] = [[-.36, .3], [.36, .18], [-.36, 0], [.36, -.12], [-.36, -.3], [.36, -.4]];
const small: [number, number][] = [[-.17, .41], [.17, .3], [-.17, -.32], [.17, -.43]];

const slab = (() => {
  const s = new Shape(), x = 1.65, y = .85, r = .42;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
})();
const edge = new Float32Array(slab.getPoints(24).flatMap(p => [p.x * 1.04, p.y * 1.07, 0]));
const accent = (i: number) => i % 2 ? "#ff9452" : "#6f8cff";

function print([name, line, time]: string[], c: string) {
  const el = document.createElement("canvas"); el.width = 990; el.height = 510;
  const g = el.getContext("2d")!;
  g.fillStyle = c; g.beginPath(); g.arc(130, 140, 72, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 72px system-ui"; g.fillText(name[0], 130, 166);
  g.textAlign = "left"; g.font = "700 70px system-ui"; g.fillText(name, 236, 164);
  g.font = "600 82px 'Hind Siliguri', system-ui"; g.fillText(line, 60, 340, 870);
  g.textAlign = "right"; g.fillStyle = "#c6cfee"; g.font = "500 46px system-ui"; g.fillText(time, 930, 446);
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function World({ still }: { still: boolean }) {
  const all = useRef<Group>(null), gl = useThree(s => s.gl), invalidate = useThree(s => s.invalidate);
  const room = useMemo(() => { const m = new PMREMGenerator(gl), t = m.fromScene(new RoomEnvironment(), .04).texture; m.dispose(); return t; }, [gl]);
  const prints = useMemo(() => talk.map((m, i) => print(m, accent(i))), []);
  useEffect(() => () => { room.dispose(); prints.forEach(t => t.dispose()); }, [room, prints]);
  useEffect(() => {
    const redraw = () => invalidate();
    addEventListener("scroll", redraw, { passive: true });
    return () => removeEventListener("scroll", redraw);
  }, [invalidate]);
  useFrame(({ clock, viewport, pointer }) => {
    const t = still ? 99 : clock.elapsedTime, down = scrollY / innerHeight;
    const phone = viewport.aspect < .8, spots = phone ? small : wide;
    // messages arrive one after another, then the chat starts again
    const step = still ? 99 : (t % (spots.length * 1.4 + 5)) / 1.4;
    all.current!.children.forEach((c, i) => {
      const spot = spots[i];
      c.visible = !!spot && step > i;
      if (!c.visible) return;
      const k = Math.min(1, step - i), pop = 1 - Math.pow(1 - k, 3), side = i % 2 ? -1 : 1;
      c.position.set(spot[0] * viewport.width, spot[1] * viewport.height + Math.sin(t * .6 + i * 2) * .08 + down * (.5 + i * .08), (pop - 1) * 4);
      c.scale.setScalar(pop * (phone ? viewport.width * .17 : Math.min(.7, viewport.width / 14.5)));
      c.rotation.set(still ? 0 : -pointer.y * .12, side * .3 + (still ? 0 : pointer.x * .2 + Math.sin(t * .4 + i) * .08), 0);
    });
  });
  return <group ref={all}>{talk.map((_, i) =>
    <group key={i} visible={false}>
      <mesh position={[0, 0, -.12]}>
        <extrudeGeometry args={[slab, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 10, curveSegments: 48 }]} />
        <meshPhysicalMaterial color={i % 2 ? "#6b3a2a" : "#2f4190"} emissive={i % 2 ? "#6b3a2a" : "#2f4190"} emissiveIntensity={.45} metalness={.45} roughness={.14} clearcoat={1} clearcoatRoughness={.05} envMap={room} envMapIntensity={1.3} />
      </mesh>
      <lineLoop position={[0, 0, .14]}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[edge, 3]} /></bufferGeometry>
        <lineBasicMaterial color={accent(i)} toneMapped={false} />
      </lineLoop>
      <mesh position={[0, 0, .16]}><planeGeometry args={[3.3, 1.7]} /><meshBasicMaterial map={prints[i]} transparent depthWrite={false} toneMapped={false} /></mesh>
    </group>)}</group>;
}

export default function Scene({ dim }: { dim: boolean }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 767px)").matches;
  return <div aria-hidden className={`pointer-events-none fixed inset-0 -z-10 ${dim ? "opacity-50" : ""}`}>
    <Canvas dpr={phone ? 1 : [1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 0, 7], fov: 50 }}>
      <ambientLight intensity={1} /><directionalLight position={[3, 4, 6]} intensity={1.8} /><pointLight position={[-5, -2, 3]} intensity={30} color="#7c9cff" />
      <World still={still} />
    </Canvas></div>;
}
