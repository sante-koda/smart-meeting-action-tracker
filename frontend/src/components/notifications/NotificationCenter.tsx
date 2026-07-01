"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Bell, CheckCheck, Trash2, X, Loader2 } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import type { NotificationItem } from "@/lib/api";
import { fetchNotifications, fetchUnreadCount, markAllNotificationsRead, markNotificationRead, deleteNotification } from "@/lib/api";

const TYPE_LABELS: Record<string, string> = {
  MEETING_COMPLETED: "Meeting Completed",
  MEETING_FAILED: "Meeting Failed",
  TASK_ASSIGNED: "Task Assigned",
  TASK_REASSIGNED: "Task Reassigned",
  TASK_APPROVED: "Task Approved",
  TASK_REJECTED: "Task Rejected",
  VERIFICATION_REQUESTED: "Verification Requested",
  DUPLICATE_DETECTED: "Duplicate Detected",
  ROLE_CHANGED: "Role Changed",
  MEMBER_JOINED: "Member Joined",
  MEMBER_REMOVED: "Member Removed",
  MENTION: "Mention",
  INVITATION_SENT: "Invitation Sent",
  PROJECT_UPDATED: "Project Updated",
};

export default function NotificationCenter() {
  const { getToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [notifs, count] = await Promise.all([
        fetchNotifications(undefined, 1, getToken),
        fetchUnreadCount(getToken),
      ]);
      setNotifications(notifs.slice(0, 20));
      setUnreadCount(count);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead(getToken);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id, getToken);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id, getToken);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 text-[#434655] dark:text-[#c2c6d6] hover:text-[#0b1c30] dark:hover:text-[#dae2fd] transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-4.5 h-4.5 text-[10px] font-bold text-white bg-[#ef4444] rounded-full min-w-[18px] min-h-[18px]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-[380px] bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[12px] shadow-xl z-50 max-h-[520px] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#737686]/20 dark:border-[#334155]">
            <h3 className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Notifications</h3>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-[#2563eb] dark:text-[#3b82f6] hover:bg-[#eff4ff] dark:hover:bg-[#1e293b] rounded-[6px] transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-[#737686] dark:text-[#8c909f] hover:text-[#0b1c30] dark:hover:text-[#dae2fd]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-5 h-5 animate-spin text-[#737686]" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center">
                <Bell className="w-8 h-8 mx-auto mb-2 text-[#737686]/40" />
                <p className="text-sm text-[#737686] dark:text-[#8c909f]">No notifications yet</p>
              </div>
            ) : (
              (() => {
                const groups: Record<string, NotificationItem[]> = {};
                for (const n of notifications) {
                  const key = n.notification_type;
                  if (!groups[key]) groups[key] = [];
                  groups[key].push(n);
                }
                return Object.entries(groups).map(([type, items]) => (
                  <div key={type}>
                    {items.length > 1 && (
                      <div className="px-4 pt-3 pb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737686] dark:text-[#8c909f]">
                          {TYPE_LABELS[type] || type} ({items.length})
                        </span>
                      </div>
                    )}
                    {items.map((notif) => (
                      <div
                        key={notif.id}
                        className={`px-4 py-3 border-b border-[#737686]/10 dark:border-[#334155]/50 transition-colors ${
                          !notif.is_read
                            ? "bg-[#eff4ff]/50 dark:bg-[#1e293b]/50"
                            : "hover:bg-[#f8f9ff]/50 dark:hover:bg-[#1e293b]/30"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            {items.length <= 1 && (
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#737686] dark:text-[#8c909f]">
                                  {TYPE_LABELS[notif.notification_type] || notif.notification_type}
                                </span>
                            </div>
                            )}
                            <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd] truncate">
                              {notif.title}
                            </p>
                            <p className="text-xs text-[#434655] dark:text-[#c2c6d6] line-clamp-2 mt-0.5">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-[#737686]/60 dark:text-[#8c909f]/60 mt-1 block">
                              {timeAgo(notif.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            {!notif.is_read && (
                              <button
                                onClick={() => handleMarkRead(notif.id)}
                                className="p-1 text-[#737686] dark:text-[#8c909f] hover:text-[#2563eb] dark:hover:text-[#3b82f6] transition-colors"
                                title="Mark as read"
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(notif.id)}
                              className="p-1 text-[#737686] dark:text-[#8c909f] hover:text-[#ef4444] transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ));
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
}
