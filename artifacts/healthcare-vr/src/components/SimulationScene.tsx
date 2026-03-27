import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Float,
  ContactShadows,
  RoundedBox,
  Cylinder,
  Sphere,
  OrbitControls,
} from "@react-three/drei";

interface SimulationSceneProps {
  scenarioId: number;
  escalationLevel: number;
}

interface SceneProps {
  escalationLevel: number;
}

const escalationPalette = [
  { body: "#c4a882", head: "#f0d090", glow: "#22d3ee", glowIntensity: 0 },
  { body: "#c4a882", head: "#f0c86a", glow: "#facc15", glowIntensity: 0.3 },
  { body: "#c4a882", head: "#f0a040", glow: "#f97316", glowIntensity: 0.6 },
  { body: "#c4a882", head: "#e05020", glow: "#ef4444", glowIntensity: 1.0 },
];

function ResidentFigure({
  position,
  escalationLevel,
  swayAmplitude = 0,
  swaySpeed = 1,
}: {
  position: [number, number, number];
  escalationLevel: number;
  swayAmplitude?: number;
  swaySpeed?: number;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const groupRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const headRef = useRef<any>(null);
  const palette = escalationPalette[Math.min(3, escalationLevel)];

  useFrame((state) => {
    if (!groupRef.current || !headRef.current) return;
    const amp = swayAmplitude + escalationLevel * 0.04;
    const speed = swaySpeed + escalationLevel * 1.2;
    groupRef.current.rotation.z =
      Math.sin(state.clock.elapsedTime * speed) * amp;
    headRef.current.rotation.y =
      Math.sin(state.clock.elapsedTime * speed * 0.7) * (amp * 2.5);
  });

  return (
    <group ref={groupRef} position={position}>
      <RoundedBox args={[0.52, 0.38, 1.45]} position={[0, 0, 0]} radius={0.13}>
        <meshStandardMaterial
          color={palette.body}
          emissive={palette.glow}
          emissiveIntensity={palette.glowIntensity * 0.15}
          roughness={0.9}
        />
      </RoundedBox>
      <Sphere ref={headRef} args={[0.22, 32, 32]} position={[0, 0.37, 0.63]}>
        <meshStandardMaterial
          color={palette.head}
          emissive={palette.glow}
          emissiveIntensity={palette.glowIntensity * 0.25}
          roughness={0.85}
        />
      </Sphere>
      {escalationLevel >= 1 && (
        <pointLight
          position={[0, 0.5, 0.5]}
          color={palette.glow}
          intensity={palette.glowIntensity * 1.5}
          distance={2.5}
        />
      )}
    </group>
  );
}

export function SimulationScene({ scenarioId, escalationLevel }: SimulationSceneProps) {
  const scenes: Record<number, (props: SceneProps) => React.ReactNode> = {
    6: (p) => <PersonalCareRoom {...p} />,
    7: (p) => <HallwayScene {...p} />,
    8: (p) => <DiningRoom {...p} />,
    9: (p) => <PersonalCareRoom {...p} />,
    10: (p) => <PersonalCareRoom {...p} />,
  };

  const fallback = [PersonalCareRoom, HallwayScene, DiningRoom];
  const FallbackScene = fallback[scenarioId % fallback.length];
  const SceneContent = scenes[scenarioId] ?? FallbackScene;

  const palette = escalationPalette[Math.min(3, escalationLevel)];

  return (
    <>
      <color attach="background" args={["#0d1523"]} />
      <ambientLight
        intensity={Math.max(0.25, 0.5 - escalationLevel * 0.08)}
        color="#ddeeff"
      />
      <directionalLight
        position={[3, 6, 4]}
        intensity={0.9}
        castShadow
        color="#fff8ee"
      />
      {escalationLevel >= 1 && (
        <pointLight
          position={[0, 3, 0]}
          color={palette.glow}
          intensity={escalationLevel * 0.4}
          distance={8}
        />
      )}
      <OrbitControls
        enablePan={false}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2}
        minDistance={2}
        maxDistance={7}
        target={[0, 0.8, 0]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1a2535" roughness={0.95} />
      </mesh>
      <ContactShadows position={[0, 0, 0]} opacity={0.45} scale={12} blur={2.5} far={4} />
      <SceneContent escalationLevel={escalationLevel} />
    </>
  );
}

/* ---------------------------------------------------------------
   Scene A – LTC Care Room
--------------------------------------------------------------- */
function PersonalCareRoom({ escalationLevel }: SceneProps) {
  return (
    <group>
      {/* Back wall */}
      <mesh position={[0, 2, -5]} receiveShadow>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#1e2d3d" roughness={1} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-5, 2, 0]} receiveShadow>
        <planeGeometry args={[10, 5]} />
        <meshStandardMaterial color="#1a2840" roughness={1} />
      </mesh>

      {/* Bed */}
      <RoundedBox args={[2.4, 0.18, 4.8]} position={[0, 0.3, -1]} radius={0.05} castShadow receiveShadow>
        <meshStandardMaterial color="#c0c8d8" metalness={0.5} roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[2.1, 0.22, 4.4]} position={[0, 0.5, -1]} radius={0.06}>
        <meshStandardMaterial color="#e8edf5" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[2.4, 1.0, 0.12]} position={[0, 0.9, -3.1]} radius={0.04}>
        <meshStandardMaterial color="#b0bace" metalness={0.6} roughness={0.3} />
      </RoundedBox>

      {/* Resident on bed */}
      <ResidentFigure
        position={[0, 0.7, -0.5]}
        escalationLevel={escalationLevel}
        swayAmplitude={0.015}
        swaySpeed={1.2}
      />

      {/* Bedside table */}
      <RoundedBox args={[0.5, 0.5, 0.5]} position={[1.7, 0.6, 0.5]} radius={0.05} castShadow>
        <meshStandardMaterial color="#243040" roughness={0.8} />
      </RoundedBox>
      <Cylinder args={[0.08, 0.08, 0.3, 16]} position={[1.7, 1.0, 0.5]}>
        <meshStandardMaterial color="#e8c840" metalness={0.6} />
      </Cylinder>

      {/* Photo frame */}
      <RoundedBox args={[0.35, 0.45, 0.05]} position={[-1.6, 0.7, -0.3]} radius={0.02}>
        <meshStandardMaterial color="#8b6914" roughness={0.6} />
      </RoundedBox>

      {/* Chart */}
      <RoundedBox args={[0.4, 0.55, 0.04]} position={[2.2, 1.2, -2.5]} radius={0.02} castShadow>
        <meshStandardMaterial color="#f0f4ff" roughness={0.9} />
      </RoundedBox>

      {/* Escalation visual: thrown items on floor when level >= 2 */}
      {escalationLevel >= 2 && (
        <>
          <RoundedBox args={[0.18, 0.06, 0.28]} position={[1.2, 0.03, 1.2]} radius={0.02}>
            <meshStandardMaterial color="#e8c840" roughness={0.7} />
          </RoundedBox>
          <Sphere args={[0.09, 12, 12]} position={[0.5, 0.09, 1.5]}>
            <meshStandardMaterial color="#f0d090" roughness={0.8} />
          </Sphere>
        </>
      )}

      {/* Escalation warning light at level 3 */}
      {escalationLevel >= 3 && (
        <Float speed={4} floatIntensity={0.4}>
          <pointLight position={[0, 2.5, 0]} color="#ef4444" intensity={2.5} distance={5} />
        </Float>
      )}
    </group>
  );
}

/* ---------------------------------------------------------------
   Scene B – LTC Hallway (Sundowning)
--------------------------------------------------------------- */
function HallwayScene({ escalationLevel }: SceneProps) {
  return (
    <group>
      <mesh position={[0, 2, -6]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#1c2b3a" roughness={1} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-5, 2, -1]} receiveShadow>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#1a2535" roughness={1} />
      </mesh>

      {/* Exit door */}
      <RoundedBox args={[1.2, 2.5, 0.1]} position={[3.5, 1.2, -5]} radius={0.04} castShadow>
        <meshStandardMaterial color="#2a4060" roughness={0.7} />
      </RoundedBox>
      <Sphere args={[0.12, 16, 16]} position={[3.9, 1.2, -4.9]}>
        <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
      </Sphere>

      {/* Wandering resident */}
      <ResidentFigure
        position={[1.5, 0.85, -3]}
        escalationLevel={escalationLevel}
        swayAmplitude={0.02}
        swaySpeed={1.5}
      />

      {/* Nurse station */}
      <RoundedBox args={[2.5, 1.0, 1.0]} position={[-3, 0.5, -2]} radius={0.06} castShadow>
        <meshStandardMaterial color="#1e3050" roughness={0.8} />
      </RoundedBox>

      {/* Snack trolley */}
      <RoundedBox args={[0.7, 0.85, 0.5]} position={[-0.5, 0.42, -1]} radius={0.05} castShadow>
        <meshStandardMaterial color="#2e4a30" roughness={0.7} />
      </RoundedBox>
      <Cylinder args={[0.15, 0.15, 0.1, 12]} position={[-0.5, 0.9, -1]}>
        <meshStandardMaterial color="#f5e8a0" roughness={0.8} />
      </Cylinder>

      {escalationLevel >= 3 && (
        <Float speed={4} floatIntensity={0.4}>
          <pointLight position={[1.5, 2.5, -3]} color="#ef4444" intensity={2.5} distance={5} />
        </Float>
      )}
    </group>
  );
}

/* ---------------------------------------------------------------
   Scene C – Dining Room (Meal Agitation)
--------------------------------------------------------------- */
function DiningRoom({ escalationLevel }: SceneProps) {
  return (
    <group>
      <mesh position={[0, 2, -5.5]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#1a2535" roughness={1} />
      </mesh>

      {/* Table */}
      <RoundedBox args={[3.0, 0.12, 1.8]} position={[0, 0.78, 0]} radius={0.04} castShadow>
        <meshStandardMaterial color="#3d2b1f" roughness={0.8} metalness={0.05} />
      </RoundedBox>
      {(
        [[-1.3, 0.4, -0.7],[1.3, 0.4, -0.7],[-1.3, 0.4, 0.7],[1.3, 0.4, 0.7]] as [number,number,number][]
      ).map((pos, i) => (
        <Cylinder key={i} args={[0.05, 0.05, 0.8, 12]} position={pos}>
          <meshStandardMaterial color="#2a1f14" roughness={0.9} />
        </Cylinder>
      ))}

      {/* Food tray — on table at level 0-1, on floor at level 2+ */}
      {escalationLevel < 2 ? (
        <group position={[0, 0.85, 0]}>
          <RoundedBox args={[0.85, 0.03, 0.65]} radius={0.02}>
            <meshStandardMaterial color="#c8b090" roughness={0.7} />
          </RoundedBox>
          <Cylinder args={[0.28, 0.28, 0.03, 32]} position={[0, 0.04, 0]}>
            <meshStandardMaterial color="#f5f5f5" roughness={0.9} />
          </Cylinder>
        </group>
      ) : (
        <group position={[1.6, 0.03, 1.0]} rotation={[0.1, 0.4, -0.15]}>
          <RoundedBox args={[0.85, 0.03, 0.65]} radius={0.02}>
            <meshStandardMaterial color="#c8b090" roughness={0.7} />
          </RoundedBox>
        </group>
      )}

      {/* Seated resident */}
      <ResidentFigure
        position={[0, 0.52, 0.8]}
        escalationLevel={escalationLevel}
        swayAmplitude={0.01}
        swaySpeed={1.0}
      />

      {/* Chair */}
      <RoundedBox args={[0.55, 0.08, 0.55]} position={[-0.9, 0.5, 0.8]} radius={0.03} castShadow>
        <meshStandardMaterial color="#2a3545" roughness={0.8} />
      </RoundedBox>

      {/* Music player */}
      <RoundedBox args={[0.4, 0.12, 0.22]} position={[-2.5, 0.9, -0.5]} radius={0.03} castShadow>
        <meshStandardMaterial color="#1e3050" roughness={0.7} metalness={0.3} />
      </RoundedBox>

      {/* Call bell */}
      <Cylinder args={[0.08, 0.08, 0.22, 16]} position={[2.2, 0.92, 0.2]}>
        <meshStandardMaterial color="#e8c840" metalness={0.6} />
      </Cylinder>

      {escalationLevel >= 3 && (
        <Float speed={4} floatIntensity={0.4}>
          <pointLight position={[0, 2.5, 0.5]} color="#ef4444" intensity={2.5} distance={5} />
        </Float>
      )}
    </group>
  );
}
