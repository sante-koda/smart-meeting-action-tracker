"use client";

import { useState, useEffect } from "react";
import { Save, Loader2, ArrowLeft } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { useParams, useRouter } from "next/navigation";

interface ProjectSettingsData {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  visibility: string;
  settings: Record<string, any>;
}

const PROJECT_SETTING_DEFAULTS = {
  ai_model: "gpt-4",
  duplicate_threshold: 0.15,
  processing_timeout: 900,
  context_wait_period: 15,
  default_priority: "MEDIUM",
  recording_quality: "high",
  file_upload_limit_mb: 50,
  retention_days: 90,
};

export default function ProjectSettingsPage() {
  const { getToken } = useAuth();
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [data, setData] = useState<ProjectSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const token = await getToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch(`/api/v1/projects/${projectId}/settings/`, { headers, credentials: "include" });
        if (res.ok) {
          const d = await res.json();
          d.settings = { ...PROJECT_SETTING_DEFAULTS, ...d.settings };
          setData(d);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [projectId, getToken]);

  const handleSave = async () => {
    if (!data) return;
    setSaving(true);
    setSaved(false);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = await getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/projects/${projectId}/settings/`, {
        method: "PUT",
        headers,
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: string, value: any) => {
    if (!data) return;
    setData({ ...data, settings: { ...data.settings, [key]: value } });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
      </div>
    );
  }

  if (!data) {
    return <div className="px-6 py-8 text-[#737686]">Project not found</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-xs text-[#737686] dark:text-[#8c909f] hover:text-[#0b1c30] dark:hover:text-[#dae2fd] mb-6 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back
      </button>

      <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mb-8">Project Settings</h1>

      <div className="space-y-8">
        <section>
          <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">General</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Project Name</label>
              <input value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Description</label>
              <textarea value={data.description} onChange={(e) => setData({ ...data, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 resize-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Visibility</label>
              <select value={data.visibility} onChange={(e) => setData({ ...data, visibility: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30">
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">AI Settings</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Default AI Model</label>
              <select value={data.settings.ai_model} onChange={(e) => updateSetting("ai_model", e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30">
                <option value="gpt-4">GPT-4</option>
                <option value="gpt-4o">GPT-4o</option>
                <option value="claude-3">Claude 3</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Duplicate Threshold</label>
              <input type="number" step="0.01" value={data.settings.duplicate_threshold}
                onChange={(e) => updateSetting("duplicate_threshold", parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Processing Timeout (s)</label>
              <input type="number" value={data.settings.processing_timeout}
                onChange={(e) => updateSetting("processing_timeout", parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Context Wait (min)</label>
              <input type="number" value={data.settings.context_wait_period}
                onChange={(e) => updateSetting("context_wait_period", parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Task Defaults</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Default Priority</label>
              <select value={data.settings.default_priority} onChange={(e) => updateSetting("default_priority", e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-4">Meeting Settings</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Recording Quality</label>
              <select value={data.settings.recording_quality} onChange={(e) => updateSetting("recording_quality", e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">File Upload Limit (MB)</label>
              <input type="number" value={data.settings.file_upload_limit_mb}
                onChange={(e) => updateSetting("file_upload_limit_mb", parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Retention (days)</label>
              <input type="number" value={data.settings.retention_days}
                onChange={(e) => updateSetting("retention_days", parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30" />
            </div>
          </div>
        </section>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="mt-8 flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-semibold rounded-[8px] hover:bg-[#1d4ed8] dark:hover:bg-[#2563eb] transition-colors disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {saving ? "Saving..." : saved ? "Saved!" : "Save Settings"}
      </button>
    </div>
  );
}
