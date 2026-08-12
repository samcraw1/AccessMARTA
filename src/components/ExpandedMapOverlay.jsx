import { useEffect } from "react";
import AccessibilityMap from "./AccessibilityMap.jsx";

/**
 * Fullscreen modal overlay wrapping AccessibilityMap. Used from Home when
 * the user taps the expand button on the map card.
 */
export default function ExpandedMapOverlay({
  advisoriesMap,
  onClose,
  onSelectStation,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="System accessibility map"
      className="fixed inset-0 z-[700] flex flex-col bg-marta-bg"
    >
      <div className="flex items-center justify-between px-4 py-3 bg-marta-ink text-white shadow-md">
        <div className="flex items-center gap-2 min-w-0">
          <div
            aria-hidden
            className="h-7 w-7 shrink-0 rounded-full bg-gradient-to-br from-marta-blue via-marta-green to-marta-gold flex items-center justify-center text-marta-ink font-black text-xs ring-2 ring-white/20"
          >
            A
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
              System accessibility
            </div>
            <div className="text-sm font-semibold truncate">
              Tap a station for details
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close map"
          className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <AccessibilityMap
          advisoriesMap={advisoriesMap}
          onSelectStation={onSelectStation}
          showLegend
        />
      </div>
    </div>
  );
}
