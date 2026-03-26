import { useState } from "react";
import { useGetLeaderboard, useGetHistory } from "@workspace/api-client-react";
import { Navbar } from "@/components/Navbar";
import { Trophy, History, User, Clock, CheckCircle2 } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { format } from "date-fns";

export default function Leaderboard() {
  const [activeTab, setActiveTab] = useState<"leaderboard" | "history">("leaderboard");
  
  const { data: leaderboard, isLoading: isLoadingLeaderboard } = useGetLeaderboard({ limit: 10 });
  const { data: history, isLoading: isLoadingHistory } = useGetHistory({ limit: 20 });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="max-w-5xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-display font-bold text-white mb-8 text-center">Performance Records</h1>

        <div className="flex justify-center mb-8">
          <div className="glass-panel p-1 rounded-full flex gap-1">
            <button
              onClick={() => setActiveTab("leaderboard")}
              className={`px-6 py-2.5 rounded-full font-semibold text-sm transition-all flex items-center gap-2 ${
                activeTab === "leaderboard" 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Trophy className="w-4 h-4" /> Global Leaderboard
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`px-6 py-2.5 rounded-full font-semibold text-sm transition-all flex items-center gap-2 ${
                activeTab === "history" 
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <History className="w-4 h-4" /> Recent History
            </button>
          </div>
        </div>

        <div className="glass-panel rounded-3xl overflow-hidden">
          {activeTab === "leaderboard" && (
            <div className="p-0">
              {isLoadingLeaderboard ? (
                <div className="py-20 text-center text-muted-foreground">Loading scores...</div>
              ) : leaderboard?.length === 0 ? (
                <div className="py-20 text-center text-muted-foreground">No scores recorded yet.</div>
              ) : (
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-black/40 text-slate-400 uppercase tracking-widest text-xs border-b border-white/10">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Rank</th>
                      <th className="px-6 py-4 font-semibold">Practitioner</th>
                      <th className="px-6 py-4 font-semibold">Scenario</th>
                      <th className="px-6 py-4 font-semibold text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {leaderboard?.map((entry, idx) => (
                      <tr key={idx} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                            idx === 0 ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 shadow-[0_0_10px_rgba(234,179,8,0.3)]' :
                            idx === 1 ? 'bg-slate-300/20 text-slate-300 border border-slate-300/50' :
                            idx === 2 ? 'bg-amber-700/20 text-amber-500 border border-amber-700/50' :
                            'text-slate-500 bg-black/40'
                          }`}>
                            {entry.rank}
                          </div>
                        </td>
                        <td className="px-6 py-5 font-medium text-white flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/50 to-blue-600/50 flex items-center justify-center">
                            <User className="w-4 h-4 text-white" />
                          </div>
                          {entry.userName}
                        </td>
                        <td className="px-6 py-5 text-slate-300">{entry.scenarioTitle}</td>
                        <td className="px-6 py-5 text-right font-display text-xl font-bold text-primary">
                          {entry.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="p-6">
              {isLoadingHistory ? (
                <div className="py-20 text-center text-muted-foreground">Loading history...</div>
              ) : history?.length === 0 ? (
                <div className="py-20 text-center text-muted-foreground">No history found.</div>
              ) : (
                <div className="space-y-4">
                  {history?.map((run) => (
                    <div key={run.id} className="bg-black/40 border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-primary/30 transition-colors">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-md uppercase tracking-wider ${
                            run.status === 'completed' ? 'bg-green-500/10 text-green-400' :
                            run.status === 'in_progress' ? 'bg-blue-500/10 text-blue-400' :
                            'bg-slate-500/10 text-slate-400'
                          }`}>
                            {run.status.replace('_', ' ')}
                          </span>
                          <span className="text-sm text-slate-400">
                            {format(new Date(run.startedAt), 'MMM d, yyyy • h:mm a')}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white">{run.scenarioTitle}</h3>
                        <p className="text-sm text-slate-400">Practitioner: {run.userName}</p>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <div className="text-xs text-slate-500 uppercase tracking-widest mb-1 flex items-center justify-center gap-1"><CheckCircle2 className="w-3 h-3"/> Steps</div>
                          <div className="text-white font-medium">{run.stepsCompleted || 0} / {run.stepsTotal || '-'}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs text-slate-500 uppercase tracking-widest mb-1 flex items-center justify-center gap-1"><Clock className="w-3 h-3"/> Time</div>
                          <div className="text-white font-medium font-mono">{run.durationSeconds ? formatTime(run.durationSeconds) : '--:--'}</div>
                        </div>
                        <div className="text-center bg-primary/10 border border-primary/20 rounded-xl px-4 py-2 min-w-[80px]">
                          <div className="text-xs text-primary uppercase tracking-widest mb-1">Score</div>
                          <div className="text-xl font-display font-bold text-primary">{run.score ?? '-'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
