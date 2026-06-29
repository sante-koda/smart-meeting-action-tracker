"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Inter } from "next/font/google";
import { useAuth } from "@/context/AuthContext";
import { Sparkles } from "lucide-react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function EnhancedSecurityPortal() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [authMode, setAuthMode] = useState<"SIGN_IN" | "REGISTER">("SIGN_IN");
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [uiError, setUiError] = useState<string | null>(null);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setUiError(null);
    try {
      const response = await fetch("/api/v1/auth/google/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: credential }),
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody.detail || "Google authentication rejected.");
      }

      const responseData = await response.json();
      setSession(responseData.access);
      router.push("/dashboard");
    } catch (err: any) {
      setUiError(err.message);
    }
  }, [router, setSession]);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
          callback: (response: { credential: string }) => {
            handleGoogleCredential(response.credential);
          },
        });
      }
    };
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, [handleGoogleCredential]);

  const executingNativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUiError(null);

    const targetEndpoint = authMode === "SIGN_IN"
      ? "/api/v1/auth/token/"
      : "/api/v1/auth/invite/register/";

    const payload = authMode === "SIGN_IN"
      ? { username, password }
      : { username, email, password, token: "PUBLIC_REGISTRATION" };

    try {
      const response = await fetch(targetEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorBody = await response.json();
        throw new Error(errorBody.detail || "Authentication validation failure.");
      }

      const responseData = await response.json();
      if (authMode === "REGISTER") {
        setAuthMode("SIGN_IN");
        alert("Profile committed successfully. Please authenticate to mount workspace.");
      } else {
        setSession(responseData.access);
        router.push("/dashboard");
      }
    } catch (err: any) {
      setUiError(err.message);
    }
  };

  const executeMockGoogleFlow = () => {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    }
  };

  return (
    <div className={`${inter.variable} font-sans min-h-screen bg-smat-bgLight text-[#121414] flex items-center justify-center p-6`}>
      <div className="w-full max-w-md bg-smat-surfaceLight border border-smat-borderLight p-8 rounded-xl shadow-sm">

        {/* View Selection Toggle Subsystem */}
        <div className="flex border-b border-smat-borderLight mb-6 text-xs tracking-widest uppercase">
          <button
            onClick={() => setAuthMode("SIGN_IN")}
            className={`flex-1 pb-3 text-center transition-all ${authMode === "SIGN_IN" ? "border-b-2 border-[#121414] font-bold" : "opacity-40"}`}
          >
            Sign In
          </button>
          <button
            onClick={() => setAuthMode("REGISTER")}
            className={`flex-1 pb-3 text-center transition-all ${authMode === "REGISTER" ? "border-b-2 border-[#121414] font-bold" : "opacity-40"}`}
          >
            Register
          </button>
        </div>

        {uiError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs mb-4">
            {uiError}
          </div>
        )}

        {/* Federated Social Access Module */}
        <button
          onClick={executeMockGoogleFlow}
          className="w-full bg-smat-surfaceLight hover:bg-smat-borderLight text-[#121414] py-3 text-xs font-bold tracking-widest uppercase mb-4 flex items-center justify-center space-x-2 transition-all duration-150 rounded-md"
        >
          <Sparkles className="w-4 h-4 text-[#121414]" />
          <span>Continue with Google</span>
        </button>

        <div className="relative flex py-2 items-center mb-4">
          <div className="flex-grow border-t border-smat-borderLight"></div>
          <span className="flex-shrink mx-4 text-[10px] tracking-widest uppercase opacity-40">OR</span>
          <div className="flex-grow border-t border-smat-borderLight"></div>
        </div>

        {/* Traditional Credentials Form Grid */}
        <form onSubmit={executingNativeSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white border border-smat-borderLight p-2.5 text-xs focus:outline-none focus:border-[#121414] rounded-md"
              placeholder="user_handle"
            />
          </div>

          {authMode === "REGISTER" && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-smat-borderLight p-2.5 text-xs focus:outline-none focus:border-[#121414] rounded-md"
                placeholder="identity@domain.com"
              />
            </div>
          )}

          <div>
            <label className="block font-bold uppercase tracking-wider text-neutral-500 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-smat-borderLight p-2.5 text-xs focus:outline-none focus:border-[#121414] rounded-md"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#121414] hover:bg-neutral-800 text-white py-3 font-bold tracking-widest uppercase transition-all duration-150 mt-2 rounded-md"
          >
            {authMode === "SIGN_IN" ? "Sign In" : "Create Account"}
          </button>
        </form>

      </div>
    </div>
  );
}
