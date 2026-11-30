export type AppMode = 'role-select' | 'patient' | 'doctor';

export type InputSource = 'wispr-live' | 'wispr-dictation' | 'simulated-demo';

export type BodyRegionId =
  | 'head'
  | 'neck'
  | 'chest-center'
  | 'chest-left'
  | 'chest-right'
  | 'abdomen-upper'
  | 'abdomen-rlq'
  | 'abdomen-llq'
  | 'abdomen-suprapubic'
  | 'shoulder-left'
  | 'shoulder-right'
  | 'arm-left'
  | 'arm-right'
  | 'knee-left'
  | 'knee-right'
  | 'leg-left'
  | 'leg-right'
  | 'right_ankle'
  | 'left_ankle'
  | 'right_foot'
  | 'left_foot'
  | 'back-upper'
  | 'back-lower';

export interface ColloquialMapping {
  kannadaPhrase: string;
  clinicalTerm: string;
  category: 'symptom' | 'quality' | 'duration' | 'location' | 'associated';
}

export interface ClinicalExtraction {
  kannadaTranscript: string;
  englishTranslation: string;
  symptoms: string[];
  symptomsKn: string[];
  painQuality: string | null;
  painQualityKn: string | null;
  durationText: string | null;
  durationTextKn: string | null;
  durationDays: number | null;
  locationText: string | null;
  locationTextKn: string | null;
  laterality: 'Left' | 'Right' | 'Bilateral' | 'Midline' | 'Unspecified';
  severity: string | null;
  associatedSymptoms: string[];
  progression: string | null;
  colloquialMappings: ColloquialMapping[];
  detectedRegions: BodyRegionId[];
  isAmbiguous: boolean;
  clarifyingQuestionKn: string | null;
  clarifyingQuestionEn: string | null;
  kannadaSummary: string;
  source: InputSource;
  capturedAt: string;
}

export interface SoapNote {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  approved: boolean;
  approvedAt?: string;
}

export interface PrescriptionInstruction {
  rawEnglish: string;
  diagnosis: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  mealTiming: string;
  duration: string;
  followUp: string;
  unclearFields: string[];
  confirmedByDoctor: boolean;
  kannadaTranslation: string;
  source: InputSource;
}

export type RecordOrigin = 'sahavani' | 'emr-abha' | 'handwritten-ocr';

export interface OcrToken {
  text: string;
  confidence: 'high' | 'low';
  note?: string;
}

export interface VisitRecord {
  id: string;
  date: string;
  origin: RecordOrigin;
  facilityName: string;
  chiefComplaint: string;
  symptoms: string[];
  locationText: string;
  durationDays: number | null;
  durationText: string;
  regions: BodyRegionId[];
  diagnosis?: string;
  medications?: string[];
  soapNote?: SoapNote;
  ocrTokens?: OcrToken[];
  requiresVerification?: boolean;
  verifiedByDoctor?: boolean;
}

export interface PatientProfile {
  id: string;
  name: string;
  kannadaName: string;
  age: number;
  gender: 'Female' | 'Male';
  abhaId: string;
  villageOrCity: string;
  visits: VisitRecord[];
}

export interface VisitComparisonItem {
  label: string;
  status: 'new' | 'worsened' | 'improved' | 'unchanged';
  detail: string;
}

export interface DemoPreset {
  id: string;
  titleEn: string;
  titleKn: string;
  badge: string;
  patientId: string;
  kannadaSpeech: string;
  doctorEnglishSpeech: string;
}
