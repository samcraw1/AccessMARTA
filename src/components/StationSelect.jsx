import { useMemo } from "react";
import { STATIONS } from "../data/stations.js";

export default function StationSelect({
  label,
  value,
  onChange,
  exclude,
  id,
  placeholder = "Select station",
}) {
  const options = useMemo(
    () =>
      STATIONS.filter((s) => s.id !== exclude).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [exclude]
  );

  return (
    <label htmlFor={id} className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-marta-ink/60">
        {label}
      </span>
      <div className="mt-1 relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl border border-black/10 bg-white px-4 py-3.5 pr-10 text-base font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-marta-blue"
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-marta-ink/40" />
      </div>
    </label>
  );
}

function ChevronDown(props) {
  return (
    <svg viewBox="0 0 20 20" fill="none" {...props}>
      <path
        d="M6 8l4 4 4-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
