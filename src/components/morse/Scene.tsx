import { Suspense, useLayoutEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { MorseCard } from "./MorseCard";

function FitCamera() {
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 0.85;
    cam.fov = portrait ? 34 : 26;
    cam.position.set(0, portrait ? 0.04 : 0.1, portrait ? 12.8 : 12.2);
    cam.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

export default function Scene() {
  return (
    <Canvas
      className="absolute inset-0"
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0.1, 12.2], fov: 26 }}
    >
      <color attach="background" args={["#07080c"]} />
      <fog attach="fog" args={["#07080c", 11, 24]} />
      <FitCamera />
      <ambientLight intensity={0.28} />
      <spotLight position={[4, 6, 8]} angle={0.35} penumbra={0.8} intensity={18} color="#ffe7b8" />
      <spotLight position={[-5, 3, 4]} angle={0.5} penumbra={1} intensity={8} color="#7ea4ff" />
      <pointLight position={[0, -2, 4]} intensity={4} color="#ffd27a" />
      <Suspense fallback={null}>
        <Float speed={0.7} rotationIntensity={0.05} floatIntensity={0.1}>
          <MorseCard />
        </Float>
        <ContactShadows position={[0, -3.15, 0]} opacity={0.45} scale={12} blur={2.4} far={6} />
        <Environment resolution={256}>
          <Lightformer
            intensity={3}
            rotation-x={Math.PI / 2}
            position={[0, 4, -2]}
            scale={[10, 10, 1]}
            color="#f1e0b0"
          />
          <Lightformer intensity={1.4} position={[-4, 0, 2]} scale={[4, 8, 1]} color="#8aa4ff" />
          <Lightformer intensity={2} position={[5, 1, 3]} scale={[6, 2, 1]} color="#fff2c8" />
        </Environment>
        <EffectComposer>
          <Bloom intensity={0.5} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur />
          <Vignette darkness={0.38} offset={0.32} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
