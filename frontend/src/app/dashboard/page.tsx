import React from "react";
import AudioCaptureSuite from "@/components/audio/AudioCaptureSuite";

export default function WorkspaceDashboardView() {
  return (
    <div className="p-8 bg-[#faf9f5] min-h-screen">
      <div className="mb-6">
        <h1 className="text-lg font-bold uppercase tracking-wider">Workspace Environment</h1>
      </div>
      <AudioCaptureSuite />
    </div>
  );
}
