"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, PMREMGenerator, Shape, SRGBColorSpace, type Group } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// one conversation, in order: [name, message, time]
const talk = [
  ["Aryan", "Are you free today?", "7:40"],
  ["Nadia", "হ্যাঁ, বলো", "7:41 ✓✓"],
  ["Aryan", "চলো দেখা করি", "7:41"],
  ["Nadia", "Sure!", "7:42 ✓✓"],
];
// Aryan on the left, Nadia on the right: [x, y] as a share of the screen
const wide: [number, number][] = [[-.36, .24], [.36, .08], [-.36, -.14], [.36, -.3]];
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

// a small man or woman inside the round badge (centre 130,140, radius 72)
function person(g: CanvasRenderingContext2D, woman: boolean, badge: string) {
  const dot = (x: number, y: number, r: number, from = 0, to = Math.PI * 2) => { g.beginPath(); g.arc(x, y, r, from, to); g.fill(); };
  g.save(); g.beginPath(); g.arc(130, 140, 72, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#fff";
  if (woman) { // long hair falling to the shoulders
    g.beginPath(); g.moveTo(88, 166); g.bezierCurveTo(92, 140, 86, 82, 130, 80); g.bezierCurveTo(174, 82, 168, 140, 172, 166); g.quadraticCurveTo(130, 180, 88, 166); g.fill();
    g.fillStyle = badge; dot(130, 127, 30); // gap between hair and face
    g.fillStyle = "#fff"; dot(130, 130, 24);
    // side-swept fringe, kept inside the outline of the face
    g.save(); g.beginPath(); g.arc(130, 130, 25, 0, Math.PI * 2); g.clip(); g.fillStyle = badge;
    g.beginPath(); g.moveTo(100, 122); g.quadraticCurveTo(132, 124, 147, 106); g.quadraticCurveTo(150, 119, 160, 124); g.lineTo(160, 100); g.lineTo(100, 100); g.closePath();
    g.fill(); g.restore();
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(84, 214); g.bezierCurveTo(90, 176, 108, 164, 130, 164); g.bezierCurveTo(152, 164, 170, 176, 176, 214); g.fill();
    g.fillStyle = badge; g.beginPath(); g.moveTo(116, 164); g.lineTo(130, 186); g.lineTo(144, 164); g.fill();
  } else { // short hair, broad shoulders, collar and tie
    dot(130, 124, 27);
    // hair swept to one side, sitting just above the face
    g.beginPath(); g.moveTo(101, 128); g.bezierCurveTo(94, 90, 122, 80, 146, 88); g.bezierCurveTo(164, 92, 164, 112, 158, 128); g.lineTo(153, 115); g.bezierCurveTo(140, 104, 120, 114, 107, 110); g.closePath(); g.fill();
    g.strokeStyle = badge; g.lineWidth = 4; g.beginPath(); g.moveTo(107, 111); g.bezierCurveTo(120, 115, 140, 105, 153, 116); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.moveTo(72, 214); g.lineTo(74, 188); g.quadraticCurveTo(80, 162, 112, 158); g.lineTo(148, 158); g.quadraticCurveTo(180, 162, 186, 188); g.lineTo(188, 214); g.fill();
    g.fillStyle = badge; g.beginPath(); g.moveTo(125, 159); g.lineTo(135, 159); g.lineTo(133, 169); g.lineTo(139, 196); g.lineTo(130, 208); g.lineTo(121, 196); g.lineTo(127, 169); g.fill();
  }
  g.restore();
}

function print([name, line, time]: string[], c: string) {
  const el = document.createElement("canvas"); el.width = 990; el.height = 510;
  const g = el.getContext("2d")!;
  g.fillStyle = c; g.beginPath(); g.arc(130, 140, 72, 0, Math.PI * 2); g.fill();
  person(g, name === "Nadia", c); g.fillStyle = "#fff";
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
