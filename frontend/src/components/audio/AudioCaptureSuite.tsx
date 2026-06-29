"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mic, Square, Disc, AlertTriangle, CheckCircle } from "lucide-react";
import { LocalAudioPayload } from "@/types/audio";

export default function AudioCaptureSuite() {
  const [worker, setWorker] = useState<Worker | null>(null);
  const [isWorkerReady, setIsWorkerReady] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [processingState, setProcessingState] = useState<string>("Idle");
  const [localManifests, setLocalManifests] = useState<LocalAudioPayload[]>([]);
  const [systemAlert, setSystemAlert] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamChunksRef = useRef<Blob[]>([]);
  const metricsTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Instantiate the Web Worker execution layer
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

        const runtimeMetadata: LocalAudioPayload = {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          durationSeconds: recordingSeconds,
          rawBlobSize: streamChunksRef.current.reduce((acc, chunk) => acc + chunk.size, 0),
          compressedBlobSize: mp3Blob.size,
          audioBlob: mp3Blob,
          status: "transcoded"
        };

        setLocalManifests((prev) => [runtimeMetadata, ...prev]);
        setProcessingState("Ready");
        streamChunksRef.current = [];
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
  }, []);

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

        // Pass binary object streams to the Web Worker thread for compilation
        worker?.postMessage({
          type: "TRANSCODE_AUDIO",
          payload: {
            rawAudioData: unifiedRawBlob,
            inputFileName: "input_raw_stream"
          }
        });
      };

      mediaRecorderRef.current = recorderInstance;
      recorderInstance.start(1000); // Sample recording stream fragments sequentially every 1000ms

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
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 rounded-none text-[#121414] font-sans max-w-xl">
      <div className="border-b border-[#e3e2df] pb-3 mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-500">Unit 5 Live Media Pipeline</h3>
        <p className="text-sm font-mono mt-0.5">Status Check Context: {processingState}</p>
      </div>

      {systemAlert && (
        <div className="mb-4 bg-rose-50 border border-rose-200 p-3 text-xs font-mono text-rose-700 flex items-start space-x-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{systemAlert}</span>
        </div>
      )}

      <div className="bg-[#efeeea] border border-[#e3e2df] p-6 flex flex-col items-center justify-center space-y-4 mb-6">
        <div className="font-mono text-2xl font-bold tracking-wider">
          {formattingRuntimeClock(recordingSeconds)}
        </div>

        {!isRecording ? (
          <button
            onClick={initializeRecordingPipeline}
            disabled={!isWorkerReady || processingState.startsWith("Transcoding")}
            className="bg-[#121414] hover:bg-neutral-800 disabled:opacity-30 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150"
          >
            <Mic className="w-4 h-4" />
            <span>Initialize Capture</span>
          </button>
        ) : (
          <button
            onClick={terminateRecordingPipeline}
            className="bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs uppercase tracking-widest font-bold px-6 py-3 flex items-center space-x-2 transition-all duration-150 animate-pulse"
          >
            <Square className="w-4 h-4" />
            <span>Halt Recording</span>
          </button>
        )}
      </div>

      {/* Local Buffer Metric Display Grid */}
      <div className="space-y-2">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Local Array Storage Buffers</h4>
        {localManifests.length === 0 ? (
          <p className="text-xs font-mono text-neutral-400 italic">No compressed audio sequences present in local cache arrays.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {localManifests.map((item) => (
              <div key={item.id} className="bg-white border border-[#e3e2df] p-3 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="font-bold text-[11px] text-neutral-700">{item.id.slice(0, 8)}...mp3</p>
                    <p className="text-[10px] opacity-50">{item.timestamp}</p>
                  </div>
                </div>
                <div className="text-right text-[11px]">
                  <p className="font-bold text-neutral-800">Size: {(item.compressedBlobSize / 1024).toFixed(1)} KB</p>
                  <p className="text-[10px] text-rose-700">Ratio: -{((1 - (item.compressedBlobSize / item.rawBlobSize)) * 100).toFixed(0)}%</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
