"use client";

import { SignIn } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { useTheme } from "@/hooks/useTheme";

export default function SignInPage() {
  const theme = useTheme();
  return (
    <div className="font-sans min-h-screen bg-[#faf9f5] dark:bg-[#121414] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <SignIn
          appearance={{
            baseTheme: theme === "dark" ? dark : undefined,
            elements: {
              rootBox: "w-full",
              card: "bg-white dark:bg-[#1e2020] border border-[#e3e2df] dark:border-white/8 shadow-none p-8",
              headerTitle: "text-[#121414] dark:text-white text-xl font-bold tracking-tight",
              headerSubtitle: "text-[#44474c] dark:text-[#A0A0A0] text-sm",
              formFieldLabel: "text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400",
              formFieldInput: "w-full bg-white dark:bg-[#0d0e0f] border border-[#e3e2df] dark:border-white/8 p-2.5 text-xs focus:outline-none focus:border-[#121414] dark:focus:border-white",
              formButtonPrimary: "w-full bg-[#121414] dark:bg-white text-white dark:text-[#121414] py-3 text-xs font-bold tracking-widest uppercase",
              footerActionLink: "text-[#3b82f6] dark:text-[#60a5fa] text-xs",
              dividerLine: "border-[#e3e2df] dark:border-white/8",
              dividerText: "text-[10px] tracking-widest uppercase opacity-40",
              socialButtonsBlockButton: "bg-[#faf9f5] dark:bg-[#1a1c1c] hover:bg-[#efeeea] dark:hover:bg-[#292a2a] text-[#121414] dark:text-white py-3 text-xs font-bold tracking-widest uppercase border border-[#e3e2df] dark:border-white/8",
              socialButtonsBlockButtonText: "text-xs font-bold tracking-widest uppercase",
              formFieldAction: "text-[#3b82f6] dark:text-[#60a5fa] text-xs",
              identityPreviewText: "text-xs",
              identityPreviewEditButton: "text-[#3b82f6] dark:text-[#60a5fa] text-xs",
              otpCodeFieldInput: "border border-[#e3e2df] dark:border-white/8 text-center dark:bg-[#0d0e0f] dark:text-white",
              formResendCodeLink: "text-[#3b82f6] dark:text-[#60a5fa] text-xs",
              alertText: "text-xs text-rose-700 dark:text-[#ffb4ab]",
              alert: "bg-rose-50 dark:bg-[#93000a]/20 border border-rose-200 dark:border-[#93000a]",
            },
          }}
        />
      </div>
    </div>
  );
}
