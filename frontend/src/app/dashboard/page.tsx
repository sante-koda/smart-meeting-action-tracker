"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Layers, Lock, Unlock, UserCheck, AlertOctagon, HelpCircle,
  ShieldAlert, Wifi, WifiOff, AlertTriangle
} from "lucide-react";
import AudioCaptureSuite from "@/components/audio/AudioCaptureSuite";
import TranscriptStreamView from "@/components/audio/TranscriptStreamView";
import { TaskEvidenceTracker } from "@/components/TaskEvidenceTracker";

interface EvidenceAttachmentRecord {
  id: string;
  submission_attempt: number;
  original_filename: string;
  file_size_bytes: number;
  uploaded_at: string;
  storage_path: string;
}

interface ConflictConflictOverlayProps {
  conflictId: string;
  existingTask: { id: string; title: string; description: string; currentColumn: string };
  proposedTask: { title: string; description: string; distanceScore: number };
  onResolutionComplete: () => void;
  activeSimulatedRole: "LEADER" | "MEMBER";
}

function SplitScreenConflictPortal({
  conflictId,
  existingTask,
  proposedTask,
  onResolutionComplete,
  activeSimulatedRole
}: ConflictConflictOverlayProps) {
  const [networkProcessing, setNetworkProcessing] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [successStatus, setSuccessStatus] = useState<string | null>(null);

  const issueResolutionRequest = async (routeType: "merge-context" | "override-commit") => {
    if (activeSimulatedRole === "MEMBER") {
      setInternalError("RBAC Violation Enforced: Standard project members are blocked from managing pipeline conflict items.");
      return;
    }

    setNetworkProcessing(true);
    setInternalError(null);

    try {
      const endpointTarget = `/api/v1/tasks/conflict/${conflictId}/${routeType}/`;
      const response = await fetch(endpointTarget, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("403 Forbidden: Identity execution matrix context lacks LEADER clearance elevation levels.");
        }
        throw new Error("Fulfillment engine dropped response metrics during database resolution execution.");
      }

      setSuccessStatus(`Action processed via ${routeType} successfully.`);
      setTimeout(() => {
        onResolutionComplete();
      }, 1200);

    } catch (error: any) {
      setInternalError(error.message);
    } finally {
      setNetworkProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121414]/45 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white border border-[#e3e2df] w-full max-w-5xl shadow-xl flex flex-col max-h-[90vh]">

        <div className="bg-neutral-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-neutral-300 animate-pulse" />
            <span className="text-xs font-mono font-bold tracking-widest uppercase">
              Pipeline Collision Detection Framework // Unit 11
            </span>
          </div>
          <div className="bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-mono text-neutral-300">
            COSINE DISTANCE BOUNDARY ALERT: {proposedTask.distanceScore.toFixed(4)}
          </div>
        </div>

        {internalError && (
          <div className="bg-neutral-50 border-b border-neutral-900 px-6 py-3 flex items-center gap-2 text-xs font-mono text-neutral-900 uppercase">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 text-neutral-900" />
            <span>{internalError}</span>
          </div>
        )}

        {successStatus && (
          <div className="bg-[#faf9f5] border-b border-neutral-900 px-6 py-3 flex items-center gap-2 text-xs font-mono text-neutral-900 uppercase">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 text-neutral-900" />
            <span>{successStatus}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-y-auto">

          <div className="p-6 border-b md:border-b-0 md:border-r border-[#e3e2df] bg-[#faf9f5]">
            <div className="border-b border-neutral-200 pb-2 mb-4 flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-neutral-500 uppercase">01 // Historical Committed Task</span>
              <span className="bg-neutral-200 px-1.5 py-0.5 text-[9px] font-mono text-neutral-700 uppercase">LANE: {existingTask.currentColumn}</span>
            </div>
            <h2 className="text-sm font-bold text-[#121414] tracking-tight uppercase mb-2">{existingTask.title}</h2>
            <p className="text-xs text-neutral-600 font-sans leading-relaxed bg-white border border-neutral-200 p-3">
              {existingTask.description}
            </p>
            <div className="mt-4 text-[10px] font-mono text-neutral-400">
              PERSISTENCE IDENTIFIER KEY: UUID::{existingTask.id}
            </div>
          </div>

          <div className="p-6 bg-white">
            <div className="border-b border-neutral-200 pb-2 mb-4 flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-neutral-500 uppercase">02 // Pipeline Extraction Proposal</span>
              <span className="bg-neutral-900 text-[#faf9f5] px-1.5 py-0.5 text-[9px] font-mono uppercase">Status: PENDING REVIEW</span>
            </div>
            <h2 className="text-sm font-bold text-neutral-900 tracking-tight uppercase mb-2">{proposedTask.title}</h2>
            <p className="text-xs text-neutral-600 font-sans leading-relaxed bg-[#faf9f5] border border-neutral-200 p-3">
              {proposedTask.description}
            </p>
            <div className="mt-4 p-2 bg-neutral-50 border border-neutral-200 text-[10px] font-mono text-neutral-500 italic">
              Notice: Pipeline matches database row records above the 0.15 semantic cosine threshold parameters. Review actions are required below.
            </div>
          </div>

        </div>

        <div className="border-t border-[#e3e2df] p-4 bg-[#faf9f5] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight">
            ACTIVE SIMULATION ROLE MATRIX LEVEL: <span className="font-bold text-neutral-900">{activeSimulatedRole}</span>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <button
              disabled={networkProcessing}
              onClick={() => issueResolutionRequest("override-commit")}
              className="text-xs font-mono uppercase px-4 py-2 border border-neutral-900 text-neutral-900 bg-white transition-all hover:bg-neutral-50 disabled:opacity-50 flex items-center gap-1.5"
            >
              Override & Commit New Row
            </button>
            <button
              disabled={networkProcessing}
              onClick={() => issueResolutionRequest("merge-context")}
              className="text-xs font-mono uppercase px-4 py-2 bg-[#121414] text-[#faf9f5] font-bold transition-all hover:bg-neutral-800 disabled:opacity-50 flex items-center gap-1.5"
            >
              Deduplicate & Merge Context
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

interface KanbanTaskItem {
  id: string;
  title: string;
  description: string;
  assignees: string[];
  column: "TODO" | "IN_PROGRESS" | "DONE";
}

function useWebSocketReconnection(url: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    if (!url) return;

    setConnectionStatus("connecting");
    reconnectAttemptRef.current += 1;
    const ws = new WebSocket(url);

    ws.onopen = () => {
      setIsConnected(true);
      setConnectionStatus("connected");
      reconnectAttemptRef.current = 0;
    };

    ws.onclose = () => {
      setIsConnected(false);
      setConnectionStatus("disconnected");
      scheduleReconnect();
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  }, [url]);

  const scheduleReconnect = useCallback(() => {
    const attempt = reconnectAttemptRef.current;
    const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
    timerRef.current = setTimeout(() => {
      connect();
    }, delay);
  }, [connect]);

  const disconnect = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setConnectionStatus("disconnected");
    reconnectAttemptRef.current = 0;
  }, []);

  useEffect(() => {
    if (url) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [url, connect, disconnect]);

  return { isConnected, connectionStatus, ws: wsRef.current };
}

export default function UnifiedWorkspaceDashboard() {
  const mockProjectId = "7ba29bb2-1264-4e9b-9c31-97b77b76402f";
  const [currentRole, setCurrentRole] = useState<"LEADER" | "MEMBER">("LEADER");
  const [tasks, setTasks] = useState<KanbanTaskItem[]>([
    { id: "1", title: "Review server firewalls", description: "Audit edge parameter rules.", assignees: ["Asante"], column: "TODO" },
    { id: "2", title: "Implement pgvector pipeline", description: "Set up high dimensional distance thresholds.", assignees: ["Asante"], column: "IN_PROGRESS" },
    { id: "3", title: "Design login interface layout", description: "Refactor existing operational tokens.", assignees: ["UX Team"], column: "DONE" }
  ]);

  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forbiddenWarning, setForbiddenWarning] = useState<string | null>(null);

  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(null);
  const [isTranscriptActive, setIsTranscriptActive] = useState(false);
  const [selectedTaskForEvidence, setSelectedTaskForEvidence] = useState<string | null>(null);
  const [evidenceSubmissions, setEvidenceSubmissions] = useState<EvidenceAttachmentRecord[]>([]);

  const mockMeetingId = "f1a2b3c4-1234-5678-9abc-def012345678";

  const [activeConflict, setActiveConflict] = useState<{
    id: string;
    existingTask: { id: string; title: string; description: string; currentColumn: string };
    proposedTask: { title: string; description: string; distanceScore: number };
  } | null>(null);

  const wsUrl = activeMeetingId
    ? `ws://localhost:8000/ws/meetings/${activeMeetingId}/stream/`
    : null;
  const { isConnected, connectionStatus } = useWebSocketReconnection(wsUrl);

  const triggerColumnTransition = async (taskId: string, targetColumn: "TODO" | "IN_PROGRESS" | "DONE") => {
    if (currentRole === "MEMBER") {
      setErrorMessage("Client-side Lockout Validation Check: Drag and drop action cancelled for Project Members.");
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);

    const previousTaskMatrixState = [...tasks];
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, column: targetColumn } : t));

    try {
      const response = await fetch(`/api/v1/projects/${mockProjectId}/kanban/${taskId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ column: targetColumn })
      });

      if (!response.ok) {
        if (response.status === 403) {
          setForbiddenWarning("RBAC 403 Forbidden: Project members are restricted from modifying structural task parameters. Changes have been reverted.");
          throw new Error("403 Forbidden: Project members are restricted from modifying structural task parameters.");
        }
        throw new Error("An error occurred during backend synchronization routines.");
      }

      setForbiddenWarning(null);
    } catch (err: any) {
      setErrorMessage(err.message);
      setTasks(previousTaskMatrixState);
    } finally {
      setIsMutating(false);
    }
  };

  const startMeeting = () => {
    setActiveMeetingId(mockMeetingId);
    setIsTranscriptActive(true);
  };

  const handleEvidenceUploadSuccess = () => {
    setSelectedTaskForEvidence(null);
  };

  useEffect(() => {
    if (!forbiddenWarning) return;
    const timer = setTimeout(() => setForbiddenWarning(null), 5000);
    return () => clearTimeout(timer);
  }, [forbiddenWarning]);

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#121414] font-sans p-8">
      <div className="max-w-7xl mx-auto border-b border-[#e3e2df] pb-6 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight uppercase text-neutral-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-neutral-900" /> Project Hub
          </h1>
          <p className="text-xs font-mono text-neutral-500 mt-1">Unified Multi-Tenant Workspace Dashboard</p>
        </div>

        <div className="flex items-center space-x-4">
          <div className="bg-white border border-[#e3e2df] p-3 flex items-center space-x-4 shadow-sm">
            <div className="flex items-center space-x-2 text-xs font-mono text-neutral-600">
              <UserCheck className="w-3.5 h-3.5 text-neutral-900" />
              <span>ACTIVE ROLE:</span>
            </div>
            <div className="flex bg-[#efeeea] p-0.5 rounded-xs border border-neutral-300">
              <button
                onClick={() => { setCurrentRole("LEADER"); setErrorMessage(null); }}
                className={`text-[11px] font-mono uppercase px-3 py-1 flex items-center gap-1.5 transition-all ${currentRole === "LEADER" ? "bg-[#121414] text-[#faf9f5] font-bold" : "text-neutral-600 hover:text-neutral-900"}`}
              >
                <Unlock className="w-3 h-3" /> Leader
              </button>
              <button
                onClick={() => { setCurrentRole("MEMBER"); setErrorMessage(null); }}
                className={`text-[11px] font-mono uppercase px-3 py-1 flex items-center gap-1.5 transition-all ${currentRole === "MEMBER" ? "bg-[#121414] text-[#faf9f5] font-bold" : "text-neutral-600 hover:text-neutral-900"}`}
              >
                <Lock className="w-3 h-3" /> Member
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 text-[10px] font-mono">
            {isConnected ? (
              <span className="flex items-center gap-1 text-emerald-600"><Wifi className="w-3 h-3" /> Live</span>
            ) : connectionStatus === "connecting" ? (
              <span className="flex items-center gap-1 text-amber-600"><WifiOff className="w-3 h-3" /> Connecting...</span>
            ) : (
              <span className="flex items-center gap-1 text-neutral-400"><WifiOff className="w-3 h-3" /> Disconnected</span>
            )}
          </div>
        </div>
      </div>

      {forbiddenWarning && (
        <div className="max-w-7xl mx-auto bg-rose-50 border-l-4 border-rose-900 p-4 mb-6 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-900 mt-0.5 flex-shrink-0" />
          <div className="text-xs font-mono text-rose-900 uppercase tracking-tight leading-tight">
            <strong>403 Forbidden:</strong> {forbiddenWarning}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="max-w-7xl mx-auto bg-neutral-100 border-l-4 border-neutral-900 p-4 mb-6 flex items-start gap-3">
          <AlertOctagon className="w-4 h-4 text-neutral-900 mt-0.5 flex-shrink-0" />
          <div className="text-xs font-mono text-neutral-800 uppercase tracking-tight leading-tight">
            <strong>System Security Exception:</strong> {errorMessage}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">

        <div className="lg:col-span-4 space-y-6">
          <AudioCaptureSuite />
          {activeMeetingId && (
            <TranscriptStreamView
              meetingId={activeMeetingId}
              isActiveContext={isTranscriptActive}
            />
          )}
        </div>

        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(["TODO", "IN_PROGRESS", "DONE"] as const).map(colType => (
              <div key={colType} className="bg-white border border-[#e3e2df] p-4 flex flex-col min-h-[500px]">
                <div className="border-b border-[#e3e2df] pb-2 mb-4 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-800">
                    {colType === "TODO" ? "01 // TO DO" : colType === "IN_PROGRESS" ? "02 // IN PROGRESS" : "03 // RESOLVED DONE"}
                  </span>
                  <span className="bg-[#efeeea] px-2 py-0.5 border border-[#e3e2df] text-[10px] font-mono font-bold text-neutral-600">
                    {tasks.filter(t => t.column === colType).length} ITEMS
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  {tasks.filter(t => t.column === colType).map(task => (
                    <div
                      key={task.id}
                      className={`bg-[#faf9f5] border border-[#e3e2df] p-4 flex flex-col justify-between transition-all duration-150 relative group ${
                        currentRole === "MEMBER" ? "opacity-75 cursor-not-allowed select-none" : "hover:border-[#121414] cursor-grab active:cursor-grabbing"
                      }`}
                    >
                      <div>
                        <h3 className="text-xs font-bold text-[#121414] tracking-tight mb-1 flex items-center justify-between">
                          {task.title}
                          {currentRole === "MEMBER" && <Lock className="w-3 h-3 text-neutral-400" />}
                        </h3>
                        <p className="text-[11px] text-neutral-600 leading-normal font-sans">{task.description}</p>
                      </div>

                      <div className="mt-4 pt-2 border-t border-[#f5f4f0] flex items-center justify-between">
                        <span className="text-[10px] font-mono text-neutral-400 uppercase">Keys: {task.assignees.join(", ")}</span>

                        <select
                          disabled={currentRole === "MEMBER"}
                          value={task.column}
                          onChange={(e) => triggerColumnTransition(task.id, e.target.value as any)}
                          className={`text-[10px] font-mono bg-white border border-neutral-300 px-1 py-0.5 rounded-sm focus:outline-none focus:border-neutral-900 ${
                            currentRole === "MEMBER" ? "cursor-not-allowed text-neutral-400 bg-neutral-100" : "text-neutral-800"
                          }`}
                        >
                          <option value="TODO">Move To Do</option>
                          <option value="IN_PROGRESS">Move In Progress</option>
                          <option value="DONE">Move Done</option>
                        </select>
                      </div>

                      <button
                        onClick={() => setSelectedTaskForEvidence(task.id)}
                        className="mt-2 text-[10px] font-mono uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors border border-neutral-200 hover:border-neutral-900 px-2 py-1"
                      >
                        Submit Evidence
                      </button>
                    </div>
                  ))}

                  {tasks.filter(t => t.column === colType).length === 0 && (
                    <div className="border border-dashed border-neutral-200 p-8 text-center text-xs font-mono text-neutral-400 italic">
                      Lane Context Empty
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {selectedTaskForEvidence && (
            <div className="mt-6">
              <TaskEvidenceTracker
                taskId={selectedTaskForEvidence}
                historicalSubmissions={evidenceSubmissions}
                onUploadSuccess={handleEvidenceUploadSuccess}
              />
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-8 border-t border-[#e3e2df] pt-4 flex items-center justify-between">
        <div className="text-[11px] font-sans text-neutral-400 flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>RBAC validation constraints are actively evaluated on both client execution engines and PostgreSQL persistence scopes.</span>
        </div>
        <button
          onClick={startMeeting}
          className="text-[11px] font-mono uppercase px-3 py-1.5 bg-[#121414] text-[#faf9f5] hover:bg-neutral-800 transition-colors"
        >
          Initiate Meeting Session
        </button>
      </div>

      {activeConflict && (
        <SplitScreenConflictPortal
          conflictId={activeConflict.id}
          existingTask={activeConflict.existingTask}
          proposedTask={activeConflict.proposedTask}
          activeSimulatedRole={currentRole}
          onResolutionComplete={() => setActiveConflict(null)}
        />
      )}
    </div>
  );
}
