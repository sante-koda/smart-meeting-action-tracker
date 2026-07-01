"use client";

import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { BarChart3, Download, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

interface DashboardMetrics {
  total_meetings: number;
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  overdue_tasks: number;
  avg_meeting_duration_seconds: number;
  duplicate_tasks: number;
  member_count: number;
  storage_used_mb: number;
}

interface ChartData {
  tasks_completed_over_time: { date: string; count: number }[];
  meeting_frequency: { date: string; count: number }[];
  tasks_by_status: { status: string; count: number }[];
  tasks_by_column: { column: string; count: number }[];
}

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function AnalyticsPage() {
  const { getToken } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [charts, setCharts] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const [metricsRes, chartsRes] = await Promise.all([
        fetch("/api/v1/analytics/dashboard/", { headers, credentials: "include" }),
        fetch("/api/v1/analytics/charts/", { headers, credentials: "include" }),
      ]);

      if (metricsRes.ok) setMetrics(await metricsRes.json());
      if (chartsRes.ok) setCharts(await chartsRes.json());
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { load(); }, [load]);

  const handleExport = async (type: string) => {
    setExporting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/v1/analytics/export/?format=json&type=${type}`, {
        headers,
        credentials: "include",
      });
      if (!res.ok) return;

      const { data } = await res.json();
      const csv = [
        Object.keys(data[0] || {}).join(","),
        ...data.map((row: any) => Object.values(row).join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}_report.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
      </div>
    );
  }

  const metricCards = metrics ? [
    { label: "Total Meetings", value: metrics.total_meetings },
    { label: "Total Tasks", value: metrics.total_tasks },
    { label: "Completed Tasks", value: metrics.completed_tasks },
    { label: "Pending Tasks", value: metrics.pending_tasks },
    { label: "In Progress", value: metrics.in_progress_tasks },
    { label: "Overdue", value: metrics.overdue_tasks },
    { label: "Duplicates", value: metrics.duplicate_tasks },
    { label: "Members", value: metrics.member_count },
    { label: "Avg Duration", value: `${Math.round(metrics.avg_meeting_duration_seconds / 60)}m` },
    { label: "Audio Files", value: metrics.storage_used_mb },
  ] : [];

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Analytics</h1>
          <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1">Project health and performance metrics</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2563eb] dark:text-[#3b82f6] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] rounded-[8px] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {metricCards.map((card) => (
          <div
            key={card.label}
            className="px-4 py-3 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px]"
          >
            <p className="text-xs text-[#737686] dark:text-[#8c909f]">{card.label}</p>
            <p className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {charts?.tasks_completed_over_time && charts.tasks_completed_over_time.length > 0 && (
          <div className="p-4 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px]">
            <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Tasks Completed Over Time</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={charts.tasks_completed_over_time}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8c909f" }} />
                <YAxis tick={{ fontSize: 10, fill: "#8c909f" }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {charts?.meeting_frequency && charts.meeting_frequency.length > 0 && (
          <div className="p-4 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px]">
            <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Meeting Frequency</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={charts.meeting_frequency}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#8c909f" }} />
                <YAxis tick={{ fontSize: 10, fill: "#8c909f" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {charts?.tasks_by_status && charts.tasks_by_status.length > 0 && (
          <div className="p-4 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px]">
            <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Tasks by Status</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={charts.tasks_by_status} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label>
                  {charts.tasks_by_status.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {charts?.tasks_by_column && charts.tasks_by_column.length > 0 && (
          <div className="p-4 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px]">
            <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Tasks by Kanban Column</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={charts.tasks_by_column}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="column" tick={{ fontSize: 10, fill: "#8c909f" }} />
                <YAxis tick={{ fontSize: 10, fill: "#8c909f" }} />
                <Tooltip />
                <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mb-8">
        <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Export Reports</h3>
        <div className="flex flex-wrap gap-3">
          {["tasks", "meetings", "members", "audit"].map((type) => (
            <button
              key={type}
              onClick={() => handleExport(type)}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] transition-colors disabled:opacity-50"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Export {type.charAt(0).toUpperCase() + type.slice(1)} (CSV)
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
