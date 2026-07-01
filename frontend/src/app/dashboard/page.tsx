"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import {
  Mic, FileText, TrendingUp, ArrowRight, Layers,
  Lightbulb, Search, Loader2, FolderKanban, AlertCircle, RefreshCw
} from "lucide-react";

interface DashboardMetrics {
  total_projects: number;
  total_tasks: number;
  total_meetings: number;
}

interface Meeting {
  id: string;
  title: string;
  project_id: string;
  processing_status: string;
  created_at: string;
}

export default function DashboardHubPage() {
  const { isLoaded, getToken } = useAuth();
  const [search, setSearch] = useState("");
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const [metricsRes, meetingsRes] = await Promise.all([
        fetch("/api/v1/analytics/dashboard/?all=true", { headers, credentials: "include" }),
        fetch("/api/v1/meetings/", { headers, credentials: "include" }),
      ]);

      if (metricsRes.ok) setMetrics(await metricsRes.json());
      if (meetingsRes.ok) setMeetings(await meetingsRes.json());
    } catch {
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isLoaded) fetchData(); }, [isLoaded]);

  if (loading) {
    return (
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-48 bg-[#737686]/10 dark:bg-[#334155]/50 rounded" />
            <div className="h-4 w-64 bg-[#737686]/10 dark:bg-[#334155]/50 rounded" />
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 bg-[#737686]/10 dark:bg-[#334155]/50 rounded-[16px]" />
              ))}
            </div>
            <div className="h-64 bg-[#737686]/10 dark:bg-[#334155]/50 rounded-[16px]" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center py-20 text-center">
          <FolderKanban className="w-16 h-16 text-[#737686] dark:text-[#8c909f] mb-6" />
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Welcome to Smart Meeting Action Tracker</h1>
          <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-2 max-w-md">
            You&apos;re starting with a clean workspace. Create your first project to begin recording and tracking meetings.
          </p>
          <div className="mt-6 flex items-center gap-4">
            <Link
              href="/dashboard/recorder"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] hover:opacity-90 transition-opacity"
            >
              <Mic className="w-4 h-4" /> Record Audio
            </Link>
            <button onClick={fetchData}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#434655] dark:text-[#c2c6d6] border border-[#737686]/30 dark:border-[#334155] rounded-[8px] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasNoProjects = metrics && metrics.total_projects === 0 && meetings.length === 0;

  if (hasNoProjects) {
    return (
      <div className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center py-20 text-center">
          <FolderKanban className="w-16 h-16 text-[#737686] dark:text-[#8c909f] mb-6" />
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Welcome to Smart Meeting Action Tracker</h1>
          <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-2 max-w-md">
            You&apos;re starting with a clean workspace. Record a meeting or create your first project to begin.
          </p>
          <div className="mt-6 flex items-center gap-4">
            <Link
              href="/dashboard/recorder"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] hover:opacity-90 transition-opacity"
            >
              <Mic className="w-4 h-4" /> Record Audio
            </Link>
            <Link
              href="/dashboard/recorder"
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#737686]/30 dark:border-[#334155] text-[#434655] dark:text-[#c2c6d6] text-xs font-bold tracking-widest uppercase rounded-[8px] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors"
            >
              <FileText className="w-4 h-4" /> Upload Audio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0b1c30] dark:text-[#dae2fd]">Dashboard</h1>
            <p className="text-xs text-[#434655] dark:text-[#c2c6d6] mt-0.5">
              {metrics ? `${metrics.total_projects} project${metrics.total_projects !== 1 ? 's' : ''} · ${metrics.total_meetings} meeting${metrics.total_meetings !== 1 ? 's' : ''} · ${metrics.total_tasks} task${metrics.total_tasks !== 1 ? 's' : ''}` : "Loading..."}
            </p>
          </div>
          <Link
            href="/dashboard/recorder"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] dark:rounded-[4px] hover:opacity-90 transition-opacity"
          >
            <Mic className="w-4 h-4" /> New Meeting
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <FolderKanban className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Projects</p>
                <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">Active workspaces</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#434655] dark:text-[#c2c6d6]">
              <span className="font-semibold text-lg text-[#0b1c30] dark:text-[#dae2fd]">{metrics?.total_projects ?? 0}</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <FileText className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Meetings</p>
                <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">Total recordings</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#434655] dark:text-[#c2c6d6]">
              <span className="font-semibold text-lg text-[#0b1c30] dark:text-[#dae2fd]">{metrics?.total_meetings ?? 0}</span>
              <Link href="/dashboard/recorder" className="flex items-center gap-1 text-[10px] text-[#2563eb] dark:text-[#3b82f6] font-semibold">View All <ArrowRight className="w-3 h-3" /></Link>
            </div>
          </div>

          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Tasks</p>
                <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">Extracted items</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#434655] dark:text-[#c2c6d6]">
              <span className="font-semibold text-lg text-[#0b1c30] dark:text-[#dae2fd]">{metrics?.total_tasks ?? 0}</span>
              <Link href="/dashboard/agile-board" className="flex items-center gap-1 text-[10px] text-[#2563eb] dark:text-[#3b82f6] font-semibold">View All <ArrowRight className="w-3 h-3" /></Link>
            </div>
          </div>

          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Active</p>
                <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">Processing status</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#434655] dark:text-[#c2c6d6]">
              <span className="font-semibold text-lg text-[#0b1c30] dark:text-[#dae2fd]">{meetings.filter(m => m.processing_status === "PROCESSING").length}</span>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-10 pr-4 py-2.5 rounded-[8px] dark:rounded-[4px] border border-[#737686]/30 dark:border-[#334155] bg-white dark:bg-[#1e293b] text-sm text-[#0b1c30] dark:text-[#dae2fd] placeholder:text-[#737686]/50 focus:outline-none focus:ring-2 focus:ring-[#2563eb] dark:focus:ring-[#3b82f6] focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest">Recent Meetings</h2>
              <Link href="/dashboard/recorder" className="text-[10px] font-mono text-[#2563eb] dark:text-[#3b82f6] font-semibold">View All</Link>
            </div>

            {meetings.length === 0 ? (
              <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-8 text-center shadow-sm dark:shadow-none">
                <Mic className="w-10 h-10 mx-auto mb-3 text-[#737686] dark:text-[#8c909f]" />
                <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">No meetings yet</p>
                <p className="text-xs text-[#737686] dark:text-[#8c909f] mt-1">Record your first meeting to begin.</p>
                <Link href="/dashboard/recorder"
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-semibold rounded-[8px] hover:opacity-90 transition-opacity">
                  <Mic className="w-3.5 h-3.5" /> New Meeting
                </Link>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] shadow-sm dark:shadow-none overflow-hidden">
                <div className="divide-y divide-[#737686]/10 dark:divide-[#334155]/50">
                  {meetings.slice(0, 5).map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between px-5 py-4 hover:bg-[#eff4ff]/30 dark:hover:bg-[#222a3d]/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 rounded-lg bg-[#eff4ff] dark:bg-[#1e293b] flex items-center justify-center">
                          <Mic className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{rec.title}</p>
                          <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">{new Date(rec.created_at).toLocaleDateString()} &bull; {rec.processing_status}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded ${
                          rec.processing_status === "SUCCESS" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" : "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400"
                        }`}>{rec.processing_status}</span>
                        <Link href={`/dashboard/transcript?meeting=${rec.id}`}
                          className="text-[10px] font-mono uppercase px-2 py-1 border border-[#737686]/30 dark:border-[#334155] rounded-[4px] text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors">View</Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
                <p className="text-xs text-[#737686] dark:text-[#8c909f]">Total Meetings</p>
                <p className="text-3xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mt-1">{metrics?.total_meetings ?? 0}</p>
                <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6]">{metrics?.total_tasks ?? 0} Active Tasks</p>
              </div>
              <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
                <p className="text-xs text-[#737686] dark:text-[#8c909f]">Projects</p>
                <p className="text-3xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mt-1">{metrics?.total_projects ?? 0}</p>
                <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6]">Active workspaces</p>
              </div>
              <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
                <p className="text-xs text-[#737686] dark:text-[#8c909f]">Extracted Tasks</p>
                <p className="text-3xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mt-1">{metrics?.total_tasks ?? 0}</p>
                <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6]">From meetings</p>
              </div>
            </div>
          </div>

          <div className="xl:col-span-4 space-y-6">
            <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
              <h3 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Link href="/dashboard/recorder"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-sm text-[#0b1c30] dark:text-[#dae2fd] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors">
                  <Mic className="w-4 h-4 text-[#2563eb] dark:text-[#3b82f6]" /> Record Meeting
                </Link>
                <Link href="/dashboard/agile-board"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-sm text-[#0b1c30] dark:text-[#dae2fd] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors">
                  <Layers className="w-4 h-4 text-[#2563eb] dark:text-[#3b82f6]" /> View Kanban Board
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest">AI Action Insights</h3>
              </div>
              <div className="bg-[#eff4ff] dark:bg-[#1e293b] rounded-[8px] dark:rounded-[4px] p-3 mb-3">
                <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6] leading-relaxed">
                  Insights will appear here after meetings are processed.
                </p>
              </div>
            </div>

            <Link
              href="/dashboard/agile-board"
              className="flex items-center justify-between bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none hover:bg-[#eff4ff]/30 dark:hover:bg-[#222a3d]/30 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Layers className="w-5 h-5 text-[#2563eb] dark:text-[#3b82f6]" />
                <div>
                  <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Kanban Board</p>
                  <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">{metrics?.total_tasks ?? 0} active tasks</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
