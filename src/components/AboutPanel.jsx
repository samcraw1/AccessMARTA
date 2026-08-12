import { useEffect, useState } from "react";

const STORAGE_KEY = "accessmarta.about-dismissed";

/**
 * Floating explainer card for desktop-only. Renders in the right margin of
 * wide screens (xl+) where there's empty space beside the max-w-2xl main
 * column. Dismissible; preference persists across sessions.
 */
export default function AboutPanel({ onLoadDemo }) {
  const [dismissed, setDismissed] = useState(() => {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "true";
  });

  useEffect(() => {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, String(dismissed));
  }, [dismissed]);

  if (dismissed) return null;

  return (
    <aside
      aria-label="About AccessMARTA"
      className="hidden xl:block fixed top-20 right-4 w-72 z-40"
    >
      <div className="rounded-2xl bg-white border border-black/10 shadow-lg overflow-hidden">
        <header className="flex items-start justify-between gap-2 bg-gradient-to-br from-marta-ink to-slate-800 text-white px-4 py-3">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
              About
            </div>
            <div className="text-sm font-bold tracking-tight leading-tight mt-0.5">
              Accessible routes. Reliable rides.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss about panel"
            className="h-6 w-6 shrink-0 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80"
          >
            <svg
              className="h-3 w-3"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        <div className="px-4 py-3 space-y-3">
          <p className="text-[12px] text-marta-ink/80 leading-snug">
            AccessMARTA helps riders find MARTA rail routes that avoid stations
            with known elevator outages — because &ldquo;fastest&rdquo; isn&rsquo;t
            useful if you can&rsquo;t get to the platform.
          </p>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-marta-ink/50 mb-1.5">
              How it works
            </div>
            <ol className="space-y-1.5 text-[12px] text-marta-ink/80">
              <Step n="1">Monitor elevator advisories across all 38 stations.</Step>
              <Step n="2">Check your route for blocked stations.</Step>
              <Step n="3">Suggest an accessible alternative when needed.</Step>
            </ol>
          </div>

          <button
            type="button"
            onClick={() => onLoadDemo?.()}
            className="w-full text-left rounded-xl border border-marta-ink/10 bg-marta-bg hover:bg-white px-3 py-2 transition"
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-marta-ink/50">
              Try the demo
            </div>
            <div className="text-[12px] text-marta-ink mt-0.5 leading-snug">
              <span className="font-semibold">Lindbergh</span> → Georgia State
              <br />
              <span className="text-marta-ink/60">
                18 min blocked → 24 min accessible
              </span>
            </div>
          </button>

          <div className="text-[11px] text-marta-ink/60 leading-snug">
            Ask the <span className="inline-block text-marta-ink font-semibold">✦
            Copilot</span> anything — advisories, station status, or trip
            planning.
          </div>

          <div className="border-t border-black/5 pt-2 text-[10px] text-marta-ink/40 leading-snug">
            Concept — not affiliated with MARTA. Live data from MARTA&rsquo;s
            public GTFS-RT feed, augmented with curated advisories.
          </div>
        </div>
      </div>
    </aside>
  );
}

function Step({ n, children }) {
  return (
    <li className="flex gap-2">
      <span className="shrink-0 h-4 w-4 rounded-full bg-marta-ink text-white text-[9px] font-bold flex items-center justify-center mt-0.5">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}
