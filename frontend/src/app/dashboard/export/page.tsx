"use client";

import { useState } from "react";
import { Download, Loader2, FileSpreadsheet, FileJson, FileText } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

const EXPORT_TYPES = [
  { key: "tasks", label: "Tasks", icon: FileText, desc: "Title, status, kanban column, created date" },
  { key: "meetings", label: "Meetings", icon: FileText, desc: "Title, processing status, created date" },
  { key: "audit", label: "Audit Logs", icon: FileSpreadsheet, desc: "Action, entity type, description, timestamp" },
  { key: "members", label: "Members", icon: FileSpreadsheet, desc: "Email, role, project" },
];

export default function ExportPage() {
  const { getToken } = useAuth();
  const [type, setType] = useState("tasks");
  const [format, setFormat] = useState("csv");
  const [loading, setLoading] = useState(false);

  const handleExport = async (download: boolean) => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const params = new URLSearchParams({ type, format, download: String(download) });
      const res = await fetch(`/api/v1/analytics/export/?${params}`, { headers, credentials: "include" });

      if (!download) {
        const json = await res.json();
        alert(`Export would return ${json.count || 0} records. Use "Download" to save the file.`);
        return;
      }

      if (!res.ok) return;

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?(.+)"?/);
      const filename = match ? match[1] : `export.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setLoading(false);
    }
  };

  const currentType = EXPORT_TYPES.find((t) => t.key === type);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mb-8">Data Export</h1>

      <div className="grid grid-cols-2 gap-4 mb-8">
        {EXPORT_TYPES.map((et) => {
          const selected = type === et.key;
          return (
            <button key={et.key} onClick={() => setType(et.key)}
              className={`text-left px-4 py-4 border rounded-[8px] dark:rounded-[4px] transition-colors ${
                selected
                  ? "border-[#2563eb] dark:border-[#3b82f6] bg-[#2563eb]/5 dark:bg-[#3b82f6]/10"
                  : "border-[#737686]/20 dark:border-[#334155] bg-white dark:bg-[#171f33] hover:border-[#2563eb]/40 dark:hover:border-[#3b82f6]/40"
              }`}>
              <et.icon className={`w-5 h-5 mb-2 ${selected ? "text-[#2563eb] dark:text-[#3b82f6]" : "text-[#737686] dark:text-[#8c909f]"}`} />
              <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{et.label}</p>
              <p className="text-[10px] text-[#737686] dark:text-[#8c909f] mt-0.5">{et.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] dark:rounded-[4px] p-6">
        <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Export Options</h2>

        <div className="flex items-center gap-4 mb-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="format" value="csv" checked={format === "csv"} onChange={(e) => setFormat(e.target.value)}
              className="text-[#2563eb] dark:text-[#3b82f6]" />
            <span className="text-sm text-[#0b1c30] dark:text-[#dae2fd]">CSV</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name="format" value="json" checked={format === "json"} onChange={(e) => setFormat(e.target.value)}
              className="text-[#2563eb] dark:text-[#3b82f6]" />
            <span className="text-sm text-[#0b1c30] dark:text-[#dae2fd]">JSON</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => handleExport(true)} disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-semibold rounded-[8px] dark:rounded-[4px] hover:bg-[#1d4ed8] dark:hover:bg-[#2563eb] transition-colors disabled:opacity-50">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {loading ? "Exporting..." : "Download File"}
          </button>

          {format === "csv" && <FileJson className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />}
          {format === "json" && <FileSpreadsheet className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />}
        </div>
      </div>
    </div>
  );
}
