import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Languages,
  Mic,
  MicOff,
  Sparkles,
  Stethoscope,
  Volume2,
  AlertCircle,
} from 'lucide-react';
import {
  BodyRegionId,
  ClinicalExtraction,
  InputSource,
  PatientProfile,
  PrescriptionInstruction,
  SoapNote,
} from '../types/clinical';
import { BodyMap } from './BodyMap';
import { LongitudinalPanel } from './LongitudinalPanel';
import { SoapNoteEditor } from './SoapNoteEditor';
import { createWisprRecognizer, ISpeechRecognition, speakText, stopSpeaking } from '../services/wisprSpeech';
import {
  hasMedicationKeyword,
  parseDoctorInstructions,
  translateEnglishToKannada,
} from '../utils/clinicalParser';

interface DoctorModeProps {
  patient: PatientProfile;
  extraction: ClinicalExtraction | null;
  selectedRegions: BodyRegionId[];
  onToggleRegion: (region: BodyRegionId) => void;
  soap: SoapNote;
  onSoapChange: (soap: SoapNote) => void;
  onApproveSoap: () => void;
  prescription: PrescriptionInstruction | null;
  onPrescriptionChange: (rx: PrescriptionInstruction | null) => void;
  onFetchAbha: () => void;
  onScanPaper: () => void;
  onVerifyOcrVisit: (visitId: string) => void;
  onResetDemo: () => void;
  hasAbhaImported: boolean;
  hasOcrScanned: boolean;
  onSwitchToPatient: () => void;
}

export const DoctorMode: React.FC<DoctorModeProps> = ({
  patient,
  extraction,
  selectedRegions,
  onToggleRegion,
  soap,
  onSoapChange,
  onApproveSoap,
  prescription,
  onPrescriptionChange,
  onFetchAbha,
  onScanPaper,
  onVerifyOcrVisit,
  onResetDemo,
  hasAbhaImported,
  hasOcrScanned,
  onSwitchToPatient,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [doctorDraft, setDoctorDraft] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<1 | 0.75>(1);
  const recognizerRef = useRef<ISpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const processAndTranslateDoctorSpeech = async (text: string, source: InputSource) => {
    const clean = text.trim();
    if (!clean) return;
    setMicError(null);
    setDoctorDraft(clean);
    const parsed = parseDoctorInstructions(clean, source);
    onPrescriptionChange(parsed);

    const dynamicKn = await translateEnglishToKannada(clean);
    const finalRx = dynamicKn
      ? { ...parsed, kannadaTranslation: dynamicKn }
      : parsed;

    if (dynamicKn) {
      onPrescriptionChange(finalRx);
    }

    if (finalRx.confirmedByDoctor && finalRx.kannadaTranslation) {
      speakText({
        text: finalRx.kannadaTranslation,
        lang: 'kn-IN',
        rate: playbackRate,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
  };

  const handleSpeakInstructions = () => {
    setMicError(null);
    stopSpeaking();

    if (isListening) {
      recognizerRef.current?.stop();
      setIsListening(false);
      if (doctorDraft.trim()) {
        void processAndTranslateDoctorSpeech(doctorDraft.trim(), 'wispr-live');
      }
      return;
    }

    setDoctorDraft('');
    onPrescriptionChange(null);
    const rec = createWisprRecognizer({
      lang: 'en-IN',
      onInterim: (text) => setDoctorDraft(text),
      onFinal: (text) => {
        setDoctorDraft(text);
        void processAndTranslateDoctorSpeech(text, 'wispr-live');
      },
      onError: (_code, msg) => {
        setMicError(msg);
        setIsListening(false);
      },
      onEnd: () => setIsListening(false),
    });

    if (rec) {
      recognizerRef.current = rec;
      try {
        rec.start();
        setIsListening(true);
      } catch {
        setMicError('Microphone could not start. Use a sample button below.');
        setIsListening(false);
      }
    }
  };

  const handleProcessDoctorText = (text: string, source: InputSource) => {
    void processAndTranslateDoctorSpeech(text, source);
  };

  const handleConfirmMedicationDetails = async () => {
    if (!prescription) return;
    const fullTranslation =
      (await translateEnglishToKannada(prescription.rawEnglish)) ||
      prescription.kannadaTranslation;

    const confirmedRx: PrescriptionInstruction = {
      ...prescription,
      unclearFields: [],
      confirmedByDoctor: true,
      kannadaTranslation: fullTranslation,
    };
    onPrescriptionChange(confirmedRx);
    if (confirmedRx.kannadaTranslation) {
      speakText({
        text: confirmedRx.kannadaTranslation,
        lang: 'kn-IN',
        rate: playbackRate,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
  };

  const handlePlayKannadaRx = (rate: 1 | 0.75) => {
    if (!prescription) return;
    setPlaybackRate(rate);
    speakText({
      text: prescription.kannadaTranslation,
      lang: 'kn-IN',
      rate,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Top Patient Context Strip */}
      <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#581C87] border-2 border-[#2E1065] flex items-center justify-center">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-[#2E1065]">
                {patient.name}, {patient.age}y —{' '}
                {extraction ? 'Submitted via Kannada Voice' : 'Awaiting Kannada Voice Intake'}
              </h2>
              <span className="text-sm font-bold px-3 py-0.5 rounded-full bg-[#FDFBF7] text-[#581C87] border border-[#2E1065]">
                {patient.gender}
              </span>
            </div>
            <p className="text-sm text-[#2E1065]/75">
              {patient.villageOrCity} • ABHA: {patient.abhaId}
            </p>
          </div>
        </div>

        {extraction && (
          <span
            className={`text-sm font-bold px-4 py-1.5 rounded-full border-2 ${
              extraction.source === 'simulated-demo'
                ? 'bg-[#FFF1F2] text-[#E11D48] border-[#E11D48]'
                : 'bg-[#F3E8FF] text-[#581C87] border-[#581C87]'
            }`}
          >
            {extraction.source === 'simulated-demo'
              ? 'Sample Voice Consultation'
              : 'Live Voice Capture'}
          </span>
        )}
      </div>

      {/* Main 2-Column Clinical Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Structured Extraction + Body Map */}
        <div className="lg:col-span-5 space-y-5">
          {/* Structured Symptom Extraction */}
          <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-[#2E1065]">
                Structured Symptom Extraction
              </h3>
              {extraction && (
                <span className="text-xs font-bold text-[#581C87] bg-[#F3E8FF] px-3 py-1 rounded-full border border-[#581C87]">
                  Voice NLP
                </span>
              )}
            </div>

            {!extraction ? (
              <div className="p-5 rounded-2xl bg-[#FDFBF7] border-2 border-dashed border-[#2E1065]/40 text-base text-[#2E1065]/80">
                No patient voice intake captured yet. Switch to <strong>Patient Mode</strong> or select{' '}
                <strong>Demo Presets</strong> above to begin.
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-[#FDFBF7] border-2 border-[#2E1065]/30">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#581C87]">
                    Exact Patient Transcript
                  </div>
                  <p className="font-kannada text-base font-bold text-[#2E1065] mt-1">
                    &ldquo;{extraction.kannadaTranscript}&rdquo;
                  </p>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#581C87] mt-3">
                    Clinical English
                  </div>
                  <p className="text-base text-[#2E1065] mt-1">{extraction.englishTranslation}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="p-3 rounded-2xl bg-[#FDFBF7] border border-[#2E1065]/30">
                    <span className="text-[#581C87] font-bold block text-xs">Duration</span>
                    <strong className="text-[#2E1065]">
                      {extraction.durationText || 'Not specified'}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FDFBF7] border border-[#2E1065]/30">
                    <span className="text-[#581C87] font-bold block text-xs">Location / Side</span>
                    <strong className="text-[#2E1065]">
                      {extraction.locationText || 'Uncertain'}
                      {extraction.laterality !== 'Unspecified' ? ` (${extraction.laterality})` : ''}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FDFBF7] border border-[#2E1065]/30">
                    <span className="text-[#581C87] font-bold block text-xs">Symptoms</span>
                    <strong className="text-[#2E1065]">{extraction.symptoms.join(', ')}</strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FDFBF7] border border-[#2E1065]/30">
                    <span className="text-[#581C87] font-bold block text-xs">Pain Quality</span>
                    <strong className="text-[#2E1065]">
                      {extraction.painQuality || 'Not stated'}
                    </strong>
                  </div>
                </div>

                {extraction.colloquialMappings.length > 0 && (
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#581C87] mb-2">
                      Colloquial → Clinical Equivalence
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {extraction.colloquialMappings.map((m, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 text-sm px-3 py-1 rounded-xl bg-[#F3E8FF] border border-[#581C87] text-[#2E1065]"
                        >
                          <span className="font-kannada font-bold">{m.kannadaPhrase}</span>
                          <span>→</span>
                          <span className="font-bold">{m.clinicalTerm}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Body Map (Doctor Editable) */}
          <BodyMap
            selectedRegions={selectedRegions}
            onToggleRegion={onToggleRegion}
            editable={true}
            isUncertain={Boolean(extraction?.isAmbiguous || selectedRegions.length === 0)}
          />
        </div>

        {/* Right Column: Longitudinal Records + SOAP Note + Doctor-to-Patient Voice */}
        <div className="lg:col-span-7 space-y-5">
          <LongitudinalPanel
            patient={patient}
            currentExtraction={extraction}
            onFetchAbha={onFetchAbha}
            onScanPaper={onScanPaper}
            onVerifyOcrVisit={onVerifyOcrVisit}
            onResetDemo={onResetDemo}
            hasAbhaImported={hasAbhaImported}
            hasOcrScanned={hasOcrScanned}
          />

          <SoapNoteEditor
            soap={soap}
            onChange={onSoapChange}
            onApproveAndSave={onApproveSoap}
            canSave={Boolean(extraction)}
          />

          {/* Doctor-to-Patient Voice Flow */}
          <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Languages className="w-6 h-6 text-[#581C87]" />
                <div>
                  <h3 className="text-xl font-extrabold text-[#2E1065]">
                    Doctor-to-Patient Kannada Voice Output
                  </h3>
                  <p className="text-sm text-[#2E1065]/75">
                    Speak instructions in English — translated into simple Kannada audio for the patient
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSpeakInstructions}
                className={`inline-flex items-center gap-2.5 px-5 py-3.5 rounded-2xl font-extrabold text-base shadow-sm border-2 border-[#2E1065] transition-colors ${
                  isListening
                    ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                    : 'bg-[#581C87] hover:bg-[#4C1D95] text-white'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                <span>
                  {isListening ? 'Stop Listening' : 'Speak Diagnosis & Instructions'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleProcessDoctorText(
                    'Take this medicine after food, twice a day, for three days.',
                    'simulated-demo'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] border-2 border-[#2E1065] font-bold text-sm sm:text-base"
              >
                <Sparkles className="w-5 h-5 text-[#E11D48]" />
                <span>Sample: Medicine (3 days)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleProcessDoctorText(
                    'Do not lift anything heavy and take rest.',
                    'simulated-demo'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] border-2 border-[#2E1065] font-bold text-sm sm:text-base"
              >
                <Sparkles className="w-5 h-5 text-[#581C87]" />
                <span>Sample: No Heavy Lifting &amp; Rest</span>
              </button>
            </div>

            {(isListening || doctorDraft) && (
              <div className="p-4 rounded-2xl bg-[#FDFBF7] border-2 border-[#2E1065]/30">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#581C87] block mb-1">
                  {isListening ? '● Listening (en-IN)...' : 'Captured Doctor Instructions'}
                </span>
                <p className="text-base font-semibold text-[#2E1065]">
                  {doctorDraft || 'Speak now...'}
                </p>
              </div>
            )}

            {micError && (
              <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-[#FFF1F2] border-2 border-[#E11D48] text-sm font-semibold text-[#881337]">
                <AlertCircle className="w-5 h-5 text-[#E11D48] shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            {prescription && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                {hasMedicationKeyword(prescription.rawEnglish) && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Medication</span>
                    <input
                      type="text"
                      value={prescription.medicationName}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          medicationName: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Dosage</span>
                    <input
                      type="text"
                      value={prescription.dosage}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          dosage: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Frequency</span>
                    <input
                      type="text"
                      value={prescription.frequency}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          frequency: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Meal Timing</span>
                    <input
                      type="text"
                      value={prescription.mealTiming}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          mealTiming: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Duration</span>
                    <input
                      type="text"
                      value={prescription.duration}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          duration: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Follow-up</span>
                    <input
                      type="text"
                      value={prescription.followUp}
                      placeholder="-"
                      onChange={(e) =>
                        onPrescriptionChange({
                          ...prescription,
                          followUp: e.target.value,
                          confirmedByDoctor: false,
                        })
                      }
                      className="w-full font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-[#581C87]"
                    />
                  </div>
                </div>
                )}

                {!prescription.confirmedByDoctor ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-xs text-amber-950">
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Confirm medication details before translating:</strong>{' '}
                        {prescription.unclearFields.length > 0
                          ? `Missing/unclear: ${prescription.unclearFields.join(', ')}.`
                          : 'Review edited fields and confirm.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmMedicationDetails}
                      className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold"
                    >
                      Confirm &amp; Translate to Kannada
                    </button>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-[#581C87] text-white border-2 border-[#2E1065] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                        <CheckCircle2 className="w-5 h-5 text-[#FB7185]" />
                        Simple Kannada Patient Audio ({playbackRate}x)
                      </span>
                      <button
                        type="button"
                        onClick={onSwitchToPatient}
                        className="text-sm font-bold underline text-white/90 hover:text-white"
                      >
                        View in Patient Mode
                      </button>
                    </div>
                    <p className="font-kannada text-xl font-bold leading-relaxed">
                      {prescription.kannadaTranslation}
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => handlePlayKannadaRx(1)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#2E1065] hover:bg-[#FDFBF7] font-extrabold text-sm"
                      >
                        <Volume2 className={`w-4 h-4 text-[#E11D48] ${isSpeaking ? 'animate-pulse' : ''}`} />
                        Replay
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePlayKannadaRx(0.75)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E1065] hover:bg-[#1E0B38] text-white border border-white/30 font-extrabold text-sm"
                      >
                        <Gauge className="w-4 h-4" />
                        Slower Playback (0.75x)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
