"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import Link from "next/link";
import { Shield, Clock, Mail, CheckCircle, Users, AlertTriangle } from "lucide-react";

export default function JoinWorkspacePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { getToken } = useAuth();

  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteData, setInviteData] = useState<{
    project_name: string;
    project_id: string;
    invited_email: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;

    if (!token) {
      setError("No invitation token found. Please check your invitation link.");
      setLoading(false);
      return;
    }

    if (isSignedIn && user) {
      setLoading(false);
    } else {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, user, token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setIsSubmitting(true);
    setError(null);

    if (!isSignedIn) {
      router.push(`/sign-up?redirect_url=/join?token=${token}`);
      return;
    }

    const jwt = await getToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (jwt) headers["Authorization"] = `Bearer ${jwt}`;

    try {
      const res = await fetch("/api/v1/auth/invite/accept/", {
        method: "POST",
        headers,
        body: JSON.stringify({ token }),
      });

      const data = await res.json();

      if (res.ok) {
        setAccepted(true);
        setTimeout(() => {
          router.push("/dashboard");
        }, 1500);
      } else {
        setError(data.error || "Failed to accept invitation.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const userEmail = user?.primaryEmailAddress?.emailAddress || "";

  return (
    <div className="min-h-screen bg-[#f8f9ff] dark:bg-[#0b1326] flex">
      <div className="hidden lg:flex w-1/2 bg-[#2563eb]/5 dark:bg-[#3b82f6]/5 border-r border-[#737686]/20 dark:border-[#334155] flex-col justify-between p-12">
        <div>
          <Link href="/" className="text-2xl font-bold tracking-tight text-[#0b1c30] dark:text-[#dae2fd]">SMAT</Link>
          <div className="mt-16">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold tracking-widest uppercase rounded-full">
              <CheckCircle className="w-3 h-3" /> Verified Invitation
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-[#0b1c30] dark:text-[#dae2fd] mt-6 mb-3">
              Welcome to the<br />Workspace
            </h1>
            <p className="text-[#434655] dark:text-[#c2c6d6] text-sm leading-relaxed max-w-md">
              Join your colleagues in a high-precision tracking environment designed for modern strategic teams.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-6 bg-white dark:bg-[#171f33]">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#0b1c30] dark:text-[#dae2fd] mb-3">You Are Joining</h3>
            <p className="text-lg font-bold text-[#0b1c30] dark:text-[#dae2fd]">
              {inviteData?.project_name || "Loading..."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#737686] dark:text-[#8c909f]">Region</span>
                <p className="font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Global North</p>
              </div>
              <div>
                <span className="text-[#737686] dark:text-[#8c909f]">Access Level</span>
                <p className="font-semibold text-[#0b1c30] dark:text-[#dae2fd]">Strategy Contributor</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#737686] dark:text-[#8c909f]">
              <Users className="w-3.5 h-3.5" />
              <span>Enterprise workspace</span>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">
          SMAT &copy; 2024 Smart Meeting Action Tracker. Enterprise-grade precision.
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {loading ? (
            <div className="text-center py-16">
              <p className="text-sm text-[#737686] dark:text-[#8c909f]">Verifying invitation...</p>
            </div>
          ) : accepted ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
                <CheckCircle className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mb-2">Welcome Aboard!</h2>
              <p className="text-sm text-[#434655] dark:text-[#c2c6d6]">Redirecting to your workspace...</p>
            </div>
          ) : error && !token ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-xl font-bold text-[#0b1c30] dark:text-[#dae2fd] mb-2">Invalid Invitation</h2>
              <p className="text-sm text-[#434655] dark:text-[#c2c6d6] mb-6">{error}</p>
              <Link href="/" className="text-sm font-semibold text-[#2563eb] dark:text-[#3b82f6]">
                Return to Home
              </Link>
            </div>
          ) : (
            <form onSubmit={handleAccept} className="space-y-8">
              <div className="text-center lg:text-left">
                <h2 className="text-xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Accept Invitation</h2>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] mb-2">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
                  <input
                    type="email"
                    value={isSignedIn ? userEmail : "Sign in to verify your email"}
                    disabled
                    className="w-full pl-10 pr-4 py-3 rounded-[8px] dark:rounded-[4px] border border-[#737686]/30 dark:border-[#334155] bg-[#eff4ff] dark:bg-[#1e293b] text-[#434655] dark:text-[#c2c6d6] text-sm cursor-not-allowed disabled:opacity-70"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-[8px] dark:rounded-[4px] text-xs text-red-700 dark:text-red-400">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-[#eff4ff] dark:bg-[#1e293b] rounded-[8px] dark:rounded-[4px] border border-[#737686]/20 dark:border-[#334155]">
                  <Shield className="w-5 h-5 text-[#2563eb] dark:text-[#3b82f6] mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd]">Enterprise-Grade Trust</h4>
                    <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6] mt-1">
                      All meetings and action items are encrypted end-to-end within your workspace tenant boundary.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-[#eff4ff] dark:bg-[#1e293b] rounded-[8px] dark:rounded-[4px] border border-[#737686]/20 dark:border-[#334155]">
                  <Clock className="w-5 h-5 text-[#2563eb] dark:text-[#3b82f6] mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-[#0b1c30] dark:text-[#dae2fd]">Immediate History</h4>
                    <p className="text-[10px] text-[#434655] dark:text-[#c2c6d6] mt-1">
                      Accepting gives you access to meeting transcripts and task tracking.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[52px] flex items-center justify-center gap-2 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-sm font-bold tracking-widest uppercase rounded-[8px] dark:rounded-[4px] hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Processing...
                  </span>
                ) : !isSignedIn ? (
                  "Sign In to Accept"
                ) : (
                  "Accept Invitation"
                )}
              </button>

              <p className="text-[10px] text-center text-[#737686] dark:text-[#8c909f]">
                By accepting, you agree to the Terms of Service and Privacy Policy.
              </p>
            </form>
          )}

          <div className="mt-8 text-center text-[10px] text-[#737686] dark:text-[#8c909f] lg:hidden space-x-4">
            <span>Terms</span>
            <span>Privacy</span>
            <span>Security</span>
            <span>Contact</span>
          </div>
        </div>
      </div>
    </div>
  );
}
