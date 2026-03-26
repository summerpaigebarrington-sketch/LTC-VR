import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { Canvas } from "@react-three/fiber";
import { createXRStore, XR } from "@react-three/xr";
import { SimulationScene } from "@/components/SimulationScene";
import {
  useGetSimulationRun,
  useGetScenario,
  useRecordStepCompletion,
  useCompleteSimulationRun,
} from "@workspace/api-client-react";
import { formatTime } from "@/lib/utils";
import {
  Loader2,
  AlertOctagon,
  CheckCircle2,
  ChevronRight,
  X,
  User,
  Glasses,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const xrStore = createXRStore();

export default function Simulation() {
  const [, params] = useRoute("/simulation/:id");
  const runId = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();

  const { data: run, isLoading: isLoadingRun } = useGetSimulationRun(runId);
  const { data: scenario, isLoading: isLoadingScenario } = useGetScenario(
    run?.scenarioId ?? 0,
    { query: { enabled: !!run?.scenarioId } }
  );

  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [timer, setTimer] = useState(0);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [xrSupported, setXrSupported] = useState(false);

  const { mutateAsync: recordStep, isPending: isRecording } =
    useRecordStepCompletion();
  const { mutateAsync: completeRun, isPending: isCompleting } =
    useCompleteSimulationRun();

  useEffect(() => {
    const interval = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.xr) {
      navigator.xr
        .isSessionSupported("immersive-vr")
        .then(setXrSupported)
        .catch(() => setXrSupported(false));
    }
  }, []);

  const steps = scenario?.steps || [];
  const currentStep = steps[currentStepIdx];

  const handleAdvanceStep = async () => {
    if (!currentStep || isRecording || isCompleting) return;

    try {
      await recordStep({
        id: runId,
        data: {
          stepNumber: currentStep.stepNumber,
          completed: true,
          timeTakenSeconds: timer,
        },
      });

      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 1500);

      if (currentStepIdx === steps.length - 1) {
        const perfectTime = steps.length * 20;
        const timeRatio = perfectTime / Math.max(timer, 1);
        const score = Math.min(100, Math.max(0, Math.round(timeRatio * 100)));

        await completeRun({
          id: runId,
          data: {
            score,
            durationSeconds: timer,
            stepsCompleted: steps.length,
            stepsTotal: steps.length,
          },
        });
        setLocation(`/results/${runId}`);
      } else {
        setCurrentStepIdx((idx) => idx + 1);
      }
    } catch (err) {
      console.error("Failed to advance step", err);
    }
  };

  const handleObjectInteract = (objectId: string) => {
    if (currentStep?.objectId === objectId) {
      handleAdvanceStep();
    }
  };

  const handleAbort = () => {
    if (confirm("Are you sure you want to exit? Your progress will be lost.")) {
      setLocation("/");
    }
  };

  if (isLoadingRun || isLoadingScenario) {
    return (
      <div className="h-screen w-full bg-background flex flex-col items-center justify-center text-primary">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <h2 className="text-xl font-bold uppercase tracking-widest">
          Initializing Environment
        </h2>
      </div>
    );
  }

  if (!run || !scenario) {
    return (
      <div className="h-screen flex items-center justify-center text-red-400">
        Failed to load simulation environment.
      </div>
    );
  }

  const progress =
    steps.length > 0 ? (currentStepIdx / steps.length) * 100 : 0;

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden">
      {/* 3D Canvas */}
      <Canvas
        shadows
        camera={{ position: [0, 1.6, 4], fov: 55 }}
        className="absolute inset-0"
      >
        <XR store={xrStore}>
          <SimulationScene
            scenarioId={scenario.id}
            currentStep={currentStep}
            onObjectInteract={handleObjectInteract}
          />
        </XR>
      </Canvas>

      {/* 2D Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
        {/* Top Bar */}
        <header className="flex justify-between items-start">
          <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700/50 px-5 py-3 rounded-2xl pointer-events-auto">
            <h1 className="text-white font-bold text-base leading-tight">
              {scenario.title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-slate-400 mt-1">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                {run.userName}
              </span>
              <span className="w-1 h-1 rounded-full bg-slate-600" />
              <span className="font-mono text-cyan-400">
                {formatTime(timer)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {xrSupported && (
              <button
                onClick={() => xrStore.enterVR()}
                className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 rounded-xl font-semibold text-sm hover:bg-cyan-500/30 transition-colors"
              >
                <Glasses className="w-4 h-4" />
                Enter VR
              </button>
            )}
            <button
              onClick={handleAbort}
              className="w-11 h-11 bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-full flex items-center justify-center text-slate-400 hover:text-red-400 hover:border-red-400/40 hover:bg-red-400/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Step Panel */}
        <div className="max-w-lg pointer-events-auto">
          <AnimatePresence mode="wait">
            {currentStep && (
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
                transition={{ duration: 0.25 }}
                className="bg-slate-900/85 backdrop-blur-md border border-slate-700/50 p-6 rounded-3xl relative overflow-hidden"
              >
                {/* Progress bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-white/5">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="flex items-center gap-3 mb-3">
                  <div className="w-7 h-7 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs border border-cyan-500/30">
                    {currentStepIdx + 1}
                  </div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Step {currentStepIdx + 1} of {steps.length}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">
                  {currentStep.title}
                </h3>
                <p className="text-slate-300 mb-5 text-sm leading-relaxed">
                  {currentStep.instruction}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-cyan-400 bg-cyan-500/10 px-3 py-1.5 rounded-full border border-cyan-500/20">
                    <AlertOctagon className="w-3.5 h-3.5" />
                    Click highlighted object
                  </div>

                  <button
                    onClick={handleAdvanceStep}
                    disabled={isRecording || isCompleting}
                    className="flex items-center gap-1 text-sm font-semibold text-slate-400 hover:text-white transition-colors disabled:opacity-40"
                  >
                    Next Step <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Step completed toast */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, x: "-50%" }}
            animate={{ opacity: 1, scale: 1, x: "-50%" }}
            exit={{ opacity: 0, scale: 0.85, x: "-50%" }}
            className="absolute top-28 left-1/2 -translate-x-1/2 z-50 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 backdrop-blur-md px-6 py-3 rounded-full flex items-center gap-2.5 font-bold shadow-lg pointer-events-none"
          >
            <CheckCircle2 className="w-5 h-5" />
            Step Completed!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
