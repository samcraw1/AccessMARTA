import { useEffect, useState } from "react";
import { STATION_BY_ID } from "../data/stations.js";
import { notifyReportsChanged } from "../lib/useReports.js";

const STORAGE_KEY = "accessmarta.reports";
const CATEGORIES = [
  { id: "elevator", label: "Elevator" },
  { id: "escalator", label: "Escalator" },
  { id: "path", label: "Blocked path" },
  { id: "other", label: "Other" },
];

export default function ReportIssueModal({
  open,
  onClose,
  routeStationIds,
  defaultStationId,
}) {
  const [stationId, setStationId] = useState(defaultStationId ?? "");
  const [category, setCategory] = useState("elevator");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setStationId(defaultStationId ?? routeStationIds[0] ?? "");
      setCategory("elevator");
      setMessage("");
      setSubmitted(false);
    }
  }, [open, defaultStationId, routeStationIds]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function submit(e) {
    e.preventDefault();
    const entry = {
      stationId,
      category,
      message: message.trim(),
      reportedAt: new Date().toISOString(),
    };
    const existing = safeParse(localStorage.getItem(STORAGE_KEY)) ?? [];
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([entry, ...existing].slice(0, 50))
    );
    notifyReportsChanged();
    setSubmitted(true);
    setTimeout(onClose, 1600);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
      className="fixed inset-0 z-[600] flex items-end sm:items-center justify-center"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-black/5 p-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-marta-ink/60">
              Report an issue
            </div>
            <h2 id="report-title" className="text-lg font-bold text-marta-ink">
              Help other riders
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-marta-ink/50 hover:text-marta-ink p-1 -m-1"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 py-6 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-2xl">
              ✓
            </div>
            <p className="mt-3 text-marta-ink font-semibold">
              Thanks — your report was noted.
            </p>
            <p className="mt-1 text-sm text-marta-ink/60">
              Reports help other riders plan around outages.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
                Station
              </span>
              <select
                value={stationId}
                onChange={(e) => setStationId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marta-blue"
              >
                {routeStationIds.map((id) => (
                  <option key={id} value={id}>
                    {STATION_BY_ID[id]?.name ?? id}
                  </option>
                ))}
              </select>
            </label>

            <fieldset>
              <legend className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
                What's wrong?
              </legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {CATEGORIES.map((c) => (
                  <label
                    key={c.id}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-sm font-medium text-center ${
                      category === c.id
                        ? "border-marta-ink bg-marta-ink text-white"
                        : "border-black/10 bg-white text-marta-ink hover:bg-marta-bg"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={c.id}
                      checked={category === c.id}
                      onChange={() => setCategory(c.id)}
                      className="sr-only"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
                Details (optional)
              </span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                maxLength={280}
                placeholder="e.g. North entrance elevator out of service since morning"
                className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marta-blue"
              />
            </label>

            <button
              type="submit"
              className="w-full rounded-xl bg-marta-ink text-white font-semibold py-3 text-sm shadow-sm hover:bg-black"
            >
              Submit report
            </button>
            <p className="text-[11px] text-marta-ink/50 text-center">
              Reports are stored locally in this demo. No data leaves your
              device.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}
