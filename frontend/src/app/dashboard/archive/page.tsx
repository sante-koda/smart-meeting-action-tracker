"use client";

import { useState, useEffect } from "react";
import { Archive, RotateCcw, Loader2, FolderKanban, Video, CheckSquare, Trash2 } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

interface ArchivedItem {
  id: string;
  title?: string;
  name?: string;
  project_id?: string;
  archived_at: string | null;
}

interface ArchiveGroups {
  projects: ArchivedItem[];
  meetings: ArchivedItem[];
  tasks: ArchivedItem[];
}

const typeIcons: Record<string, any> = {
  project: FolderKanban,
  meeting: Video,
  task: CheckSquare,
};

export default function ArchivePage() {
  const { getToken } = useAuth();
  const [groups, setGroups] = useState<ArchiveGroups>({ projects: [], meetings: [], tasks: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);

  const fetchArchived = async (type?: string) => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const params = type ? `?type=${type}` : "";
      const res = await fetch(`/api/v1/archive/list/${params}`, { headers, credentials: "include" });
      if (res.ok) setGroups(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchArchived(); }, [getToken]);

  const handleAction = async (item: ArchivedItem, type: string, action: "restore" | "archive") => {
    setRestoring(item.id);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch("/api/v1/archive/", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ type, id: item.id, action }),
      });
      if (res.ok) {
        setGroups((prev) => ({
          ...prev,
          [`${type}s`]: prev[`${type}s` as keyof ArchiveGroups].filter((i) => i.id !== item.id),
        }));
      }
    } finally {
      setRestoring(null);
    }
  };

  const tabs = [
    { key: null, label: "All" },
    { key: "project", label: "Projects" },
    { key: "meeting", label: "Meetings" },
    { key: "task", label: "Tasks" },
  ];

  const allItems = [
    ...(activeTab === null || activeTab === "project" ? groups.projects.map((i) => ({ ...i, _type: "project" as const })) : []),
    ...(activeTab === null || activeTab === "meeting" ? groups.meetings.map((i) => ({ ...i, _type: "meeting" as const })) : []),
    ...(activeTab === null || activeTab === "task" ? groups.tasks.map((i) => ({ ...i, _type: "task" as const })) : []),
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Archive className="w-6 h-6 text-[#2563eb] dark:text-[#3b82f6]" />
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Archive</h1>
          <p className="text-xs text-[#737686] dark:text-[#8c909f] mt-0.5">
            {groups.projects.length + groups.meetings.length + groups.tasks.length} archived items
          </p>
        </div>
      </div>

      <div className="flex gap-1 mb-6 border-b border-[#737686]/20 dark:border-[#334155]">
        {tabs.map((t) => (
          <button key={t.key ?? "all"} onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 text-xs font-medium transition-colors border-b-2 -mb-px ${
              activeTab === t.key
                ? "text-[#2563eb] dark:text-[#3b82f6] border-[#2563eb] dark:border-[#3b82f6]"
                : "text-[#737686] dark:text-[#8c909f] border-transparent hover:text-[#0b1c30] dark:hover:text-[#dae2fd]"
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
        </div>
      ) : allItems.length === 0 ? (
        <div className="text-center py-20 text-[#737686] dark:text-[#8c909f]">
          <Archive className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-sm font-medium">No archived items</p>
          <p className="text-xs mt-1">Archive projects, meetings, or tasks to see them here.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {allItems.map((item) => {
            const Icon = typeIcons[item._type] || Archive;
            const label = item.name || item.title || item.id;
            const isRestoring = restoring === item.id;
            return (
              <div key={item.id}
                className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] dark:rounded-[4px]">
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 text-[#737686] dark:text-[#8c909f] flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd] truncate">{label}</p>
                    <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">
                      {item._type} {item.archived_at ? `· ${new Date(item.archived_at).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => handleAction(item, item._type, "restore")} disabled={isRestoring}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563eb] dark:text-[#3b82f6] bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 rounded-[6px] dark:rounded-[3px] hover:bg-[#2563eb]/20 dark:hover:bg-[#3b82f6]/30 transition-colors disabled:opacity-50">
                    {isRestoring ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />}
                    Restore
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
