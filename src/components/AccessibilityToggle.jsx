export default function AccessibilityToggle({ value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-white border border-black/10 px-4 py-3.5 shadow-sm">
      <div className="flex-1">
        <div className="text-sm font-semibold text-marta-ink">
          Accessibility Mode
        </div>
        <div className="text-xs text-marta-ink/60">
          Avoid stations with elevator outages
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative h-7 w-12 rounded-full transition-colors ${
          value ? "bg-marta-green" : "bg-black/20"
        }`}
      >
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
            value ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}
