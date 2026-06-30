"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileText, CheckCircle2, AlertOctagon, RefreshCw, HardDriveDownload } from "lucide-react";

interface EvidenceAttachmentRecord {
  id: string;
  submission_attempt: number;
  original_filename: string;
  file_size_bytes: number;
  uploaded_at: string;
  storage_path: string;
}

interface TaskEvidenceTrackerProps {
  taskId: string;
  historicalSubmissions: EvidenceAttachmentRecord[];
  onUploadSuccess: () => void;
}

export function TaskEvidenceTracker({ taskId, historicalSubmissions, onUploadSuccess }: TaskEvidenceTrackerProps) {
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [networkSyncing, setNetworkSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputSelectorRef = useRef<HTMLInputElement>(null);

  const processDragOverEvent = (e: React.DragEvent) => { e.preventDefault(); };

  const handleDroppedFilePayload = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setActiveFile(e.dataTransfer.files[0]);
    }
  };

  const dispatchFormMultipartData = async () => {
    if (!activeFile) return;

    setNetworkSyncing(true);
    setStatusMessage(null);

    const packedFormCollection = new FormData();
    packedFormCollection.append("evidence_file", activeFile);

    try {
      const response = await fetch(`http://localhost:8000/api/v1/tasks/${taskId}/submit-evidence/`, {
        method: "POST",
        body: packedFormCollection,
      });

      const resultData = await response.json();

      if (!response.ok) {
        throw new Error(resultData.error || "Subsystem validation failures occurred during transport processing loops.");
      }

      setStatusMessage({ type: "success", text: resultData.message });
      setActiveFile(null);
      onUploadSuccess();

    } catch (faultSummary: any) {
      setStatusMessage({ type: "error", text: faultSummary.message });
    } finally {
      setNetworkSyncing(false);
    }
  };

  return (
    <div className="mt-6 border-t border-[#e3e2df] pt-6 bg-[#faf9f5] p-4">
      <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 mb-3 flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5" /> Unit 12 // Immutable Evidence Submission Pipeline
      </h3>

      {/* Interactive Dropzone Element Canvas */}
      <div
        onDragOver={processDragOverEvent}
        onDrop={handleDroppedFilePayload}
        onClick={() => fileInputSelectorRef.current?.click()}
        className="border-2 border-dashed border-neutral-300 hover:border-neutral-900 bg-white p-6 text-center cursor-pointer transition-colors duration-150 ease-in-out mb-4"
      >
        <input
          type="file"
          ref={fileInputSelectorRef}
          onChange={(e) => e.target.files?.[0] && setActiveFile(e.target.files[0])}
          className="hidden"
        />
        <UploadCloud className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
        <p className="text-xs font-sans text-neutral-600">
          Drag verification documents here, or <span className="underline font-bold text-neutral-900">browse local files</span>
        </p>
        <p className="text-[10px] font-mono text-neutral-400 mt-1 uppercase">MAXIMUM FILE SIZE ALLOCATION LIMIT: 25MB</p>
      </div>

      {/* Selected Metadata Preview Interface */}
      {activeFile && (
        <div className="bg-white border border-neutral-900 p-3 flex items-center justify-between mb-4 animate-fadeIn">
          <div className="flex items-center space-x-2 overflow-hidden">
            <FileText className="w-4 h-4 text-neutral-800 flex-shrink-0" />
            <div className="truncate text-xs font-mono text-neutral-700">
              {activeFile.name} <span className="text-neutral-400">({(activeFile.size / 1024 / 1024).toFixed(2)} MB)</span>
            </div>
          </div>
          <button
            disabled={networkSyncing}
            onClick={(e) => { e.stopPropagation(); dispatchFormMultipartData(); }}
            className="bg-neutral-900 text-white text-[10px] font-mono uppercase px-3 py-1 hover:bg-neutral-800 transition-colors flex items-center gap-1"
          >
            {networkSyncing ? <RefreshCw className="w-3 h-3 animate-spin" /> : "Commit Sub vNext"}
          </button>
        </div>
      )}

      {/* Context Verification Notifications Panel */}
      {statusMessage && (
        <div className={`p-3 text-xs font-mono uppercase flex items-center gap-2 mb-4 border ${
          statusMessage.type === "success" ? "bg-white border-neutral-900 text-neutral-900" : "bg-neutral-50 border-red-900 text-red-900"
        }`}>
          {statusMessage.type === "success" ? <CheckCircle2 className="w-4 h-4 text-neutral-900" /> : <AlertOctagon className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Immutable History Track Elements */}
      <div className="space-y-2 mt-4">
        <div className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-tight mb-1">Historical Audit Log Trail</div>
        {historicalSubmissions.length === 0 ? (
          <div className="text-[11px] font-sans text-neutral-400 italic">No evidence artifacts committed to this task workspace container yet.</div>
        ) : (
          historicalSubmissions.map((item) => (
            <div key={item.id} className="bg-white border border-[#e3e2df] p-2 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-2 truncate">
                <span className="bg-neutral-900 text-white text-[9px] px-1.5 py-0.5 font-bold">SUB_V{item.submission_attempt}</span>
                <span className="text-neutral-700 truncate max-w-[220px] md:max-w-md">{item.original_filename}</span>
              </div>
              <div className="flex items-center space-x-3 flex-shrink-0 text-[11px] text-neutral-500">
                <span>{new Date(item.uploaded_at).toLocaleDateString()}</span>
                <a
                  href={`https://supabase.co/storage/v1/object/authenticated/${item.storage_path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-neutral-900 transition-colors"
                  title="Download non-destructed reference file copy"
                >
                  <HardDriveDownload className="w-3.5 h-3.5 text-neutral-800" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
