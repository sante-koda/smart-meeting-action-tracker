"use client";

import React, { useEffect, useState } from "react";
import { Inter } from "next/font/google";
import { Database, ShieldCheck, ServerCrash } from "lucide-react";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

interface DbStatusPayload {
  pgvector_registered: boolean;
}

export default function DatabaseVerificationPanel() {
  const [data, setData] = useState<DbStatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch("/api/v1/system/db-status/")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP System Error Code: ${res.status}`);
        return res.json();
      })
      .then((payload) => {
        setData(payload);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className={`${inter.variable} font-sans min-h-screen bg-[#faf9f5] text-[#121414] p-8`}>
      <div className="max-w-4xl mx-auto border border-[#e3e2df] bg-white p-8 rounded-none">
        
        {/* Metric Card Core Header Section */}
        <div className="flex items-center justify-between border-b border-[#e3e2df] pb-6 mb-8">
          <div className="flex items-center space-x-3">
            <Database className="w-6 h-6 text-[#3b82f6]" />
            <h1 className="text-xl font-bold tracking-tight uppercase">System Relational Workspace Monitor</h1>
          </div>
          <span className="text-xs font-mono tracking-widest opacity-60">UNIT_3_VERIFICATION</span>
        </div>

        {loading && (
          <p className="text-xs font-mono tracking-wider animate-pulse text-[#3b82f6]">Querying PostgreSQL System Catalics...</p>
        )}

        {error && (
          <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <ServerCrash className="w-5 h-5 flex-shrink-0" />
            <span className="font-mono">Inoperable State Connection Error: {error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-6">
            {/* Spatial Grid Indicator Subsystem Row */}
            <div className="flex items-center justify-between border-b border-dashed border-[#e3e2df] py-3">
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight">PostgreSQL Spatial Driver Layer</span>
                <span className="text-xs opacity-60">High-dimensional semantic vector execution context</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className={`w-5 h-5 ${data.pgvector_registered ? 'text-emerald-500' : 'text-rose-500'}`} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {data.pgvector_registered ? "pgvector Active" : "Missing Extension Link"}
                </span>
              </div>
            </div>


            
          </div>
        )}
      </div>
    </div>
  );
}
