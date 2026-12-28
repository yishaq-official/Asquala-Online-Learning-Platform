"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-xl font-bold">Application Error</h1>
          <p className="text-sm text-slate-600">
            An unexpected critical error occurred. Reload or retry below.
          </p>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
