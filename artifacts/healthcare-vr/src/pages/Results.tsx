import { useRoute, Link } from "wouter";
import { useGetSimulationRun, useGetScenario } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { formatTime } from "@/lib/utils";
import { Trophy, Clock, CheckCircle, RotateCcw, Home, Award } from "lucide-react";
import { motion } from "framer-motion";

export default function Results() {
  const [, params] = useRoute("/results/:id");
  const runId = parseInt(params?.id || "0", 10);
  
  const { data: run, isLoading: isLoadingRun } = useGetSimulationRun(runId);
  const { data: scenario } = useGetScenario(run?.scenarioId ?? 0, {
    query: { enabled: !!run?.scenarioId } as any
  });

  if (isLoadingRun) return <div className="h-screen bg-background" />;
  if (!run) return <div className="h-screen bg-background text-white p-20 text-center text-2xl">Run not found</div>;

  const score = run.score ?? 0;
  let grade = "F";
  let gradeColor = "text-red-500";
  if (score >= 90) { grade = "A"; gradeColor = "text-green-400"; }
  else if (score >= 80) { grade = "B"; gradeColor = "text-blue-400"; }
  else if (score >= 70) { grade = "C"; gradeColor = "text-yellow-400"; }

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12 relative z-10 flex flex-col items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full"
        >
          <div className="glass-panel p-10 rounded-3xl border-t-primary/50 relative overflow-hidden">
            {/* Decorative Glow */}
            <div className={`absolute top-0 right-0 w-64 h-64 bg-current opacity-5 blur-[100px] rounded-full pointer-events-none ${gradeColor}`} />

            <div className="text-center mb-10">
              <h1 className="text-4xl font-display font-bold text-white mb-2">Simulation Complete</h1>
              <p className="text-slate-400 text-lg">Dr. {run.userName} • {scenario?.title}</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-12">
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center">
                <Trophy className="w-8 h-8 text-primary mb-3" />
                <span className="text-4xl font-display font-bold text-white mb-1">{score}</span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Final Score</span>
              </div>
              
              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center relative overflow-hidden">
                <div className={`absolute inset-0 opacity-10 ${gradeColor} bg-current`} />
                <Award className={`w-8 h-8 mb-3 ${gradeColor}`} />
                <span className={`text-4xl font-display font-extrabold mb-1 ${gradeColor}`}>{grade}</span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Grade</span>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-2xl p-6 flex flex-col items-center text-center">
                <Clock className="w-8 h-8 text-blue-400 mb-3" />
                <span className="text-4xl font-display font-bold text-white mb-1">
                  {formatTime(run.durationSeconds ?? 0)}
                </span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Duration</span>
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 mb-10">
              <div className="flex items-start gap-4">
                <div className="bg-primary/20 p-2 rounded-full mt-1">
                  <CheckCircle className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="text-white font-bold mb-1">Performance Feedback</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Successfully completed {run.stepsCompleted} out of {run.stepsTotal} critical steps. 
                    {score >= 90 ? " Exceptional performance with minimal delays." : 
                     score >= 70 ? " Good procedure adherence, but watch your pacing." : 
                     " Review the protocol and practice the simulation again to improve."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href={`/setup/${run.scenarioId}`} className="w-full sm:w-auto">
                <button className="w-full glass-button px-8 py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2">
                  <RotateCcw className="w-5 h-5" /> Retry Scenario
                </button>
              </Link>
              <Link href="/" className="w-full sm:w-auto">
                <button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,240,255,0.2)] hover:shadow-[0_0_30px_rgba(0,240,255,0.4)]">
                  <Home className="w-5 h-5" /> Return to Dashboard
                </button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
