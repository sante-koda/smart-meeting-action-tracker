"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  Columns3, Plus, Loader2, AlertCircle, RefreshCw, Mic
} from "lucide-react";
import Link from "next/link";

interface TaskCard {
  id: string;
  title: string;
  description: string;
  assignees: string[];
  status: string;
  kanban_column: string;
  created_at: string;
}

export default function AgileBoardPage() {
  const { isLoaded, getToken } = useAuth();
  const [tasks, setTasks] = useState<TaskCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    if (!isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch("/api/v1/tasks/", { headers, credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setTasks(Array.isArray(data) ? data : data.tasks || []);
      }
    } catch {
      setError("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isLoaded) fetchTasks(); }, [isLoaded]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
        <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">{error}</p>
        <button onClick={fetchTasks}
          className="mt-4 flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2563eb] dark:text-[#3b82f6] bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 rounded-[8px] hover:bg-[#2563eb]/20 dark:hover:bg-[#3b82f6]/30 transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
        <Columns3 className="w-16 h-16 text-[#737686] dark:text-[#8c909f] mb-6" />
        <h2 className="text-lg font-bold text-[#0b1c30] dark:text-[#dae2fd]">No tasks yet</h2>
        <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1 max-w-sm">
          Tasks generated from meetings will appear here.
        </p>
        <Link href="/dashboard/recorder"
          className="mt-6 flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] hover:opacity-90 transition-opacity">
          <Mic className="w-4 h-4" /> Create Meeting
        </Link>
      </div>
    );
  }

  const columns = ["TODO", "IN_PROGRESS", "DONE"] as const;
  const columnLabels = { TODO: "To Do", IN_PROGRESS: "In Progress", DONE: "Done" };

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Agile Board</h1>
        <span className="text-xs text-[#737686] dark:text-[#8c909f]">{tasks.length} total tasks</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.kanban_column === col);
          return (
            <div key={col} className="bg-[#f1f5f9] dark:bg-[#1e293b] rounded-[12px] p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#434655] dark:text-[#c2c6d6]">
                  {columnLabels[col]}
                </h3>
                <span className="text-[10px] font-mono text-[#737686] dark:text-[#8c909f]">{colTasks.length}</span>
              </div>
              <div className="space-y-3">
                {colTasks.map((task) => (
                  <div key={task.id}
                    className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] p-4 shadow-sm dark:shadow-none">
                    <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{task.title}</p>
                    {task.description && (
                      <p className="text-xs text-[#737686] dark:text-[#8c909f] mt-1 line-clamp-2">{task.description}</p>
                    )}
                    {task.assignees.length > 0 && (
                      <div className="flex items-center gap-1 mt-2">
                        {task.assignees.map((a, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 bg-[#eff4ff] dark:bg-[#222a3d] rounded text-[#434655] dark:text-[#c2c6d6]">{a}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
