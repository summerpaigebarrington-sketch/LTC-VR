import { useState, useEffect, Suspense } from "react";
import { useRoute, useLocation } from "wouter";
import { Canvas } from "@react-three/fiber";
import { XR, VRButton } from "@react-three/xr";
import { SimulationScene } from "@/components/SimulationScene";
import { 
  useGetSimulationRun, 
  useGetScenario, 
  useRecordStepCompletion, 
  useCompleteSimulationRun 
} from "@workspace/api-client-react";
import { formatTime } from "@/lib/utils";
import { Loader2, AlertOctagon, CheckCircle2, ChevronRight, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Simulation() {
  const [, params] = useRoute("/simulation/:id");
  const runId = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();

  const { data: run, isLoading: isLoadingRun } = useGetSimulationRun(runId);
  const { data: scenario, isLoading: isLoadingScenario } = useGetScenario(run?.scenarioId ?? 0, {
    query: { enabled: !!run?.scenarioId }
  });

  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [timer, setTimer] = useState(0);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const { mutateAsync: recordStep, isPending: isRecording } = useRecordStepCompletion();
  const { mutateAsync: completeRun, isPending: isCompleting } = useCompleteSimulationRun();

  useEffect(() => {
    const interval = setInterval(() => setTimer(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const steps = scenario?.steps || [];
  const currentStep = steps[currentStepIdx];
  const isFinished = currentStepIdx >= steps.length && steps.length > 0;

  const handleAdvanceStep = async () => {
    if (!currentStep || isRecording || isCompleting) return;

    try {
      await recordStep({
        id: runId,
        data: {
          stepNumber: currentStep.stepNumber,
          completed: true,
          timeTakenSeconds: timer
        }
      });

      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 1500);

      if (currentStepIdx === steps.length - 1) {
        // Run completed! Calculate mock score based on time (faster is better, basic heuristic)
        const perfectTime = steps.length * 15; // 15 seconds per step perfect
        const timeRatio = perfectTime / Math.max(timer, 1);
        const score = Math.min(100, Math.max(0, Math.round(timeRatio * 100)));

        await completeRun({
          id: runId,
          data: {
            score,
            durationSeconds: timer,
            stepsCompleted: steps.length,
            stepsTotal: steps.length
          }
        });
        setLocation(`/results/${runId}`);
      } else {
        setCurrentStepIdx(idx => idx + 1);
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

  const handleAbort = async () => {
    if (confirm("Are you sure you want to exit? Your progress will be lost.")) {
      // Technically we could record it as abandoned, but we just route out
      setLocation("/");
    }
  };

  if (isLoadingRun || isLoadingScenario) {
    return (
      <div className="h-screen w-full bg-background flex flex-col items-center justify-center text-primary">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <h2 className="text-xl font-display tracking-widest uppercase">Initializing Environment</h2>
      </div>
    );
  }

  if (!run || !scenario) {
    return <div className="h-screen flex items-center justify-center text-red-500">Failed to load simulation environment.</div>;
  }

  const progress = steps.length > 0 ? (currentStepIdx / steps.length) * 100 : 0;

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden font-sans">
      {/* The 3D Canvas */}
      <div id="canvas-container">
        <VRButton className="!absolute !bottom-8 !left-1/2 !-translate-x-1/2 !z-50 !bg-primary !text-primary-foreground !rounded-full !px-8 !py-3 !font-bold !tracking-wide !border-none !shadow-[0_0_20px_rgba(0,240,255,0.4)]" />
        <Canvas shadows camera={{ position: [0, 1.5, 4], fov: 50 }}>
          <XR>
            <Suspense fallback={null}>
              <SimulationScene 
                scenarioId={scenario.id} 
                currentStep={currentStep} 
                onObjectInteract={handleObjectInteract} 
              />
            </Suspense>
          </XR>
        </Canvas>
      </div>

      {/* 2D Overlay UI */}
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-6">
        
        {/* Top Bar */}
        <header className="flex justify-between items-start">
          <div className="glass-panel px-6 py-3 rounded-2xl pointer-events-auto">
            <h1 className="text-white font-display font-bold text-lg">{scenario.title}</h1>
            <div className="flex items-center gap-4 text-sm text-slate-300 mt-1">
              <span className="flex items-center gap-1.5"><User className="w-4 h-4 text-primary" /> {run.userName}</span>
              <span className="w-1 h-1 rounded-full bg-slate-600" />
              <span className="font-mono text-primary">{formatTime(timer)}</span>
            </div>
          </div>
          
          <button 
            onClick={handleAbort}
            className="w-12 h-12 glass-button rounded-full flex items-center justify-center text-slate-400 hover:text-red-400 hover:border-red-400/50 hover:bg-red-400/10 pointer-events-auto"
          >
            <X className="w-6 h-6" />
          </button>
        </header>

        {/* Step Instruction Panel */}
        <div className="max-w-md pointer-events-auto relative">
          <AnimatePresence mode="wait">
            {currentStep && (
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
                className="glass-panel p-6 rounded-3xl relative overflow-hidden"
              >
                {/* Progress Bar Top */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-white/5">
                  <div className="h-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm border border-primary/30">
                    {currentStepIdx + 1}
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Step {currentStepIdx + 1} of {steps.length}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mb-2">{currentStep.title}</h3>
                <p className="text-slate-300 mb-6 text-sm leading-relaxed">{currentStep.instruction}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-primary bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
                    <AlertOctagon className="w-4 h-4" />
                    Interact in 3D Space
                  </div>
                  
                  {/* Manual advance fallback if no objectId is strictly required by the step, or for debugging */}
                  <button 
                    onClick={handleAdvanceStep}
                    disabled={isRecording || isCompleting}
                    className="flex items-center gap-1 text-sm font-semibold text-white hover:text-primary transition-colors disabled:opacity-50"
                  >
                    Bypass Step <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Success Toast Overlay */}
      <AnimatePresence>
        {showSuccessToast && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, x: "-50%" }}
            animate={{ opacity: 1, scale: 1, x: "-50%" }}
            exit={{ opacity: 0, scale: 0.8, x: "-50%" }}
            className="absolute top-32 left-1/2 -translate-x-1/2 z-50 bg-green-500/20 text-green-400 border border-green-500/50 backdrop-blur-md px-6 py-3 rounded-full flex items-center gap-3 font-bold shadow-[0_0_30px_rgba(34,197,94,0.3)] pointer-events-none"
          >
            <CheckCircle2 className="w-5 h-5" />
            Step Completed!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
