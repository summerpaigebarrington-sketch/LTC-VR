import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Float,
  Html,
  ContactShadows,
  RoundedBox,
  Cylinder,
  Sphere,
  Text,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";

interface Step {
  objectId?: string | null;
  title: string;
  instruction: string;
}

interface SimulationSceneProps {
  scenarioId: number;
  currentStep: Step | undefined;
  onObjectInteract: (objectId: string) => void;
}

interface HotspotProps {
  id: string;
  position: [number, number, number];
  label: string;
  active: boolean;
  onInteract: (id: string) => void;
}

interface SceneProps {
  currentStep: Step | undefined;
  onInteract: (id: string) => void;
}

function Hotspot({ id, position, label, active, onInteract }: HotspotProps) {
  const ref = useRef<THREE.Mesh>(null!);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null!);

  useFrame((state) => {
    if (!ref.current || !materialRef.current) return;
    if (active) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.18;
      ref.current.scale.setScalar(s);
      materialRef.current.emissiveIntensity =
        0.5 + Math.sin(state.clock.elapsedTime * 4) * 0.5;
    } else {
      ref.current.scale.setScalar(1);
      materialRef.current.emissiveIntensity = 0;
    }
  });

  return (
    <mesh
      ref={ref}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (active) onInteract(id);
      }}
      onPointerOver={() => {
        document.body.style.cursor = active ? "pointer" : "default";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
      }}
    >
      <sphereGeometry args={[active ? 0.28 : 0.14, 32, 32]} />
      <meshStandardMaterial
        ref={materialRef}
        color={active ? "#22d3ee" : "#334155"}
        emissive="#22d3ee"
        emissiveIntensity={0}
        transparent
        opacity={active ? 0.88 : 0.35}
      />
      {active && (
        <Html position={[0, 0.55, 0]} center distanceFactor={8}>
          <div className="px-3 py-1.5 bg-cyan-500/20 backdrop-blur-md border border-cyan-400/60 text-cyan-200 font-bold text-xs rounded-lg whitespace-nowrap shadow-lg animate-pulse">
            {label}
          </div>
        </Html>
      )}
    </mesh>
  );
}

export function SimulationScene({
  scenarioId,
  currentStep,
  onObjectInteract,
}: SimulationSceneProps) {
  const sceneMap: Record<number, (props: SceneProps) => React.ReactNode> = {
    6: (props) => <PersonalCareRefusalScene {...props} />,
    7: (props) => <SundowningScene {...props} />,
    8: (props) => <MealAgitationScene {...props} />,
    9: (props) => <PersonalCareRefusalScene {...props} />,
    10: (props) => <PersonalCareRefusalScene {...props} />,
  };

  const fallbackScenes = [PersonalCareRefusalScene, SundowningScene, MealAgitationScene];
  const FallbackScene = fallbackScenes[scenarioId % fallbackScenes.length];
  const SceneComponent =
    sceneMap[scenarioId] ?? ((props: SceneProps) => <FallbackScene {...props} />);

  return (
    <>
      <color attach="background" args={["#0d1523"]} />
      <ambientLight intensity={0.45} color="#ddeeff" />
      <directionalLight
        position={[3, 6, 4]}
        intensity={0.9}
        castShadow
        color="#fff8ee"
      />
      <pointLight position={[-3, 3, -3]} intensity={0.3} color="#88ccff" />
      <OrbitControls
        enablePan={false}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2}
        minDistance={2}
        maxDistance={7}
        target={[0, 0.8, 0]}
      />

      {/* Room floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
      >
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1a2535" roughness={0.95} />
      </mesh>

      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.45}
        scale={12}
        blur={2.5}
        far={4}
      />

      <SceneComponent
        currentStep={currentStep}
        onInteract={onObjectInteract}
      />
    </>
  );
}

/* ---------------------------------------------------------------
   Scene 1 – LTC Care Room (Personal Care Refusal / Code White)
--------------------------------------------------------------- */
function PersonalCareRefusalScene({ currentStep, onInteract }: SceneProps) {
  const active = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Room walls suggestion */}
      <mesh position={[0, 2, -5]} receiveShadow>
        <planeGeometry args={[12, 5]} />
        <meshStandardMaterial color="#1e2d3d" roughness={1} />
      </mesh>
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[-5, 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[10, 5]} />
        <meshStandardMaterial color="#1a2840" roughness={1} />
      </mesh>

      {/* Hospital Bed frame */}
      <RoundedBox
        args={[2.4, 0.18, 4.8]}
        position={[0, 0.3, -1]}
        radius={0.05}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#c0c8d8" metalness={0.5} roughness={0.4} />
      </RoundedBox>
      {/* Bed mattress */}
      <RoundedBox
        args={[2.1, 0.22, 4.4]}
        position={[0, 0.5, -1]}
        radius={0.06}
      >
        <meshStandardMaterial color="#e8edf5" roughness={0.9} />
      </RoundedBox>
      {/* Headboard */}
      <RoundedBox
        args={[2.4, 1.0, 0.12]}
        position={[0, 0.9, -3.1]}
        radius={0.04}
      >
        <meshStandardMaterial color="#b0bace" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      {/* Resident (simplified human form) */}
      {/* Body */}
      <RoundedBox args={[0.55, 0.38, 1.5]} position={[0, 0.82, -0.6]} radius={0.14}>
        <meshStandardMaterial color="#f5deb3" roughness={0.9} />
      </RoundedBox>
      {/* Head */}
      <Sphere args={[0.23, 32, 32]} position={[0, 0.95, 0.55]}>
        <meshStandardMaterial color="#f0d090" roughness={0.9} />
      </Sphere>

      {/* Call bell on bedside table */}
      <group position={[1.7, 0.6, 0.5]}>
        <RoundedBox args={[0.5, 0.5, 0.5]} radius={0.05} castShadow>
          <meshStandardMaterial color="#243040" roughness={0.8} />
        </RoundedBox>
        <Cylinder args={[0.08, 0.08, 0.3, 16]} position={[0, 0.4, 0]}>
          <meshStandardMaterial color="#e8c840" metalness={0.6} />
        </Cylinder>
        <Hotspot
          id="call_bell"
          position={[0, 0.65, 0]}
          label="Press Call Bell — Get Backup"
          active={active("call_bell")}
          onInteract={onInteract}
        />
      </group>

      {/* Resident — approach zone */}
      <Hotspot
        id="resident_approach"
        position={[0.8, 1.1, 0.4]}
        label="Approach Slowly from Side"
        active={active("resident_approach")}
        onInteract={onInteract}
      />

      {/* Calm speech action */}
      <Float speed={1.5} floatIntensity={0.15}>
        <group position={[-1.5, 1.8, 0.2]}>
          <Text
            fontSize={0.18}
            color="#94a3b8"
            anchorX="center"
            anchorY="middle"
          >
            {"\"I'm here to help you.\""}
          </Text>
          <Hotspot
            id="calm_voice"
            position={[0, -0.35, 0]}
            label="Speak in Calm, Low Tone"
            active={active("calm_voice")}
            onInteract={onInteract}
          />
        </group>
      </Float>

      {/* Distraction item — photo frame */}
      <group position={[-1.6, 0.7, -0.3]}>
        <RoundedBox args={[0.35, 0.45, 0.05]} radius={0.02}>
          <meshStandardMaterial color="#8b6914" roughness={0.6} />
        </RoundedBox>
        <Hotspot
          id="distraction_item"
          position={[0, 0.5, 0]}
          label="Offer Familiar Object"
          active={active("distraction_item")}
          onInteract={onInteract}
        />
      </group>

      {/* Safe space — step back zone */}
      <Hotspot
        id="step_back"
        position={[0, 1.0, 2.2]}
        label="Step Back — Give Space"
        active={active("step_back")}
        onInteract={onInteract}
      />

      {/* Document chart */}
      <group position={[2.2, 1.2, -2.5]}>
        <RoundedBox args={[0.4, 0.55, 0.04]} radius={0.02} castShadow>
          <meshStandardMaterial color="#f0f4ff" roughness={0.9} />
        </RoundedBox>
        <Hotspot
          id="incident_chart"
          position={[0, 0.5, 0]}
          label="Document Incident"
          active={active("incident_chart")}
          onInteract={onInteract}
        />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------
   Scene 2 – LTC Hallway (Sundowning & Wandering)
--------------------------------------------------------------- */
function SundowningScene({ currentStep, onInteract }: SceneProps) {
  const active = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Hallway walls */}
      <mesh position={[0, 2, -6]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#1c2b3a" roughness={1} />
      </mesh>
      <mesh
        rotation={[0, Math.PI / 2, 0]}
        position={[-5, 2, -1]}
        receiveShadow
      >
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#1a2535" roughness={1} />
      </mesh>

      {/* Exit door (secured) */}
      <group position={[3.5, 1.2, -5]}>
        <RoundedBox args={[1.2, 2.5, 0.1]} radius={0.04} castShadow>
          <meshStandardMaterial color="#2a4060" roughness={0.7} />
        </RoundedBox>
        <mesh position={[0.4, 0, 0.1]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
        </mesh>
        <Hotspot
          id="secure_exit"
          position={[0, 1.5, 0.3]}
          label="Redirect Away from Exit"
          active={active("secure_exit")}
          onInteract={onInteract}
        />
      </group>

      {/* Wandering resident */}
      <group position={[1.5, 0, -3]}>
        <RoundedBox args={[0.5, 1.0, 0.3]} position={[0, 0.9, 0]} radius={0.12}>
          <meshStandardMaterial color="#c4a882" roughness={0.9} />
        </RoundedBox>
        <Sphere args={[0.22, 32, 32]} position={[0, 1.65, 0]}>
          <meshStandardMaterial color="#f0d090" roughness={0.9} />
        </Sphere>
        <Hotspot
          id="resident_approach"
          position={[0, 2.0, 0]}
          label="Approach Calmly from Front"
          active={active("resident_approach")}
          onInteract={onInteract}
        />
      </group>

      {/* Nurse station */}
      <group position={[-3, 0, -2]}>
        <RoundedBox args={[2.5, 1.0, 1.0]} position={[0, 0.5, 0]} radius={0.06} castShadow>
          <meshStandardMaterial color="#1e3050" roughness={0.8} />
        </RoundedBox>
        <Hotspot
          id="notify_nurse"
          position={[0, 1.35, 0]}
          label="Notify Charge Nurse"
          active={active("notify_nurse")}
          onInteract={onInteract}
        />
      </group>

      {/* Redirection snack trolley */}
      <group position={[-0.5, 0, -1]}>
        <RoundedBox args={[0.7, 0.85, 0.5]} position={[0, 0.42, 0]} radius={0.05} castShadow>
          <meshStandardMaterial color="#2e4a30" roughness={0.7} />
        </RoundedBox>
        <Cylinder args={[0.15, 0.15, 0.1, 12]} position={[0, 0.9, 0]}>
          <meshStandardMaterial color="#f5e8a0" roughness={0.8} />
        </Cylinder>
        <Hotspot
          id="redirect_snack"
          position={[0, 1.25, 0]}
          label="Offer Snack — Redirect"
          active={active("redirect_snack")}
          onInteract={onInteract}
        />
      </group>

      {/* Calm voice */}
      <Float speed={1.2} floatIntensity={0.12}>
        <group position={[-2, 2.2, -2.5]}>
          <Text fontSize={0.15} color="#94a3b8" anchorX="center">
            {"\"Let's walk together.\""}
          </Text>
          <Hotspot
            id="calm_voice"
            position={[0, -0.3, 0]}
            label="Use Familiar Phrase"
            active={active("calm_voice")}
            onInteract={onInteract}
          />
        </group>
      </Float>

      {/* Document */}
      <group position={[-3, 1.6, -2]}>
        <RoundedBox args={[0.38, 0.5, 0.04]} radius={0.02} castShadow>
          <meshStandardMaterial color="#f0f4ff" roughness={0.9} />
        </RoundedBox>
        <Hotspot
          id="incident_chart"
          position={[0, 0.45, 0]}
          label="Document Behaviour"
          active={active("incident_chart")}
          onInteract={onInteract}
        />
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------
   Scene 3 – Dining Room (Meal Refusal & Agitation)
--------------------------------------------------------------- */
function MealAgitationScene({ currentStep, onInteract }: SceneProps) {
  const active = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Back wall */}
      <mesh position={[0, 2, -5.5]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#1a2535" roughness={1} />
      </mesh>

      {/* Dining table */}
      <RoundedBox args={[3.0, 0.12, 1.8]} position={[0, 0.78, 0]} radius={0.04} castShadow>
        <meshStandardMaterial color="#3d2b1f" roughness={0.8} metalness={0.05} />
      </RoundedBox>
      {/* Table legs */}
      {(
        [
          [-1.3, 0.4, -0.7],
          [1.3, 0.4, -0.7],
          [-1.3, 0.4, 0.7],
          [1.3, 0.4, 0.7],
        ] as [number, number, number][]
      ).map((pos, i) => (
        <Cylinder key={i} args={[0.05, 0.05, 0.8, 12]} position={pos}>
          <meshStandardMaterial color="#2a1f14" roughness={0.9} />
        </Cylinder>
      ))}

      {/* Food tray on table */}
      <group position={[0, 0.85, 0]}>
        <RoundedBox args={[0.85, 0.03, 0.65]} radius={0.02}>
          <meshStandardMaterial color="#c8b090" roughness={0.7} />
        </RoundedBox>
        {/* Plate */}
        <Cylinder args={[0.28, 0.28, 0.03, 32]} position={[0, 0.04, 0]}>
          <meshStandardMaterial color="#f5f5f5" roughness={0.9} />
        </Cylinder>
        <Hotspot
          id="food_tray"
          position={[0, 0.35, 0]}
          label="Remove Tray — Reduce Trigger"
          active={active("food_tray")}
          onInteract={onInteract}
        />
      </group>

      {/* Resident seated */}
      <group position={[0, 0, 0.8]}>
        <RoundedBox args={[0.5, 0.95, 0.28]} position={[0, 0.88, 0]} radius={0.12}>
          <meshStandardMaterial color="#d4b896" roughness={0.9} />
        </RoundedBox>
        <Sphere args={[0.21, 32, 32]} position={[0, 1.58, 0]}>
          <meshStandardMaterial color="#f0d090" roughness={0.9} />
        </Sphere>
        <Hotspot
          id="resident_approach"
          position={[0, 2.0, 0]}
          label="Approach at Eye Level"
          active={active("resident_approach")}
          onInteract={onInteract}
        />
      </group>

      {/* Chair — sit down next to resident */}
      <group position={[-0.9, 0, 0.8]}>
        <RoundedBox args={[0.55, 0.08, 0.55]} position={[0, 0.5, 0]} radius={0.03} castShadow>
          <meshStandardMaterial color="#2a3545" roughness={0.8} />
        </RoundedBox>
        <Hotspot
          id="sit_down"
          position={[0, 0.95, 0]}
          label="Sit Down — Equal Level"
          active={active("sit_down")}
          onInteract={onInteract}
        />
      </group>

      {/* Call bell */}
      <group position={[2.2, 0.7, 0.2]}>
        <Cylinder args={[0.08, 0.08, 0.22, 16]} position={[0, 0.22, 0]}>
          <meshStandardMaterial color="#e8c840" metalness={0.6} />
        </Cylinder>
        <Hotspot
          id="call_bell"
          position={[0, 0.65, 0]}
          label="Activate Call Bell"
          active={active("call_bell")}
          onInteract={onInteract}
        />
      </group>

      {/* Calming item (music player) */}
      <group position={[-2.5, 0.9, -0.5]}>
        <RoundedBox args={[0.4, 0.12, 0.22]} radius={0.03} castShadow>
          <meshStandardMaterial color="#1e3050" roughness={0.7} metalness={0.3} />
        </RoundedBox>
        <Hotspot
          id="calming_activity"
          position={[0, 0.45, 0]}
          label="Offer Familiar Music / Activity"
          active={active("calming_activity")}
          onInteract={onInteract}
        />
      </group>

      {/* Validation phrase */}
      <Float speed={1.4} floatIntensity={0.12}>
        <group position={[-2, 2.1, 0.5]}>
          <Text fontSize={0.14} color="#94a3b8" anchorX="center">
            {"\"I hear you. You're safe.\""}
          </Text>
          <Hotspot
            id="calm_voice"
            position={[0, -0.3, 0]}
            label="Use Validation Technique"
            active={active("calm_voice")}
            onInteract={onInteract}
          />
        </group>
      </Float>

      {/* Document */}
      <group position={[2.5, 1.6, -1.5]}>
        <RoundedBox args={[0.38, 0.5, 0.04]} radius={0.02} castShadow>
          <meshStandardMaterial color="#f0f4ff" roughness={0.9} />
        </RoundedBox>
        <Hotspot
          id="incident_chart"
          position={[0, 0.45, 0]}
          label="Document & Debrief"
          active={active("incident_chart")}
          onInteract={onInteract}
        />
      </group>
    </group>
  );
}
