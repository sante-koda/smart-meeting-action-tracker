"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@clerk/nextjs";
import { Users, Mail, X, UserPlus, Clock, CheckCircle, ShieldAlert } from "lucide-react";
import { useActiveProject } from "@/context/ProjectContext";

interface Member {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  role: string;
}

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
  expires_at: string;
}

export default function MembersPage() {
  const { getToken } = useAuth();
  const activeProject = useActiveProject();
  const projectId = activeProject?.id;
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [userRole, setUserRole] = useState<string>("MEMBER");
  const [loading, setLoading] = useState(true);

  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"LEADER" | "MEMBER">("MEMBER");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!projectId) {
      setError("No project selected. Select a project from the sidebar.");
      setLoading(false);
      return;
    }
    const token = await getToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      const [membersRes, invitesRes] = await Promise.all([
        fetch(`/api/v1/projects/${projectId}/members/`, { headers }),
        fetch(`/api/v1/projects/${projectId}/invites/list/`, { headers }),
      ]);

      if (membersRes.ok) {
        const data = await membersRes.json();
        setMembers(data.members);
        setUserRole(data.user_context_role);
      }

      if (invitesRes.ok) {
        const data = await invitesRes.json();
        setInvitations(data.invitations);
      }
    } catch {
      setError("Failed to load workspace data.");
    } finally {
      setLoading(false);
    }
  }, [getToken, projectId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);

    const token = await getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      const res = await fetch(`/api/v1/projects/${projectId}/invites/`, {
        method: "POST",
        headers,
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });

      if (res.ok) {
        setInviteEmail("");
        setInviteRole("MEMBER");
        setShowInviteForm(false);
        fetchData();
      } else {
        const data = await res.json();
        setError(data.error || data.email?.[0] || "Failed to send invitation.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (inviteId: string) => {
    const token = await getToken();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`/api/v1/projects/${projectId}/invites/${inviteId}/`, {
      method: "DELETE",
      headers,
    });

    if (res.ok) fetchData();
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm text-[#737686] dark:text-[#8c909f]">Loading workspace data...</p>
        </div>
      </div>
    );
  }

  const pendingInvites = invitations.filter((inv) => inv.status === "PENDING");
  const isLeader = userRole === "LEADER";

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0b1c30] dark:text-[#dae2fd]">Members</h1>
            <p className="text-xs text-[#434655] dark:text-[#c2c6d6] mt-0.5">
              {members.length} {members.length === 1 ? "member" : "members"} in this workspace
            </p>
          </div>
          {isLeader && (
            <button
              onClick={() => setShowInviteForm(!showInviteForm)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] dark:rounded-[4px] hover:opacity-90 transition-opacity"
            >
              <UserPlus className="w-4 h-4" /> Invite
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-[8px] dark:rounded-[4px] text-xs text-red-700 dark:text-red-400">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {showInviteForm && (
          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-6 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#0b1c30] dark:text-[#dae2fd]">Invite a New Member</h3>
              <button onClick={() => setShowInviteForm(false)} className="p-1 text-[#737686] dark:text-[#8c909f] hover:text-[#0b1c30] dark:hover:text-[#dae2fd]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[8px] dark:rounded-[4px] border border-[#737686]/30 dark:border-[#334155] bg-white dark:bg-[#1e293b] text-sm text-[#0b1c30] dark:text-[#dae2fd] placeholder:text-[#737686]/50 focus:outline-none focus:ring-2 focus:ring-[#2563eb] dark:focus:ring-[#3b82f6] focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-1.5">Role</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setInviteRole("MEMBER")}
                    className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-[8px] dark:rounded-[4px] border transition-colors ${
                      inviteRole === "MEMBER"
                        ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 border-[#2563eb] dark:border-[#3b82f6] text-[#2563eb] dark:text-[#3b82f6]"
                        : "border-[#737686]/30 dark:border-[#334155] text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d]"
                    }`}
                  >
                    Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteRole("LEADER")}
                    className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-[8px] dark:rounded-[4px] border transition-colors ${
                      inviteRole === "LEADER"
                        ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 border-[#2563eb] dark:border-[#3b82f6] text-[#2563eb] dark:text-[#3b82f6]"
                        : "border-[#737686]/30 dark:border-[#334155] text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d]"
                    }`}
                  >
                    Leader
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={sending}
                className="w-full py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] dark:rounded-[4px] hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {sending ? "Sending..." : "Send Invitation"}
              </button>
            </form>
          </div>
        )}

        <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] shadow-sm dark:shadow-none overflow-hidden">
          <div className="px-5 py-4 border-b border-[#737686]/10 dark:border-[#334155]/50">
            <h3 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest">Active Members</h3>
          </div>
          <div className="divide-y divide-[#737686]/10 dark:divide-[#334155]/50">
            {members.map((member) => (
              <div key={member.id} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 flex items-center justify-center text-xs font-bold text-[#2563eb] dark:text-[#3b82f6]">
                    {(member.display_name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{member.display_name}</p>
                    <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">{member.email}</p>
                  </div>
                </div>
                <span className={`text-[9px] font-bold tracking-widest uppercase px-2 py-0.5 rounded ${
                  member.role === "LEADER"
                    ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                    : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                }`}>
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {isLeader && pendingInvites.length > 0 && (
          <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] shadow-sm dark:shadow-none overflow-hidden">
            <div className="px-5 py-4 border-b border-[#737686]/10 dark:border-[#334155]/50 flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" /> Pending Invitations
              </h3>
              <span className="text-[10px] font-mono text-[#737686] dark:text-[#8c909f]">{pendingInvites.length} pending</span>
            </div>
            <div className="divide-y divide-[#737686]/10 dark:divide-[#334155]/50">
              {pendingInvites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
                    <div>
                      <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd]">{inv.email}</p>
                      <div className="flex items-center gap-2 text-[10px] text-[#737686] dark:text-[#8c909f]">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          inv.role === "LEADER"
                            ? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        }`}>{inv.role}</span>
                        <span>Expires {new Date(inv.expires_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRevoke(inv.id)}
                    className="text-[10px] font-mono uppercase px-3 py-1.5 border border-red-200 dark:border-red-800 rounded-[4px] text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
