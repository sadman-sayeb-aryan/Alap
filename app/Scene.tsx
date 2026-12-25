"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Shape, SRGBColorSpace, type Group } from "three";

// solid 3D message cards: [x, y (share of half the screen), depth, tilt]
const cards: [number, number, number, number][] = [
  [-.74, .52, 0, .3], [.74, -.48, 0, -.3], [.73, .55, -.8, -.32], [-.73, -.52, -.8, .32],
];
const onPhone: [number, number][] = [[-.32, .82], [.3, -.84], [.45, .58], [-.45, -.6]];
const people = [
  { name: "Nadia", line: "See you at seven?", time: "7:41", paper: "#ffffff", ink: "#111830", dot: "#3d6bff" },
  { name: "Rafi", line: "আসছি, একটু দাঁড়াও", time: "7:42 ✓✓", paper: "#ff8a3c", ink: "#2a1002", dot: "#2a1002" },
  { name: "Nadia", line: "আচ্ছা, অপেক্ষা করছি", time: "7:43", paper: "#ffffff", ink: "#111830", dot: "#3d6bff" },
  { name: "Rafi", line: "On my way ❤️", time: "7:44 ✓✓", paper: "#ff8a3c", ink: "#2a1002", dot: "#2a1002" },
];

const slab = (() => {
  const s = new Shape(), x = 1.65, y = .85, r = .4;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
})();

function print(p: typeof people[number]) {
  const el = document.createElement("canvas"); el.width = 990; el.height = 510;
  const g = el.getContext("2d")!;
  g.fillStyle = p.dot; g.beginPath(); g.arc(130, 140, 72, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 72px system-ui"; g.fillText(p.name[0], 130, 166);
  g.textAlign = "left"; g.fillStyle = p.ink; g.font = "800 72px system-ui"; g.fillText(p.name, 236, 164);
  g.font = "600 84px 'Hind Siliguri', system-ui"; g.fillText(p.line, 60, 340, 870);
  g.textAlign = "right"; g.globalAlpha = .65; g.font = "500 48px system-ui"; g.fillText(p.time, 930, 446);
  const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function World({ still }: { still: boolean }) {
  const all = useRef<Group>(null), invalidate = useThree(s => s.invalidate);
  const prints = useMemo(() => people.map(print), []);
  useEffect(() => () => prints.forEach(t => t.dispose()), [prints]);
  useEffect(() => {
    const redraw = () => invalidate();
    addEventListener("scroll", redraw, { passive: true });
    return () => removeEventListener("scroll", redraw);
  }, [invalidate]);
  useFrame(({ clock, viewport, pointer }) => {
    const t = still ? 0 : clock.elapsedTime, down = scrollY / innerHeight;
    const phone = viewport.aspect < .8;
    all.current!.children.forEach((c, i) => {
      const [x, y, z, tilt] = cards[i], [px, py] = onPhone[i];
      c.position.set((phone ? px : x) * viewport.width / 2, (phone ? py : y) * viewport.height / 2 + Math.sin(t * .7 + i * 2) * .14 + down * (.5 + i * .12), z);
      c.scale.setScalar(phone ? viewport.width * .15 : Math.min(.74, viewport.width / 14));
      c.rotation.set(still ? 0 : -pointer.y * .15, tilt + (still ? 0 : pointer.x * .25 + Math.sin(t * .5 + i) * .12), tilt * .15);
    });
  });
  return <group ref={all}>{people.map((p, i) =>
    <group key={i}>
      <mesh position={[0, 0, -.2]}>
        <extrudeGeometry args={[slab, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 8, curveSegments: 32 }]} />
        <meshBasicMaterial attach="material-0" color={p.paper} toneMapped={false} />
        <meshStandardMaterial attach="material-1" color={p.paper} roughness={.35} metalness={.2} />
      </mesh>
      <mesh position={[0, 0, .2]}><planeGeometry args={[3.3, 1.7]} /><meshBasicMaterial map={prints[i]} transparent toneMapped={false} /></mesh>
    </group>)}</group>;
}

export default function Scene({ dim }: { dim: boolean }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(max-width: 767px)").matches;
  return <div aria-hidden className={`pointer-events-none fixed inset-0 -z-10 ${dim ? "opacity-50" : ""}`}>
    <Canvas dpr={phone ? 1 : [1, 1.5]} frameloop={still ? "demand" : "always"} camera={{ position: [0, 0, 7], fov: 50 }}>
      <ambientLight intensity={.9} /><directionalLight position={[3, 4, 6]} intensity={2} /><pointLight position={[-5, -2, 3]} intensity={30} color="#7c9cff" />
      <World still={still} />
    </Canvas></div>;
}
