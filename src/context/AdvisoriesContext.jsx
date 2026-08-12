import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { ADVISORIES as FALLBACK } from "../data/advisories.js";

const Ctx = createContext(null);

function toMap(list) {
  return Object.fromEntries((list ?? []).map((a) => [a.stationId, a]));
}

export function AdvisoriesProvider({ children }) {
  const [state, setState] = useState({
    advisories: FALLBACK,
    advisoriesMap: toMap(FALLBACK),
    source: "fallback",
    updatedAt: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/advisories", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        // The API merges live results with the fallback set — the client just
        // trusts whatever it returns and displays the source tag.
        setState({
          advisories: data.advisories,
          advisoriesMap: toMap(data.advisories),
          source: data.source ?? "fallback",
          updatedAt: data.updatedAt ?? new Date().toISOString(),
          loading: false,
          error: null,
        });
      } catch (err) {
        if (cancelled) return;
        setState((s) => ({ ...s, loading: false, error: String(err) }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => state, [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdvisories() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAdvisories must be used inside AdvisoriesProvider");
  return v;
}
