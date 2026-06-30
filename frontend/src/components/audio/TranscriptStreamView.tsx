"use client";

import React, { useState, useEffect } from "react";
import { MessageSquare, Clock, Terminal, ShieldAlert } from "lucide-react";

interface TextSegment {
  id: string;
  start_time: number;
  end_time: number;
  speaker_label: string;
  text: string;
}

interface StreamPanelProperties {
  meetingId: string;
  isActiveContext: boolean;
}

export default function TranscriptStreamView({ meetingId, isActiveContext }: StreamPanelProperties) {
  const [segments, setSegments] = useState<TextSegment[]>([]);
  const [pipelineState, setPipelineState] = useState<string>("AWAITING_CONTEXT");
  const [networkError, setNetworkError] = useState<string | null>(null);

  useEffect(() => {
    if (!meetingId || !isActiveContext) return;

    const pullTextSegmentUpdates = async () => {
      try {
        const networkResponse = await fetch(`http://localhost:8000/api/v1/transcript/stream/${meetingId}/`);
        if (!networkResponse.ok) throw new Error("Backend synchronization loop dropped connectivity.");

        const runtimePayload = await networkResponse.json();
        setPipelineState(runtimePayload.processing_status);
        setSegments(runtimePayload.segments);
        setNetworkError(null);
      } catch (err: any) {
        setNetworkError(`Streaming connectivity fault: ${err.message}`);
      }
    };

    pullTextSegmentUpdates();

    const trackingTimerHandle = setInterval(() => {
      pullTextSegmentUpdates();
    }, 1500);

    return () => clearInterval(trackingTimerHandle);
  }, [meetingId, isActiveContext]);

  const transformTimeFormatting = (secondsValue: number) => {
    const mins = Math.floor(secondsValue / 60).toString().padStart(2, "0");
    const secs = Math.floor(secondsValue % 60).toString().padStart(2, "0");
    const ms = Math.floor((secondsValue % 1) * 100).toString().padStart(2, "0");
    return `${mins}:${secs}.${ms}`;
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans w-full max-w-3xl mt-4">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-3 mb-4">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-neutral-500 flex items-center">
            <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-[#121414]" /> Live Transcription Parsing Panel
          </h4>
          <p className="text-[10px] font-mono opacity-50 mt-0.5">TARGET RUNTIME ID: {meetingId}</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono uppercase bg-[#efeeea] border border-[#e3e2df] px-2.5 py-1 font-bold">
            Pipeline: {pipelineState}
          </span>
        </div>
      </div>

      {networkError && (
        <div className="mb-4 bg-rose-50 border border-rose-200 p-3 text-xs font-mono text-rose-700 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{networkError}</span>
        </div>
      )}

      <div className="bg-white border border-[#e3e2df] p-4 min-h-64 max-h-96 overflow-y-auto space-y-4">
        {segments.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-56 text-neutral-400 italic text-xs font-mono space-y-2">
            <Terminal className="w-5 h-5 opacity-40 animate-pulse text-[#121414]" />
            <p>Awaiting operational pipeline entry execution blocks...</p>
          </div>
        ) : (
          segments.map((segment) => (
            <div key={segment.id} className="group border-b border-[#f5f4f0] pb-3 last:border-0 flex flex-col space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                <span className="font-bold text-neutral-700 tracking-wide uppercase">
                  {segment.speaker_label}
                </span>
                <span className="flex items-center tracking-tighter bg-[#f5f4f0] px-1.5 py-0.5 text-neutral-500 rounded-sm">
                  <Clock className="w-2.5 h-2.5 mr-1" />
                  {transformTimeFormatting(segment.start_time)} → {transformTimeFormatting(segment.end_time)}
                </span>
              </div>
              <p className="text-sm font-sans leading-relaxed text-[#121414] pl-2 border-l-2 border-[#e3e2df] group-hover:border-[#121414] transition-colors duration-150">
                {segment.text}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
