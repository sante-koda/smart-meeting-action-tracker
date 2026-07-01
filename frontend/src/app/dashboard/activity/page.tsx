"use client";

import { useState, useEffect, useCallback } from "react";
import { Activity, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import type { NotificationItem } from "@/lib/api";
import { fetchActivityFeed } from "@/lib/api";

const TYPE_ICONS: Record<string, string> = {
  MEETING_COMPLETED: "Meeting completed",
  MEETING_FAILED: "Meeting failed",
  TASK_ASSIGNED: "Task assigned",
  TASK_REASSIGNED: "Task reassigned",
  TASK_APPROVED: "Task approved",
  TASK_REJECTED: "Task rejected",
  VERIFICATION_REQUESTED: "Verification requested",
  DUPLICATE_DETECTED: "Duplicate detected",
  ROLE_CHANGED: "Role changed",
  MEMBER_JOINED: "Member joined",
  MEMBER_REMOVED: "Member removed",
  MENTION: "You were mentioned",
  INVITATION_SENT: "Invitation sent",
  PROJECT_UPDATED: "Project updated",
};

export default function ActivityFeedPage() {
  const { getToken } = useAuth();
  const [events, setEvents] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchActivityFeed(undefined, getToken);
      setEvents(data);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    load();
  }, [load]);

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Activity Feed</h1>
          <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1">Timeline of workspace events</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#2563eb] dark:text-[#3b82f6] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] rounded-[8px] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading && events.length === 0 ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
        </div>
      ) : events.length === 0 ? (
        <div className="py-24 text-center">
          <Activity className="w-12 h-12 mx-auto mb-3 text-[#737686]/30" />
          <p className="text-[#737686] dark:text-[#8c909f]">No activity yet</p>
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-[19px] top-2 bottom-2 w-px bg-[#d1d5db] dark:bg-[#334155]" />
          <div className="space-y-0">
            {events.map((event) => (
              <div key={event.id} className="relative flex gap-4 pb-6">
                <div className="relative z-10 flex-shrink-0 w-10 h-10 rounded-full bg-[#eff4ff] dark:bg-[#1e293b] border-2 border-white dark:border-[#171f33] flex items-center justify-center">
                  <Activity className="w-4 h-4 text-[#2563eb] dark:text-[#3b82f6]" />
                </div>
                <div className="flex-1 min-w-0 pt-1.5">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-[#2563eb] dark:text-[#3b82f6] uppercase tracking-wider">
                      {TYPE_ICONS[event.notification_type] || event.notification_type}
                    </span>
                    <span className="text-xs text-[#737686]/60 dark:text-[#8c909f]/60">
                      {timeAgo(event.created_at)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">
                    {event.title}
                  </p>
                  <p className="text-xs text-[#434655] dark:text-[#c2c6d6] mt-0.5">
                    {event.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
