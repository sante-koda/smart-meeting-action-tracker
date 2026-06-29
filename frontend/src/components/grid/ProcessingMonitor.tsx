"use client";

import React, { useState, useEffect } from "react";
import { Server, Activity, CheckCircle2, XCircle, Play, Layers } from "lucide-react";

interface GridJobState {
  meeting_id: string;
  title: string;
  processing_status: "AWAITING_CONTEXT" | "PROCESSING" | "SUCCESS" | "FAILURE";
  error_log: string | null;
}

export default function ProcessingMonitor() {
  const [activeJobs, setActiveJobs] = useState<GridJobState[]>([]);
  const [syncLabelName, setSyncLabelName] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Poll status coordinates for active backgrounds at set intervals
  useEffect(() => {
    const monitoringInterval = setInterval(() => {
      const pendingJobs = activeJobs.filter(job => 
        job.processing_status === "AWAITING_CONTEXT" || job.processing_status === "PROCESSING"
      );

      pendingJobs.forEach(async (job) => {
        try {
          const response = await fetch(`http://localhost:8000/api/v1/grid/status/${job.meeting_id}/`);
          if (response.ok) {
            const freshData: GridJobState = await response.json();
            setActiveJobs((prev) => 
              prev.map((p) => p.meeting_id === freshData.meeting_id ? freshData : p)
            );
          }
        } catch (err) {
          console.error("Failed to query status resolution metrics:", err);
        }
      });
    }, 2000);

    return () => clearInterval(monitoringInterval);
  }, [activeJobs]);

  const dispatchTestPayloadToBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!syncLabelName.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("http://localhost:8000/api/v1/grid/dispatch/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: syncLabelName })
      });

      if (response.ok) {
        const structuralRecord: GridJobState = await response.json();
        setActiveJobs((prev) => [structuralRecord, ...prev]);
        setSyncLabelName("");
      }
    } catch (err) {
      console.error("Broker pipeline dispatch rejected:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadgeStyles = (status: string) => {
    switch (status) {
      case "AWAITING_CONTEXT":
        return "border border-[#121414] border-opacity-40 text-neutral-500 bg-transparent";
      case "PROCESSING":
        return "bg-amber-500 text-black font-bold animate-pulse";
      case "SUCCESS":
        return "bg-[#121414] text-white font-bold";
      case "FAILURE":
        return "bg-[#e11d48] text-white font-mono";
      default:
        return "bg-neutral-200 text-neutral-800";
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans max-w-2xl">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-4 mb-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-500 flex items-center space-x-1">
            <Layers className="w-3 h-3 mr-1" /> Unit 6 Asynchronous Grid Engine
          </h3>
          <p className="text-sm font-mono mt-0.5">Broker: redis://127.0.0.1:6379/0</p>
        </div>
      </div>

      {/* Pipeline Trigger Interface Form Component */}
      <form onSubmit={dispatchTestPayloadToBroker} className="flex space-x-2 mb-6">
        <input 
          type="text"
          required
          value={syncLabelName}
          onChange={(e) => setSyncLabelName(e.target.value)}
          placeholder="E.g., Production Architecture Review Session"
          className="flex-1 bg-white border border-[#e3e2df] p-2.5 font-mono text-xs focus:outline-none focus:border-[#121414]"
          disabled={isSubmitting}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#121414] hover:bg-neutral-800 disabled:opacity-40 text-white font-mono text-xs uppercase tracking-widest px-4 py-2.5 flex items-center space-x-2 transition-all duration-150"
        >
          <Play className="w-3 h-3" />
          <span>Queue Task</span>
        </button>
      </form>

      {/* Grid Execution Stack Output Block Container */}
      <div className="space-y-3">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Active Grid Execution Context Logs</h4>
        {activeJobs.length === 0 ? (
          <p className="text-xs font-mono text-neutral-400 italic p-4 border border-dashed border-[#e3e2df] bg-[#efeeea] text-center">
            No running pipeline elements registered inside the transaction context stack.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {activeJobs.map((job) => (
              <div key={job.meeting_id} className="bg-white border border-[#e3e2df] p-4 flex flex-col space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-neutral-800">{job.title}</p>
                    <p className="text-[10px] font-mono opacity-40 mt-0.5">ID: {job.meeting_id}</p>
                  </div>
                  <span className={`text-[9px] font-mono tracking-wider uppercase px-2 py-0.5 ${getStatusBadgeStyles(job.processing_status)}`}>
                    {job.processing_status}
                  </span>
                </div>
                {job.error_log && (
                  <div className="p-2 bg-rose-50 border border-rose-100 font-mono text-[10px] text-rose-700 whitespace-pre-wrap">
                    {job.error_log}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
