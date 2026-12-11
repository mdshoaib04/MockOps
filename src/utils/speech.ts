import type { InterviewerVoicePreference } from '../types/interview';

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface RankedVoiceOption {
  voice: SpeechSynthesisVoice;
  qualityTier: 'natural' | 'enhanced' | 'standard';
  label: string;
}

// Active playback session guard so queued chunk pauses cancel cleanly
let activePlaybackToken = 0;
let activePauseTimer: ReturnType<typeof setTimeout> | null = null;

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createSpeechRecognition(): SpeechRecognitionInstance | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) return null;
  const instance = new Ctor();
  instance.lang = 'en-US';
  instance.continuous = true;
  instance.interimResults = true;
  return instance;
}

function scoreVoiceQuality(voice: SpeechSynthesisVoice): {
  score: number;
  tier: 'natural' | 'enhanced' | 'standard';
} {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();

  let score = 0;
  let tier: 'natural' | 'enhanced' | 'standard' = 'standard';

  if (
    name.includes('natural') ||
    name.includes('neural') ||
    name.includes('wavenet')
  ) {
    score += 100;
    tier = 'natural';
  } else if (
    name.includes('enhanced') ||
    name.includes('premium') ||
    name.includes('google') ||
    name.includes('siri')
  ) {
    score += 70;
    tier = 'enhanced';
  } else if (
    name.includes('aria') ||
    name.includes('jenny') ||
    name.includes('guy') ||
    name.includes('neerja') ||
    name.includes('prabhat') ||
    name.includes('samantha') ||
    name.includes('daniel') ||
    name.includes('rishi')
  ) {
    score += 45;
    tier = 'enhanced';
  }

  if (lang === 'en-in' || lang === 'en-us' || lang === 'en-gb') {
    score += 25;
  } else if (lang.startsWith('en')) {
    score += 15;
  }

  if (voice.localService) {
    score += 5;
  }

  // Penalize robotic legacy names when better voices exist
  if (name.includes('espeak') || name.includes('compact')) {
    score -= 30;
  }

  return { score, tier };
}

export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = english.length > 0 ? english : voices;
  return [...pool].sort(
    (a, b) => scoreVoiceQuality(b).score - scoreVoiceQuality(a).score
  );
}

export function getRankedVoices(): RankedVoiceOption[] {
  return getAvailableVoices().map((voice) => {
    const { tier } = scoreVoiceQuality(voice);
    const badge =
      tier === 'natural'
        ? 'Natural'
        : tier === 'enhanced'
        ? 'Enhanced'
        : 'System';
    return {
      voice,
      qualityTier: tier,
      label: `${voice.name} · ${voice.lang} (${badge})`,
    };
  });
}

export function pickPreferredVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI: string | null,
  genderHint?: 'male' | 'female'
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }

  const ranked = [...voices].sort(
    (a, b) => scoreVoiceQuality(b).score - scoreVoiceQuality(a).score
  );

  if (genderHint) {
    const femaleHints = [
      'neerja',
      'aria',
      'jenny',
      'sonia',
      'libby',
      'samantha',
      'victoria',
      'karen',
      'moira',
      'heera',
      'zira',
      'female',
    ];
    const maleHints = [
      'prabhat',
      'guy',
      'ryan',
      'christopher',
      'daniel',
      'rishi',
      'alex',
      'ravi',
      'david',
      'mark',
      'male',
    ];
    const keywords = genderHint === 'female' ? femaleHints : maleHints;

    // Prefer high-quality voice matching gender hint first
    const qualityMatch = ranked.find(
      (v) =>
        scoreVoiceQuality(v).score >= 60 &&
        keywords.some((kw) => v.name.toLowerCase().includes(kw))
    );
    if (qualityMatch) return qualityMatch;

    const anyGenderMatch = ranked.find((v) =>
      keywords.some((kw) => v.name.toLowerCase().includes(kw))
    );
    if (anyGenderMatch) return anyGenderMatch;
  }

  return ranked[0] ?? voices.find((v) => v.default) ?? voices[0] ?? null;
}

/**
 * Strips markdown symbols, bullets, and awkward punctuation so browser TTS
 * reads cleanly with natural cadence.
 */
export function prepareSpeechText(raw: string): string {
  return raw
    // Convert markdown links [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Strip bold/italic/code markers
    .replace(/[*_`~#>]+/g, '')
    // Replace bullet markers at start of lines
    .replace(/^\s*[-•]\s+/gm, '')
    // Make arrows and middots spoken smoothly
    .replace(/\s*->\s*/g, ' to ')
    .replace(/\s*→\s*/g, ' to ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*\|\s*/g, ', ')
    // Collapse excess whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits cleaned text into balanced spoken segments so short pauses occur
 * naturally at sentence boundaries without sounding rushed.
 */
function splitIntoSpokenChunks(cleanedText: string): string[] {
  if (!cleanedText) return [];
  const rawSentences = cleanedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of rawSentences) {
    if (sentence.length <= 185) {
      chunks.push(sentence);
    } else {
      // Split long sentences gently at commas/semicolons/em-dashes
      const subParts = sentence
        .split(/(?<=[,;—–])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);
      let acc = '';
      for (const part of subParts) {
        if (acc && acc.length + part.length > 165) {
          chunks.push(acc);
          acc = part;
        } else {
          acc = acc ? `${acc} ${part}` : part;
        }
      }
      if (acc) chunks.push(acc);
    }
  }
  return chunks.length > 0 ? chunks : [cleanedText];
}

export function stopSpeaking(): void {
  activePlaybackToken += 1;
  if (activePauseTimer) {
    clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  options?: {
    voiceURI?: string | null;
    preference?: InterviewerVoicePreference;
    rateOverride?: number;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisSupported()) {
    options?.onError?.();
    return false;
  }

  const cleaned = prepareSpeechText(text);
  const chunks = splitIntoSpokenChunks(cleaned);
  if (chunks.length === 0) {
    options?.onEnd?.();
    return false;
  }

  try {
    stopSpeaking();
    const myToken = activePlaybackToken;

    const voices = getAvailableVoices();
    const chosen = pickPreferredVoice(
      voices,
      options?.voiceURI ?? null,
      options?.preference?.genderHint
    );

    // Balanced calm rate (~0.98 default) and natural pitch (~1.0)
    const baseRate = options?.rateOverride ?? options?.preference?.rate ?? 0.98;
    const clampedRate = Math.max(0.82, Math.min(1.18, baseRate));
    const basePitch = options?.preference?.pitch ?? 1.0;
    const clampedPitch = Math.max(0.92, Math.min(1.08, basePitch));

    let started = false;

    const speakChunk = (index: number) => {
      if (myToken !== activePlaybackToken) return;
      if (index >= chunks.length) {
        options?.onEnd?.();
        return;
      }

      const chunkText = chunks[index];
      const utterance = new SpeechSynthesisUtterance(chunkText);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = clampedRate;
      utterance.pitch = clampedPitch;

      utterance.onstart = () => {
        if (myToken !== activePlaybackToken) return;
        if (!started) {
          started = true;
          options?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (myToken !== activePlaybackToken) return;
        if (index + 1 < chunks.length) {
          // Gentle natural breathing pause between clauses/sentences
          const endsWithPeriod = /[.!?]$/.test(chunkText);
          const pauseMs = endsWithPeriod ? 210 : 120;
          activePauseTimer = setTimeout(() => {
            activePauseTimer = null;
            speakChunk(index + 1);
          }, pauseMs);
        } else {
          options?.onEnd?.();
        }
      };

      utterance.onerror = () => {
        if (myToken !== activePlaybackToken) return;
        options?.onError?.();
      };

      window.speechSynthesis.speak(utterance);
    };

    speakChunk(0);
    return true;
  } catch {
    options?.onError?.();
    return false;
  }
}
