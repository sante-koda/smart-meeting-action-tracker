"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { FileText, Loader2, Mic, AlertCircle, RefreshCw } from "lucide-react";
import Link from "next/link";

interface Meeting {
  id: string;
  title: string;
  project_id: string;
  processing_status: string;
  created_at: string;
}

interface TranscriptSegment {
  id: string;
  [key: string]: any;
}

export default function TranscriptPage() {
  const { isLoaded, getToken } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<string | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [loadingMeetings, setLoadingMeetings] = useState(true);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    (async () => {
      try {
        const token = await getToken();
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch("/api/v1/meetings/", { headers, credentials: "include" });
        if (res.ok) setMeetings(await res.json());
      } finally {
        setLoadingMeetings(false);
      }
    })();
  }, [getToken]);

  const fetchTranscript = async (meetingId: string) => {
    setSelectedMeeting(meetingId);
    setLoadingTranscript(true);
    setError(null);
    try {
      const token = await getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`/api/v1/transcript/stream/${meetingId}/`, { headers, credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        const raw = data.segments || [];
        setSegments(raw.length > 0 ? raw.map((s: any) => ({
          id: s.id,
          speaker: s.speaker_label || s.speaker || "Speaker",
          text: s.text || "",
          timestamp: s.start_time ? `${s.start_time}s` : "",
        })) : []);
      } else {
        setSegments([]);
      }
    } catch {
      setError("Failed to load transcript");
      setSegments([]);
    } finally {
      setLoadingTranscript(false);
    }
  };

  if (loadingMeetings) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Transcript</h1>
        </div>

        {meetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
            <FileText className="w-16 h-16 text-[#737686] dark:text-[#8c909f] mb-6" />
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-[#dae2fd]">No transcript available</h2>
            <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1">Process a meeting first.</p>
            <Link href="/dashboard/recorder"
              className="mt-6 flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] dark:bg-[#3b82f6] text-white text-xs font-bold tracking-widest uppercase rounded-[8px] hover:opacity-90 transition-opacity">
              <Mic className="w-4 h-4" /> Record Meeting
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#737686] dark:text-[#8c909f] mb-3">Meetings</h2>
              <div className="space-y-2">
                {meetings.map((m) => (
                  <button key={m.id} onClick={() => fetchTranscript(m.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-[8px] text-sm transition-colors ${
                      selectedMeeting === m.id
                        ? "bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 text-[#2563eb] dark:text-[#3b82f6] font-semibold"
                        : "text-[#434655] dark:text-[#c2c6d6] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d]"
                    }`}>
                    <p className="truncate">{m.title}</p>
                    <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">{m.processing_status}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3">
              {!selectedMeeting ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
                  <FileText className="w-12 h-12 text-[#737686] dark:text-[#8c909f] mb-4" />
                  <p className="text-sm text-[#737686] dark:text-[#8c909f]">Select a meeting to view its transcript</p>
                </div>
              ) : loadingTranscript ? (
                <div className="flex items-center justify-center min-h-[40vh]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
                  <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
                  <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">{error}</p>
                  <button onClick={() => selectedMeeting && fetchTranscript(selectedMeeting)}
                    className="mt-4 flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#2563eb] dark:text-[#3b82f6] bg-[#2563eb]/10 dark:bg-[#3b82f6]/20 rounded-[8px] hover:bg-[#2563eb]/20 dark:hover:bg-[#3b82f6]/30 transition-colors">
                    <RefreshCw className="w-3.5 h-3.5" /> Retry
                  </button>
                </div>
              ) : segments.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
                  <FileText className="w-12 h-12 text-[#737686] dark:text-[#8c909f] mb-4" />
                  <p className="text-sm text-[#737686] dark:text-[#8c909f]">No transcript available for this meeting.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {segments.map((seg) => (
                    <div key={seg.id} className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] p-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-[#2563eb] dark:text-[#3b82f6]">{seg.speaker}</span>
                        <span className="text-[10px] text-[#737686] dark:text-[#8c909f]">{seg.timestamp}</span>
                      </div>
                      <p className="text-sm text-[#0b1c30] dark:text-[#dae2fd]">{seg.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
