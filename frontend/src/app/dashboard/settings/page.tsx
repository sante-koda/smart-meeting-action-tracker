"use client";

import { useState, useEffect } from "react";
import { Sun, Moon, Monitor, Save, Loader2 } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import type { UserPreferencesData } from "@/lib/api";
import { fetchUserPreferences, updateUserPreferences } from "@/lib/api";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { getToken } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferencesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchUserPreferences(getToken).then(setPrefs).finally(() => setLoading(false));
  }, [getToken]);

  const handleSave = async () => {
    if (!prefs) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateUserPreferences(prefs, getToken);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Settings</h1>
        <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1">Customize your experience</p>
      </div>

      <div className="space-y-8">
        <div>
          <h2 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-3">Theme</h2>
          <div className="flex gap-3">
            {THEMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setPrefs(prev => prev ? { ...prev, theme: value } : prev)}
                className={`flex items-center gap-2 px-4 py-3 border rounded-[8px] text-sm transition-colors ${
                  prefs?.theme === value
                    ? "border-[#2563eb] dark:border-[#3b82f6] bg-[#eff4ff] dark:bg-[#1e293b] text-[#2563eb] dark:text-[#3b82f6]"
                    : "border-[#737686]/20 dark:border-[#334155] text-[#434655] dark:text-[#c2c6d6] hover:bg-[#f8f9ff] dark:hover:bg-[#1e293b]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-6 flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-semibold rounded-[8px] hover:bg-[#1d4ed8] dark:hover:bg-[#2563eb] transition-colors disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {saving ? "Saving..." : saved ? "Saved!" : "Save Settings"}
      </button>
    </div>
  );
}
