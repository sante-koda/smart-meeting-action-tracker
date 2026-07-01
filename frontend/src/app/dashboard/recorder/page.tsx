"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  Mic, Square, Loader2, AlertCircle, RefreshCw, Clock, CheckCircle, XCircle, Upload
} from "lucide-react";
import { uploadAudio } from "@/lib/api";

interface Meeting {
  id: string;
  title: string;
  project_id: string;
  processing_status: string;
  created_at: string;
}

export default function RecorderPage() {
  const { isLoaded, getToken } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  const fetchMeetings = async () => {
    if (!isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch("/api/v1/meetings/", { headers, credentials: "include" });
      if (res.ok) setMeetings(await res.json());
    } catch {
      setError("Failed to load meetings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (isLoaded) fetchMeetings(); }, [isLoaded]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(chunks.current, { type: "audio/webm" });
        const meetingTitle = title.trim() || `Recording ${new Date().toLocaleString()}`;
        setUploading(true);
        try {
          await uploadAudio(blob, meetingTitle, getToken);
          setTitle("");
          await fetchMeetings();
        } catch (e: any) {
          setError(e.message || "Upload failed");
        } finally {
          setUploading(false);
        }
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorder.current = mr;
      setRecording(true);
    } catch {
      setError("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && recording) {
      mediaRecorder.current.stop();
      setRecording(false);
    }
  };

  const statusIcon = (status: string) => {
    if (status === "SUCCESS") return <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />;
    if (status === "FAILURE") return <XCircle className="w-3.5 h-3.5 text-red-500" />;
    return <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />;
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0b1c30] dark:text-[#dae2fd]">Recorder</h1>
          <p className="text-xs text-[#737686] dark:text-[#8c909f] mt-0.5">Record and process meetings</p>
        </div>

        <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-6 shadow-sm dark:shadow-none">
          <h2 className="text-sm font-bold text-[#0b1c30] dark:text-[#dae2fd] mb-4">New Recording</h2>
          <div className="flex items-center gap-4">
            <input
              value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title..."
              disabled={recording || uploading}
              className="flex-1 px-3 py-2.5 text-sm bg-[#f8f9ff] dark:bg-[#1e293b] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] text-[#0b1c30] dark:text-[#dae2fd] placeholder:text-[#737686]/50 focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30 disabled:opacity-50"
            />
            {!recording ? (
              <>
                <button onClick={startRecording} disabled={uploading}
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white text-xs font-bold uppercase rounded-[8px] hover:bg-red-700 transition-colors disabled:opacity-50">
                  <Mic className="w-4 h-4" /> Record
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const meetingTitle = title.trim() || file.name.replace(/\.[^/.]+$/, "");
                    setUploading(true);
                    setError(null);
                    try {
                      await uploadAudio(file, meetingTitle, getToken);
                      setTitle("");
                      await fetchMeetings();
                    } catch (e: any) {
                      setError(e.message || "Upload failed");
                    } finally {
                      setUploading(false);
                      if (fileInput.current) fileInput.current.value = "";
                    }
                  }}
                />
                <button onClick={() => fileInput.current?.click()} disabled={uploading}
                  className="flex items-center gap-2 px-5 py-2.5 border border-[#737686]/30 dark:border-[#334155] text-[#434655] dark:text-[#c2c6d6] text-xs font-bold uppercase rounded-[8px] hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] transition-colors disabled:opacity-50">
                  <Upload className="w-4 h-4" /> Upload
                </button>
              </>
            ) : (
              <button onClick={stopRecording}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#0b1c30] dark:bg-[#dae2fd] text-white dark:text-[#0b1c30] text-xs font-bold uppercase rounded-[8px] hover:opacity-90 transition-colors">
                <Square className="w-4 h-4" /> Stop
              </button>
            )}
          </div>
          {recording && (
            <div className="flex items-center gap-2 mt-3">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-xs text-red-500 font-semibold">Recording...</span>
            </div>
          )}
          {uploading && (
            <div className="flex items-center gap-2 mt-3">
              <Loader2 className="w-4 h-4 animate-spin text-[#2563eb]" />
              <span className="text-xs text-[#737686] dark:text-[#8c909f]">Uploading...</span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 mt-3 text-xs text-red-500">
              <AlertCircle className="w-3.5 h-3.5" /> {error}
              <button onClick={() => setError(null)} className="underline ml-1">Dismiss</button>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#0b1c30] dark:text-[#dae2fd] uppercase tracking-widest">Past Recordings</h2>
            <button onClick={fetchMeetings} className="text-[10px] text-[#2563eb] dark:text-[#3b82f6] font-semibold">
              <RefreshCw className="w-3.5 h-3.5 inline mr-1" />Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-[#737686]" />
            </div>
          ) : meetings.length === 0 ? (
            <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-8 text-center shadow-sm dark:shadow-none">
              <Mic className="w-12 h-12 mx-auto mb-3 text-[#737686] dark:text-[#8c909f]" />
              <p className="text-sm font-medium text-[#0b1c30] dark:text-[#dae2fd]">No meetings yet</p>
              <p className="text-xs text-[#737686] dark:text-[#8c909f] mt-1">Record your first meeting to begin.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] shadow-sm dark:shadow-none overflow-hidden">
              <div className="divide-y divide-[#737686]/10 dark:divide-[#334155]/50">
                {meetings.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-5 py-4 hover:bg-[#eff4ff]/30 dark:hover:bg-[#222a3d]/30 transition-colors">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#eff4ff] dark:bg-[#1e293b] flex items-center justify-center flex-shrink-0">
                        <Mic className="w-4 h-4 text-[#737686] dark:text-[#8c909f]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0b1c30] dark:text-[#dae2fd] truncate">{m.title}</p>
                        <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">{new Date(m.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {statusIcon(m.processing_status)}
                      <span className="text-[9px] font-bold tracking-widest uppercase text-[#737686] dark:text-[#8c909f]">{m.processing_status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
