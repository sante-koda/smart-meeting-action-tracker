import React from 'react';

export default function HomeInitPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f5] p-24 text-[#081525]">
      <div className="rounded-xl border border-[#1D2A3A]/15 bg-white p-8 text-center shadow-sm">
        <h1 className="font-sans text-2xl font-bold tracking-tight">SMAT Workspace Initialized</h1>
        <p className="mt-2 text-sm text-[#44474c]">Frontend application interface running natively on Port 3000.</p>
      </div>
    </main>
  );
}
