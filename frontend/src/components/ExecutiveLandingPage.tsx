"use client";

import { useState } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { Sun, Moon, ChevronRight, Menu, X, Brain, GitBranch, Shield } from "lucide-react";
import { Button } from "@/components/ui/button"

export default function ExecutiveLandingPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const toggleDark = () => {
    setDarkMode((prev) => !prev);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <div className={`font-sans ${darkMode ? "dark" : ""}`}>
      <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">

        <nav className="sticky top-0 z-50 bg-[var(--background)]/95 backdrop-blur-sm ]">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center"><img src="/logo.png" alt="SMAT" className="h-8 w-auto bg-[var(--background)]" /></Link>
            <div className="hidden md:flex items-center space-x-8 text-sm">
              <Link href="/" className="font-semibold">Home</Link>
              <span className="opacity-60">Pattern</span>
              <span className="opacity-60">Pricing</span>
              <span className="opacity-60">Enterprise</span>
            </div>
            <div className="flex items-center space-x-4">
              <button onClick={toggleDark} className="p-2 rounded-full hover:bg-[var(--border)]/20 transition-colors" aria-label="Toggle theme">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <Show when="signed-in">
                <Link href="/dashboard" className="hidden md:inline-flex items-center px-5 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold tracking-widest uppercase rounded-[var(--radius-btn)] hover:opacity-90 transition-opacity">
                  Dashboard <ChevronRight className="w-3 h-3 ml-1" />
                </Link>
                <UserButton />
              </Show>
              <Show when="signed-out">
                <Link href="/sign-in" className="hidden md:inline-flex items-center px-5 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold tracking-widest uppercase rounded-[var(--radius-btn)] hover:opacity-90 transition-opacity">
                  Get Started
                </Link>
              </Show>
              <button onClick={() => setMobileNavOpen(!mobileNavOpen)} className="md:hidden p-2" aria-label="Toggle navigation">
                {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
          {mobileNavOpen && (
            <div className="md:hidden border-t border-[var(--border)] px-6 py-4 space-y-4">
              <Link href="/" className="block font-semibold">Home</Link>
              <span className="block opacity-60">Pattern</span>
              <span className="block opacity-60">Pricing</span>
              <span className="block opacity-60">Enterprise</span>
              <Show when="signed-out">
                <Link href="/sign-in" className="inline-flex items-center px-5 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold tracking-widest uppercase rounded-[var(--radius-btn)]">Get Started</Link>
              </Show>
            </div>
          )}
        </nav>

        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col space-y-6 text-left">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-[var(--foreground)]/40">Decision Support Platform</span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--foreground)] leading-none">
                Convert Voice to<br />Agile Tasks.
              </h1>
              <p className="text-lg text-[var(--muted-foreground)] leading-relaxed">
                SMAT transforms messy meeting recordings into structured, validated backlogs. Stop scribbling notes—start shipping features with enterprise-grade precision.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Show when="signed-out">
                  <Button asChild>
                    <Link href="/sign-in">Get Started <ChevronRight className="w-4 h-4 ml-2" /></Link>
                  </Button>
                </Show>
              </div>
            </div>
              <div className="w-full h-[350px] md:h-[450px] rounded-[var(--radius-card)]  shadow-sm dark:shadow-none overflow-hidden">
              <img src="/landing-page.svg" alt="SMAT Product Interface Preview" className="w-full h-full object-cover" />
            </div>
          </section>
        </main>

        <section className="border-t border-[var(--border)] py-20">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">The Transcription-to-Agile Pipeline</h2>
            <p className="text-[var(--muted-foreground)] mb-12 max-w-2xl">
              Four systematic steps from a spoken sentence to a developer&apos;s IDE. Built for clarity and developer velocity.
            </p>
            <div className="grid md:grid-cols-4 gap-8">
              {[
                { step: "01", title: "Capture", desc: "Record meetings with high-fidelity audio. Automatic speaker detection and noise cancellation." },
                { step: "02", title: "Transcribe", desc: "Real-time transcription with industry-leading accuracy. Full speaker attribution." },
                { step: "03", title: "Extract", desc: "AI identifies action items, decisions, and tasks. Distinguishes suggestions from approvals." },
                { step: "04", title: "Sync", desc: "Tasks populate directly into your agile board. Fully traceable to source conversation." },
              ].map((item) => (
                <div key={item.step} className="space-y-3">
                  <span className="text-3xl font-bold text-[var(--primary)]/30">{item.step}</span>
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[var(--card)]/50 border-y border-[var(--border)] py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-12">
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-[var(--primary)]" />
                </div>
                <h3 className="text-lg font-semibold">Semantic Action Recognition</h3>
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                  SMAT doesn&apos;t just transcribe; it understands. Differentiates between &ldquo;we should do this&rdquo; and &ldquo;this is approved,&rdquo; extracting only the real commitments.
                </p>
              </div>
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center">
                  <GitBranch className="w-5 h-5 text-[var(--primary)]" />
                </div>
                <h3 className="text-lg font-semibold">Contextual Awareness</h3>
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                  Each extracted task carries its conversation context. Trace any action back to the exact meeting moment it was born from.
                </p>
              </div>
              <div className="space-y-4">
                <div className="w-10 h-10 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-[var(--primary)]" />
                </div>
                <h3 className="text-lg font-semibold">Auto-Sync</h3>
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                  Extracted tasks flow directly into your Kanban board. No manual entry, no context switching, no dropped assignments.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-6">Ready to eliminate meeting manual labor?</h2>
            <p className="text-[var(--muted-foreground)] text-lg mb-8 max-w-2xl mx-auto">
              Join enterprises that have reduced meeting-to-task overhead by 70%. Start your free trial today.
            </p>
            <Show when="signed-out">
              <Button asChild>
                <Link href="/sign-in">Get Started <ChevronRight className="w-4 h-4 ml-2" /></Link>
              </Button>
            </Show>
            <Show when="signed-in">
              <Button asChild>
                <Link href="/dashboard">Go to Dashboard <ChevronRight className="w-4 h-4 ml-2" /></Link>
              </Button>
            </Show>
          </div>
        </section>

        <footer className="border-t border-[var(--border)] py-8">
          <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-[var(--muted-foreground)]">
            <span>SMAT — Smart Meeting Action Tracker</span>
            <div className="flex items-center gap-4">
              <span>Terms</span>
              <span>Privacy</span>
              <span>Security</span>
              <span>Contact</span>
              <span>&copy; {new Date().getFullYear()} Enterprise-grade precision.</span>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
