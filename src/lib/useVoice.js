import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "accessmarta.voice-enabled";

function getRecognizer() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * Web Speech Recognition wrapper — dictate the user's input.
 *
 * `supported` is false on browsers without the API (Firefox mainly). Callers
 * should conditionally render the mic button.
 */
export function useSpeechInput({ onFinal }) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState(null);
  const recognizerRef = useRef(null);
  const supported = !!getRecognizer();

  const start = useCallback(() => {
    const Recog = getRecognizer();
    if (!Recog) return;
    if (recognizerRef.current) {
      try {
        recognizerRef.current.abort();
      } catch {}
    }
    const rec = new Recog();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      let finalText = "";
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interimText += r[0].transcript;
      }
      if (interimText) setInterim(interimText);
      if (finalText) {
        setInterim("");
        onFinal?.(finalText.trim());
      }
    };
    rec.onerror = (e) => {
      setError(e.error || "unknown");
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
    };
    recognizerRef.current = rec;
    setError(null);
    setInterim("");
    try {
      rec.start();
      setListening(true);
    } catch (err) {
      setError(String(err));
      setListening(false);
    }
  }, [onFinal]);

  const stop = useCallback(() => {
    try {
      recognizerRef.current?.stop();
    } catch {}
    setListening(false);
  }, []);

  useEffect(() => () => {
    try {
      recognizerRef.current?.abort();
    } catch {}
  }, []);

  return { supported, listening, interim, error, start, stop };
}

/**
 * Speech Synthesis wrapper with a persisted on/off preference and a small
 * queue so consecutive `speak()` calls interrupt cleanly.
 */
export function useSpeechOutput() {
  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [enabled, setEnabledState] = useState(() => {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "true";
  });

  const setEnabled = useCallback((v) => {
    setEnabledState(v);
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, String(v));
    }
    if (!v && supported) window.speechSynthesis.cancel();
  }, [supported]);

  const speak = useCallback(
    (text) => {
      if (!supported || !enabled || !text) return;
      const cleaned = text.trim();
      if (!cleaned) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(cleaned);
        u.rate = 1.05;
        u.pitch = 1.0;
        u.lang = "en-US";
        window.speechSynthesis.speak(u);
      } catch {
        /* ignore — user just gets silent output */
      }
    },
    [enabled, supported]
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  return { supported, enabled, setEnabled, speak, cancel };
}
