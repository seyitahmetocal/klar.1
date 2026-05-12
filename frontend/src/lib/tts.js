// Browser-native German TTS — free, no API key needed.
// Picks a `de-*` voice if available; falls back gracefully.

let cachedVoice = null;
let voicesReadyPromise = null;

function loadVoices() {
  if (voicesReadyPromise) return voicesReadyPromise;
  voicesReadyPromise = new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve([]);
    const initial = synth.getVoices();
    if (initial && initial.length > 0) return resolve(initial);
    const handler = () => {
      synth.removeEventListener("voiceschanged", handler);
      resolve(synth.getVoices() || []);
    };
    synth.addEventListener("voiceschanged", handler);
    // Safety fallback
    setTimeout(() => resolve(synth.getVoices() || []), 1500);
  });
  return voicesReadyPromise;
}

async function pickGermanVoice() {
  if (cachedVoice) return cachedVoice;
  const voices = await loadVoices();
  if (!voices || voices.length === 0) return null;
  // Prefer de-DE, then any de-*
  cachedVoice =
    voices.find((v) => v.lang === "de-DE") ||
    voices.find((v) => /^de(-|_)/i.test(v.lang)) ||
    voices.find((v) => /german|deutsch/i.test(v.name)) ||
    null;
  return cachedVoice;
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export async function speakDe(text, opts = {}) {
  if (!ttsSupported() || !text) return;
  const synth = window.speechSynthesis;
  // Cancel any ongoing utterance to keep it snappy
  try {
    synth.cancel();
  } catch {}
  const utter = new SpeechSynthesisUtterance(String(text));
  utter.lang = "de-DE";
  utter.rate = opts.rate ?? 0.9;
  utter.pitch = opts.pitch ?? 1;
  utter.volume = opts.volume ?? 1;
  const v = await pickGermanVoice();
  if (v) utter.voice = v;
  synth.speak(utter);
}

export function stopTts() {
  if (!ttsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}
