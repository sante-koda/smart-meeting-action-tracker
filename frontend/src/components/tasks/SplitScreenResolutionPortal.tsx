"use client";

import React, { useState } from "react";
import { CopyX, CheckSquare, ShieldAlert, ArrowLeftRight, HelpCircle } from "lucide-react";

interface ConflictingMatchMetadata {
  id: string;
  title: string;
  description: string;
  calculated_distance: number;
}

interface SplitScreenResolutionPortalProps {
  meetingId: string;
  incomingTaskTitle: string;
  incomingTaskDescription: string;
  incomingTaskAssignees: string[];
  conflictingMatch: ConflictingMatchMetadata;
  flaggedTaskId: string;
  onResolutionComplete: () => void;
}

export default function SplitScreenResolutionPortal({
  meetingId,
  incomingTaskTitle,
  incomingTaskDescription,
  incomingTaskAssignees,
  conflictingMatch,
  flaggedTaskId,
  onResolutionComplete
}: SplitScreenResolutionPortalProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const executeResolutionAction = async (actionType: "FORCE_RELEASE" | "DISCARD") => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`http://localhost:8000/api/v1/tasks/resolve-hold/${flaggedTaskId}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionType })
      });
      
      if (response.ok) {
        onResolutionComplete();
      } else {
        const errorData = await response.json();
        setErrorMessage(errorData.error || "Failed to submit resolution response choice metrics.");
      }
    } catch (err: any) {
      setErrorMessage(`Connection fault interface error output: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans max-w-6xl w-full mx-auto shadow-sm">
      <div className="border-b border-[#e3e2df] pb-4 mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-800 flex items-center">
            <ShieldAlert className="w-4 h-4 mr-2 text-neutral-900" /> Vector Distance Deduplication Engine
          </h2>
          <p className="text-[11px] font-mono text-neutral-500 mt-1">
            ALERT // COLLISION DETECTED // COSINE DISTANCE: {conflictingMatch.calculated_distance.toFixed(4)}
          </p>
        </div>
        <div className="bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[10px] uppercase px-2 py-1 rounded-sm tracking-tight font-bold">
          STATUS: DUPLICATE_HOLD ACTIVE
        </div>
      </div>

      {errorMessage && (
        <div className="bg-neutral-100 border border-neutral-300 text-xs font-mono p-3 mb-4 text-neutral-800">
          EXCEPTION: {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        <div className="bg-white border border-[#e3e2df] p-5 flex flex-col justify-between">
          <div>
            <div className="bg-neutral-100 text-neutral-800 text-[10px] font-mono uppercase px-2 py-0.5 border border-neutral-200 inline-block mb-3 tracking-wider font-bold">
              INCOMING CANDIDATE OBJECT
            </div>
            <h3 className="text-sm font-bold tracking-tight mb-2 text-[#121414]">{incomingTaskTitle}</h3>
            <p className="text-xs text-neutral-600 leading-relaxed font-sans">{incomingTaskDescription}</p>
          </div>
          <div className="mt-6 pt-3 border-t border-[#f5f4f0] text-[11px] font-mono text-neutral-500">
            ASSIGNED WORKSPACE PARTNERS: {incomingTaskAssignees.join(", ") || "None"}
          </div>
        </div>

        <div className="bg-white border border-[#e3e2df] p-5 flex flex-col justify-between">
          <div>
            <div className="bg-neutral-900 text-[#faf9f5] text-[10px] font-mono uppercase px-2 py-0.5 inline-block mb-3 tracking-wider font-bold">
              EXISTING CONFLICT MATCH (DATABASE DATA)
            </div>
            <h3 className="text-sm font-bold tracking-tight mb-2 text-[#121414]">{conflictingMatch.title}</h3>
            <p className="text-xs text-neutral-600 leading-relaxed font-sans">{conflictingMatch.description}</p>
          </div>
          <div className="mt-6 pt-3 border-t border-[#f5f4f0] text-[11px] font-mono text-neutral-400 italic flex items-center justify-between">
            <span>RECORD REFERENCE KEY: {conflictingMatch.id.slice(0, 8)}...</span>
            <span className="font-bold text-neutral-800 not-italic">THRES: &lt; 0.15</span>
          </div>
        </div>

      </div>

      <div className="border-t border-[#e3e2df] pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-neutral-500 font-sans leading-tight max-w-md">
          <HelpCircle className="w-3.5 h-3.5 inline mr-1 text-neutral-400 align-text-bottom" />
          The semantic analyzer detected overlapping context parameters. Please confirm if you wish to bypass validation constraints or drop the duplicate draft item.
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => executeResolutionAction("DISCARD")}
            disabled={isSubmitting}
            className="flex items-center text-xs font-mono uppercase tracking-tight border border-neutral-300 text-neutral-700 bg-white hover:bg-neutral-50 px-4 py-2.5 transition-colors duration-150 rounded-sm"
          >
            <CopyX className="w-3.5 h-3.5 mr-2" /> DISCARD INCOMING ITEM
          </button>
          <button
            onClick={() => executeResolutionAction("FORCE_RELEASE")}
            disabled={isSubmitting}
            className="flex items-center text-xs font-mono uppercase tracking-tight bg-[#121414] text-[#faf9f5] hover:bg-neutral-800 px-4 py-2.5 transition-colors duration-150 font-bold rounded-sm"
          >
            <CheckSquare className="w-3.5 h-3.5 mr-2" /> BYPASS HOLD AND FORCE CREATE
          </button>
        </div>
      </div>
    </div>
  );
}
