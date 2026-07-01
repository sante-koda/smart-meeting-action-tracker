"use client";

import { SplitSquareHorizontal } from "lucide-react";

export default function DeduplicationPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-6">
      <SplitSquareHorizontal className="w-16 h-16 text-[#737686] dark:text-[#8c909f] mb-6" />
      <h2 className="text-lg font-bold text-[#0b1c30] dark:text-[#dae2fd]">No duplicate tasks detected</h2>
      <p className="text-sm text-[#737686] dark:text-[#8c909f] mt-1 max-w-sm">
        This page will show potential duplicate tasks when they are detected during processing.
      </p>
    </div>
  );
}
