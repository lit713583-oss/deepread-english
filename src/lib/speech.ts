export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeech(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

function getPreferredEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  // Priority: en-US > en-GB > any English voice
  const enUS = voices.find((v) => v.lang.startsWith('en-US'));
  if (enUS) return enUS;
  const enGB = voices.find((v) => v.lang.startsWith('en-GB'));
  if (enGB) return enGB;
  return voices.find((v) => v.lang.startsWith('en-')) ?? null;
}

function normalizeTextForSpeech(text: string): string {
  // Remove markdown formatting for cleaner speech
  return text
    .replace(/[*_~`#>|]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SpeechOptions = {
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
};

export function speakText(text: string, options: SpeechOptions = {}): boolean {
  if (!isSpeechSupported()) {
    options.onError?.('当前浏览器不支持朗读功能');
    return false;
  }

  // Cancel any ongoing speech
  stopSpeech();

  const cleanText = normalizeTextForSpeech(text);
  if (!cleanText) return false;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.rate = options.rate ?? 0.9;
  utterance.pitch = options.pitch ?? 1.0;
  utterance.volume = options.volume ?? 1.0;
  utterance.lang = options.lang ?? 'en-US';

  const voice = getPreferredEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => {
    options.onEnd?.();
  };
  utterance.onerror = (event) => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') {
      options.onError?.(event.error);
    }
  };

  window.speechSynthesis.speak(utterance);
  return true;
}

export function isSpeaking(): boolean {
  return isSpeechSupported() && window.speechSynthesis.speaking;
}

/** Speak a word — slightly slower for clarity */
export function speakWord(text: string, options: SpeechOptions = {}): boolean {
  return speakText(text, { ...options, rate: 0.85 });
}

/** Speak a sentence or example — natural speed */
export function speakSentence(text: string, options: SpeechOptions = {}): boolean {
  return speakText(text, { ...options, rate: 0.95 });
}

/** Speak button component props helper */
export function speakStopOrStart(text: string, options: SpeechOptions = {}): boolean {
  if (isSpeaking()) {
    stopSpeech();
    return false;
  }
  return speakText(text, options);
}

// Preload voices (they load asynchronously in most browsers)
if (typeof window !== 'undefined') {
  window.speechSynthesis?.getVoices();
  window.speechSynthesis?.addEventListener('voiceschanged', () => {
    window.speechSynthesis.getVoices();
  }, { once: true });
}
