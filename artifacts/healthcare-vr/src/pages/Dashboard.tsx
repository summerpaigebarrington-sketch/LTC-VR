import { useListScenarios } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Link } from "wouter";
import { Play, Clock, BarChart, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: scenarios, isLoading, error } = useListScenarios();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      {/* Background Effect */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      <img src={`${import.meta.env.BASE_URL}images/medical-bg.png`} alt="" className="absolute inset-0 w-full h-full object-cover opacity-10 pointer-events-none mix-blend-screen" />
      
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-extrabold text-white mb-4">
            Clinical <span className="text-primary">Simulations</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Select a scenario to begin your immersive medical training. Perfect your technique, minimize errors, and review your performance.
          </p>
        </motion.div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="w-10 h-10 animate-spin mb-4 text-primary" />
            <p>Loading clinical scenarios...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-4 text-red-400">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <p>Failed to load scenarios. Ensure the backend API is running.</p>
          </div>
        ) : scenarios?.length === 0 ? (
          <div className="text-center py-20 glass-panel rounded-3xl">
            <p className="text-xl text-muted-foreground">No scenarios available.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {scenarios?.map((scenario, idx) => (
              <motion.div
                key={scenario.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
              >
                <div className="h-full group relative bg-card border border-white/5 rounded-3xl p-6 hover:border-primary/50 hover:shadow-[0_0_30px_rgba(0,240,255,0.15)] transition-all duration-500 overflow-hidden flex flex-col">
                  
                  {/* Subtle top gradient on hover */}
                  <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-primary/0 to-transparent group-hover:via-primary transition-all duration-500" />
                  
                  <div className="flex justify-between items-start mb-6">
                    <div className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full uppercase tracking-wider">
                      {scenario.category}
                    </div>
                    <div className={`px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider
                      ${scenario.difficulty === 'beginner' ? 'bg-green-500/10 text-green-400' : 
                        scenario.difficulty === 'intermediate' ? 'bg-yellow-500/10 text-yellow-400' : 
                        'bg-red-500/10 text-red-400'}
                    `}>
                      {scenario.difficulty}
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-primary transition-colors">
                    {scenario.title}
                  </h3>
                  <p className="text-muted-foreground text-sm flex-1 mb-6 line-clamp-3">
                    {scenario.description}
                  </p>
                  
                  <div className="flex items-center gap-6 mb-8 text-sm text-slate-400">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <span>{scenario.durationMinutes} min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <BarChart className="w-4 h-4 text-primary" />
                      <span>{scenario.stepCount} Steps</span>
                    </div>
                  </div>

                  <Link href={`/setup/${scenario.id}`} className="w-full">
                    <button className="w-full relative overflow-hidden px-6 py-4 rounded-xl font-semibold bg-white/5 text-white border border-white/10 group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all duration-300 flex items-center justify-center gap-2 shadow-lg">
                      <Play className="w-4 h-4 fill-current" />
                      Start Scenario
                      <ArrowRight className="w-4 h-4 absolute right-4 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                    </button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
