"use client";
// npm i three @react-three/fiber @react-three/drei && npm i -D @types/three
// Real 3D: your GLB product/logo on a lit stage. Load it lazily, over a poster image:
//   const Hero3D = dynamic(() => import("./Hero3D"), { ssr: false });
// Compress the model first: npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Center, ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import type { Group } from "three";

function Model({ src }: { src: string }) {
  const { scene } = useGLTF(src);
  const g = useRef<Group>(null);
  useFrame((s, dt) => { // mutate refs here; setState in useFrame re-renders React 60 times a second
    if (!g.current) return;
    const k = 1 - Math.exp(-4 * dt);
    g.current.rotation.y += (s.pointer.x * 0.5 - g.current.rotation.y) * k;
    g.current.rotation.x += (-s.pointer.y * 0.15 - g.current.rotation.x) * k;
  });
  return <group ref={g}><Center><primitive object={scene} /></Center></group>;
}

export default function Hero3D({ src }: { src: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [ok, setOk] = useState(false), [seen, setSeen] = useState(true);
  useEffect(() => {
    setOk(!matchMedia("(prefers-reduced-motion: reduce)").matches && (navigator.hardwareConcurrency || 2) >= 4);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className="size-full" aria-hidden>
      {ok && <Canvas dpr={[1, 1.5]} frameloop={seen ? "always" : "never"} camera={{ position: [0, 0.6, 4], fov: 35 }}>
        <Suspense fallback={null}>
          <Model src={src} />
          <ContactShadows position={[0, -1, 0]} opacity={0.5} blur={2.5} frames={1} />
          {/* studio lights built in code: no HDR file to download */}
          <Environment resolution={128}><Lightformer intensity={3} position={[0, 4, 2]} scale={[6, 2, 1]} /><Lightformer intensity={1.5} position={[-4, 1, 2]} scale={[2, 4, 1]} /></Environment>
        </Suspense>
      </Canvas>}
    </div>
  );
}
