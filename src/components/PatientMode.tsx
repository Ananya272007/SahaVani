import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Gauge,
  HelpCircle,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  BodyRegionId,
  ClinicalExtraction,
  InputSource,
  PatientProfile,
  PrescriptionInstruction,
} from '../types/clinical';
import {
  createSpeechRecognizer,
  ISpeechRecognition,
  requestMicrophonePermission,
  speakText,
  stopSpeaking,
  VoiceLang,
} from '../services/wisprSpeech';
import { parseKannadaSymptoms, toKannadaDigits } from '../utils/clinicalParser';
import { BodyMap } from './BodyMap';
import { DEMO_PRESETS } from '../data/demoData';

interface PatientModeProps {
  patient: PatientProfile;
  extraction: ClinicalExtraction | null;
  patientConfirmed: boolean;
  doctorCarePlan: PrescriptionInstruction | null;
  selectedRegions: BodyRegionId[];
  showSampleDrawer: boolean;
  onToggleRegion: (region: BodyRegionId) => void;
  onResetRegions: () => void;
  onCaptureComplete: (extraction: ClinicalExtraction) => void;
  onConfirmPatient: (confirmed: boolean) => void;
  onStartNewSymptom: () => void;
}

const WELCOME_KN_SPEECH =
  'ನಮಸ್ಕಾರ, ನಿಮಗೆ ಏನು ತೊಂದರೆಯಾಗುತ್ತಿದೆ ಎಂದು ದೊಡ್ಡ ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ ಹೇಳಿ.';

function isOwnGreetingEcho(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return false;
  const startsWithGreeting =
    normalized.startsWith('ನಮಸ್ಕಾರ') || normalized.startsWith('namaskar');
  if (!startsWithGreeting) return false;
  return /ನಿಮಗೆ ಏನು ತೊಂದರೆಯಾಗುತ್ತಿದೆ|ದೊಡ್ಡ ಮೈಕ್|ನಿಮ್ಮ ಆರೋಗ್ಯದ ಬಗ್ಗೆ|ಒತ್ತಿ ಹೇಳಿ|big microphone|tell us what health/i.test(
    normalized
  );
}

const SAMPLE_VOICE_LABELS: Record<string, string> = {
  'preset-rlq': 'ಬಲ ಕೆಳ ಹೊಟ್ಟೆ ನೋವು',
  'preset-chest': 'ಎದೆ ಉರಿ ಮತ್ತು ಹುಳಿ ತೇಗು',
  'preset-knee': 'ಎಡ ಮೊಣಕಾಲು ಚುಚ್ಚುವ ನೋವು ಮತ್ತು ಊತ',
};

export const PatientMode: React.FC<PatientModeProps> = ({
  patient,
  extraction,
  patientConfirmed,
  doctorCarePlan,
  selectedRegions,
  showSampleDrawer,
  onToggleRegion,
  onResetRegions,
  onCaptureComplete,
  onConfirmPatient,
  onStartNewSymptom,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [listeningLang, setListeningLang] = useState<VoiceLang>('kn-IN');
  const [listeningStatus, setListeningStatus] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveCaption, setLiveCaption] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<1 | 0.75>(1);
  const recognizerRef = useRef<ISpeechRecognition | null>(null);

  const abortRecognizer = () => {
    if (recognizerRef.current) {
      try {
        recognizerRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognizerRef.current = null;
    }
    setIsListening(false);
    setListeningStatus(null);
  };

  const speakWithMicLock = (text: string, rate = 0.92) => {
    // Strict half-duplex: mute/abort mic before speaking
    abortRecognizer();
    speakText({
      text,
      lang: 'kn-IN',
      rate,
      onStart: () => {
        abortRecognizer();
        setIsSpeaking(true);
      },
      onEnd: () => setIsSpeaking(false),
    });
  };

  const speakConfirmationSummary = (ext: ClinicalExtraction) => {
    const knPrompt = `${ext.kannadaSummary} ಸರಿ ಇದ್ದರೆ ಹಸಿರು ಬಟನ್ ಒತ್ತಿ, ಮತ್ತೆ ಹೇಳಲು ಕೆಂಪು ಬಟನ್ ಒತ್ತಿ.`;
    speakWithMicLock(knPrompt, 0.92);
  };

  // On entering Patient App: if doctorCarePlan exists, immediately read it aloud instead of intake greeting
  useEffect(() => {
    if (doctorCarePlan && doctorCarePlan.kannadaTranslation) {
      speakWithMicLock(doctorCarePlan.kannadaTranslation, 0.92);
    } else {
      speakWithMicLock(WELCOME_KN_SPEECH, 0.92);
    }

    return () => {
      abortRecognizer();
      stopSpeaking();
    };
  }, [doctorCarePlan]);

  const handlePlayGreeting = () => {
    speakWithMicLock(WELCOME_KN_SPEECH, 0.92);
  };

  const processCapturedTranscript = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || isOwnGreetingEcho(clean)) {
      return;
    }
    setLiveCaption(clean);
    const parsed = parseKannadaSymptoms(clean, 'wispr-live');
    onCaptureComplete(parsed);
    onConfirmPatient(false);
    speakConfirmationSummary(parsed);
  };

  const startRecognizer = (lang: VoiceLang) => {
    abortRecognizer();
    setListeningLang(lang);
    setListeningStatus(
      'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ... ಈಗ ಮಾತನಾಡಿ (Listening... Speak now)'
    );

    const rec = createSpeechRecognizer({
      lang,
      onInterim: (text) => {
        if (!isOwnGreetingEcho(text)) {
          setLiveCaption(text);
        }
      },
      onFinal: (text) => {
        setIsListening(false);
        setListeningStatus(null);
        recognizerRef.current = null;
        processCapturedTranscript(text);
      },
      onError: (_errorCode, friendlyMsg) => {
        setMicError(friendlyMsg);
        setIsListening(false);
        setListeningStatus(null);
        recognizerRef.current = null;
      },
      onEnd: () => {
        setIsListening(false);
        setListeningStatus(null);
        recognizerRef.current = null;
      },
    });

    if (rec) {
      recognizerRef.current = rec;
      try {
        rec.start();
        setIsListening(true);
      } catch {
        setMicError(
          'ಮೈಕ್ರೊಫೋನ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ (Could not start microphone). ದಯವಿಟ್ಟು ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಒತ್ತಿರಿ.'
        );
        setIsListening(false);
        setListeningStatus(null);
        recognizerRef.current = null;
      }
    }
  };

  const handleToggleListening = async () => {
    setMicError(null);
    // Strict half-duplex: stop any active TTS playback before opening mic
    stopSpeaking();
    setIsSpeaking(false);

    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      setListeningStatus(null);
      if (liveCaption.trim()) {
        processCapturedTranscript(liveCaption);
      }
      return;
    }

    // Explicitly request getUserMedia({ audio: true }) first
    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      setMicError(
        perm.errorMessage ||
          'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ (Microphone permission denied).'
      );
      return;
    }

    setLiveCaption('');
    onResetRegions();
    startRecognizer('kn-IN');
  };

  const handleSampleVoice = (speechText: string, source: InputSource = 'simulated-demo') => {
    setMicError(null);
    abortRecognizer();
    onResetRegions();
    setLiveCaption(speechText);
    const parsed = parseKannadaSymptoms(speechText, source);
    onCaptureComplete(parsed);
    onConfirmPatient(false);
    speakConfirmationSummary(parsed);
  };

  const handlePlayConfirmation = () => {
    if (!extraction) return;
    speakConfirmationSummary(extraction);
  };

  const handlePlayPrescription = (rate: 1 | 0.75) => {
    if (!doctorCarePlan) return;
    setPlaybackRate(rate);
    speakWithMicLock(doctorCarePlan.kannadaTranslation, rate);
  };

  if (doctorCarePlan) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        {/* Purple Doctor's Advice Card at the very top */}
        <div className="bg-[#581C87] text-white border-2 border-[#2E1065] rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-kannada text-base font-extrabold bg-white/15 text-white px-4 py-1.5 rounded-full">
                ವೈದ್ಯರ ಸಲಹೆ
              </span>
              {isSpeaking && (
                <span className="font-kannada inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E11D48] text-white font-bold text-sm">
                  🔊 ಧ್ವನಿ ಸ್ಥಿತಿ: ಮಾತನಾಡುತ್ತಿದೆ
                </span>
              )}
            </div>
            <span className="font-kannada text-base font-semibold text-white/90">
              ವೇಗ: {toKannadaDigits(playbackRate)}x
            </span>
          </div>

          <p className="font-kannada text-2xl sm:text-3xl font-bold leading-relaxed">
            {doctorCarePlan.kannadaTranslation}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => handlePlayPrescription(1)}
              className="font-kannada inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-white text-[#2E1065] hover:bg-[#FDFBF7] font-extrabold text-xl min-h-[64px] shadow-sm"
            >
              <Volume2 className="w-7 h-7 text-[#E11D48]" />
              <span>🔊 ಮತ್ತೆ ಕೇಳಿ</span>
            </button>
            <button
              type="button"
              onClick={() => handlePlayPrescription(0.75)}
              className="font-kannada inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl bg-[#2E1065] hover:bg-[#1E0B38] text-white border-2 border-white/40 font-extrabold text-xl min-h-[64px]"
            >
              <Gauge className="w-6 h-6" />
              <span>ನಿಧಾನವಾಗಿ ಕೇಳಿ</span>
            </button>
          </div>
        </div>

        {/* Read-Only Body Pain Map */}
        {extraction && (
          <BodyMap
            selectedRegions={selectedRegions}
            editable={false}
            isUncertain={extraction.isAmbiguous}
            hasFever={extraction.symptoms.some((s) => /fever/i.test(s))}
            language="kn"
          />
        )}

        {/* Reset Button at Bottom */}
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            setLiveCaption('');
            onStartNewSymptom();
          }}
          className="font-kannada w-full flex items-center justify-center gap-3 py-5 px-6 rounded-3xl bg-white hover:bg-[#FFF1F2] text-[#2E1065] border-2 border-[#2E1065] font-extrabold text-xl sm:text-2xl shadow-sm min-h-[72px]"
        >
          <Plus className="w-7 h-7 text-[#E11D48]" />
          <span>+ ಹೊಸ ತೊಂದರೆ ಹೇಳಿ</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Main Voice-First Hero Card (100% Kannada) */}
      <section className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        {/* Top Row: Patient Name + Voice Status Badge + Play Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-kannada text-xl sm:text-2xl font-extrabold text-[#2E1065]">
              ರೋಗಿ: {patient.kannadaName}{' '}
              <span className="font-semibold text-[#581C87]">
                ({toKannadaDigits(patient.age)} ವರ್ಷ)
              </span>
            </p>

            {/* Visible Voice Status Badge with Wave Animation whenever speaking */}
            {isSpeaking && (
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#FFF1F2] border-2 border-[#E11D48] text-[#E11D48] font-bold text-sm">
                <span>🔊 ಧ್ವನಿ ಸ್ಥಿತಿ (Voice Status):</span>
                <span className="flex items-center gap-1 h-4" aria-hidden="true">
                  <span className="w-1 h-3 bg-[#E11D48] rounded-full animate-soundwave-1 origin-bottom" />
                  <span className="w-1 h-4 bg-[#E11D48] rounded-full animate-soundwave-2 origin-bottom" />
                  <span className="w-1 h-2.5 bg-[#E11D48] rounded-full animate-soundwave-3 origin-bottom" />
                  <span className="w-1 h-4 bg-[#E11D48] rounded-full animate-soundwave-4 origin-bottom" />
                </span>
                <span className="font-kannada">ಮಾತನಾಡುತ್ತಿದೆ (ಕನ್ನಡ ಧ್ವನಿ)</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handlePlayGreeting}
            className="font-kannada inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#581C87] font-bold text-lg border-2 border-[#2E1065] transition-colors min-h-[54px]"
          >
            <Volume2
              className={`w-6 h-6 ${isSpeaking ? 'animate-pulse text-[#E11D48]' : ''}`}
            />
            <span>{isSpeaking ? 'ಮಾತನಾಡುತ್ತಿದೆ...' : 'ಕೇಳಿ'}</span>
          </button>
        </div>

        {/* Greeting Prompt */}
        <div className="text-center space-y-2 pt-1">
          <h2 className="font-kannada text-3xl sm:text-4xl font-extrabold text-[#2E1065] leading-snug">
            ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಹೇಳಿ.
          </h2>
          <p className="font-kannada text-lg sm:text-xl text-[#2E1065]/80">
            ದೊಡ್ಡ ಮೈಕ್ ಬಟನ್ ಒತ್ತಿ ನಿಮ್ಮ ತೊಂದರೆಯನ್ನು ಹೇಳಿ.
          </p>
        </div>

        {/* Massive Central Tap-to-Speak Microphone Button */}
        <div className="flex flex-col items-center justify-center py-2 space-y-5">
          <button
            type="button"
            onClick={handleToggleListening}
            aria-label={isListening ? 'ನಿಲ್ಲಿಸಿ' : 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ'}
            className={`relative w-full sm:w-auto sm:min-w-[360px] flex flex-col items-center justify-center gap-3 px-8 py-8 rounded-3xl font-extrabold text-2xl sm:text-3xl shadow-lg border-2 border-[#2E1065] transition-all cursor-pointer ${
              isListening
                ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white ring-8 ring-[#E11D48]/25'
                : 'bg-[#581C87] hover:bg-[#4C1D95] text-white'
            }`}
          >
            {isListening && (
              <span className="absolute inset-0 rounded-3xl border-4 border-[#E11D48] animate-pulse-ring pointer-events-none" />
            )}

            <div className="w-20 h-20 rounded-full bg-white/15 flex items-center justify-center">
              {isListening ? (
                <MicOff className="w-11 h-11 text-white" />
              ) : (
                <Mic className="w-11 h-11 text-white" />
              )}
            </div>

            <span className="font-kannada text-center leading-tight">
              {isListening ? 'ಕೇಳುತ್ತಿದೆ... ಮಾತನಾಡಿ' : 'ಮಾತನಾಡಲು ಒತ್ತಿರಿ'}
            </span>

            {/* Live Animated Soundwaves while listening */}
            {isListening && (
              <div
                className="flex items-center justify-center gap-1.5 h-8 pt-1"
                aria-hidden="true"
              >
                <span className="w-2 h-7 bg-white rounded-full animate-soundwave-1 origin-bottom" />
                <span className="w-2 h-8 bg-white rounded-full animate-soundwave-2 origin-bottom" />
                <span className="w-2 h-6 bg-white rounded-full animate-soundwave-3 origin-bottom" />
                <span className="w-2 h-8 bg-white rounded-full animate-soundwave-4 origin-bottom" />
                <span className="w-2 h-7 bg-white rounded-full animate-soundwave-5 origin-bottom" />
                <span className="w-2 h-8 bg-white rounded-full animate-soundwave-2 origin-bottom" />
                <span className="w-2 h-6 bg-white rounded-full animate-soundwave-4 origin-bottom" />
              </div>
            )}
          </button>

          {/* Clear On-Screen Listening Status */}
          {listeningStatus && (
            <div className="w-full text-center px-4 py-2.5 rounded-2xl bg-[#FFF1F2] border-2 border-[#E11D48] text-[#881337] font-bold text-base sm:text-lg">
              {listeningStatus} ({listeningLang})
            </div>
          )}

          {/* Large Live Captions Box */}
          {(isListening || liveCaption) && (
            <div
              className={`w-full rounded-2xl p-5 border-2 transition-colors ${
                isListening
                  ? 'bg-[#FFF1F2] border-[#E11D48]'
                  : 'bg-[#FDFBF7] border-[#2E1065]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className={`font-kannada text-sm font-extrabold uppercase tracking-wider ${
                    isListening ? 'text-[#E11D48]' : 'text-[#581C87]'
                  }`}
                >
                  {isListening ? '● ನೇರ ಶೀರ್ಷಿಕೆ' : 'ದಾಖಲಿಸಿದ ಧ್ವನಿ'}
                </span>
              </div>
              <p className="font-kannada text-2xl sm:text-3xl font-bold text-[#2E1065] leading-relaxed">
                {liveCaption || 'ಈಗ ಮಾತನಾಡಿ...'}
              </p>
            </div>
          )}

          {/* 1-Click Sample Voice Buttons */}
          <div
            className={`w-full pt-2 rounded-2xl transition-all ${
              showSampleDrawer ? 'p-4 bg-[#FFF1F2] border-2 border-[#E11D48]' : ''
            }`}
          >
            <p className="font-kannada text-center text-base sm:text-lg font-bold text-[#2E1065] mb-3">
              ಮೈಕ್ರೊಫೋನ್ ಇಲ್ಲವೇ? ಒಂದೇ ಸ್ಪರ್ಶದಲ್ಲಿ ಮಾದರಿ ಧ್ವನಿಯನ್ನು ಪ್ರಯತ್ನಿಸಿ:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSampleVoice(preset.kannadaSpeech, 'simulated-demo')}
                  className="font-kannada inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] border-2 border-[#2E1065] font-bold text-base sm:text-lg transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#E11D48] shrink-0" />
                  <span>{SAMPLE_VOICE_LABELS[preset.id] || preset.titleKn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {micError && (
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FFF1F2] border-2 border-[#E11D48] text-[#881337] text-lg">
            <AlertCircle className="w-6 h-6 text-[#E11D48] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-kannada font-semibold">{micError}</p>
            </div>
          </div>
        )}
      </section>

      {/* Captured Session: 4 Kannada Symptom Cards + Interactive Kannada Body Map */}
      {extraction && (
        <div className="space-y-6">
          {/* Clarifying Question Banner if ambiguous */}
          {extraction.isAmbiguous && extraction.clarifyingQuestionKn && (
            <div className="bg-[#FFF1F2] border-2 border-[#E11D48] rounded-3xl p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <HelpCircle className="w-8 h-8 text-[#E11D48] shrink-0 mt-1" />
                <div className="flex-1 space-y-2">
                  <div className="font-kannada text-sm font-extrabold uppercase tracking-wider text-[#E11D48]">
                    ದಯವಿಟ್ಟು ಇನ್ನಷ್ಟು ವಿವರಿಸಿ
                  </div>
                  <p className="font-kannada text-2xl font-extrabold text-[#2E1065]">
                    {extraction.clarifyingQuestionKn}
                  </p>
                  <button
                    type="button"
                    onClick={() => speakWithMicLock(extraction.clarifyingQuestionKn || '', 0.92)}
                    className="font-kannada mt-2 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold text-lg"
                  >
                    <Volume2 className="w-5 h-5" />
                    <span>ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Interactive 2D SVG Body Map (Kannada, Glowing Coral Highlight) */}
          <BodyMap
            selectedRegions={selectedRegions}
            onToggleRegion={onToggleRegion}
            editable={true}
            isUncertain={extraction.isAmbiguous}
            hasFever={extraction.symptoms.some((s) => /fever/i.test(s))}
            language="kn"
          />

          {/* Patient Confirmation Card (Color-Coded Emerald Green vs Warm Coral) */}
          <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-kannada text-2xl sm:text-3xl font-extrabold text-[#2E1065]">
                ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ದೃಢೀಕರಿಸಿ
              </h3>
              <button
                type="button"
                onClick={handlePlayConfirmation}
                className="font-kannada inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#581C87] hover:bg-[#4C1D95] text-white border-2 border-[#2E1065] text-lg font-extrabold shadow-sm"
              >
                <Volume2 className="w-6 h-6" />
                <span>ಕೇಳಿ</span>
              </button>
            </div>

            <p className="font-kannada text-2xl font-bold text-[#2E1065] leading-relaxed">
              {extraction.kannadaSummary}
            </p>

            {patientConfirmed ? (
              <div className="p-5 rounded-2xl bg-[#F0FDF4] border-2 border-[#15803D] flex items-center gap-3 text-[#14532D] font-bold">
                <CheckCircle2 className="w-8 h-8 text-[#15803D] shrink-0" />
                <span className="font-kannada text-xl">
                  ಧನ್ಯವಾದಗಳು! ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ವೈದ್ಯರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onConfirmPatient(true)}
                  className="font-kannada flex items-center justify-center gap-3 py-6 px-6 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-extrabold text-2xl shadow-md border-2 border-[#14532D] min-h-[76px]"
                >
                  <CheckCircle2 className="w-9 h-9 shrink-0" />
                  <span>ಹೌದು, ಸರಿ ಇದೆ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onConfirmPatient(false);
                    setLiveCaption('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="font-kannada flex items-center justify-center gap-3 py-6 px-6 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white border-2 border-[#881337] font-extrabold text-2xl shadow-md min-h-[76px]"
                >
                  <RotateCcw className="w-8 h-8 shrink-0" />
                  <span>ಮತ್ತೆ ಹೇಳಿ</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      </div>
  );
};
