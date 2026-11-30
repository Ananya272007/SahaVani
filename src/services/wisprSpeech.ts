// Native Browser Web Speech API Capture & Playback Layer
// Uses navigator.mediaDevices.getUserMedia, window.SpeechRecognition / webkitSpeechRecognition,
// window.speechSynthesis (kn voices), and no-referrer Google TTS Audio fallback for Kannada.
// Zero API keys or .env required.

export type VoiceLang = 'kn-IN' | 'en-IN';

export interface SpeechRecognitionResultEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence: number };
    };
  };
  resultIndex: number;
}

export interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

export interface ISpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
  }
}

let activeAudioElement: HTMLAudioElement | null = null;
let playbackSessionId = 0;

export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export async function requestMicrophonePermission(): Promise<{
  granted: boolean;
  errorMessage?: string;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return { granted: true };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return { granted: true };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        granted: false,
        errorMessage:
          'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ (Microphone permission denied). ದಯವಿಟ್ಟು ಬ್ರೌಸರ್‌ನಲ್ಲಿ Mic ಅನುಮತಿ ನೀಡಿ ಅಥವಾ ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        granted: false,
        errorMessage:
          'ಈ ಸಾಧನದಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ (No microphone found). ಕೆಳಗಿನ ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.',
      };
    }
    return {
      granted: false,
      errorMessage:
        'ಮೈಕ್ರೊಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (Could not access microphone). ದಯವಿಟ್ಟು ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.',
    };
  }
}

export function createSpeechRecognizer(options: {
  lang: VoiceLang;
  onInterim?: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (errorCode: string, friendlyMessage: string) => void;
  onEnd?: () => void;
}): ISpeechRecognition | null {
  if (!isSpeechRecognitionSupported()) {
    options.onError(
      'not-supported',
      'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ (SpeechRecognition unavailable). ಕೆಳಗಿನ ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.'
    );
    return null;
  }

  const RecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!RecognitionClass) return null;

  const recognition = new RecognitionClass();
  recognition.lang = options.lang;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = '';

  recognition.onresult = (event: SpeechRecognitionResultEvent) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript || '';
      if (result.isFinal) {
        finalTranscript += (finalTranscript ? ' ' : '') + text.trim();
      } else {
        interim += text;
      }
    }
    const combined = (finalTranscript + ' ' + interim).trim();
    if (combined && options.onInterim) {
      options.onInterim(combined);
    }
    if (finalTranscript) {
      options.onFinal(finalTranscript.trim());
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    const map: Record<string, string> = {
      'not-allowed':
        'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ (Microphone permission denied).',
      'no-speech':
        'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ (No speech detected). ದಯವಿಟ್ಟು ಜೋರಾಗಿ ಮಾತನಾಡಿ.',
      'language-not-supported':
        'ಕನ್ನಡ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ, ಇಂಗ್ಲಿಷ್ (en-IN) ಮೂಲಕ ಕೇಳಿಸಲಾಗುತ್ತಿದೆ...',
      network:
        'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕದ ತೊಂದರೆ (Speech network error). ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.',
      'audio-capture':
        'ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ (No microphone found).',
      aborted: 'ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
    };
    options.onError(
      event.error,
      map[event.error] || `Voice capture error (${event.error}).`
    );
  };

  recognition.onend = () => {
    if (options.onEnd) options.onEnd();
  };

  return recognition;
}

export const createWisprRecognizer = createSpeechRecognizer;

export function stopSpeaking(): void {
  playbackSessionId += 1;
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.src = '';
    } catch {
      // Ignore cleanup errors
    }
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function splitTextIntoTtsChunks(text: string, maxLen = 170): string[] {
  const sentences = text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
    } else {
      const words = sentence.split(/\s+/);
      let current = '';
      for (const word of words) {
        if ((current + ' ' + word).trim().length > maxLen) {
          if (current) chunks.push(current.trim());
          current = word;
        } else {
          current = (current + ' ' + word).trim();
        }
      }
      if (current) chunks.push(current.trim());
    }
  }
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

async function playKannadaViaNoReferrerAudio(
  text: string,
  rate: number,
  sessionId: number,
  onEnd: () => void
): Promise<boolean> {
  const chunks = splitTextIntoTtsChunks(text, 170);

  for (const chunk of chunks) {
    if (sessionId !== playbackSessionId) return false;

    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=gtx&tl=kn&q=${encodeURIComponent(
      chunk
    )}`;

    const played = await new Promise<boolean>((resolve) => {
      const audio = new Audio();
      // Critical: strip Referer header so Google TTS does not reject with 403/404
      audio.setAttribute('referrerpolicy', 'no-referrer');
      (audio as HTMLAudioElement & { referrerPolicy?: string }).referrerPolicy =
        'no-referrer';
      audio.preload = 'auto';
      audio.playbackRate = rate;
      audio.src = ttsUrl;
      activeAudioElement = audio;

      let settled = false;
      const finish = (ok: boolean) => {
        if (!settled) {
          settled = true;
          if (activeAudioElement === audio) activeAudioElement = null;
          resolve(ok);
        }
      };

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.catch(() => finish(false));
      }

      // Safety timeout per chunk
      setTimeout(() => finish(true), 12000);
    });

    if (!played) {
      return false;
    }
  }

  if (sessionId === playbackSessionId) {
    onEnd();
  }
  return true;
}

function findKannadaVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  return (
    voices.find((v) => v.lang.toLowerCase() === 'kn-in') ||
    voices.find((v) => v.lang.toLowerCase().includes('kn')) ||
    null
  );
}

export function speakText(options: {
  text: string;
  fallbackEnglishText?: string;
  lang: VoiceLang;
  rate?: number;
  onStart?: (usedAudioProxy: boolean) => void;
  onEnd?: () => void;
}): void {
  stopSpeaking();
  const sessionId = playbackSessionId;
  const rate = options.rate ?? 0.95;

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onStart?.(true);
    if (options.lang === 'kn-IN') {
      void playKannadaViaNoReferrerAudio(options.text, rate, sessionId, () =>
        options.onEnd?.()
      );
    } else {
      setTimeout(() => options.onEnd?.(), 1400);
    }
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const executeSpeak = async (voices: SpeechSynthesisVoice[]) => {
    if (sessionId !== playbackSessionId) return;

    if (options.lang === 'kn-IN') {
      const knVoice = findKannadaVoice(voices);

      if (knVoice) {
        // Native Kannada voice found (e.g., Microsoft Sapna / Gagan in Edge, Google Kannada in Chrome)
        const utterance = new SpeechSynthesisUtterance(options.text);
        utterance.lang = knVoice.lang;
        utterance.voice = knVoice;
        utterance.rate = rate;
        utterance.pitch = 1.0;

        let finished = false;
        const markDone = () => {
          if (!finished && sessionId === playbackSessionId) {
            finished = true;
            options.onEnd?.();
          }
        };

        utterance.onstart = () => options.onStart?.(false);
        utterance.onend = markDone;
        utterance.onerror = () => {
          // If native speechSynthesis errors (e.g. headless/no audio sink), fall back to no-referrer TTS audio
          if (finished || sessionId !== playbackSessionId) return;
          finished = true;
          options.onStart?.(true);
          void playKannadaViaNoReferrerAudio(options.text, rate, sessionId, () =>
            options.onEnd?.()
          ).then((ok) => {
            if (!ok && sessionId === playbackSessionId) {
              setTimeout(() => {
                if (sessionId === playbackSessionId) options.onEnd?.();
              }, 1800);
            }
          });
        };

        options.onStart?.(false);
        synth.speak(utterance);

        const fallbackMs = Math.max(2500, Math.min(12000, options.text.length * 90));
        setTimeout(markDone, fallbackMs);
        return;
      }

      // No kn voice in speechSynthesis: NEVER pass Kannada script to an English voice!
      // Play real Kannada audio via no-referrer Google TTS Audio element.
      options.onStart?.(true);
      const ok = await playKannadaViaNoReferrerAudio(
        options.text,
        rate,
        sessionId,
        () => options.onEnd?.()
      );
      if (!ok && sessionId === playbackSessionId) {
        setTimeout(() => {
          if (sessionId === playbackSessionId) options.onEnd?.();
        }, 1800);
      }
      return;
    }

    // English speech (en-IN)
    const enVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      voices[0] ||
      null;

    const utterance = new SpeechSynthesisUtterance(options.text);
    utterance.lang = enVoice ? enVoice.lang : 'en-IN';
    if (enVoice) utterance.voice = enVoice;
    utterance.rate = rate;

    let finished = false;
    const markDone = () => {
      if (!finished && sessionId === playbackSessionId) {
        finished = true;
        options.onEnd?.();
      }
    };

    utterance.onstart = () => options.onStart?.(false);
    utterance.onend = markDone;
    utterance.onerror = markDone;

    options.onStart?.(false);
    synth.speak(utterance);
    setTimeout(markDone, Math.max(2500, Math.min(10000, options.text.length * 85)));
  };

  const initialVoices = synth.getVoices();
  if (initialVoices.length > 0) {
    void executeSpeak(initialVoices);
    return;
  }

  let handled = false;
  const handleVoicesChanged = () => {
    if (handled || sessionId !== playbackSessionId) return;
    const loaded = synth.getVoices();
    if (loaded.length > 0) {
      handled = true;
      synth.removeEventListener?.('voiceschanged', handleVoicesChanged);
      void executeSpeak(loaded);
    }
  };

  synth.addEventListener?.('voiceschanged', handleVoicesChanged);
  setTimeout(() => {
    if (!handled && sessionId === playbackSessionId) {
      handled = true;
      synth.removeEventListener?.('voiceschanged', handleVoicesChanged);
      void executeSpeak(synth.getVoices());
    }
  }, 350);
}
