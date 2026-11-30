import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Mic,
  PlayCircle,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  AppMode,
  BodyRegionId,
  ClinicalExtraction,
  DemoPreset,
  PatientProfile,
  PrescriptionInstruction,
  SoapNote,
  VisitRecord,
} from './types/clinical';
import {
  DEMO_PRESETS,
  INITIAL_PATIENTS,
  MOCK_ABHA_RECORDS,
  MOCK_OCR_RECORDS,
} from './data/demoData';
import { parseDoctorInstructions, parseKannadaSymptoms, toKannadaDigits } from './utils/clinicalParser';
import { PatientMode } from './components/PatientMode';
import { DoctorMode } from './components/DoctorMode';
import { REGION_LABELS } from './components/BodyMap';

const STORAGE_KEY = 'sahavani_patients_v1';

const EMPTY_SOAP: SoapNote = {
  subjective: '',
  objective: '',
  assessment: '',
  plan: '',
  approved: false,
};

function loadPatients(): PatientProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to initial mock data
  }
  return INITIAL_PATIENTS;
}

export function App() {
  const [mode, setMode] = useState<AppMode>('role-select');
  const [patients, setPatients] = useState<PatientProfile[]>(loadPatients);
  const [activePatientId, setActivePatientId] = useState<string>(INITIAL_PATIENTS[0].id);

  const [extraction, setExtraction] = useState<ClinicalExtraction | null>(null);
  const [selectedRegions, setSelectedRegions] = useState<BodyRegionId[]>([]);
  const [patientConfirmed, setPatientConfirmed] = useState(false);
  const [soap, setSoap] = useState<SoapNote>(EMPTY_SOAP);
  const [prescription, setPrescription] = useState<PrescriptionInstruction | null>(null);
  const [doctorCarePlan, setDoctorCarePlan] = useState<PrescriptionInstruction | null>(null);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [showSampleDrawer, setShowSampleDrawer] = useState(false);

  const activePatient =
    patients.find((p) => p.id === activePatientId) || patients[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
    } catch {
      // Ignore storage quota errors
    }
  }, [patients]);

  const handlePatientSelect = (id: string) => {
    setActivePatientId(id);
    setExtraction(null);
    setSelectedRegions([]);
    setPatientConfirmed(false);
    setSoap(EMPTY_SOAP);
    setPrescription(null);
    setDoctorCarePlan(null);
  };

  const handlePrescriptionUpdate = (rx: PrescriptionInstruction | null) => {
    setPrescription(rx);
    if (rx && rx.confirmedByDoctor) {
      setDoctorCarePlan(rx);
    } else if (!rx) {
      setDoctorCarePlan(null);
    }
  };

  const handleStartNewSymptom = () => {
    setExtraction(null);
    setSelectedRegions([]);
    setPatientConfirmed(false);
    setSoap(EMPTY_SOAP);
    setPrescription(null);
    setDoctorCarePlan(null);
  };

  const formatObjectiveRegions = (regions: BodyRegionId[]) =>
    regions.length > 0
      ? `Localized Anatomical Zones: ${regions.map((r) => REGION_LABELS[r]).join(', ')}`
      : '';

  const handleCaptureComplete = (ext: ClinicalExtraction) => {
    setExtraction(ext);
    setSelectedRegions(ext.detectedRegions);
    setSoap({
      subjective: `${ext.englishTranslation}\n\n[Exact Kannada]: "${ext.kannadaTranscript}"\nDuration: ${
        ext.durationText || 'Not specified'
      } | Location: ${ext.locationText || 'Uncertain'}`,
      objective: formatObjectiveRegions(ext.detectedRegions),
      assessment: '',
      plan: '',
      approved: false,
    });
  };

  const handleToggleRegion = (region: BodyRegionId) => {
    setSelectedRegions((prev) => {
      const next = prev.includes(region)
        ? prev.filter((r) => r !== region)
        : [...prev, region];
      setSoap((curr) => {
        if (!curr.objective || curr.objective.startsWith('Localized Anatomical Zones:')) {
          return { ...curr, objective: formatObjectiveRegions(next), approved: false };
        }
        return curr;
      });
      return next;
    });
  };

  const handleApproveSoap = () => {
    if (!extraction) return;
    const approvedSoap: SoapNote = {
      ...soap,
      approved: true,
      approvedAt: new Date().toISOString(),
    };
    setSoap(approvedSoap);

    const newVisit: VisitRecord = {
      id: `visit-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      origin: 'sahavani',
      facilityName: 'SahaVani Outpatient Consultation',
      chiefComplaint: extraction.englishTranslation,
      symptoms: extraction.symptoms,
      locationText: extraction.locationText || 'Unspecified',
      durationDays: extraction.durationDays,
      durationText: extraction.durationText || 'Unspecified',
      regions: selectedRegions,
      diagnosis: approvedSoap.assessment || undefined,
      medications: prescription
        ? [`${prescription.medicationName} ${prescription.dosage}`.trim()]
        : undefined,
      soapNote: approvedSoap,
      verifiedByDoctor: true,
    };

    setPatients((prev) =>
      prev.map((p) =>
        p.id === activePatient.id ? { ...p, visits: [newVisit, ...p.visits] } : p
      )
    );
  };

  const handleFetchAbha = () => {
    const abhaRecord = MOCK_ABHA_RECORDS[activePatient.id];
    if (!abhaRecord) return;
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== activePatient.id) return p;
        if (p.visits.some((v) => v.id === abhaRecord.id)) return p;
        return { ...p, visits: [abhaRecord, ...p.visits] };
      })
    );
  };

  const handleScanPaper = () => {
    const ocrRecord = MOCK_OCR_RECORDS[activePatient.id];
    if (!ocrRecord) return;
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== activePatient.id) return p;
        if (p.visits.some((v) => v.id === ocrRecord.id)) return p;
        return { ...p, visits: [ocrRecord, ...p.visits] };
      })
    );
  };

  const handleVerifyOcrVisit = (visitId: string) => {
    setPatients((prev) =>
      prev.map((p) => {
        if (p.id !== activePatient.id) return p;
        return {
          ...p,
          visits: p.visits.map((v) =>
            v.id === visitId
              ? { ...v, verifiedByDoctor: true, requiresVerification: false }
              : v
          ),
        };
      })
    );
  };

  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setPatients(INITIAL_PATIENTS);
    handlePatientSelect(INITIAL_PATIENTS[0].id);
  };

  const handleRunDemoPreset = (preset: DemoPreset) => {
    setActivePatientId(preset.patientId);
    const ext = parseKannadaSymptoms(preset.kannadaSpeech, 'simulated-demo');
    handleCaptureComplete(ext);
    setPatientConfirmed(true);
    const rx = parseDoctorInstructions(preset.doctorEnglishSpeech, 'simulated-demo');
    handlePrescriptionUpdate(rx);
    setShowDemoModal(false);
    setMode('doctor');
  };

  const hasAbhaImported = activePatient.visits.some(
    (v) => v.origin === 'emr-abha'
  );
  const hasOcrScanned = activePatient.visits.some(
    (v) => v.origin === 'handwritten-ocr'
  );

  if (mode === 'role-select') {
    return (
      <div className="min-h-screen bg-[#FDFBF7] text-[#2E1065] flex flex-col items-center justify-center p-6">
        <div className="max-w-4xl w-full space-y-8">
          {/* Brand Header */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-[#581C87] text-white border-2 border-[#2E1065] shadow-md">
              <Activity className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <h1 className="font-kannada text-4xl sm:text-5xl font-extrabold tracking-tight text-[#2E1065]">
                SahaVani <span className="text-[#581C87]">(ಸಹವಾಣಿ)</span>
              </h1>
              <p className="font-kannada text-lg sm:text-xl font-semibold text-[#2E1065]/80">
                ಕನ್ನಡ • ಇಂಗ್ಲಿಷ್ ಧ್ವನಿ ಆಧಾರಿತ ವೈದ್ಯಕೀಯ ಸೇತುವೆ
              </p>
            </div>
          </div>

          {/* Two Large Equal Role Cards (Instant 1-Tap Access — No PIN) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Patient App */}
            <button
              type="button"
              onClick={() => setMode('patient')}
              className="group text-left bg-white hover:bg-[#FFF1F2]/60 border-2 border-[#2E1065] rounded-3xl p-8 shadow-sm transition-all flex flex-col justify-between gap-6 min-h-[280px]"
            >
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#581C87] text-white border-2 border-[#2E1065] flex items-center justify-center">
                  <Mic className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-[#E11D48]">
                    Patient App
                  </span>
                  <h2 className="font-kannada text-2xl sm:text-3xl font-extrabold text-[#2E1065] leading-snug">
                    ನಾನು ರೋಗಿ — ರೋಗಿಯ ಧ್ವನಿ ಸೇವೆ
                  </h2>
                  <p className="font-kannada text-lg text-[#2E1065]/80">
                    ನಿಮ್ಮ ಆರೋಗ್ಯದ ತೊಂದರೆಯನ್ನು ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ ತಿಳಿಸಿ.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 font-kannada text-xl font-extrabold text-[#581C87] group-hover:translate-x-1 transition-transform">
                <span>ಒಳಗೆ ಬನ್ನಿ</span>
                <ArrowRight className="w-6 h-6" />
              </div>
            </button>

            {/* Card 2: Doctor Portal */}
            <button
              type="button"
              onClick={() => setMode('doctor')}
              className="group text-left bg-white hover:bg-[#F3E8FF]/60 border-2 border-[#2E1065] rounded-3xl p-8 shadow-sm transition-all flex flex-col justify-between gap-6 min-h-[280px]"
            >
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#E11D48] text-white border-2 border-[#2E1065] flex items-center justify-center">
                  <Stethoscope className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#F3E8FF] text-[#581C87] border border-[#581C87]">
                    Doctor Portal
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2E1065] leading-snug">
                    Clinician Portal — Doctor Dashboard
                  </h2>
                  <p className="text-lg text-[#2E1065]/80">
                    Review Kannada voice intakes, body pain maps, SOAP notes, and prescribe audio instructions.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 text-xl font-extrabold text-[#E11D48] group-hover:translate-x-1 transition-transform">
                <span>Open Doctor Dashboard</span>
                <ArrowRight className="w-6 h-6" />
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#2E1065] flex flex-col">
      {/* Top Navigation Header — Strictly separated by Role */}
      <header className="md:sticky top-0 z-30 bg-white border-b-2 border-[#2E1065] shadow-sm">
        {mode === 'patient' ? (
          <div className="max-w-4xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            {/* Patient App Brand (100% Kannada) */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#581C87] text-white flex items-center justify-center border-2 border-[#2E1065] shadow-sm">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-kannada text-xl sm:text-2xl font-extrabold tracking-tight text-[#2E1065]">
                  ಸಹವಾಣಿ (SahaVani)
                </h1>
                <p className="font-kannada text-xs sm:text-sm font-semibold text-[#581C87]">
                  ಕನ್ನಡ • ಇಂಗ್ಲಿಷ್ ವೈದ್ಯಕೀಯ ಸೇತುವೆ
                </p>
              </div>
            </div>

            {/* Patient Controls (NO Doctor Toggle) */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="ರೋಗಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ"
                value={activePatient.id}
                onChange={(e) => handlePatientSelect(e.target.value)}
                className="font-kannada text-sm sm:text-base font-bold px-3.5 py-2.5 rounded-2xl border-2 border-[#2E1065] bg-[#FDFBF7] text-[#2E1065] focus:border-[#581C87] outline-none"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.kannadaName} ({toKannadaDigits(p.age)} ವರ್ಷ)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowSampleDrawer((v) => !v)}
                className={`font-kannada inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 font-bold text-sm sm:text-base transition-colors ${
                  showSampleDrawer
                    ? 'bg-[#E11D48] text-white border-[#2E1065]'
                    : 'bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#9F1239] border-[#E11D48]'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>ಮಾದರಿ ಧ್ವನಿಗಳು</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('role-select')}
                className="font-kannada inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] border-2 border-[#2E1065]/50 font-bold text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>ಬದಲಿಸಿ</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            {/* Doctor Portal Brand (100% English) */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#2E1065] text-white flex items-center justify-center border-2 border-[#2E1065] shadow-sm">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#2E1065]">
                  SahaVani — Clinician Portal
                </h1>
                <p className="text-xs sm:text-sm font-medium text-[#2E1065]/75">
                  Structured English SOAP Workstation &amp; Longitudinal Records
                </p>
              </div>
            </div>

            {/* Doctor Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Select Patient"
                value={activePatient.id}
                onChange={(e) => handlePatientSelect(e.target.value)}
                className="text-sm sm:text-base font-bold px-3.5 py-2.5 rounded-2xl border-2 border-[#2E1065] bg-[#FDFBF7] text-[#2E1065] focus:border-[#581C87] outline-none"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.age}y)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowDemoModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FFF1F2] hover:bg-[#FFE4E6] text-[#9F1239] border-2 border-[#E11D48] font-bold text-sm sm:text-base transition-colors"
              >
                <PlayCircle className="w-5 h-5 text-[#E11D48]" />
                <span>Demo Presets</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('role-select')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] border-2 border-[#2E1065] font-bold text-sm sm:text-base"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Switch Role</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-6">
        {mode === 'patient' ? (
          <PatientMode
            patient={activePatient}
            extraction={extraction}
            patientConfirmed={patientConfirmed}
            doctorCarePlan={doctorCarePlan}
            selectedRegions={selectedRegions}
            showSampleDrawer={showSampleDrawer}
            onToggleRegion={handleToggleRegion}
            onResetRegions={() => setSelectedRegions([])}
            onCaptureComplete={handleCaptureComplete}
            onConfirmPatient={setPatientConfirmed}
            onStartNewSymptom={handleStartNewSymptom}
          />
        ) : (
          <DoctorMode
            patient={activePatient}
            extraction={extraction}
            selectedRegions={selectedRegions}
            onToggleRegion={handleToggleRegion}
            soap={soap}
            onSoapChange={setSoap}
            onApproveSoap={handleApproveSoap}
            prescription={prescription}
            onPrescriptionChange={handlePrescriptionUpdate}
            onFetchAbha={handleFetchAbha}
            onScanPaper={handleScanPaper}
            onVerifyOcrVisit={handleVerifyOcrVisit}
            onResetDemo={handleResetDemo}
            hasAbhaImported={hasAbhaImported}
            hasOcrScanned={hasOcrScanned}
            onSwitchToPatient={() => setMode('patient')}
          />
        )}
      </main>

      {/* Demo Consultation Modal */}
      {showDemoModal && (
        <div className="fixed inset-0 z-50 bg-[#2E1065]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-xl border-2 border-[#2E1065] space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#E11D48] bg-[#FFF1F2] border border-[#E11D48] px-3 py-1 rounded-full">
                  One-Click Demo Mode
                </span>
                <h2 className="text-2xl font-extrabold text-[#2E1065] mt-2">
                  Select a Sample Consultation
                </h2>
                <p className="text-base text-[#2E1065]/80 mt-1">
                  Populates voice capture, body map, SOAP note, longitudinal delta, and spoken prescription.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoModal(false)}
                className="p-2 rounded-xl hover:bg-[#FDFBF7] text-[#2E1065] border border-[#2E1065]/30"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleRunDemoPreset(preset)}
                  className="w-full text-left p-4 rounded-2xl border-2 border-[#2E1065] bg-[#FDFBF7] hover:bg-[#581C87]/10 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-lg text-[#2E1065]">
                      {preset.titleEn}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-[#E11D48]">
                      {preset.badge}
                    </span>
                  </div>
                  <p className="font-kannada text-base text-[#581C87] font-bold">
                    {preset.kannadaSpeech}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
