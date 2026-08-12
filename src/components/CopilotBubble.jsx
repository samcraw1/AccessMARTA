import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { STATION_BY_ID } from "../data/stations.js";
import { useAdvisories } from "../context/AdvisoriesContext.jsx";

const GENERIC_PROMPTS = [
  "Which stations have outages right now?",
  "How do I get from Buckhead to the airport?",
  "Is Five Points accessible today?",
];

export default function CopilotBubble() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open accessibility copilot"
        className="fixed bottom-5 right-5 z-[550] h-14 w-14 rounded-full bg-marta-ink text-white shadow-lg ring-4 ring-white/60 flex items-center justify-center hover:bg-black active:scale-95 transition"
      >
        <SparkleIcon className="h-6 w-6" />
      </button>
      {open && <CopilotPanel onClose={() => setOpen(false)} />}
    </>
  );
}

function CopilotPanel({ onClose }) {
  const { advisories } = useAdvisories();
  const chat = useMemo(
    () => ({
      transport: new DefaultChatTransport({ api: "/api/chat" }),
    }),
    []
  );
  const { messages, sendMessage, status, error, stop } = useChat(chat);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    // Auto-scroll to bottom as messages/parts stream in.
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const busy = status === "submitted" || status === "streaming";

  function submitPrompt(text) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setInput("");
    sendMessage({ text: trimmed });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility Copilot"
      className="fixed inset-0 z-[700] flex justify-end"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div className="relative bg-white w-full sm:max-w-md h-full flex flex-col shadow-2xl">
        <header className="flex items-center justify-between px-4 py-3 bg-marta-ink text-white">
          <div className="flex items-center gap-2 min-w-0">
            <div
              aria-hidden
              className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-marta-blue via-marta-green to-marta-gold flex items-center justify-center text-marta-ink font-black text-xs ring-2 ring-white/20"
            >
              <SparkleIcon className="h-4 w-4" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                AccessMARTA
              </div>
              <div className="text-sm font-semibold truncate">
                Accessibility Copilot
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close copilot"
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
        </header>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-marta-bg"
        >
          {messages.length === 0 && (
            <EmptyState
              onPick={submitPrompt}
              busy={busy}
              advisories={advisories}
            />
          )}
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {status === "submitted" && (
            <div className="text-xs text-marta-ink/50 pl-1">Thinking…</div>
          )}
          {error && (
            <div className="text-xs rounded-lg bg-red-50 border border-red-200 text-red-800 px-3 py-2">
              {error.message || "Something went wrong."}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="border-t border-black/5 bg-white p-3 flex items-end gap-2"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitPrompt(input);
              }
            }}
            rows={1}
            placeholder="Ask about accessibility or plan a trip…"
            className="flex-1 resize-none rounded-xl border border-black/10 bg-marta-bg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marta-blue max-h-32"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => stop()}
              className="h-11 px-3 rounded-xl bg-marta-ink/10 text-marta-ink text-sm font-semibold hover:bg-marta-ink/20"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="h-11 px-4 rounded-xl bg-marta-ink text-white text-sm font-semibold hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

function EmptyState({ onPick, busy, advisories }) {
  const outages = advisories.filter((a) => a.status === "outage");
  const partials = advisories.filter((a) => a.status === "partial");
  const firstOutageStation =
    outages[0] && (STATION_BY_ID[outages[0].stationId]?.name ?? outages[0].stationId);

  // A live opening line that adapts to today's advisory state — so the first
  // impression is "this thing already knows the current situation" rather than
  // a blank canvas.
  const opener = (() => {
    if (outages.length === 0 && partials.length === 0) {
      return "Hi — I'm your Accessibility Copilot. All monitored MARTA elevators are operational right now. I can plan an accessible route or answer questions about any station.";
    }
    if (outages.length > 0) {
      return `Hi — I'm your Accessibility Copilot. Heads up: ${firstOutageStation} has an elevator outage today${
        outages.length > 1 ? ` (plus ${outages.length - 1} more)` : ""
      }. Want help planning around it?`;
    }
    return `Hi — I'm your Accessibility Copilot. ${partials.length} station${
      partials.length === 1 ? " has" : "s have"
    } partial elevator issues today. Ask me anything or plan an accessible route.`;
  })();

  // Dynamic first prompt when there's an outage — the fastest path to the
  // marquee demo moment.
  const prompts =
    outages.length > 0 && firstOutageStation
      ? [
          `Plan me around the ${firstOutageStation} outage`,
          ...GENERIC_PROMPTS.filter((p) => !p.includes(firstOutageStation)),
        ].slice(0, 3)
      : GENERIC_PROMPTS;

  return (
    <div>
      <div className="rounded-2xl bg-white border border-black/10 shadow-sm px-3.5 py-2.5 text-sm text-marta-ink leading-snug mb-4">
        {opener}
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-marta-ink/50 mb-2">
        Try
      </div>
      <div className="space-y-2">
        {prompts.map((p) => (
          <button
            key={p}
            type="button"
            disabled={busy}
            onClick={() => onPick(p)}
            className="w-full text-left rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-marta-ink hover:bg-marta-bg disabled:opacity-50"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-snug ${
          isUser
            ? "bg-marta-ink text-white"
            : "bg-white text-marta-ink border border-black/5 shadow-sm"
        }`}
      >
        {(message.parts ?? []).map((part, i) => renderPart(part, i, isUser))}
      </div>
    </div>
  );
}

function renderPart(part, i, isUser) {
  if (part.type === "text") {
    return (
      <p
        key={i}
        className={`whitespace-pre-wrap ${i > 0 ? "mt-1.5" : ""}`}
      >
        {part.text}
      </p>
    );
  }
  if (typeof part.type === "string" && part.type.startsWith("tool-")) {
    return (
      <ToolPart key={i} part={part} isUser={isUser} />
    );
  }
  return null;
}

function ToolPart({ part }) {
  const toolName = part.type.replace(/^tool-/, "");
  const state = part.state;
  const labels = {
    "find_routes": "Planning route",
    "list_advisories": "Checking live advisories",
    "describe_station": "Looking up station",
  };
  const busyLabel = labels[toolName] ?? "Working";

  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="mt-1.5 text-[11px] italic text-marta-ink/60">
        {busyLabel}…
      </div>
    );
  }

  if (state === "output-error") {
    return (
      <div className="mt-1.5 text-[11px] text-red-700">
        Tool error: {part.errorText}
      </div>
    );
  }

  if (state !== "output-available") return null;

  const output = part.output;
  if (toolName === "find_routes" && output?.deepLink) {
    return (
      <div className="mt-2">
        <Link
          to={output.deepLink}
          className="inline-flex items-center gap-1 text-xs font-semibold text-marta-blue hover:underline underline-offset-2"
        >
          Open this route →
        </Link>
      </div>
    );
  }
  return null;
}

function SparkleIcon({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path d="M10 1.5l1.6 4.4L16 7.5l-4.4 1.6L10 13.5 8.4 9.1 4 7.5l4.4-1.6L10 1.5zM15 12l.9 2.6L18.5 15.5l-2.6.9L15 19l-.9-2.6L11.5 15.5l2.6-.9L15 12z" />
    </svg>
  );
}
