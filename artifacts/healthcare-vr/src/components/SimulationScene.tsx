import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Float, Html, ContactShadows, RoundedBox, Cylinder, Sphere } from "@react-three/drei";
import * as THREE from "three";
import { ScenarioStep } from "@workspace/api-client-react";

interface SimulationSceneProps {
  scenarioId: number;
  currentStep: ScenarioStep | undefined;
  onObjectInteract: (objectId: string) => void;
}

export function SimulationScene({ scenarioId, currentStep, onObjectInteract }: SimulationSceneProps) {
  // Scenario 1: CPR, Scenario 2: IV, Scenario 3: Vitals
  // Since we rely on a seeded DB, we map generic scenarios based on ID modulo or exact match.
  const mappedType = useMemo(() => {
    if (scenarioId === 1) return "cpr";
    if (scenarioId === 2) return "iv";
    return "vitals";
  }, [scenarioId]);

  return (
    <>
      <color attach="background" args={["#0b121f"]} />
      <ambientLight intensity={0.4} />
      <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
      <Environment preset="city" />

      <group position={[0, -1, 0]}>
        {/* Environment Room Base */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
          <planeGeometry args={[50, 50]} />
          <meshStandardMaterial color="#0c1729" roughness={0.8} metalness={0.2} />
        </mesh>
        
        <ContactShadows position={[0, -0.49, 0]} opacity={0.5} scale={10} blur={2} far={4} />

        {mappedType === "cpr" && <CPRScene currentStep={currentStep} onInteract={onObjectInteract} />}
        {mappedType === "iv" && <IVScene currentStep={currentStep} onInteract={onObjectInteract} />}
        {mappedType === "vitals" && <VitalsScene currentStep={currentStep} onInteract={onObjectInteract} />}
      </group>
    </>
  );
}

// --- Interactive Hotspot Component ---
interface HotspotProps {
  id: string;
  position: [number, number, number];
  label: string;
  active: boolean;
  onInteract: (id: string) => void;
}

function Hotspot({ id, position, label, active, onInteract }: HotspotProps) {
  const ref = useRef<THREE.Mesh>(null!);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null!);

  useFrame((state) => {
    if (active && ref.current && materialRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.15;
      ref.current.scale.setScalar(scale);
      materialRef.current.emissiveIntensity = 0.5 + Math.sin(state.clock.elapsedTime * 4) * 0.5;
    } else if (ref.current && materialRef.current) {
      ref.current.scale.setScalar(1);
      materialRef.current.emissiveIntensity = 0;
    }
  });

  return (
    <mesh 
      position={position} 
      ref={ref} 
      onClick={(e) => {
        e.stopPropagation();
        if (active) onInteract(id);
      }}
      onPointerOver={() => document.body.style.cursor = active ? 'pointer' : 'default'}
      onPointerOut={() => document.body.style.cursor = 'default'}
    >
      <sphereGeometry args={[active ? 0.3 : 0.15, 32, 32]} />
      <meshStandardMaterial 
        ref={materialRef}
        color={active ? "#00f0ff" : "#334155"} 
        emissive="#00f0ff" 
        emissiveIntensity={0}
        transparent
        opacity={active ? 0.9 : 0.4}
      />
      {active && (
        <Html position={[0, 0.5, 0]} center distanceFactor={10}>
          <div className="flex flex-col items-center pointer-events-none">
            <div className="px-3 py-1.5 bg-primary/20 backdrop-blur-md border border-primary/50 text-primary-foreground font-bold rounded-lg shadow-[0_0_15px_rgba(0,240,255,0.5)] whitespace-nowrap animate-pulse">
              {label}
            </div>
            <div className="w-0.5 h-4 bg-primary/50"></div>
          </div>
        </Html>
      )}
    </mesh>
  );
}

// --- Specific Scenes ---
function CPRScene({ currentStep, onInteract }: any) {
  const isActive = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Patient Table */}
      <RoundedBox args={[4, 0.5, 2]} position={[0, 0, 0]} radius={0.05}>
        <meshStandardMaterial color="#1e293b" />
      </RoundedBox>
      {/* Patient Body Mock */}
      <RoundedBox args={[1.5, 0.4, 3]} position={[0, 0.45, 0]} radius={0.2}>
        <meshStandardMaterial color="#94a3b8" />
      </RoundedBox>
      
      {/* Hotspots */}
      <Hotspot id="patient_chest" position={[0, 0.8, 0.5]} label="Patient Chest" active={isActive("patient_chest")} onInteract={onInteract} />
      <Hotspot id="patient_airway" position={[0, 0.8, -1.2]} label="Patient Airway" active={isActive("patient_airway")} onInteract={onInteract} />
      
      {/* AED Device */}
      <Float speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
        <group position={[2.5, 0.5, 0]}>
          <RoundedBox args={[0.8, 0.3, 0.8]} radius={0.05}>
            <meshStandardMaterial color="#b91c1c" />
          </RoundedBox>
          <Hotspot id="aed_device" position={[0, 0.3, 0]} label="AED Defibrillator" active={isActive("aed_device")} onInteract={onInteract} />
        </group>
      </Float>
    </group>
  );
}

function IVScene({ currentStep, onInteract }: any) {
  const isActive = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Arm Mock */}
      <Cylinder args={[0.3, 0.2, 3, 32]} rotation={[0, 0, Math.PI / 2]} position={[0, 0.5, 0]}>
        <meshStandardMaterial color="#d1d5db" />
      </Cylinder>
      
      <Hotspot id="tourniquet_area" position={[-0.8, 0.8, 0]} label="Apply Tourniquet" active={isActive("tourniquet_area")} onInteract={onInteract} />
      <Hotspot id="injection_site" position={[0.5, 0.8, 0]} label="Injection Site" active={isActive("injection_site")} onInteract={onInteract} />
      
      {/* IV Kit Tray */}
      <group position={[0, 0, 1.5]}>
        <RoundedBox args={[2, 0.1, 1]} radius={0.02}>
           <meshStandardMaterial color="#334155" />
        </RoundedBox>
        <Hotspot id="iv_needle" position={[-0.5, 0.2, 0]} label="IV Needle" active={isActive("iv_needle")} onInteract={onInteract} />
        <Hotspot id="saline_flush" position={[0.5, 0.2, 0]} label="Saline Flush" active={isActive("saline_flush")} onInteract={onInteract} />
      </group>
    </group>
  );
}

function VitalsScene({ currentStep, onInteract }: any) {
  const isActive = (id: string) => currentStep?.objectId === id;

  return (
    <group>
      {/* Patient Bed */}
      <RoundedBox args={[3, 0.6, 5]} position={[0, 0, 0]} radius={0.1}>
        <meshStandardMaterial color="#0f172a" />
      </RoundedBox>
      {/* Patient Body */}
      <RoundedBox args={[1.5, 0.4, 4]} position={[0, 0.5, 0]} radius={0.2}>
        <meshStandardMaterial color="#cbd5e1" />
      </RoundedBox>
      
      {/* Monitor */}
      <group position={[-2, 2, -2]}>
        <RoundedBox args={[1.5, 1, 0.1]} radius={0.05}>
          <meshStandardMaterial color="#020617" />
        </RoundedBox>
        <Html position={[0, 0, 0.06]} transform scale={0.1}>
          <div className="w-64 h-40 bg-slate-900 border-2 border-slate-700 rounded p-4 flex flex-col justify-between text-green-400 font-mono">
            <div className="flex justify-between"><span>HR</span><span className="text-2xl">--</span></div>
            <div className="flex justify-between text-blue-400"><span>SpO2</span><span className="text-2xl">--</span></div>
            <div className="flex justify-between text-red-400"><span>BP</span><span className="text-2xl">--/--</span></div>
          </div>
        </Html>
      </group>
      
      <Hotspot id="patient_arm" position={[1.2, 0.7, 0]} label="Patient Arm (BP)" active={isActive("patient_arm")} onInteract={onInteract} />
      <Hotspot id="patient_finger" position={[1.4, 0.6, 1]} label="Patient Finger (SpO2)" active={isActive("patient_finger")} onInteract={onInteract} />
      <Hotspot id="patient_chest" position={[0, 0.8, -0.5]} label="Patient Chest (Stethoscope)" active={isActive("patient_chest")} onInteract={onInteract} />
      <Hotspot id="vitals_monitor" position={[-2, 1.3, -2]} label="Vitals Monitor" active={isActive("vitals_monitor")} onInteract={onInteract} />
    </group>
  );
}
