"use client";

import React, { useState, useEffect } from "react";
import { Inter } from "next/font/google";
import { Shield, ArrowRight, Sun, Moon, Menu, X } from "lucide-react";
import Link from "next/link";
import { LANDING_COPY_DECK } from "@/config/landing-matrix";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function ExecutiveLandingPage() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDarkMode]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={`${inter.variable} font-sans min-h-screen transition-colors duration-200 dark:bg-smat-bgDark bg-smat-bgLight dark:text-white text-[#121414]`}>
      <header className="border-b dark:border-smat-borderDark border-smat-borderLight px-6 md:px-8 py-4 flex justify-between items-center bg-transparent sticky top-0 z-50 dark:bg-smat-bgDark/90 bg-smat-bgLight/90 backdrop-blur-sm">
        <span className="font-bold tracking-tight text-sm uppercase">{LANDING_COPY_DECK.heroHeader}</span>

        <nav className="hidden md:flex items-center space-x-6">
          <button onClick={() => scrollTo("features")} className="text-xs tracking-widest uppercase opacity-70 hover:opacity-100 transition-opacity">Features</button>
          <button onClick={() => scrollTo("about")} className="text-xs tracking-widest uppercase opacity-70 hover:opacity-100 transition-opacity">About</button>
          <Link href="/signup" className="text-xs tracking-widest uppercase border dark:border-smat-borderDark border-smat-borderLight px-3 py-1.5 dark:bg-smat-surfaceDark bg-smat-surfaceLight transition-all duration-150 hover:opacity-80 rounded-md">Sign Up</Link>
          <Link href="/login" className="text-xs tracking-widest uppercase px-3 py-1.5 dark:bg-smat-accentDark bg-smat-accentLight text-white transition-all duration-150 hover:opacity-80 rounded-md">Get Started</Link>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-surfaceDark bg-smat-surfaceLight transition-all duration-150 hover:opacity-80 rounded-md"
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </nav>

        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 border dark:border-smat-borderDark border-smat-borderLight rounded-md"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden border-b dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-bgDark bg-smat-bgLight px-6 py-4 flex flex-col space-y-4">
          <button onClick={() => scrollTo("features")} className="text-xs tracking-widest uppercase opacity-70 text-left">Features</button>
          <button onClick={() => scrollTo("about")} className="text-xs tracking-widest uppercase opacity-70 text-left">About</button>
          <div className="flex items-center space-x-3 pt-2 border-t dark:border-smat-borderDark border-smat-borderLight">
            <Link href="/signup" className="text-xs tracking-widest uppercase border dark:border-smat-borderDark border-smat-borderLight px-3 py-1.5 dark:bg-smat-surfaceDark bg-smat-surfaceLight rounded-md">Sign Up</Link>
            <Link href="/login" className="text-xs tracking-widest uppercase px-3 py-1.5 dark:bg-smat-accentDark bg-smat-accentLight text-white rounded-md">Get Started</Link>
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-surfaceDark bg-smat-surfaceLight rounded-md ml-auto"
              aria-label="Toggle dark mode"
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      <section className="max-w-7xl mx-auto px-6 md:px-8 pt-24 pb-16 text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter max-w-4xl mx-auto leading-none">
          {LANDING_COPY_DECK.heroHeader}
        </h1>
        <p className="mt-6 text-lg md:text-xl font-medium tracking-tight dark:text-smat-accentDark text-smat-accentLight">
          {LANDING_COPY_DECK.tagline}
        </p>
        <div className="mt-10 flex items-center justify-center space-x-4">
          <Link
            href="/login"
            className="text-sm tracking-widest uppercase px-6 py-3 dark:bg-smat-accentDark bg-smat-accentLight text-white font-bold transition-all duration-150 hover:opacity-80 rounded-md"
          >
            Get Started
          </Link>
          <button
            onClick={() => scrollTo("features")}
            className="text-sm tracking-widest uppercase px-6 py-3 border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-surfaceDark bg-smat-surfaceLight font-bold transition-all duration-150 hover:opacity-80 rounded-md"
          >
            Learn More
          </button>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-6 md:px-8 pb-24">
        <div className="mb-6 flex items-center justify-between border-b dark:border-smat-borderDark border-smat-borderLight pb-4">
          <h2 className="text-sm font-bold tracking-widest uppercase">Project Hub</h2>
          <span className="text-xs opacity-60">3 Micro-Context Nodes Mounted Natively</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {LANDING_COPY_DECK.cards.map((card) => (
            <div
              key={card.id}
              className={`border p-6 transition-all duration-200 flex flex-col justify-between min-h-[240px]
                dark:bg-smat-surfaceDark bg-smat-surfaceLight
                dark:border-smat-borderDark border-smat-borderLight
                rounded-xl
                dark:shadow-md shadow-none`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-sm
                    ${card.statusType === 'active' ? 'bg-emerald-500/10 text-emerald-500' : ''}
                    ${card.statusType === 'pending' ? 'bg-amber-500/10 text-amber-500' : ''}
                    ${card.statusType === 'critical' ? 'bg-rose-500/10 text-rose-500' : ''}
                  `}>
                    {card.tag}
                  </span>
                  {card.temporalMarker && (
                    <span className="text-[10px] tracking-wider opacity-50 font-medium">{card.temporalMarker}</span>
                  )}
                </div>

                <h3 className="text-lg font-bold tracking-tight mb-2 leading-tight">{card.title}</h3>
                <p className="text-xs leading-relaxed opacity-70 mb-6">{card.description}</p>
              </div>

              <div className="pt-4 border-t dark:border-smat-borderDark/50 border-smat-borderLight/50 flex items-center justify-between">
                <div>
                  {card.statusType === "active" && (
                    <div className="flex items-center space-x-1.5">
                      <div className="flex -space-x-1.5">
                        <div className="w-5 h-5 rounded-full bg-neutral-400 border dark:border-smat-surfaceDark border-smat-surfaceLight text-[8px] flex items-center justify-center font-bold text-white">A1</div>
                        <div className="w-5 h-5 rounded-full bg-neutral-500 border dark:border-smat-surfaceDark border-smat-surfaceLight text-[8px] flex items-center justify-center font-bold text-white">B2</div>
                      </div>
                      <span className="text-[9px] font-mono opacity-60 bg-neutral-200 dark:bg-neutral-800 px-1 py-0.5 rounded-sm">+4</span>
                    </div>
                  )}

                  {card.statusType === "pending" && (
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-neutral-200 dark:bg-neutral-800 h-1 rounded-full overflow-hidden">
                        <div className="bg-smat-accentLight dark:bg-smat-accentDark h-full w-[65%]" />
                      </div>
                      <span className="text-[9px] font-mono font-bold tracking-tighter">65% Task Completion</span>
                    </div>
                  )}

                  {card.statusType === "critical" && (
                    <div className="flex items-center text-rose-500">
                      <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                <div>
                  {card.statusType === "active" && (
                    <div className="w-6 h-6 rounded-full dark:bg-smat-accentDark/10 bg-smat-accentLight text-white dark:text-smat-accentDark flex items-center justify-center transition-transform hover:translate-x-0.5">
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                  {card.statusType === "pending" && (
                    <ArrowRight className="w-4 h-4 text-neutral-400 dark:text-neutral-500 transition-transform hover:translate-x-0.5" />
                  )}
                  {card.statusType === "critical" && (
                    <div className="w-6 h-6 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-neutral-400 dark:text-neutral-500 transition-transform hover:translate-x-0.5">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <section id="features" className="border-t dark:border-smat-borderDark border-smat-borderLight py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          <h2 className="text-sm font-bold tracking-widest uppercase mb-2 text-center">Features</h2>
          <p className="text-3xl md:text-4xl font-extrabold tracking-tighter text-center mb-16 max-w-2xl mx-auto leading-tight">
            Engineered for Enterprise Excellence
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {LANDING_COPY_DECK.features.map((feature) => (
              <div
                key={feature.id}
                className="border dark:border-smat-borderDark border-smat-borderLight p-8 transition-all duration-200 dark:bg-smat-surfaceDark bg-smat-surfaceLight rounded-xl dark:shadow-md shadow-none"
              >
                <h3 className="text-lg font-bold tracking-tight mb-3">{feature.title}</h3>
                <p className="text-sm leading-relaxed opacity-70">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="border-t dark:border-smat-borderDark border-smat-borderLight py-20">
        <div className="max-w-4xl mx-auto px-6 md:px-8">
          <h2 className="text-sm font-bold tracking-widest uppercase mb-2 text-center">About</h2>
          <p className="text-3xl md:text-4xl font-extrabold tracking-tighter text-center mb-16 leading-tight">
            {LANDING_COPY_DECK.about.heading}
          </p>
          <div className="space-y-6">
            {LANDING_COPY_DECK.about.paragraphs.map((paragraph, i) => (
              <p key={i} className="text-base leading-relaxed opacity-80">{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t dark:border-smat-borderDark border-smat-borderLight py-8">
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col md:flex-row items-center justify-between text-xs opacity-50">
          <span>&copy; {new Date().getFullYear()} {LANDING_COPY_DECK.heroHeader}</span>
          <span className="mt-2 md:mt-0">All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
