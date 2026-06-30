"use client";

import React, { useState, useEffect } from "react";
import { Cpu, CheckCircle, AlertTriangle, User, Layers, FileText } from "lucide-react";

interface ExtractedTask {
  id: string;
  title: string;
  description: string;
  assignees: string[];
  context_segments: string[];
}

interface ComponentProperties {
  meetingId: string;
}

export default function AITaskExtractionPanel({ meetingId }: ComponentProperties) {
  const [tasks, setTasks] = useState<ExtractedTask[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchTasksPayload = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/ai/tasks/${meetingId}/`);
      if (response.ok) {
        const payload = await response.json();
        setTasks(payload.tasks);
      }
    } catch (err) {
      console.error("Error retrieving extracted agile task sets:", err);
    }
  };

  useEffect(() => {
    if (meetingId) {
      fetchTasksPayload();
    }
  }, [meetingId]);

  const handleTriggerExtractionPipeline = async () => {
    setIsProcessing(true);
    setActionMessage("Running structure parsing engine checks...");
    try {
      const response = await fetch(`http://localhost:8000/api/v1/ai/extract/${meetingId}/`, {
        method: "POST",
      });
      const data = await response.json();
      if (response.ok && data.status === "SUCCESS") {
        setActionMessage("Pydantic matrix assertions passed successfully.");
        await fetchTasksPayload();
      } else {
        setActionMessage(`Pipeline parsing exception: ${data.message}`);
      }
    } catch (err: any) {
      setActionMessage(`Network connection execution fault: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans w-full max-w-5xl">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-4 mb-6">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider flex items-center">
            <Cpu className="w-4 h-4 mr-2 text-[#121414]" /> Structured AI Task Extraction Engine
          </h3>
          <p className="text-xs opacity-60 font-mono mt-1">CONTEXT CONSTRAINTS SPEC: UNIT 8 STRUCTURED FLOW</p>
        </div>
        <button
          onClick={handleTriggerExtractionPipeline}
          disabled={isProcessing}
          className="text-xs font-mono uppercase bg-[#121414] text-[#faf9f5] px-4 py-2 hover:bg-neutral-800 disabled:opacity-40 transition-colors duration-150 rounded-sm font-bold"
        >
          {isProcessing ? "Processing Structure..." : "Trigger AI Task Extraction"}
        </button>
      </div>

      {actionMessage && (
        <div className="mb-6 bg-[#f5f4f0] border border-[#e3e2df] p-3 text-xs font-mono flex items-center space-x-2">
          <AlertTriangle className="w-3.5 h-3.5 text-neutral-600 flex-shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        <div className="bg-[#efeeea] border border-[#e3e2df] p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-3 flex items-center">
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Pipeline Verification Telemetry
            </h4>
            <p className="text-xs leading-relaxed text-neutral-700 font-sans">
              This panel converts unstructured text arrays into structured database rows using strict Pydantic schemas.
              The system creates explicit database records linking tasks to their original source transcript segments
              to ensure absolute traceability.
            </p>
          </div>
          <div className="mt-6 border-t border-[#e3e2df] pt-3 font-mono text-[10px] space-y-1 opacity-60">
            <div>VALIDATION FRAMEWORK: INSTRUCTOR ENGINE</div>
            <div>OUTPUT TYPE: PYDANTIC SCHEMA SPEC COMPLIANT</div>
            <div>TRANSACTION ROLLBACK POLICIES: ATOMIC ACTIVE</div>
          </div>
        </div>

        <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
          {tasks.length === 0 ? (
            <div className="border border-dashed border-[#e3e2df] p-8 text-center text-xs font-mono text-neutral-400 italic">
              No tasks extracted yet. Click the extraction trigger button above to run the pipeline.
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="bg-white border border-[#e3e2df] p-4 relative hover:shadow-sm transition-shadow duration-150">
                <div className="absolute top-4 right-4 flex items-center text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-sm">
                  <CheckCircle className="w-3 h-3 mr-1" /> VALIDATED
                </div>

                <h4 className="text-sm font-bold text-[#121414] pr-16 mb-2 font-sans tracking-tight">
                  {task.title}
                </h4>

                <p className="text-xs text-neutral-600 font-sans leading-relaxed mb-4 pl-2 border-l border-neutral-300">
                  {task.description}
                </p>

                <div className="flex flex-wrap gap-3 items-center text-[11px] font-mono text-neutral-500 pt-2 border-t border-[#f5f4f0]">
                  <div className="flex items-center space-x-1">
                    <User className="w-3 h-3 text-neutral-700" />
                    <span className="font-bold text-neutral-700">Assignees:</span>
                    <span>{task.assignees.length > 0 ? task.assignees.join(", ") : "Unassigned"}</span>
                  </div>
                  <div className="flex items-center space-x-1 ml-auto bg-[#f5f4f0] px-2 py-0.5 rounded-sm text-[10px]">
                    <Layers className="w-3 h-3 text-neutral-600" />
                    <span className="font-bold text-neutral-600">Lineage Mappings:</span>
                    <span>{task.context_segments.length} segment(s)</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
