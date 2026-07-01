"use client";

import { useState, useEffect } from "react";
import { User, Save, Loader2 } from "lucide-react";
import { useAuth, useUser } from "@clerk/nextjs";
import type { UserProfileData } from "@/lib/api";
import { fetchUserProfile, updateUserProfile } from "@/lib/api";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "ja", label: "Japanese" },
  { value: "zh", label: "Chinese" },
];

const TIMEZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Moscow",
  "Asia/Tokyo", "Asia/Shanghai", "Asia/Kolkata", "Australia/Sydney", "Pacific/Auckland",
];

export default function ProfilePage() {
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchUserProfile(getToken).then(setProfile).finally(() => setLoading(false));
  }, [getToken]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaved(false);
    try {
      const updated = await updateUserProfile(profile, getToken);
      setProfile(updated);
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
      <div className="flex items-center gap-4 mb-8">
        {clerkUser?.imageUrl ? (
          <img src={clerkUser.imageUrl} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-[#737686]/20" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#eff4ff] dark:bg-[#1e293b] flex items-center justify-center">
            <User className="w-6 h-6 text-[#737686]" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Profile</h1>
          <p className="text-sm text-[#737686] dark:text-[#8c909f]">{profile?.email}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Username</label>
            <input
              value={profile?.username || ""}
              disabled
              className="w-full px-3 py-2 text-sm bg-[#f5f4f0] dark:bg-[#1e293b] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] opacity-60 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Email</label>
            <input
              value={profile?.email || ""}
              disabled
              className="w-full px-3 py-2 text-sm bg-[#f5f4f0] dark:bg-[#1e293b] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] opacity-60 cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Display Name</label>
          <input
            value={profile?.display_name || ""}
            onChange={(e) => setProfile(prev => prev ? { ...prev, display_name: e.target.value } : prev)}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Bio</label>
          <textarea
            value={profile?.bio || ""}
            onChange={(e) => setProfile(prev => prev ? { ...prev, bio: e.target.value } : prev)}
            rows={3}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Timezone</label>
            <select
              value={profile?.timezone || "UTC"}
              onChange={(e) => setProfile(prev => prev ? { ...prev, timezone: e.target.value } : prev)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#737686] dark:text-[#8c909f] mb-1">Language</label>
            <select
              value={profile?.preferred_language || "en"}
              onChange={(e) => setProfile(prev => prev ? { ...prev, preferred_language: e.target.value } : prev)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>{lang.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-6 flex items-center gap-2 px-4 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-semibold rounded-[8px] hover:bg-[#1d4ed8] dark:hover:bg-[#2563eb] transition-colors disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {saving ? "Saving..." : saved ? "Saved!" : "Save Profile"}
      </button>
    </div>
  );
}
