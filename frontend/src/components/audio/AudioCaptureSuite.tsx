"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, Disc, AlertTriangle, CheckCircle, UploadCloud, ExternalLink, XCircle } from "lucide-react";
import { LocalAudioPayload } from "@/types/audio";
import { useAuth } from "@clerk/nextjs";
import { uploadAudio } from "@/lib/api";

export default function AudioCaptureSuite() {
  const { getToken } = useAuth();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [isWorkerReady, setIsWorkerReady] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [processingState, setProcessingState] = useState<string>("Idle");
  const [localManifests, setLocalManifests] = useState<LocalAudioPayload[]>([]);
  const [systemAlert, setSystemAlert] = useState<string | null>(null);
  const [sessionTitle, setSessionTitle] = useState<string>("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamChunksRef = useRef<Blob[]>([]);
  const metricsTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const ffmpegWorker = new Worker(new URL("../../../public/workers/ffmpeg.worker.js", import.meta.url));

    ffmpegWorker.onmessage = (event) => {
      const { type, payload, error } = event.data;
      if (type === "INITIALIZED") {
        setIsWorkerReady(true);
        setProcessingState("Ready");
      } else if (type === "INITIALIZATION_FAILED") {
        setSystemAlert(`WASM Environment Failure: ${error}`);
      } else if (type === "TRANSCODE_SUCCESS") {
        const mp3Blob = new Blob([payload.audioBuffer], { type: "audio/mp3" });

        const metadata: LocalAudioPayload = {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          durationSeconds: recordingSeconds,
          rawBlobSize: streamChunksRef.current.reduce((acc, chunk) => acc + chunk.size, 0),
          compressedBlobSize: mp3Blob.size,
          audioBlob: mp3Blob,
          title: sessionTitle || undefined,
          uploadStatus: "idle",
        };

        setLocalManifests((prev) => [metadata, ...prev]);
        setProcessingState("Ready");
        streamChunksRef.current = [];

        uploadToBackend(metadata, mp3Blob);
      } else if (type === "TRANSCODE_FAILED") {
        setSystemAlert(`Transcoding Interrupted: ${error}`);
        setProcessingState("Ready");
      }
    };

    ffmpegWorker.postMessage({ type: "INITIALIZE_FFMPEG" });
    setWorker(ffmpegWorker);

    return () => {
      ffmpegWorker.terminate();
    };
  }, [recordingSeconds, sessionTitle]);

  const uploadToBackend = async (item: LocalAudioPayload, blob: Blob) => {
    setLocalManifests((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, uploadStatus: "uploading" as const } : m))
    );

    try {
      const result = await uploadAudio(blob, item.title || "Meeting Recording", getToken);
      setLocalManifests((prev) =>
        prev.map((m) =>
          m.id === item.id
            ? { ...m, uploadStatus: "synced" as const, meetingId: result.meeting_id }
            : m
        )
      );
    } catch (err: any) {
      setLocalManifests((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, uploadStatus: "failed" as const } : m))
      );
      setSystemAlert(`Upload failed: ${err.message}`);
    }
  };

  const retryUpload = (item: LocalAudioPayload) => {
    uploadToBackend(item, item.audioBlob);
  };

  const clearTimerTrackingLoop = () => {
    if (metricsTimerRef.current) {
      clearInterval(metricsTimerRef.current);
      metricsTimerRef.current = null;
    }
  };

  const initializeRecordingPipeline = async () => {
    setSystemAlert(null);
    streamChunksRef.current = [];

    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 44100, echoCancellation: true }
      });

      const recorderInstance = new MediaRecorder(audioStream);

      recorderInstance.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          streamChunksRef.current.push(e.data);
        }
      };

      recorderInstance.onstop = () => {
        clearTimerTrackingLoop();
        setIsRecording(false);
        setProcessingState("Transcoding Payload...");

        const unifiedRawBlob = new Blob(streamChunksRef.current, { type: recorderInstance.mimeType });

        worker?.postMessage({
          type: "TRANSCODE_AUDIO",
          payload: {
            rawAudioData: unifiedRawBlob,
            inputFileName: "input_raw_stream"
          }
        });
      };

      mediaRecorderRef.current = recorderInstance;
      recorderInstance.start(1000);

      setRecordingSeconds(0);
      setIsRecording(true);
      setProcessingState("Recording Live Stream...");

      metricsTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

    } catch (err: any) {
      setSystemAlert(`Access to audio devices denied: ${err.message}`);
    }
  };

  const terminateRecordingPipeline = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const formattingRuntimeClock = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600).toString().padStart(2, "0");
    const mins = Math.floor((totalSecs % 3600) / 60).toString().padStart(2, "0");
    const secs = (totalSecs % 60).toString().padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  };

  return (
    <div className="bg-white dark:bg-[#171f33] border border-[#737686]/20 dark:border-[#334155] rounded-[16px] dark:rounded-[8px] p-5 shadow-sm dark:shadow-none">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[#0b1c30] dark:text-[#dae2fd]">
          Audio Recorder
        </h3>
        <span className="text-[10px] font-mono text-[#737686] dark:text-[#8c909f]">
          {processingState}
        </span>
      </div>

      {systemAlert && (
        <div className="mb-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 p-3 text-xs font-mono text-rose-700 dark:text-rose-300 flex items-start space-x-2 rounded-[8px] dark:rounded-[4px]">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{systemAlert}</span>
          <button onClick={() => setSystemAlert(null)} className="ml-auto">
            <XCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#eff4ff]/30 dark:bg-[#222a3d]/30 border border-[#737686]/20 dark:border-[#334155] rounded-[8px] dark:rounded-[4px] p-5 flex flex-col items-center space-y-4 mb-4">
        <div className="font-mono text-3xl font-bold tracking-wider text-[#0b1c30] dark:text-[#dae2fd]">
          {formattingRuntimeClock(recordingSeconds)}
        </div>

        {!isRecording && (
          <div className="w-full max-w-sm">
            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              placeholder="Meeting title (e.g., Q4 Strategy)"
              className="w-full mb-3 px-4 py-2 rounded-[8px] dark:rounded-[4px] border border-[#737686]/30 dark:border-[#334155] bg-white dark:bg-[#1e293b] text-sm text-[#0b1c30] dark:text-[#dae2fd] placeholder:text-[#737686]/50 focus:outline-none focus:ring-2 focus:ring-[#2563eb] dark:focus:ring-[#3b82f6] focus:border-transparent"
            />
          </div>
        )}

        {!isRecording ? (
          <button
            onClick={initializeRecordingPipeline}
            disabled={!isWorkerReady || processingState.startsWith("Transcoding")}
            className="bg-[#2563eb] dark:bg-[#3b82f6] hover:opacity-90 disabled:opacity-50 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150 rounded-[8px] dark:rounded-[4px]"
          >
            <Disc className="w-4 h-4" />
            <span>Start Recording</span>
          </button>
        ) : (
          <button
            onClick={terminateRecordingPipeline}
            className="bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150 animate-pulse rounded-[8px] dark:rounded-[4px]"
          >
            <Square className="w-4 h-4" />
            <span>Stop Recording</span>
          </button>
        )}
      </div>

      <div className="space-y-2">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#737686] dark:text-[#8c909f]">
          Recordings
        </h4>
        {localManifests.length === 0 ? (
          <p className="text-xs font-mono text-[#737686]/50 dark:text-[#8c909f]/50 italic">
            No recordings yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {localManifests.map((item) => (
              <div key={item.id} className="bg-white dark:bg-[#1e293b] border border-[#737686]/20 dark:border-[#334155] rounded-[8px] dark:rounded-[4px] p-3 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center space-x-2 min-w-0">
                  {item.uploadStatus === "synced" ? (
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                  ) : item.uploadStatus === "uploading" ? (
                    <UploadCloud className="w-4 h-4 text-[#2563eb] dark:text-[#3b82f6] animate-pulse flex-shrink-0" />
                  ) : item.uploadStatus === "failed" ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                  ) : (
                    <Disc className="w-4 h-4 text-[#737686] flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-[11px] text-[#0b1c30] dark:text-[#dae2fd] truncate">
                      {item.title || `${item.id.slice(0, 8)}...mp3`}
                    </p>
                    <p className="text-[10px] text-[#737686] dark:text-[#8c909f]">
                      {item.durationSeconds}s &middot; {(item.compressedBlobSize / 1024).toFixed(1)} KB
                      {item.uploadStatus === "uploading" && " \u00b7 Uploading..."}
                      {item.uploadStatus === "synced" && " \u00b7 Synced"}
                      {item.uploadStatus === "failed" && " \u00b7 Failed"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {item.uploadStatus === "failed" && (
                    <button onClick={() => retryUpload(item)} className="p-1 hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] rounded-[4px]" title="Retry upload">
                      <UploadCloud className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    </button>
                  )}
                  {item.uploadStatus === "synced" && item.meetingId && (
                    <a
                      href={`/dashboard/transcript?meeting_id=${item.meetingId}`}
                      className="p-1 hover:bg-[#eff4ff] dark:hover:bg-[#222a3d] rounded-[4px]"
                      title="View transcript"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
