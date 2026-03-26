import { useState } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { useGetScenario, useCreateSimulationRun } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { ArrowLeft, User, Stethoscope, Loader2, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

export default function Setup() {
  const [, params] = useRoute("/setup/:id");
  const scenarioId = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();
  const [userName, setUserName] = useState("");

  const { data: scenario, isLoading: isLoadingScenario } = useGetScenario(scenarioId);
  const { mutateAsync: createRun, isPending: isStarting } = useCreateSimulationRun();

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;

    try {
      const run = await createRun({
        data: {
          scenarioId,
          userName: userName.trim(),
        }
      });
      setLocation(`/simulation/${run.id}`);
    } catch (error) {
      console.error("Failed to create simulation run", error);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
        <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {isLoadingScenario ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : !scenario ? (
          <div className="glass-panel p-8 text-center text-red-400 flex flex-col items-center gap-4">
             <AlertTriangle className="w-12 h-12" />
             <h2 className="text-2xl font-bold">Scenario Not Found</h2>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-12">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
              <div className="glass-panel p-8 rounded-3xl h-full border-t-primary/30">
                <div className="w-12 h-12 bg-primary/20 rounded-2xl flex items-center justify-center mb-6">
                  <Stethoscope className="w-6 h-6 text-primary" />
                </div>
                <h1 className="text-3xl font-display font-bold text-white mb-4">{scenario.title}</h1>
                <p className="text-slate-400 mb-8 leading-relaxed">
                  {scenario.description}
                </p>

                <div className="space-y-4 mb-8">
                  <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Objectives</h3>
                  <ul className="space-y-3">
                    {scenario.steps.slice(0, 4).map((step, idx) => (
                      <li key={step.id} className="flex items-start gap-3 text-sm text-slate-300">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-xs shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        {step.title}
                      </li>
                    ))}
                    {scenario.steps.length > 4 && (
                      <li className="text-sm text-muted-foreground italic pl-8">
                        + {scenario.steps.length - 4} more steps
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
              <form onSubmit={handleStart} className="glass-panel p-8 rounded-3xl h-full flex flex-col justify-center">
                <h2 className="text-2xl font-display font-bold text-white mb-2">Ready to scrub in?</h2>
                <p className="text-muted-foreground mb-8">Enter your designation to record this simulation session.</p>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300 ml-1">Practitioner Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input 
                        type="text"
                        required
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="Dr. Smith / Nurse Joy"
                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={!userName.trim() || isStarting}
                    className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-blue-500 text-background shadow-[0_0_20px_rgba(0,240,255,0.3)] hover:shadow-[0_0_30px_rgba(0,240,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:-translate-y-1"
                  >
                    {isStarting ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Preparing VR Environment...
                      </span>
                    ) : (
                      "Initialize Simulation"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
