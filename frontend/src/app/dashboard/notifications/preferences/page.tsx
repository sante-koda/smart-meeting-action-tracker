"use client";

import { useState, useEffect } from "react";
import { Bell, Mail, Monitor, CalendarClock, CalendarDays, Loader2, Save } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import type { NotificationPreferenceData } from "@/lib/api";
import { fetchNotificationPreferences, updateNotificationPreferences } from "@/lib/api";

export default function NotificationPreferencesPage() {
  const { getToken } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPreferenceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchNotificationPreferences(getToken)
      .then(setPrefs)
      .finally(() => setLoading(false));
  }, [getToken]);

  const toggle = (key: keyof NotificationPreferenceData) => {
    if (!prefs) return;
    setPrefs({ ...prefs, [key]: !prefs[key] });
  };

  const handleSave = async () => {
    if (!prefs) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateNotificationPreferences(prefs, getToken);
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

  const toggles: { key: keyof NotificationPreferenceData; icon: React.ReactNode; label: string; desc: string }[] = [
    { key: "email_notifications", icon: <Mail className="w-4 h-4" />, label: "Email Notifications", desc: "Receive notifications via email" },
    { key: "in_app_notifications", icon: <Bell className="w-4 h-4" />, label: "In-App Notifications", desc: "Show notifications in the app" },
    { key: "browser_notifications", icon: <Monitor className="w-4 h-4" />, label: "Browser Notifications", desc: "Show desktop push notifications" },
    { key: "daily_digest", icon: <CalendarClock className="w-4 h-4" />, label: "Daily Digest", desc: "Receive a daily summary email" },
    { key: "weekly_summary", icon: <CalendarDays className="w-4 h-4" />, label: "Weekly Summary", desc: "Receive a weekly summary email" },
  ];

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Notification Preferences</h1>
        <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1">Control how you receive notifications</p>
      </div>

      <div className="space-y-3">
        {toggles.map((t) => (
          <label
            key={t.key}
            className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] cursor-pointer hover:bg-[#f8f9ff] dark:hover:bg-[#1e293b] transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="text-[#737686] dark:text-[#8c909f]">{t.icon}</span>
              <div>
                <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">{t.label}</p>
                <p className="text-xs text-[#737686] dark:text-[#8c909f]">{t.desc}</p>
              </div>
            </div>
            <div
              onClick={() => toggle(t.key)}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                prefs?.[t.key] ? "bg-[#2563eb] dark:bg-[#3b82f6]" : "bg-[#d1d5db] dark:bg-[#334155]"
              }`}
            >
              <div
                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  prefs?.[t.key] ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </label>
        ))}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-6 flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-semibold rounded-[8px] hover:bg-[#1d4ed8] dark:hover:bg-[#2563eb] transition-colors disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {saving ? "Saving..." : saved ? "Saved!" : "Save Preferences"}
      </button>
    </div>
  );
}
