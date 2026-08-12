import { useEffect, useState } from "react";

const STORAGE_KEY = "accessmarta.reports";

function readReports() {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Read the localStorage community-reports list, updating when it changes
 * (e.g., after ReportIssueModal writes) or when another tab updates it.
 */
export function useReports() {
  const [reports, setReports] = useState(readReports);

  useEffect(() => {
    function refresh() {
      setReports(readReports());
    }
    window.addEventListener("storage", refresh);
    window.addEventListener("accessmarta:reports-changed", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("accessmarta:reports-changed", refresh);
    };
  }, []);

  return reports;
}

/**
 * Same-tab notification helper — `storage` events don't fire in the writing
 * tab, so ReportIssueModal calls this after saving to trigger re-reads.
 */
export function notifyReportsChanged() {
  window.dispatchEvent(new Event("accessmarta:reports-changed"));
}
