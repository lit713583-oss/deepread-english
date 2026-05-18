export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isPronunciationPlaybackSupported(): boolean {
  return typeof window !== 'undefined' && (typeof Audio !== 'undefined' || isSpeechSupported());
}

let activeAudio: HTMLAudioElement | null = null;
const pronunciationAudioCache = new Map<string, string | null>();

// VoiceRSS API configuration
const VOICERSS_API_URL = 'http://api.voicerss.org/';
const VOICERSS_DAILY_LIMIT = 500;
let voiceRssUsageCount = 0;
let voiceRssLastResetDate = new Date().toDateString();

function normalizeAudioUrl(url: string | undefined | null): string {
  const trimmed = url?.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  return trimmed;
}

export function stopSpeech(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

function getPreferredEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  
  // Priority order for natural-sounding neural voices
  // Modern browsers offer high-quality neural TTS engines
  const voicePreferences = [
    // Tier 1: Premium neural voices (most natural)
    { pattern: /microsoft.*aria/i, lang: 'en-US', quality: 'premium' },
    { pattern: /microsoft.*jenny/i, lang: 'en-US', quality: 'premium' },
    { pattern: /google.*us.*female/i, lang: 'en-US', quality: 'premium' },
    { pattern: /samantha/i, lang: 'en-US', quality: 'premium' },
    
    // Tier 2: Good quality voices
    { pattern: /microsoft.*zira/i, lang: 'en-US', quality: 'good' },
    { pattern: /microsoft.*david/i, lang: 'en-US', quality: 'good' },
    { pattern: /google.*us.*english/i, lang: 'en-US', quality: 'good' },
    
    // Tier 3: Standard voices
    { pattern: /en-us/i, lang: 'en-US', quality: 'standard' },
    { pattern: /en-gb/i, lang: 'en-GB', quality: 'standard' },
  ];
  
  // Try each preference in order
  for (const pref of voicePreferences) {
    const match = voices.find((v) => 
      pref.pattern.test(v.name) && v.lang.startsWith(pref.lang)
    );
    if (match) {
      console.log(`[Speech] Selected voice: ${match.name} (${match.lang}) - ${pref.quality}`);
      return match;
    }
  }
  
  // Last resort: any English voice
  const anyEnglish = voices.find((v) => v.lang.startsWith('en-'));
  if (anyEnglish) {
    console.log(`[Speech] Fallback voice: ${anyEnglish.name} (${anyEnglish.lang})`);
  }
  return anyEnglish ?? null;
}

function normalizeTextForSpeech(text: string): string {
  // Remove markdown formatting for cleaner speech
  let cleaned = text
    .replace(/[*_~`#>|]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Normalize common abbreviations and contractions for better pronunciation
  const replacements: Record<string, string> = {
    "I'm": "I am",
    "you're": "you are",
    "we're": "we are",
    "they're": "they are",
    "it's": "it is",
    "that's": "that is",
    "what's": "what is",
    "who's": "who is",
    "where's": "where is",
    "when's": "when is",
    "why's": "why is",
    "how's": "how is",
    "don't": "do not",
    "doesn't": "does not",
    "didn't": "did not",
    "won't": "will not",
    "wouldn't": "would not",
    "couldn't": "could not",
    "shouldn't": "should not",
    "can't": "cannot",
    "isn't": "is not",
    "aren't": "are not",
    "wasn't": "was not",
    "weren't": "were not",
    "haven't": "have not",
    "hasn't": "has not",
    "hadn't": "had not",
  };
  
  // Apply replacements (case-insensitive)
  Object.entries(replacements).forEach(([abbr, full]) => {
    const regex = new RegExp(`\\b${abbr.replace("'", "'" )}\\b`, 'gi');
    cleaned = cleaned.replace(regex, full);
  });
  
  return cleaned;
}

async function playAudioUrl(url: string, options: SpeechOptions = {}): Promise<boolean> {
  if (typeof Audio === 'undefined') {
    return false;
  }

  const normalizedUrl = normalizeAudioUrl(url);
  if (!normalizedUrl) {
    return false;
  }

  stopSpeech();

  const audio = new Audio(normalizedUrl);
  activeAudio = audio;
  audio.preload = 'auto';
  // Set volume to ensure audibility
  audio.volume = 1.0;

  audio.onplay = () => options.onStart?.();
  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    options.onEnd?.();
  };
  audio.onerror = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    options.onError?.('发音音频播放失败');
  };

  try {
    // Preload then play for smoother experience
    await audio.load();
    await audio.play();
    return true;
  } catch {
    if (activeAudio === audio) {
      activeAudio = null;
    }
    return false;
  }
}

async function fetchOnlinePronunciationAudioUrl(word: string, timeoutMs: number = 3000): Promise<string | null> {
  const normalizedWord = word.trim().toLowerCase();
  if (!normalizedWord) {
    return null;
  }

  if (pronunciationAudioCache.has(normalizedWord)) {
    return pronunciationAudioCache.get(normalizedWord) ?? null;
  }

  // Try multiple free sources in order of quality and reliability
  const sources = [
    { name: 'DictionaryAPI.dev', fetcher: () => fetchFromDictionaryApi(normalizedWord, timeoutMs) },
    { name: 'Cambridge', fetcher: () => fetchFromCambridge(normalizedWord, timeoutMs) },
    { name: 'Google Translate TTS', fetcher: () => fetchFromGoogleTTS(normalizedWord, timeoutMs) },
  ];

  for (const source of sources) {
    try {
      console.log(`[Speech] Trying ${source.name} for "${word}"...`);
      const audioUrl = await source.fetcher();
      if (audioUrl) {
        console.log(`[Speech] ✅ Success with ${source.name}`);
        pronunciationAudioCache.set(normalizedWord, audioUrl);
        return audioUrl;
      }
      console.log(`[Speech] ❌ ${source.name} failed, trying next...`);
    } catch (error) {
      console.warn(`[Speech] ${source.name} error:`, error);
    }
  }

  console.log(`[Speech] ⚠️ All sources failed for "${word}", falling back to TTS`);
  pronunciationAudioCache.set(normalizedWord, null);
  return null;
}

/** Source 1: DictionaryAPI.dev (already implemented) */
async function fetchFromDictionaryApi(word: string, timeoutMs: number): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (!response.ok) return null;

    const payload = await response.json() as Array<{ phonetics?: Array<{ audio?: string }> }> | null;
    const audioUrl =
      payload
        ?.flatMap((entry) => entry.phonetics ?? [])
        .map((phonetic) => normalizeAudioUrl(phonetic.audio))
        .find(Boolean) ?? null;

    return audioUrl;
  } catch {
    clearTimeout(timeoutId);
    return null;
  }
}

/** Source 2: Cambridge Dictionary (direct audio URL pattern) */
async function fetchFromCambridge(word: string, timeoutMs: number): Promise<string | null> {
  // Cambridge uses predictable URL patterns for audio files
  // This is a direct approach without API calls
  const possibleUrls = [
    `https://dictionary.cambridge.org/media/english/us_pron/u/uss/uss01/uss01_${word.replace(/[^a-z]/g, '')}.mp3`,
    `https://dictionary.cambridge.org/media/english/uk_pron/u/uku/uku01/uku01_${word.replace(/[^a-z]/g, '')}.mp3`,
  ];

  for (const url of possibleUrls) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), Math.min(timeoutMs, 1500));

      // Check if the file exists with a HEAD request
      const response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        return url;
      }
    } catch {
      // Try next URL
      continue;
    }
  }

  return null;
}

/** Source 3: Google Translate TTS (unofficial, limited use) */
async function fetchFromGoogleTTS(word: string, timeoutMs: number): Promise<string | null> {
  // Google Translate TTS endpoint (unofficial but widely used)
  // Note: This has rate limits and should be used sparingly
  const lang = 'en';
  const encodedText = encodeURIComponent(word);
  
  // Use the newer endpoint with better quality
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodedText}`;
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), Math.min(timeoutMs, 2000));

    // Test if accessible (may be blocked by CORS in some browsers)
    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      return url;
    }
  } catch {
    // Google TTS may be blocked by CORS or rate limits
    return null;
  }

  return null;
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
  return Boolean(activeAudio && !activeAudio.paused) || (isSpeechSupported() && window.speechSynthesis.speaking);
}

/** Speak a word — optimized for natural pronunciation with better articulation */
export function speakWord(text: string, options: SpeechOptions = {}): boolean {
  // Use optimized parameters for clearer, more natural word pronunciation
  return speakText(text, { 
    ...options, 
    rate: options.rate ?? 0.7,   // Slower for careful enunciation
    pitch: options.pitch ?? 0.95, // Natural, slightly lower pitch
    volume: options.volume ?? 1.0
  });
}

/** Use phonetic metadata to pick a slower, clearer fallback TTS profile. */
export function speakWithPhoneticOptimization(word: string, phonetic?: string, options: SpeechOptions = {}): boolean {
  if (phonetic && phonetic.trim()) {
    return speakText(word, {
      ...options,
      rate: options.rate ?? 0.7,  // Slower for careful articulation
      pitch: options.pitch ?? 0.95,  // Natural pitch
      volume: options.volume ?? 1.0,
    });
  }
  return speakWord(word, options);
}

export async function playWordPronunciation(
  word: string,
  audioUrl?: string,
  phonetic?: string,
  options: SpeechOptions = {}
): Promise<boolean> {
  const directAudioUrl = normalizeAudioUrl(audioUrl);
  if (directAudioUrl && await playAudioUrl(directAudioUrl, options)) {
    return true;
  }

  const onlineAudioUrl = await fetchOnlinePronunciationAudioUrl(word);
  if (onlineAudioUrl && await playAudioUrl(onlineAudioUrl, options)) {
    return true;
  }

  return speakWithPhoneticOptimization(word, phonetic, options);
}

/**
 * Check if VoiceRSS API key is configured and within daily limit
 */
function isVoiceRssAvailable(apiKey?: string): boolean {
  if (!apiKey || apiKey.trim() === '') return false;
  
  // Reset daily counter if it's a new day
  const today = new Date().toDateString();
  if (voiceRssLastResetDate !== today) {
    voiceRssUsageCount = 0;
    voiceRssLastResetDate = today;
  }
  
  return voiceRssUsageCount < VOICERSS_DAILY_LIMIT;
}

/**
 * Speak sentence using VoiceRSS API
 * Returns true if successful, false if failed or not available
 */
async function speakSentenceWithVoiceRss(
  text: string, 
  apiKey: string,
  options: SpeechOptions = {}
): Promise<boolean> {
  if (!isVoiceRssAvailable(apiKey)) {
    console.log('[Speech] VoiceRSS daily limit reached or API key not configured');
    return false;
  }
  
  try {
    // VoiceRSS parameters
    const params = new URLSearchParams({
      key: apiKey,
      src: text,
      hl: 'en-us', // US English
      r: '0', // Default speed
      c: 'MP3', // Format
      f: '44khz_16bit_stereo', // High quality
      ssml: 'false',
    });
    
    const url = `${VOICERSS_API_URL}?${params.toString()}`;
    
    console.log('[Speech] Trying VoiceRSS API...');
    
    const audio = new Audio(url);
    audio.preload = 'auto';
    
    return new Promise((resolve) => {
      audio.onplay = () => {
        voiceRssUsageCount++;
        console.log(`[Speech] VoiceRSS playing (usage: ${voiceRssUsageCount}/${VOICERSS_DAILY_LIMIT})`);
        options.onStart?.();
      };
      
      audio.onended = () => {
        console.log('[Speech] ✅ VoiceRSS succeeded');
        options.onEnd?.();
        resolve(true);
      };
      
      audio.onerror = () => {
        console.warn('[Speech] ❌ VoiceRSS failed');
        resolve(false);
      };
      
      audio.play().catch(() => {
        console.warn('[Speech] ❌ VoiceRSS playback failed');
        resolve(false);
      });
    });
  } catch (error) {
    console.warn('[Speech] VoiceRSS error:', error);
    return false;
  }
}

/** Speak a sentence or example — three-layer architecture */
export async function speakSentence(text: string, options: SpeechOptions = {}): Promise<boolean> {
  const cleanText = normalizeTextForSpeech(text);
  if (!cleanText) return false;

  // Layer 1: VoiceRSS (if API key is configured)
  let voiceRssKey: string | undefined;
  try {
    // Dynamic import to avoid circular dependency
    const storageModule = await import('./storage');
    const settings = storageModule.storage.getReaderSettings();
    voiceRssKey = settings?.voiceRssApiKey;
  } catch (error) {
    console.warn('[Speech] Failed to load settings:', error);
  }
  
  if (voiceRssKey && isVoiceRssAvailable(voiceRssKey)) {
    const voiceRssSuccess = await speakSentenceWithVoiceRss(cleanText, voiceRssKey, options);
    if (voiceRssSuccess) {
      return true;
    }
    console.log('[Speech] VoiceRSS failed, falling back to browser TTS');
  }

  // Layer 2: Browser Web Speech API (fallback with optimizations)
  if (!isSpeechSupported()) {
    options.onError?.('当前浏览器不支持朗读功能');
    return false;
  }

  console.log('[Speech] Using browser Web Speech API with optimizations');

  // Cancel any ongoing speech
  stopSpeech();

  // Split text into chunks at punctuation for natural pauses
  const { chunks, pauses } = splitSentenceForNaturalSpeech(cleanText);
  
  let chunkIndex = 0;
  
  function speakNextChunk() {
    if (chunkIndex >= chunks.length) {
      options.onEnd?.();
      return;
    }
    
    const chunk = chunks[chunkIndex].trim();
    if (!chunk) {
      chunkIndex++;
      speakNextChunk();
      return;
    }
    
    const utterance = new SpeechSynthesisUtterance(chunk);
    
    // Ultra-natural conversation parameters - MUCH slower and more relaxed
    // These values are deliberately conservative to maximize naturalness
    utterance.rate = options.rate ?? 0.6;      // Very slow - like thoughtful speech
    utterance.pitch = options.pitch ?? 0.9;    // Lower pitch for warmth and authority
    utterance.volume = options.volume ?? 1.0;
    utterance.lang = options.lang ?? 'en-US';

    const voice = getPreferredEnglishVoice();
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      if (chunkIndex === 0) {
        options.onStart?.();
      }
    };
    
    utterance.onend = () => {
      chunkIndex++;
      // Add EXTRA LONG natural pause between chunks - mimics human breathing patterns
      // These pauses are deliberately generous to avoid the "rushed robot" feeling
      const pauseDuration = pauses[chunkIndex - 1] ?? 350;
      setTimeout(speakNextChunk, pauseDuration);
    };
    
    utterance.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        console.warn('[Speech] Error:', event.error);
        options.onError?.(event.error);
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  speakNextChunk();
  return true;
}

/** 
 * Alternative: Try to use Google Translate TTS for sentences (unofficial)
 * Note: This has rate limits and CORS issues, use with caution
 */
export async function speakSentenceWithGoogleTTS(text: string, options: SpeechOptions = {}): Promise<boolean> {
  // Split long sentences into smaller chunks for Google TTS
  const maxLength = 180; // Google TTS works better with shorter texts
  const chunks: string[] = [];
  
  if (text.length <= maxLength) {
    chunks.push(text);
  } else {
    // Split at sentence boundaries
    const sentences = text.match(/[^.!?]+[.!?]+\s*/g) || [text];
    let currentChunk = '';
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxLength && currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = sentence;
      } else {
        currentChunk += sentence;
      }
    }
    
    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }
  }
  
  let chunkIndex = 0;
  
  async function playNextChunk(): Promise<void> {
    if (chunkIndex >= chunks.length) {
      options.onEnd?.();
      return;
    }
    
    const chunk = chunks[chunkIndex];
    const encodedText = encodeURIComponent(chunk);
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodedText}`;
    
    return new Promise((resolve) => {
      const audio = new Audio(url);
      audio.preload = 'auto';
      
      if (chunkIndex === 0) {
        audio.onplay = () => options.onStart?.();
      }
      
      audio.onended = () => {
        chunkIndex++;
        // Add pause between chunks
        setTimeout(() => playNextChunk().then(resolve), 400);
      };
      
      audio.onerror = () => {
        console.warn('[Speech] Google TTS chunk failed');
        resolve(); // Continue with next chunk or fallback
      };
      
      audio.play().catch(() => {
        console.warn('[Speech] Google TTS playback failed');
        resolve();
      });
    });
  }
  
  await playNextChunk();
  return true;
}

/** Split sentence into chunks for natural speech rhythm with realistic pauses */
function splitSentenceForNaturalSpeech(text: string): { chunks: string[]; pauses: number[] } {
  // Split at sentence boundaries and clause separators
  // Pause durations are VERY GENEROUS to mimic thoughtful human speech with ample breathing room
  // These values prioritize naturalness over speed
  const patterns = [
    { regex: /([.!?]+\s*)/, pause: 1200 },   // Sentence ending - VERY long pause (full breath + thought)
    { regex: /(\.{3}\s*)/, pause: 1000 },    // Ellipsis - long trailing/thinking pause
    { regex: /([;]\s*)/, pause: 800 },       // Semicolon - substantial pause
    { regex: /([:]\s*)/, pause: 700 },       // Colon - meaningful pause before explanation
    { regex: /([-–—]\s*)/, pause: 600 },     // Dash - parenthetical pause
    { regex: /([,]\s*)/, pause: 450 },       // Comma - generous brief pause
  ];
  
  const chunks: string[] = [];
  const pauses: number[] = [];
  let remaining = text;
  
  // Keep splitting until no more matches
  while (remaining.trim()) {
    let matched = false;
    
    for (const { regex, pause } of patterns) {
      const match = remaining.match(regex);
      if (match) {
        const before = remaining.slice(0, match.index);
        const after = remaining.slice(match.index! + match[0].length);
        
        if (before.trim()) {
          chunks.push(before.trim());
          pauses.push(pause);
        }
        
        remaining = after;
        matched = true;
        break;
      }
    }
    
    // If no pattern matched, add the rest as one chunk
    if (!matched) {
      if (remaining.trim()) {
        chunks.push(remaining.trim());
      }
      break;
    }
  }
  
  return { chunks, pauses };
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
