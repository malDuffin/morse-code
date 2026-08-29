import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line, RoundedBox, Text } from "@react-three/drei";
import * as THREE from "three";
import { CARD, KOCH_LETTERS, NODES, TRACES, type MorseNode, type Shape } from "@/lib/morse/data";
import { GLOW, GLOW_HOT, GOLD, HINT, LED_OFF, MISS, PCB } from "@/lib/morse/theme";
import { playCode, resumeAudio } from "@/lib/morse/audio";
import { useMorse } from "@/store/morse";

const faceZ = CARD.depth / 2 + 0.012;

export function MorseCard() {
  const group = useRef<THREE.Group>(null);
  const trail = useMorse((s) => s.trail);
  const current = useMorse((s) => s.current);
  const flash = useMorse((s) => s.flash);
  const keyDown = useMorse((s) => s.keyDown);
  const labels = useMorse((s) => s.labels);
  const hints = useMorse((s) => s.hints);
  const target = useMorse((s) => s.target);
  const mode = useMorse((s) => s.mode);
  const kochUnlocked = useMorse((s) => s.kochUnlocked);


  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const d = Math.min(delta, 0.1);
    if (!group.current) return;
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      Math.sin(t * 0.2) * 0.015,
      4,
      d,
    );
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, 0.018, 4, d);
  });

  const activeSet = useMemo(() => new Set(trail), [trail]);
  const unlocked = useMemo(() => new Set(KOCH_LETTERS.slice(0, kochUnlocked)), [kochUnlocked]);

  return (
    <group ref={group} scale={0.86} position={[0, 0.18, 0]}>
      <RoundedBox
        args={[CARD.width + 0.1, CARD.height + 0.1, CARD.depth + 0.024]}
        radius={CARD.radius + 0.03}
        smoothness={6}
        position={[0, 0, -0.01]}
      >
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.2} envMapIntensity={1.4} />
      </RoundedBox>

      <RoundedBox args={[CARD.width, CARD.height, CARD.depth]} radius={CARD.radius} smoothness={8}>
        <meshPhysicalMaterial
          color={PCB}
          metalness={0.22}
          roughness={0.38}
          clearcoat={0.9}
          clearcoatRoughness={0.18}
          envMapIntensity={0.85}
        />
      </RoundedBox>

      <Title />
      <Antenna active={activeSet.has("ROOT") || keyDown} />
      <Hole />
      <Speaker glow={keyDown} />

      {TRACES.map(([a, b], i) => (
        <Trace key={i} a={a} b={b} on={activeSet.has(a) && activeSet.has(b)} />
      ))}

      {Object.values(NODES).map((node) => {
        if (node.id === "ROOT") return null;
        const onTrail = activeSet.has(node.id);
        const selected = current === node.id;
        const isTarget =
          hints &&
          (mode === "challenge" || mode === "drill" || mode === "koch" || mode === "duel") &&
          target === node.id;
        const locked =
          mode === "koch" && node.letter && !unlocked.has(node.letter as (typeof KOCH_LETTERS)[number]);
        return (
          <LetterNode
            key={node.id}
            node={node}
            onTrail={onTrail}
            selected={selected}
            isTarget={Boolean(isTarget)}
            flash={selected ? flash : null}
            labels={labels && !locked}
            locked={Boolean(locked)}
          />
        );
      })}
    </group>
  );
}

function Title() {
  const props = {
    fontSize: 0.19,
    color: GOLD,
    letterSpacing: 0.14,
    anchorX: "center" as const,
    anchorY: "middle" as const,
    outlineWidth: 0.004,
    outlineColor: "#5a4318",
  };
  return (
    <group position={[0, 2.38, faceZ]}>
      <Text position={[-1.18, 0, 0]} {...props}>
        MORSE
      </Text>
      <Text position={[1.12, 0, 0]} {...props}>
        CODE
      </Text>
    </group>
  );
}

function Antenna({ active }: { active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, delta) => {
    const mat = ref.current?.material as THREE.MeshStandardMaterial | undefined;
    if (!mat) return;
    const pulse = 0.25 + Math.sin(clock.elapsedTime * 2.2) * 0.08;
    mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, active ? 1.15 : pulse, 8, Math.min(delta, 0.1));
  });
  return (
    <group position={[NODES.ROOT.pos[0], NODES.ROOT.pos[1], faceZ]}>
      <mesh ref={ref} position={[0, 0.08, 0.01]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.075, 0.17, 4]} />
        <meshStandardMaterial color={GOLD} metalness={0.9} roughness={0.22} emissive={GLOW} emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, -0.03, 0.01]}>
        <boxGeometry args={[0.04, 0.09, 0.02]} />
        <meshStandardMaterial color={GOLD} metalness={0.95} roughness={0.22} />
      </mesh>
    </group>
  );
}

function Hole() {
  return (
    <group position={[1.72, 2.42, faceZ]}>
      <mesh>
        <circleGeometry args={[0.088, 24]} />
        <meshStandardMaterial color="#050506" metalness={0.15} roughness={0.65} />
      </mesh>
      <mesh>
        <ringGeometry args={[0.086, 0.11, 28]} />
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.2} />
      </mesh>
    </group>
  );
}

function Speaker({ glow }: { glow: boolean }) {
  return (
    <group position={[0, -2.52, faceZ]}>
      {[0.095, 0.07, 0.045].map((r) => (
        <mesh key={r} rotation={[0, 0, 0]}>
          <ringGeometry args={[r - 0.012, r, 24]} />
          <meshStandardMaterial
            color={GOLD}
            metalness={0.95}
            roughness={0.22}
            emissive={GLOW}
            emissiveIntensity={glow ? 1.1 : 0.12}
          />
        </mesh>
      ))}
      <mesh>
        <circleGeometry args={[0.028, 16]} />
        <meshStandardMaterial
          color={GOLD}
          metalness={0.95}
          roughness={0.22}
          emissive={GLOW}
          emissiveIntensity={glow ? 1.5 : 0.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Trace({ a, b, on }: { a: string; b: string; on: boolean }) {
  const pa = NODES[a]!.pos;
  const pb = NODES[b]!.pos;
  const points = useMemo(() => {
    const [ax, ay] = pa;
    const [bx, by] = pb;
    return Math.abs(ax - bx) > Math.abs(ay - by)
      ? [new THREE.Vector3(ax, ay, faceZ), new THREE.Vector3(bx, ay, faceZ), new THREE.Vector3(bx, by, faceZ)]
      : [new THREE.Vector3(ax, ay, faceZ), new THREE.Vector3(ax, by, faceZ), new THREE.Vector3(bx, by, faceZ)];
  }, [pa, pb]);

  return (
    <Line points={points} color={on ? GLOW : GOLD} lineWidth={on ? 3.4 : 2.05} transparent opacity={on ? 1 : 0.78} />
  );
}

function LetterNode({
  node,
  onTrail,
  selected,
  isTarget,
  flash,
  labels,
  locked,
}: {
  node: MorseNode;
  onTrail: boolean;
  selected: boolean;
  isTarget: boolean;
  flash: "correct" | "miss" | null;
  labels: boolean;
  locked: boolean;
}) {
  const { shape, pos, letter } = node;
  const led = useRef<THREE.Mesh>(null);
  const rim = useRef<THREE.Mesh>(null);
  const selectNode = useMorse((s) => s.selectNode);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const d = Math.min(delta, 0.1);
    const base = selected ? 2.8 : onTrail ? 1.45 : isTarget ? 0.6 + Math.sin(t * 4) * 0.38 : locked ? 0.02 : 0.1;
    const bump = flash === "correct" ? 3.6 : flash === "miss" ? 0.2 : 0;
    const mat = led.current?.material as THREE.MeshStandardMaterial | undefined;
    if (mat) mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, base + bump, 12, d);
    const rimMat = rim.current?.material as THREE.MeshStandardMaterial | undefined;
    if (rimMat) {
      rimMat.emissiveIntensity = THREE.MathUtils.damp(
        rimMat.emissiveIntensity,
        selected || onTrail ? 0.55 : isTarget ? 0.28 : 0.04,
        10,
        d,
      );
    }
    if (led.current) {
      const s = selected ? 1.12 : 1;
      led.current.scale.setScalar(THREE.MathUtils.damp(led.current.scale.x, s, 10, d));
    }
  });

  const [w, h, r] = sizeFor(shape);
  const color = selected || onTrail ? GLOW : GOLD;

  return (
    <group
      position={[pos[0], pos[1], faceZ]}
      onClick={(e) => {
        e.stopPropagation();
        selectNode(node.id);
        const code = node.code;
        const st = useMorse.getState();
        if (code && st.mode === "simple" && !st.muted) {
          void resumeAudio().then(() => playCode(code, { wpm: 18, muted: false }));
        }
      }}
    >
      {shape === "circle" ? (
        <>
          <mesh ref={rim}>
            <ringGeometry args={[r * 0.72, r, 28]} />
            <meshStandardMaterial
              color={color}
              metalness={0.95}
              roughness={0.22}
              emissive={GLOW}
              emissiveIntensity={0.05}
              transparent
              opacity={locked ? 0.28 : 1}
            />
          </mesh>
          <mesh position={[0, 0, -0.002]}>
            <circleGeometry args={[r * 0.7, 20]} />
            <meshStandardMaterial color={PCB} roughness={0.5} />
          </mesh>
        </>
      ) : (
        <>
          <RoundedBox ref={rim} args={[w, h, 0.028]} radius={shape === "square" ? 0.02 : 0.028} smoothness={4}>
            <meshStandardMaterial
              color={color}
              metalness={0.95}
              roughness={0.22}
              emissive={GLOW}
              emissiveIntensity={0.05}
              transparent
              opacity={locked ? 0.28 : 1}
            />
          </RoundedBox>
          <RoundedBox
            args={[w - 0.042, h - 0.042, 0.032]}
            radius={0.016}
            smoothness={4}
            position={[0, 0, 0.002]}
          >
            <meshStandardMaterial color={PCB} roughness={0.5} />
          </RoundedBox>
        </>
      )}
      <mesh ref={led} position={[0, 0, 0.02]}>
        <circleGeometry args={[shape === "circle" ? r * 0.3 : Math.min(w, h) * 0.22, 16]} />
        <meshStandardMaterial
          color={selected ? GLOW_HOT : onTrail ? "#f3d789" : LED_OFF}
          emissive={selected ? GLOW_HOT : onTrail ? GLOW : isTarget ? HINT : "#000000"}
          emissiveIntensity={0.2}
          toneMapped={false}
        />
      </mesh>
      {selected && (
        <pointLight
          color={flash === "miss" ? MISS : GLOW}
          intensity={1.7}
          distance={1.8}
          decay={2}
          position={[0, 0, 0.2]}
        />
      )}
      {labels && letter && (
        <Text
          position={[
            shape === "hrect" || shape === "square" ? w * 0.78 : r + 0.075,
            shape === "vrect" ? -h * 0.72 : shape === "circle" ? -r - 0.075 : 0,
            0.02,
          ]}
          fontSize={0.125}
          color={selected ? GLOW_HOT : GOLD}
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.02}
        >
          {letter}
        </Text>
      )}
    </group>
  );
}

function sizeFor(shape: Shape): [number, number, number] {
  if (shape === "circle") return [0.2, 0.2, 0.092];
  if (shape === "square") return [0.2, 0.2, 0.085];
  if (shape === "hrect") return [0.255, 0.115, 0.085];
  if (shape === "vrect") return [0.115, 0.255, 0.085];
  return [0.2, 0.2, 0.085];
}
