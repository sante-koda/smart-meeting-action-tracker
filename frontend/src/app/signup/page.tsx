import React from "react";
import Link from "next/link";

export default function SignupPage() {
  return (
    <main className="min-h-screen flex items-center justify-center dark:bg-smat-bgDark bg-smat-bgLight p-8">
      <div className="w-full max-w-sm border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-surfaceDark bg-smat-surfaceLight p-8 rounded-xl">
        <h1 className="text-xl font-bold tracking-tight mb-6">Create Account</h1>
        <form className="space-y-4">
          <div>
            <label className="text-xs tracking-widest uppercase block mb-1">Name</label>
            <input type="text" className="w-full border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-bgDark bg-smat-bgLight px-3 py-2 text-sm rounded-md outline-none focus:ring-1 focus:ring-smat-accentLight dark:focus:ring-smat-accentDark" />
          </div>
          <div>
            <label className="text-xs tracking-widest uppercase block mb-1">Email</label>
            <input type="email" className="w-full border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-bgDark bg-smat-bgLight px-3 py-2 text-sm rounded-md outline-none focus:ring-1 focus:ring-smat-accentLight dark:focus:ring-smat-accentDark" />
          </div>
          <div>
            <label className="text-xs tracking-widest uppercase block mb-1">Password</label>
            <input type="password" className="w-full border dark:border-smat-borderDark border-smat-borderLight dark:bg-smat-bgDark bg-smat-bgLight px-3 py-2 text-sm rounded-md outline-none focus:ring-1 focus:ring-smat-accentLight dark:focus:ring-smat-accentDark" />
          </div>
          <button type="submit" className="w-full text-sm tracking-widest uppercase py-2.5 dark:bg-smat-accentDark bg-smat-accentLight text-white font-bold rounded-md">
            Sign Up
          </button>
        </form>
        <p className="mt-6 text-xs text-center opacity-60">
          Already have an account?{" "}
          <Link href="/login" className="dark:text-smat-accentDark text-smat-accentLight underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
