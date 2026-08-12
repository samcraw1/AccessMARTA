import { LINE_COLORS, LINE_LABELS } from "../data/stations.js";

export default function LinePill({ line, size = "sm" }) {
  const color = LINE_COLORS[line];
  const label = LINE_LABELS[line] ?? line;
  const sizing =
    size === "md" ? "text-xs px-2.5 py-1" : "text-[10px] px-2 py-0.5";
  if (!color) {
    return (
      <span
        className={`font-semibold uppercase tracking-wider text-marta-ink bg-marta-ink/10 rounded ${sizing}`}
      >
        {label}
      </span>
    );
  }
  return (
    <span
      className={`font-semibold uppercase tracking-wider text-white rounded ${sizing}`}
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  );
}
