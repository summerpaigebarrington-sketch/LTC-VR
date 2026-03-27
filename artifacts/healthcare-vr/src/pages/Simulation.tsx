import { useState, useEffect, useMemo } from "react";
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
  CheckCircle2,
  X,
  User,
  Glasses,
  AlertTriangle,
  ChevronRight,
  Shield,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const xrStore = createXRStore();

type AnswerState = "idle" | "correct" | "wrong";

interface ShuffledChoice {
  text: string;
  isCorrect: boolean;
  originalIndex: number;
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Simulation() {
  const [, params] = useRoute("/simulation/:id");
  const runId = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();

  const { data: run, isLoading: isLoadingRun } = useGetSimulationRun(runId);
  const { data: scenario, isLoading: isLoadingScenario } = useGetScenario(
    run?.scenarioId ?? 0,
    { query: { enabled: !!run?.scenarioId } as any }
  );

  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [timer, setTimer] = useState(0);
  const [escalationLevel, setEscalationLevel] = useState(0);
  const [wrongAnswersTotal, setWrongAnswersTotal] = useState(0);
  const [answerState, setAnswerState] = useState<AnswerState>("idle");
  const [feedbackText, setFeedbackText] = useState("");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [wrongThisStep, setWrongThisStep] = useState<number[]>([]);
  const [xrSupported, setXrSupported] = useState(false);

  const { mutateAsync: recordStep } = useRecordStepCompletion();
  const { mutateAsync: completeRun } = useCompleteSimulationRun();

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

  const shuffledChoices: ShuffledChoice[] = useMemo(() => {
    if (!currentStep?.choices?.length) return [];
    return shuffleArray(
      currentStep.choices.map((c, i) => ({ ...c, originalIndex: i }))
    );
  }, [currentStepIdx, currentStep?.id]);

  const handleChoiceSelect = async (choice: ShuffledChoice, idx: number) => {
    if (answerState !== "idle" || wrongThisStep.includes(idx)) return;
    setSelectedIdx(idx);

    if (choice.isCorrect) {
      setAnswerState("correct");
      setFeedbackText(currentStep?.feedbackCorrect ?? "Correct! Well done.");

      try {
        await recordStep({
          id: runId,
          data: {
            stepNumber: currentStep.stepNumber,
            completed: true,
            timeTakenSeconds: timer,
          },
        });
      } catch {}

      setTimeout(async () => {
        if (currentStepIdx === steps.length - 1) {
          const maxScore = 100;
          const penalty = wrongAnswersTotal * 5;
          const timePenalty = Math.min(30, Math.floor(timer / 30));
          const score = Math.max(0, maxScore - penalty - timePenalty);

          try {
            await completeRun({
              id: runId,
              data: {
                score,
                durationSeconds: timer,
                stepsCompleted: steps.length,
                stepsTotal: steps.length,
              },
            });
          } catch {}
          setLocation(`/results/${runId}`);
        } else {
          setCurrentStepIdx((i) => i + 1);
          setAnswerState("idle");
          setFeedbackText("");
          setSelectedIdx(null);
          setWrongThisStep([]);
        }
      }, 2200);
    } else {
      setAnswerState("wrong");
      setFeedbackText(
        currentStep?.feedbackIncorrect ??
          "That is not the best response. Try again."
      );
      setWrongThisStep((prev) => [...prev, idx]);
      const newLevel = Math.min(3, escalationLevel + 1);
      setEscalationLevel(newLevel);
      setWrongAnswersTotal((n) => n + 1);

      setTimeout(() => {
        setAnswerState("idle");
        setSelectedIdx(null);
      }, 2400);
    }
  };

  const handleAbort = () => {
    if (confirm("Exit this simulation? Your progress will be lost.")) {
      setLocation("/");
    }
  };

  if (isLoadingRun || isLoadingScenario) {
    return (
      <div className="h-screen w-full bg-background flex flex-col items-center justify-center text-primary">
        <Loader2 className="w-12 h-12 animate-spin mb-4" />
        <h2 className="text-xl font-bold uppercase tracking-widest">
          Preparing Simulation
        </h2>
      </div>
    );
  }

  if (!run || !scenario) {
    return (
      <div className="h-screen flex items-center justify-center text-red-400">
        Failed to load simulation.
      </div>
    );
  }

  const progress =
    steps.length > 0 ? (currentStepIdx / steps.length) * 100 : 0;

  const escalationColors = [
    "text-emerald-400 border-emerald-500/40",
    "text-yellow-400 border-yellow-500/40",
    "text-orange-400 border-orange-500/40",
    "text-red-400 border-red-500/40",
  ];
  const escalationLabels = [
    "Resident Calm",
    "Mildly Agitated",
    "Highly Agitated",
    "Code White Active",
  ];
  const escalationBg = [
    "bg-emerald-500/10",
    "bg-yellow-500/10",
    "bg-orange-500/10",
    "bg-red-500/10",
  ];

  return (
    <div className="relative h-screen w-full bg-black overflow-hidden">
      {/* 3D Canvas — full background */}
      <Canvas
        shadows
        camera={{ position: [0, 1.6, 4], fov: 55 }}
        className="absolute inset-0"
      >
        <XR store={xrStore}>
          <SimulationScene
            scenarioId={scenario.id}
            escalationLevel={escalationLevel}
          />
        </XR>
      </Canvas>

      {/* Overlay */}
      <div className="absolute inset-0 z-10 flex flex-col pointer-events-none">

        {/* Top bar */}
        <header className="flex items-start justify-between p-5 gap-4">
          {/* Scenario title + meta */}
          <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/50 px-5 py-3 rounded-2xl pointer-events-auto max-w-md">
            <h1 className="text-white font-bold text-sm leading-tight">
              {scenario.title}
            </h1>
            <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <User className="w-3 h-3 text-cyan-400" />
                {run.userName}
              </span>
              <span className="font-mono text-cyan-400">{formatTime(timer)}</span>
              <span className="text-slate-500">
                Step {currentStepIdx + 1}/{steps.length}
              </span>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2 pointer-events-auto">
            {/* Escalation badge */}
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold backdrop-blur-md ${escalationColors[escalationLevel]} ${escalationBg[escalationLevel]}`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {escalationLabels[escalationLevel]}
            </div>
            {xrSupported && (
              <button
                onClick={() => xrStore.enterVR()}
                className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 rounded-xl font-semibold text-sm hover:bg-cyan-500/30 transition-colors"
              >
                <Glasses className="w-4 h-4" />
                VR
              </button>
            )}
            <button
              onClick={handleAbort}
              className="w-10 h-10 bg-slate-900/80 backdrop-blur-md border border-slate-700/50 rounded-full flex items-center justify-center text-slate-400 hover:text-red-400 hover:border-red-400/40 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Progress bar */}
        <div className="mx-5 h-0.5 bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-cyan-500 transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex-1" />

        {/* Question + answer panel */}
        <AnimatePresence mode="wait">
          {currentStep && (
            <motion.div
              key={currentStep.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="p-4 pb-6 pointer-events-auto"
            >
              <div className="max-w-2xl mx-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/50 rounded-3xl overflow-hidden shadow-2xl">
                {/* Step header */}
                <div className="px-6 pt-5 pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold text-xs">
                      {currentStepIdx + 1}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      {currentStep.title}
                    </span>
                  </div>
                  <p className="text-white font-semibold text-sm leading-relaxed">
                    {currentStep.instruction}
                  </p>
                </div>

                {/* Choices */}
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {shuffledChoices.map((choice, idx) => {
                    const isWrong = wrongThisStep.includes(idx);
                    const isSelected = selectedIdx === idx;
                    const isThisCorrect = isSelected && answerState === "correct";
                    const isThisWrong = isSelected && answerState === "wrong";
                    const isDisabled = isWrong || answerState === "correct";

                    return (
                      <motion.button
                        key={idx}
                        onClick={() => handleChoiceSelect(choice, idx)}
                        disabled={isDisabled}
                        animate={isThisWrong ? { x: [-6, 6, -6, 6, 0] } : {}}
                        transition={{ duration: 0.35 }}
                        className={`
                          relative text-left px-4 py-3.5 rounded-2xl border text-sm font-medium transition-all duration-200
                          ${isThisCorrect
                            ? "bg-emerald-500/20 border-emerald-500/60 text-emerald-200"
                            : isThisWrong
                            ? "bg-red-500/20 border-red-500/60 text-red-300"
                            : isWrong
                            ? "bg-slate-800/40 border-slate-700/30 text-slate-600 line-through cursor-not-allowed opacity-50"
                            : "bg-slate-800/60 border-slate-700/50 text-slate-200 hover:bg-slate-700/60 hover:border-cyan-500/40 hover:text-white cursor-pointer"
                          }
                        `}
                      >
                        <span className="flex items-start gap-2.5">
                          <span className={`
                            mt-0.5 w-5 h-5 rounded-full border flex-shrink-0 flex items-center justify-center text-xs font-bold
                            ${isThisCorrect ? "bg-emerald-500 border-emerald-400 text-white" : isWrong ? "bg-transparent border-slate-600 text-slate-600" : "bg-slate-700 border-slate-600 text-slate-400"}
                          `}>
                            {isThisCorrect ? "✓" : String.fromCharCode(65 + idx)}
                          </span>
                          {choice.text}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Feedback banner */}
                <AnimatePresence>
                  {feedbackText && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className={`mx-4 mb-4 rounded-xl px-4 py-3 flex items-start gap-3 text-sm font-medium border
                        ${answerState === "correct"
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-200"
                          : "bg-red-500/15 border-red-500/40 text-red-300"
                        }
                      `}
                    >
                      {answerState === "correct" ? (
                        <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-400" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-400" />
                      )}
                      <span>{feedbackText}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Escalation warning when level is high */}
                {escalationLevel >= 2 && answerState === "idle" && (
                  <div className="mx-4 mb-4 px-4 py-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center gap-2 text-xs text-orange-300 font-semibold">
                    <Shield className="w-3.5 h-3.5 flex-shrink-0" />
                    {escalationLevel === 3
                      ? "The resident is in full Code White — every decision matters now."
                      : "The resident is highly agitated. Choose your next action carefully."}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step correct overlay flash */}
      <AnimatePresence>
        {answerState === "correct" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-28 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-3 bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 px-6 py-3 rounded-full font-bold text-sm backdrop-blur-md shadow-lg"
          >
            <CheckCircle2 className="w-5 h-5" />
            Correct Response
            {currentStepIdx < steps.length - 1 && (
              <span className="flex items-center gap-1 text-emerald-400/70 text-xs font-normal">
                <ChevronRight className="w-3.5 h-3.5" /> Next step…
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wrong answer screen flash (red vignette) */}
      <AnimatePresence>
        {answerState === "wrong" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none z-30"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 40%, rgba(239,68,68,0.22) 100%)",
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
