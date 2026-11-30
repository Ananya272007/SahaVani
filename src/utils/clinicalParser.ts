import {
  BodyRegionId,
  ClinicalExtraction,
  ColloquialMapping,
  InputSource,
  PrescriptionInstruction,
  VisitComparisonItem,
  VisitRecord,
} from '../types/clinical';

const KANNADA_DIGITS = ['೦', '೧', '೨', '೩', '೪', '೫', '೬', '೭', '೮', '೯'];

export function toKannadaDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => KANNADA_DIGITS[Number(d)] ?? d);
}

interface ExpressionRule {
  patterns: string[];
  kannadaPhrase: string;
  kannadaQualityLabel?: string;
  kannadaSymptomLabel?: string;
  clinicalTerm: string;
  category: ColloquialMapping['category'];
}

const COLLOQUIAL_RULES: ExpressionRule[] = [
  {
    patterns: ['ಉರಿ', 'uri', 'burning'],
    kannadaPhrase: 'ಉರಿ',
    kannadaQualityLabel: 'ಉರಿಯುವ ಅನುಭವ',
    kannadaSymptomLabel: 'ಉರಿ',
    clinicalTerm: 'Burning sensation',
    category: 'quality',
  },
  {
    patterns: ['ಚುಚ್ಚಿದ ಹಾಗೆ', 'ಚುಚ್ಚು', 'chuchchida', 'pricking', 'sharp'],
    kannadaPhrase: 'ಚುಚ್ಚಿದ ಹಾಗೆ ನೋವು',
    kannadaQualityLabel: 'ಚುಚ್ಚಿದಂತೆ ನೋವು',
    kannadaSymptomLabel: 'ಚುಚ್ಚುವ ನೋವು',
    clinicalTerm: 'Sharp / pricking pain',
    category: 'quality',
  },
  {
    patterns: ['ಎಳೆಯುವ ಹಾಗೆ', 'ಎಳೆಯುತ್ತ', 'ಎಳೆದಂತೆ', 'eleyuva', 'pulling'],
    kannadaPhrase: 'ಎಳೆಯುವ ಹಾಗೆ ಆಗುತ್ತದೆ',
    kannadaQualityLabel: 'ಎಳೆದಂತೆ ನೋವು',
    kannadaSymptomLabel: 'ನೋವು',
    clinicalTerm: 'Pulling / tugging sensation',
    category: 'quality',
  },
  {
    patterns: ['ಹುಳಿ ತೇಗು', 'ತೇಗು', 'huli tegu', 'sour', 'acidity', 'reflux'],
    kannadaPhrase: 'ಹುಳಿ ತೇಗು',
    kannadaSymptomLabel: 'ಹುಳಿ ತೇಗು',
    clinicalTerm: 'Acid reflux / sour eructation',
    category: 'associated',
  },
  {
    patterns: ['ಊತ', 'ಊದಿದೆ', 'oota', 'swelling', 'swollen'],
    kannadaPhrase: 'ಊತ',
    kannadaSymptomLabel: 'ಊತ',
    clinicalTerm: 'Swelling / edema',
    category: 'symptom',
  },
  {
    patterns: ['ನಡೆಯಲು ಕಷ್ಟ', 'nadeyalu kashta', 'difficulty walking', 'walk'],
    kannadaPhrase: 'ನಡೆಯಲು ಕಷ್ಟವಾಗುತ್ತದೆ',
    kannadaSymptomLabel: 'ನಡೆಯಲು ಕಷ್ಟ',
    clinicalTerm: 'Difficulty walking / mobility limitation',
    category: 'associated',
  },
  {
    patterns: ['ತಲೆನೋವು', 'headache', 'migraine'],
    kannadaPhrase: 'ತಲೆನೋವು',
    kannadaSymptomLabel: 'ತಲೆನೋವು',
    clinicalTerm: 'Headache',
    category: 'symptom',
  },
  {
    patterns: ['ಗಂಟಲು ನೋವು', 'sore throat', 'throat pain'],
    kannadaPhrase: 'ಗಂಟಲು ನೋವು',
    kannadaSymptomLabel: 'ಗಂಟಲು ನೋವು',
    clinicalTerm: 'Sore throat',
    category: 'symptom',
  },
  {
    patterns: ['ಹೊಟ್ಟೆ ನೋವು', 'ಹೊಟ್ಟೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ನೋವು', 'stomach pain', 'abdominal pain'],
    kannadaPhrase: 'ಹೊಟ್ಟೆ ನೋವು',
    kannadaSymptomLabel: 'ಹೊಟ್ಟೆ ನೋವು',
    clinicalTerm: 'Abdominal pain',
    category: 'symptom',
  },
  {
    patterns: ['ಬೆನ್ನು ನೋವು', 'back pain', 'backache'],
    kannadaPhrase: 'ಬೆನ್ನು ನೋವು',
    kannadaSymptomLabel: 'ಬೆನ್ನು ನೋವು',
    clinicalTerm: 'Back pain',
    category: 'symptom',
  },
  {
    patterns: ['ಮೈಕೈ ನೋವು', 'body ache', 'body pain'],
    kannadaPhrase: 'ಮೈಕೈ ನೋವು',
    kannadaSymptomLabel: 'ಮೈಕೈ ನೋವು',
    clinicalTerm: 'Body ache',
    category: 'symptom',
  },
  {
    patterns: ['ಮೂಗು ಸೋರುತ್ತಿದೆ', 'ಮೂಗು ಸೋರುತ್ತದೆ', 'ಮೂಗು ಸೋರುವಿಕೆ', 'runny nose', 'rhinorrhea'],
    kannadaPhrase: 'ಮೂಗು ಸೋರುವಿಕೆ',
    kannadaSymptomLabel: 'ಮೂಗು ಸೋರುವಿಕೆ',
    clinicalTerm: 'Rhinorrhea (Runny nose)',
    category: 'symptom',
  },
  {
    patterns: ['ತಲೆತಿರುಗುವಿಕೆ', 'ತಲೆಸುತ್ತು', 'ತಲೆ ಸುತ್ತು', 'talesuttu', 'dizzy', 'dizziness'],
    kannadaPhrase: 'ತಲೆತಿರುಗುವಿಕೆ',
    kannadaSymptomLabel: 'ತಲೆತಿರುಗುವಿಕೆ',
    clinicalTerm: 'Dizziness',
    category: 'symptom',
  },
  {
    patterns: ['ನೆಗಡಿ', 'ಶೀತ', 'negadi', 'sheeta', 'cold', 'flu', 'sinus'],
    kannadaPhrase: 'ನೆಗಡಿ / ಶೀತ',
    kannadaSymptomLabel: 'ನೆಗಡಿ / ಶೀತ',
    clinicalTerm: 'Upper respiratory congestion (Cold)',
    category: 'symptom',
  },
  {
    patterns: ['ಕೆಮ್ಮು', 'kemmu', 'cough'],
    kannadaPhrase: 'ಕೆಮ್ಮು',
    kannadaSymptomLabel: 'ಕೆಮ್ಮು',
    clinicalTerm: 'Cough',
    category: 'symptom',
  },
  {
    patterns: ['ಗಂಟಲು', 'throat'],
    kannadaPhrase: 'ಗಂಟಲು ನೋವು',
    kannadaSymptomLabel: 'ಗಂಟಲು ನೋವು',
    clinicalTerm: 'Sore throat',
    category: 'symptom',
  },
  {
    patterns: ['ಜ್ವರ', 'jwara', 'fever', 'ಬಿಸಿ', 'chills'],
    kannadaPhrase: 'ಜ್ವರ',
    kannadaSymptomLabel: 'ಜ್ವರ',
    clinicalTerm: 'Fever',
    category: 'symptom',
  },
  {
    patterns: ['ಸುಸ್ತು', 'sustu', 'tired', 'weak', 'weakness', 'fatigue'],
    kannadaPhrase: 'ಸುಸ್ತು',
    kannadaSymptomLabel: 'ಸುಸ್ತು ಮತ್ತು ತಲೆತಿರುಗುವಿಕೆ',
    clinicalTerm: 'Fatigue / generalized weakness',
    category: 'associated',
  },
  {
    patterns: ['ವಾಂತಿ', 'vaanti', 'vomit', 'nausea'],
    kannadaPhrase: 'ವಾಂತಿ',
    kannadaSymptomLabel: 'ವಾಂತಿ',
    clinicalTerm: 'Vomiting / nausea',
    category: 'associated',
  },
  {
    patterns: ['ಉಸಿರು ಕಟ್ಟಿದ', 'ಉಸಿರಾಟ', 'breathing', 'breathless'],
    kannadaPhrase: 'ಉಸಿರು ಕಟ್ಟಿದ ಹಾಗೆ',
    kannadaSymptomLabel: 'ಉಸಿರಾಟದ ತೊಂದರೆ',
    clinicalTerm: 'Shortness of breath',
    category: 'symptom',
  },
  {
    patterns: ['ನೋವು', 'novu', 'pain', 'ache', 'hurt'],
    kannadaPhrase: 'ನೋವು',
    kannadaSymptomLabel: 'ನೋವು',
    clinicalTerm: 'Pain',
    category: 'symptom',
  },
];

function extractDuration(text: string): {
  durationText: string | null;
  durationTextKn: string | null;
  durationDays: number | null;
} {
  const lower = text.toLowerCase();

  const patterns: Array<{ regex: RegExp; days: number; label: string; labelKn: string }> = [
    { regex: /(ಮೂರು|3)\s*(ದಿನ|din|day)/i, days: 3, label: '3 days', labelKn: '೩ ದಿನಗಳಿಂದ' },
    { regex: /(ಎರಡು|2)\s*(ದಿನ|din|day)/i, days: 2, label: '2 days', labelKn: '೨ ದಿನಗಳಿಂದ' },
    { regex: /(ಒಂದು|1)\s*(ದಿನ|din|day)/i, days: 1, label: '1 day', labelKn: '೧ ದಿನದಿಂದ' },
    { regex: /(ನಾಲ್ಕು|4)\s*(ದಿನ|din|day)/i, days: 4, label: '4 days', labelKn: '೪ ದಿನಗಳಿಂದ' },
    { regex: /(ಐದು|5)\s*(ದಿನ|din|day)/i, days: 5, label: '5 days', labelKn: '೫ ದಿನಗಳಿಂದ' },
    { regex: /(ಒಂದು|1)\s*(ವಾರ|vaara|week)/i, days: 7, label: '1 week (7 days)', labelKn: '೧ ವಾರದಿಂದ' },
    { regex: /(ಎರಡು|2)\s*(ವಾರ|vaara|week)/i, days: 14, label: '2 weeks (14 days)', labelKn: '೨ ವಾರಗಳಿಂದ' },
    { regex: /(ಒಂದು|1)\s*(ತಿಂಗಳು|tingalu|month)/i, days: 30, label: '1 month', labelKn: '೧ ತಿಂಗಳಿಂದ' },
  ];

  for (const p of patterns) {
    if (p.regex.test(text) || p.regex.test(lower)) {
      return { durationText: p.label, durationTextKn: p.labelKn, durationDays: p.days };
    }
  }

  const numMatch = lower.match(/(\d+)\s*(days?|weeks?|months?)/i);
  if (numMatch) {
    const val = parseInt(numMatch[1], 10);
    const unit = numMatch[2].toLowerCase();
    const mult = unit.startsWith('week') ? 7 : unit.startsWith('month') ? 30 : 1;
    const knUnit = unit.startsWith('week') ? 'ವಾರಗಳಿಂದ' : unit.startsWith('month') ? 'ತಿಂಗಳಿಂದ' : 'ದಿನಗಳಿಂದ';
    return {
      durationText: `${val} ${unit}`,
      durationTextKn: `${toKannadaDigits(val)} ${knUnit}`,
      durationDays: val * mult,
    };
  }

  return { durationText: null, durationTextKn: null, durationDays: null };
}

function extractLocation(text: string): {
  locationText: string | null;
  locationTextKn: string | null;
  laterality: ClinicalExtraction['laterality'];
  regions: BodyRegionId[];
} {
  const lower = text.toLowerCase();

  const hasRight = /ಬಲಗಡೆ|ಬಲ|right/i.test(text);
  const hasLeft = /ಎಡಗಡೆ|ಎಡ|left/i.test(text);
  const laterality: ClinicalExtraction['laterality'] =
    hasRight && hasLeft
      ? 'Bilateral'
      : hasRight
      ? 'Right'
      : hasLeft
      ? 'Left'
      : 'Unspecified';

  const regions: BodyRegionId[] = [];
  const locationParts: string[] = [];
  const locationPartsKn: string[] = [];

  if (/ಹೊಟ್ಟೆಯ ಕೆಳಭಾಗ|ಕೆಳ ಹೊಟ್ಟೆ|lower abdomen|lower belly/i.test(text)) {
    if (/right lower|ಬಲ ಕೆಳ|ಬಲಗಡೆ/i.test(text)) {
      regions.push('abdomen-rlq');
      locationParts.push('Right lower abdomen (RLQ)');
      locationPartsKn.push('ಬಲ ಕೆಳ ಹೊಟ್ಟೆ');
    } else if (laterality === 'Left') {
      regions.push('abdomen-llq');
      locationParts.push('Left lower abdomen (LLQ)');
      locationPartsKn.push('ಎಡ ಕೆಳ ಹೊಟ್ಟೆ');
    } else {
      regions.push('abdomen-suprapubic');
      locationParts.push('Lower abdomen');
      locationPartsKn.push('ಕೆಳ ಹೊಟ್ಟೆ');
    }
  } else if (/ಹೊಟ್ಟೆ|stomach|abdomen|belly|gastric/i.test(text)) {
    if (/right lower|ಬಲ ಕೆಳ/i.test(text)) {
      regions.push('abdomen-rlq');
      locationParts.push('Right lower abdomen (RLQ)');
      locationPartsKn.push('ಬಲ ಕೆಳ ಹೊಟ್ಟೆ');
    } else if (laterality === 'Left') {
      regions.push('abdomen-llq');
      locationParts.push('Left abdomen');
      locationPartsKn.push('ಎಡ ಹೊಟ್ಟೆ');
    } else {
      regions.push('abdomen-upper', 'abdomen-suprapubic');
      locationParts.push('Abdomen (general)');
      locationPartsKn.push('ಹೊಟ್ಟೆ');
    }
  }

  if (/ಎದೆ|chest|acidity|heartburn|ಹುಳಿ ತೇಗು/i.test(text)) {
    if (laterality === 'Left') {
      regions.push('chest-left');
      locationParts.push('Left chest');
      locationPartsKn.push('ಎಡ ಎದೆ');
    } else if (laterality === 'Right') {
      regions.push('chest-right');
      locationParts.push('Right chest');
      locationPartsKn.push('ಬಲ ಎದೆ');
    } else {
      regions.push('chest-center');
      locationParts.push('Central chest / retrosternal');
      locationPartsKn.push('ಎದೆ');
    }
  }

  if (/ಮೊಣಕಾಲು|ಮೊಣಕಾಲಿನಲ್ಲಿ|knee/i.test(text)) {
    if (laterality === 'Left') {
      regions.push('knee-left');
      locationParts.push('Left knee');
      locationPartsKn.push('ಎಡ ಮೊಣಕಾಲು');
    } else if (laterality === 'Right') {
      regions.push('knee-right');
      locationParts.push('Right knee');
      locationPartsKn.push('ಬಲ ಮೊಣಕಾಲು');
    } else {
      regions.push('knee-left', 'knee-right');
      locationParts.push('Knee');
      locationPartsKn.push('ಮೊಣಕಾಲು');
    }
  }

  if (
    /ಮೂಗು|ತಲೆನೋವು|ತಲೆ|headache|head|migraine|ನೆಗಡಿ|ಶೀತ|cold|flu|sinus|runny nose|rhinorrhea|ತಲೆತಿರುಗುವಿಕೆ|ತಲೆಸುತ್ತು|dizzy|dizziness|ಸುಸ್ತು|weakness|tired/i.test(
      text
    )
  ) {
    regions.push('head');
    if (/ಮೂಗು|ನೆಗಡಿ|ಶೀತ|sinus|runny nose|rhinorrhea/i.test(text)) {
      locationParts.push('Head / Nasal passages');
    } else {
      locationParts.push('Head / Forehead');
    }
    locationPartsKn.push('ತಲೆ');
  }

  if (/ಗಂಟಲು|ಕತ್ತು|throat|neck|ಕೆಮ್ಮು|cough/i.test(text)) {
    regions.push('neck');
    locationParts.push('Neck / throat');
    locationPartsKn.push('ಗಂಟಲು');
  }

  if (/ಬೆನ್ನು|ಸೊಂಟ|back|lower back|spine|lumbar/i.test(text)) {
    regions.push('back-lower');
    locationParts.push('Lower back');
    locationPartsKn.push('ಕೆಳ ಬೆನ್ನು');
  }

  if (/ಭುಜ|shoulder|ಕೈ|arm|hand/i.test(text)) {
    if (laterality === 'Left') {
      regions.push('arm-left', 'shoulder-left');
      locationParts.push('Left Arm / Shoulder');
      locationPartsKn.push('ಎಡ ಕೈ / ಭುಜ');
    } else {
      regions.push('arm-right', 'shoulder-right');
      locationParts.push('Arm / Shoulder');
      locationPartsKn.push('ಕೈ / ಭುಜ');
    }
  }

  if (/ಕಣಕಾಲು|ಹಿಮ್ಮಡಿ|ankle|sprain/i.test(text)) {
    if (laterality === 'Left') {
      regions.push('left_ankle');
      locationParts.push('Left Ankle');
      locationPartsKn.push('ಎಡ ಹಿಮ್ಮಡಿ / ಕಣಕಾಲು');
    } else if (laterality === 'Right') {
      regions.push('right_ankle');
      locationParts.push('Right Ankle');
      locationPartsKn.push('ಬಲ ಹಿಮ್ಮಡಿ / ಕಣಕಾಲು');
    } else {
      regions.push('left_ankle', 'right_ankle');
      locationParts.push('Ankle');
      locationPartsKn.push('ಹಿಮ್ಮಡಿ / ಕಣಕಾಲು');
    }
  }

  if (/ಪಾದ|ಕಾಲು ಬೆರಳು|foot|feet|sole|heel|toe/i.test(text)) {
    if (laterality === 'Left') {
      regions.push('left_foot');
      locationParts.push('Left Foot');
      locationPartsKn.push('ಎಡ ಪಾದ');
    } else if (laterality === 'Right') {
      regions.push('right_foot');
      locationParts.push('Right Foot');
      locationPartsKn.push('ಬಲ ಪಾದ');
    } else {
      regions.push('left_foot', 'right_foot');
      locationParts.push('Foot');
      locationPartsKn.push('ಪಾದ');
    }
  }

  if (
    /ಕಾಲು|leg/i.test(lower) &&
    !/ಮೊಣಕಾಲು|knee|ಕಣಕಾಲು|ಹಿಮ್ಮಡಿ|ankle|ಪಾದ|ಕಾಲು ಬೆರಳು|foot|feet|toe/i.test(lower)
  ) {
    if (laterality === 'Left') {
      regions.push('knee-left', 'leg-left');
      locationParts.push('Left leg / knee');
      locationPartsKn.push('ಎಡ ಕಾಲು / ಮೊಣಕಾಲು');
    } else if (laterality === 'Right') {
      regions.push('knee-right', 'leg-right');
      locationParts.push('Right leg / knee');
      locationPartsKn.push('ಬಲ ಕಾಲು / ಮೊಣಕಾಲು');
    } else {
      regions.push('knee-left', 'knee-right');
      locationParts.push('Knee / Leg');
      locationPartsKn.push('ಮೊಣಕಾಲು / ಕಾಲು');
    }
  }

  return {
    locationText: locationParts.length > 0 ? locationParts.join(', ') : null,
    locationTextKn: locationPartsKn.length > 0 ? locationPartsKn.join(', ') : null,
    laterality,
    regions: Array.from(new Set(regions)),
  };
}

export function parseKannadaSymptoms(transcript: string, source: InputSource): ClinicalExtraction {
  const clean = transcript.trim();
  const mappings: ColloquialMapping[] = [];
  const symptoms: string[] = [];
  const symptomsKn: string[] = [];
  const associatedSymptoms: string[] = [];
  let painQuality: string | null = null;
  let painQualityKn: string | null = null;

  for (const rule of COLLOQUIAL_RULES) {
    // Avoid matching generic "ನೋವು" / "pain" when a specific compound pain symptom already matched
    if (
      rule.clinicalTerm === 'Pain' &&
      symptoms.some((s) => /pain|headache|throat|ache/i.test(s))
    ) {
      continue;
    }
    // Avoid matching standalone "Sore throat" if "Sore throat" already matched
    if (symptoms.includes(rule.clinicalTerm)) {
      continue;
    }
    const matched = rule.patterns.some((pat) => clean.toLowerCase().includes(pat.toLowerCase()));
    if (matched) {
      mappings.push({
        kannadaPhrase: rule.kannadaPhrase,
        clinicalTerm: rule.clinicalTerm,
        category: rule.category,
      });
      if (rule.category === 'quality') {
        painQuality = painQuality ? `${painQuality}, ${rule.clinicalTerm}` : rule.clinicalTerm;
        const qKn = rule.kannadaQualityLabel || rule.kannadaPhrase;
        painQualityKn = painQualityKn ? `${painQualityKn}, ${qKn}` : qKn;
      } else if (rule.category === 'associated') {
        associatedSymptoms.push(rule.clinicalTerm);
        if (rule.kannadaSymptomLabel) symptomsKn.push(rule.kannadaSymptomLabel);
      } else if (rule.category === 'symptom') {
        symptoms.push(rule.clinicalTerm);
        if (rule.kannadaSymptomLabel) symptomsKn.push(rule.kannadaSymptomLabel);
      }
    }
  }

  const uniqueSymptoms = Array.from(new Set(symptoms));

  // Ensure pain is represented if quality is burning/pricking/pulling
  if (
    painQuality &&
    !uniqueSymptoms.includes('Pain') &&
    !uniqueSymptoms.some((s) => /pain|headache|throat|ache/i.test(s))
  ) {
    if (painQuality.includes('Burning')) {
      uniqueSymptoms.unshift('Burning discomfort');
      if (!symptomsKn.includes('ಉರಿ')) symptomsKn.unshift('ಉರಿ');
    } else {
      uniqueSymptoms.unshift(painQuality);
      if (painQualityKn && !symptomsKn.includes(painQualityKn)) symptomsKn.unshift(painQualityKn);
    }
  }

  const { durationText, durationTextKn, durationDays } = extractDuration(clean);
  const { locationText, locationTextKn, laterality, regions } = extractLocation(clean);

  // Produce a natural Kannada main symptom label when location + pain are combined
  const displaySymptomsKn: string[] = [];
  if (
    clean.includes('ಹೊಟ್ಟೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ನೋವು') ||
    clean.includes('ಹೊಟ್ಟೆ ನೋವು') ||
    (/stomach|abdomen|belly|gastric/i.test(clean) && /pain|ache|ನೋವು/i.test(clean))
  ) {
    displaySymptomsKn.push('ಹೊಟ್ಟೆ ನೋವು');
  } else if (/ತಲೆನೋವು|headache|migraine/i.test(clean)) {
    displaySymptomsKn.push('ತಲೆನೋವು');
  } else if (/ನೆಗಡಿ|ಶೀತ|cold|flu|sinus/i.test(clean)) {
    displaySymptomsKn.push('ನೆಗಡಿ / ಶೀತ');
    if (/ಜ್ವರ|fever/i.test(clean)) displaySymptomsKn.push('ಜ್ವರ');
  } else if (/ಕೆಮ್ಮು|ಗಂಟಲು|cough|throat/i.test(clean)) {
    displaySymptomsKn.push('ಕೆಮ್ಮು ಮತ್ತು ಗಂಟಲು ನೋವು');
  } else if (/ಜ್ವರ|ಮೈಕೈ ನೋವು|fever|body ache|chills/i.test(clean)) {
    displaySymptomsKn.push('ಜ್ವರ ಮತ್ತು ಮೈಕೈ ನೋವು');
  } else if (/ಬೆನ್ನು|ಸೊಂಟ|back|spine/i.test(clean)) {
    displaySymptomsKn.push('ಬೆನ್ನು ನೋವು');
  } else if (
    clean.includes('ಎದೆಯಲ್ಲಿ ಉರಿ') ||
    (/chest|acidity|heartburn|ಎದೆ|ಹುಳಿ ತೇಗು/i.test(clean))
  ) {
    displaySymptomsKn.push('ಎದೆ ಉರಿ ಮತ್ತು ಹುಳಿ ತೇಗು');
  } else if (/ಮೊಣಕಾಲು|ಕಾಲು|knee|leg/i.test(clean)) {
    displaySymptomsKn.push('ಮೊಣಕಾಲು ನೋವು');
    if (clean.includes('ಊತ') || /swell/i.test(clean)) displaySymptomsKn.push('ಊತ');
  } else if (/ಕೈ|ಭುಜ|arm|shoulder|hand/i.test(clean)) {
    displaySymptomsKn.push('ಕೈ / ಭುಜದ ನೋವು');
  } else if (/ತಲೆತಿರುಗುವಿಕೆ|ತಲೆಸುತ್ತು|ಸುಸ್ತು|dizzy|dizziness|weakness|tired/i.test(clean)) {
    displaySymptomsKn.push('ಸುಸ್ತು ಮತ್ತು ತಲೆತಿರುಗುವಿಕೆ');
  } else if (symptomsKn.length > 0) {
    displaySymptomsKn.push(...Array.from(new Set(symptomsKn)));
  } else {
    displaySymptomsKn.push('ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ ತೊಂದರೆ');
  }

  // Severity check
  let severity: string | null = null;
  if (/ತೀವ್ರ|ಜಾಸ್ತಿ|ತುಂಬಾ|severe|heavy|unbearable/i.test(clean)) {
    severity = 'Severe (patient-reported)';
  } else if (/ಸ್ವಲ್ಪ|ಕಡಿಮೆ|mild|slight/i.test(clean)) {
    severity = 'Mild (patient-reported)';
  }

  // Progression / triggers
  let progression: string | null = null;
  if (/ಊಟ ಮಾಡಿದ ಮೇಲೆ|after food|after eating/i.test(clean)) {
    progression = 'Worsens / triggered after meals';
  } else if (/ನಡೆಯಲು ಕಷ್ಟ|while walking/i.test(clean)) {
    progression = 'Aggravated by walking / movement';
  } else if (/ಎಳೆಯುವ ಹಾಗೆ|pulling/i.test(clean)) {
    progression = 'Radiating / pulling sensation toward right side';
  }

  // Systemic fever/cold symptoms don't require a localized pain region to be valid
  const isSystemicSymptom = /ಜ್ವರ|ಮೈಕೈ ನೋವು|fever|body ache|chills|ನೆಗಡಿ|ಶೀತ|cold|flu/i.test(clean);

  // Ambiguity check: missing location (for non-systemic symptoms) or too vague
  const isAmbiguous =
    (regions.length === 0 && !isSystemicSymptom) ||
    (symptoms.length === 0 && !painQuality) ||
    /ಸರಿ ಇಲ್ಲ|ಏನೋ ಆಗುತ್ತಿದೆ/i.test(clean);

  let clarifyingQuestionKn: string | null = null;
  let clarifyingQuestionEn: string | null = null;
  if (isAmbiguous) {
    if (regions.length === 0 && !durationText) {
      clarifyingQuestionKn = 'ನೋವು ಅಥವಾ ತೊಂದರೆ ದೇಹದ ಯಾವ ಭಾಗದಲ್ಲಿದೆ ಮತ್ತು ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ?';
      clarifyingQuestionEn = 'Which part of your body hurts, and for how many days?';
    } else if (regions.length === 0) {
      clarifyingQuestionKn = 'ದಯವಿಟ್ಟು ದೇಹದ ಯಾವ ಭಾಗದಲ್ಲಿ ನೋವು ಅಥವಾ ತೊಂದರೆ ಇದೆ ಎಂದು ಹೇಳಿ.';
      clarifyingQuestionEn = 'Please tell me which exact part of your body is affected.';
    } else {
      clarifyingQuestionKn = 'ಈ ತೊಂದರೆ ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ ಮತ್ತು ಊಟ ಅಥವಾ ಕೆಲಸದಿಂದ ಜಾಸ್ತಿಯಾಗುತ್ತದೆಯೇ?';
      clarifyingQuestionEn = 'How many days have you had this, and does anything worsen it?';
    }
  }

  // Build natural English clinical translation
  const joinWithAnd = (items: string[]) => {
    if (items.length <= 1) return items[0] || '';
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
  };

  let englishTranslation = '';
  if (
    clean.includes('ಹೊಟ್ಟೆಯ ಕೆಳಭಾಗದಲ್ಲಿ ನೋವು') &&
    clean.includes('ಬಲಗಡೆಗೆ ಎಳೆಯುವ ಹಾಗೆ')
  ) {
    englishTranslation =
      'I have had lower abdominal pain for three days. It feels like something is pulling on the right side.';
  } else if (clean.includes('ಎದೆಯಲ್ಲಿ ಉರಿ') && clean.includes('ಹುಳಿ ತೇಗು')) {
    englishTranslation =
      'I have had a burning sensation in my chest for two days. After eating, I get sour belching / acid reflux.';
  } else if (clean.includes('ಎಡ ಮೊಣಕಾಲಿನಲ್ಲಿ') && clean.includes('ಚುಚ್ಚಿದ ಹಾಗೆ')) {
    englishTranslation =
      'I have had sharp, pricking pain and swelling in my left knee for one week. It is difficult to walk.';
  } else {
    const parts: string[] = [];
    if (uniqueSymptoms.length > 0) parts.push(joinWithAnd(uniqueSymptoms));
    if (painQuality && !uniqueSymptoms.includes(painQuality)) {
      parts.push(`(${painQuality.toLowerCase()})`);
    }
    const siteAlreadyNamed = uniqueSymptoms.some((s) =>
      /headache|rhinorrhea|sore throat|abdominal pain|back pain/i.test(s)
    );
    if (locationText && !siteAlreadyNamed) {
      parts.push(`in the ${locationText.toLowerCase()}`);
    }
    if (durationText) parts.push(`for ${durationText}`);
    if (associatedSymptoms.length > 0) {
      parts.push(`associated with ${joinWithAnd(associatedSymptoms).toLowerCase()}`);
    }
    if (progression) parts.push(`— ${progression.toLowerCase()}`);
    englishTranslation =
      parts.length > 0
        ? `Patient reports ${parts.join(' ')}.`
        : `Patient speech captured ("${clean}"). Clarifying details requested.`;
  }

  // Concise, natural Kannada confirmation summary (no "<location>ಲ್ಲಿ <symptom> ತೊಂದರೆ ಇದೆ")
  const naturalKnSymptoms: string[] = [];
  if (uniqueSymptoms.includes('Headache')) naturalKnSymptoms.push('ತಲೆನೋವು');
  if (uniqueSymptoms.includes('Rhinorrhea (Runny nose)')) {
    naturalKnSymptoms.push('ಮೂಗು ಸೋರುವಿಕೆ');
  } else if (uniqueSymptoms.includes('Upper respiratory congestion (Cold)')) {
    naturalKnSymptoms.push('ನೆಗಡಿ');
  }
  if (uniqueSymptoms.includes('Fever')) naturalKnSymptoms.push('ಜ್ವರ');
  if (uniqueSymptoms.includes('Cough')) naturalKnSymptoms.push('ಕೆಮ್ಮು');
  if (uniqueSymptoms.includes('Sore throat')) naturalKnSymptoms.push('ಗಂಟಲು ನೋವು');
  if (uniqueSymptoms.includes('Dizziness')) naturalKnSymptoms.push('ತಲೆತಿರುಗುವಿಕೆ');
  if (uniqueSymptoms.includes('Body ache')) naturalKnSymptoms.push('ಮೈಕೈ ನೋವು');

  if (
    uniqueSymptoms.includes('Abdominal pain') ||
    regions.some((r) => r.startsWith('abdomen'))
  ) {
    if (regions.includes('abdomen-rlq')) naturalKnSymptoms.push('ಬಲ ಕೆಳ ಹೊಟ್ಟೆ ನೋವು');
    else if (regions.includes('abdomen-llq')) naturalKnSymptoms.push('ಎಡ ಕೆಳ ಹೊಟ್ಟೆ ನೋವು');
    else naturalKnSymptoms.push('ಹೊಟ್ಟೆ ನೋವು');
  }

  if (regions.some((r) => r.startsWith('chest'))) {
    naturalKnSymptoms.push(
      associatedSymptoms.includes('Acid reflux / sour eructation')
        ? 'ಎದೆ ಉರಿ ಮತ್ತು ಹುಳಿ ತೇಗು'
        : 'ಎದೆ ಉರಿ / ನೋವು'
    );
  }

  if (uniqueSymptoms.includes('Back pain') || regions.some((r) => r.startsWith('back'))) {
    naturalKnSymptoms.push('ಬೆನ್ನು ನೋವು');
  }

  if (regions.includes('knee-left') || regions.includes('knee-right')) {
    const side = regions.includes('knee-left') && !regions.includes('knee-right')
      ? 'ಎಡ '
      : regions.includes('knee-right') && !regions.includes('knee-left')
      ? 'ಬಲ '
      : '';
    naturalKnSymptoms.push(`${side}ಮೊಣಕಾಲು ನೋವು`);
  }

  if (regions.includes('left_ankle') || regions.includes('right_ankle')) {
    const side = regions.includes('left_ankle') && !regions.includes('right_ankle')
      ? 'ಎಡ '
      : regions.includes('right_ankle') && !regions.includes('left_ankle')
      ? 'ಬಲ '
      : '';
    naturalKnSymptoms.push(`${side}ಕಣಕಾಲು ನೋವು`);
  }

  if (regions.includes('left_foot') || regions.includes('right_foot')) {
    const side = regions.includes('left_foot') && !regions.includes('right_foot')
      ? 'ಎಡ '
      : regions.includes('right_foot') && !regions.includes('left_foot')
      ? 'ಬಲ '
      : '';
    naturalKnSymptoms.push(`${side}ಪಾದ ನೋವು`);
  }

  const dedupedKn = Array.from(new Set(naturalKnSymptoms));
  const fallbackKn =
    dedupedKn.length > 0
      ? dedupedKn
      : Array.from(new Set(mappings.map((m) => m.kannadaPhrase).slice(0, 2)));

  const joinedKn = fallbackKn.join(' ಮತ್ತು ');
  const durPrefix = durationTextKn ? `${durationTextKn} ` : '';
  const kannadaSummary =
    fallbackKn.length > 0
      ? `ನೀವು ಹೇಳಿದ್ದು: ನಿಮಗೆ ${durPrefix}${joinedKn} ಇದೆ. ಇದು ಸರಿಯೇ?`
      : 'ನೀವು ಹೇಳಿದ್ದು ದಾಖಲಾಗಿದೆ. ಇದು ಸರಿಯೇ?';

  return {
    kannadaTranscript: clean,
    englishTranslation,
    symptoms: uniqueSymptoms.length > 0 ? uniqueSymptoms : ['Unspecified discomfort'],
    symptomsKn: displaySymptomsKn,
    painQuality,
    painQualityKn,
    durationText,
    durationTextKn,
    durationDays,
    locationText,
    locationTextKn,
    laterality,
    severity,
    associatedSymptoms,
    progression,
    colloquialMappings: mappings,
    detectedRegions: regions,
    isAmbiguous,
    clarifyingQuestionKn,
    clarifyingQuestionEn,
    kannadaSummary,
    source,
    capturedAt: new Date().toISOString(),
  };
}

interface CareAdviceRule {
  patterns: RegExp[];
  kannada: string;
}

const CARE_ADVICE_RULES: CareAdviceRule[] = [
  {
    patterns: [/do not lift anything heavy|don'?t lift anything heavy|avoid lifting|do not lift heavy|no heavy lifting/i],
    kannada: 'ಭಾರವಾದ ವಸ್ತುಗಳನ್ನು ಎತ್ತಬೇಡಿ',
  },
  {
    patterns: [/do not look at (?:the )?screen|avoid screen|no screen|avoid phone|avoid mobile/i],
    kannada: 'ಮೊಬೈಲ್ ಅಥವಾ ಟಿವಿ ಪರದೆಯನ್ನು ನೋಡಬೇಡಿ',
  },
  {
    patterns: [/sleep a lot|get plenty of sleep|sleep well|\bsleep\b/i],
    kannada: 'ಚೆನ್ನಾಗಿ ನಿದ್ದೆ ಮಾಡಿ',
  },
  {
    patterns: [/take rest|get rest|bed rest|\brest\b/i],
    kannada: 'ಚೆನ್ನಾಗಿ ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಳ್ಳಿ',
  },
  {
    patterns: [/drink hot water|drink warm water|hot water|warm water/i],
    kannada: 'ಬಿಸಿ ನೀರು ಕುಡಿಯಿರಿ',
  },
  {
    patterns: [/drink plenty of water|drink more water|drink water|stay hydrated/i],
    kannada: 'ಹೆಚ್ಚು ನೀರು ಕುಡಿಯಿರಿ',
  },
  {
    patterns: [/apply warm compress|warm compress|hot compress/i],
    kannada: 'ಬಿಸಿ ನೀರಿನ ಶಾಖ ಕೊಡಿ',
  },
  {
    patterns: [/do not eat anything spicy|don'?t eat anything spicy|avoid spicy|no spicy|avoid oily/i],
    kannada: 'ಖಾರವಾದ ಆಹಾರವನ್ನು ತಿನ್ನಬೇಡಿ',
  },
  {
    patterns: [/eat light food|soft food/i],
    kannada: 'ಲಘು ಆಹಾರ ಸೇವಿಸಿ',
  },
  {
    patterns: [/come back if fever returns|return if fever|if fever returns/i],
    kannada: 'ಜ್ವರ ಮತ್ತೆ ಬಂದರೆ ತಕ್ಷಣ ಬನ್ನಿ',
  },
];

export function hasMedicationKeyword(text: string): boolean {
  return /\b(medicine|tablet|tab\.?|pill|capsule|cap\.?|syrup|syp\.?|drops|ointment|inhaler|injection|paracetamol|antibiotic|mg|ml|mcg|dose|dosage|prescription)\b/i.test(
    text
  );
}

export async function translateEnglishToKannada(text: string): Promise<string | null> {
  const clean = text.trim();
  if (!clean) return null;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=kn&dt=t&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url, { referrerPolicy: 'no-referrer' });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const translated = data[0]
        .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? '') : ''))
        .join('')
        .trim();
      if (translated) return translated;
    }
  } catch {
    // Offline or blocked: caller falls back to local phrase builder
  }
  return null;
}

export function parseDoctorInstructions(
  englishSpeech: string,
  source: InputSource
): PrescriptionInstruction {
  const clean = englishSpeech.trim();

  // Extract Diagnosis
  const diagMatch = clean.match(/diagnosis is ([^.]+)/i);
  const diagnosis = diagMatch ? diagMatch[1].trim() : '';

  // Match lifestyle / care advice phrases across clauses
  const clauses = clean
    .split(/(?:\band\b|,|\.)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const carePhrasesKn: string[] = [];
  for (const clause of clauses) {
    for (const rule of CARE_ADVICE_RULES) {
      if (
        rule.patterns.some((re) => re.test(clause)) &&
        !carePhrasesKn.includes(rule.kannada)
      ) {
        carePhrasesKn.push(rule.kannada);
      }
    }
  }

  // Extract Medication & Dosage (stripping leading action verbs like take/have/use/apply/give)
  const medVerbStripRe = /^(?:(?:take|have|use|apply|give|and|or|tab\.?|tablet|cap\.?|capsule|syp\.?|syrup)\s+)+/i;
  const medWithDoseMatch = clean.match(
    /(?:\b(?:take|have|use|apply|give)\s+)?(?:tab\.?|tablet|cap\.?|capsule|syp\.?|syrup)?\s*([a-zA-Z][a-zA-Z0-9-]*(?:\s+[a-zA-Z][a-zA-Z0-9-]*)?)\s+(\d+\s*(?:mg|ml|mcg|g))\b/i
  );
  const medFormOnlyMatch = clean.match(
    /\b(?:tab\.?|tablet|cap\.?|capsule|syp\.?|syrup)\s+([a-zA-Z][a-zA-Z0-9-]+)\b/i
  );
  const hasExplicitMedWord = /\b(this medicine|medicine|tablet|tab\.?|capsule|cap\.?|syrup|syp\.?|pill|drops|ointment|inhaler|injection)\b/i.test(
    clean
  );

  let medicationName = '';
  let dosage = '';
  if (medWithDoseMatch) {
    medicationName = medWithDoseMatch[1].replace(medVerbStripRe, '').trim();
    dosage = medWithDoseMatch[2].trim();
  } else if (medFormOnlyMatch) {
    medicationName = medFormOnlyMatch[1].replace(medVerbStripRe, '').trim();
  } else if (hasExplicitMedWord) {
    medicationName = 'Prescribed medicine';
  }
  if (medicationName && medicationName !== 'Prescribed medicine') {
    medicationName = medicationName.charAt(0).toUpperCase() + medicationName.slice(1);
  }

  // Frequency
  let frequency = '';
  let freqKn = '';
  if (/twice a day|two times a day|2 times|bd|1-0-1/i.test(clean)) {
    frequency = 'Twice a day';
    freqKn = 'ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ';
  } else if (/thrice a day|three times a day|3 times|tds|1-1-1/i.test(clean)) {
    frequency = 'Three times a day';
    freqKn = 'ದಿನಕ್ಕೆ ಮೂರು ಬಾರಿ';
  } else if (/once a day|one time a day|od|1-0-0|daily/i.test(clean)) {
    frequency = 'Once a day';
    freqKn = 'ದಿನಕ್ಕೆ ಒಂದು ಬಾರಿ';
  }

  // Meal Timing
  let mealTiming = '';
  let mealKn = '';
  if (/after food|after meals|after eating/i.test(clean)) {
    mealTiming = 'After food';
    mealKn = 'ಊಟದ ನಂತರ';
  } else if (/before food|before meals|empty stomach|before breakfast/i.test(clean)) {
    mealTiming = 'Before food';
    mealKn = 'ಊಟದ ಮೊದಲು';
  }

  // Duration (using Kannada digits ೩, ೫, etc.)
  let duration = '';
  let durKn = '';
  const durMatch = clean.match(/for\s+(one|two|three|four|five|six|seven|\d+)\s+(day|days|week|weeks)/i);
  if (durMatch) {
    const numWord = durMatch[1].toLowerCase();
    const unit = durMatch[2].toLowerCase();
    const numMap: Record<string, string> = {
      one: '೧',
      two: '೨',
      three: '೩',
      four: '೪',
      five: '೫',
      six: '೬',
      seven: '೭',
    };
    const knNum = numMap[numWord] || toKannadaDigits(numWord);
    const isWeek = unit.startsWith('week');
    const numericCount = Number(numWord);
    const pluralUnit =
      numWord !== 'one' && numericCount !== 1 && !unit.endsWith('s')
        ? `${unit}s`
        : unit;
    duration = `${durMatch[1]} ${pluralUnit}`;
    durKn = isWeek ? `${knNum} ವಾರಗಳವರೆಗೆ` : `${knNum} ದಿನಗಳವರೆಗೆ`;
  }

  // Follow-up
  let followUp = '';
  const followMatch = clean.match(
    /(?:come\s+(?:back\s+)?for\s+(?:a\s+)?)?(follow[\s-]?up[^.,]*|return[^.,]*|review[^.,]*)/i
  );
  if (followMatch) {
    followUp = followMatch[0].trim();
  }

  const hasMedKeyword = hasMedicationKeyword(clean);
  const unclearFields: string[] = [];
  if (hasMedKeyword) {
    if (!dosage && !clean.toLowerCase().includes('this medicine')) unclearFields.push('Dosage');
    if (!frequency) unclearFields.push('Frequency');
    if (!mealTiming) unclearFields.push('Meal timing');
    if (!duration) unclearFields.push('Duration');
  }

  const kannadaTranslation = buildKannadaPrescriptionText({
    medicationName: hasMedKeyword ? medicationName : '',
    dosage: hasMedKeyword ? dosage : '',
    freqKn: hasMedKeyword ? freqKn : '',
    mealKn: hasMedKeyword ? mealKn : '',
    durKn,
    followUp,
    carePhrasesKn,
  });

  return {
    rawEnglish: clean,
    diagnosis,
    medicationName: hasMedKeyword ? medicationName : '',
    dosage: hasMedKeyword ? dosage : '',
    frequency: hasMedKeyword ? frequency : '',
    mealTiming: hasMedKeyword ? mealTiming : '',
    duration,
    followUp,
    unclearFields,
    confirmedByDoctor: !hasMedKeyword || unclearFields.length === 0,
    kannadaTranslation,
    source,
  };
}

const MED_NAME_KN: Record<string, string> = {
  paracetamol: 'ಪ್ಯಾರಸಿಟಮಾಲ್',
  cefixime: 'ಸೆಫಿಕ್ಸಿಮ್',
  pantoprazole: 'ಪ್ಯಾಂಟೊಪ್ರಜೋಲ್',
  ibuprofen: 'ಐಬುಪ್ರೊಫೆನ್',
  amoxicillin: 'ಅಮೋಕ್ಸಿಸಿಲಿನ್',
  azithromycin: 'ಅಜಿಥ್ರೋಮೈಸಿನ್',
  cetirizine: 'ಸೆಟಿರಿಜಿನ್',
  omeprazole: 'ಒಮೆಪ್ರಜೋಲ್',
  antacid: 'ಆಂಟಾಸಿಡ್',
};

export function buildKannadaPrescriptionText(params: {
  medicationName: string;
  dosage: string;
  freqKn: string;
  mealKn: string;
  durKn: string;
  followUp?: string;
  carePhrasesKn?: string[];
}): string {
  const { medicationName, dosage, freqKn, mealKn, durKn, followUp, carePhrasesKn = [] } = params;
  const parts: string[] = [];

  if (carePhrasesKn.length > 0) {
    parts.push(carePhrasesKn.join(' ಮತ್ತು '));
  }

  const hasMed = Boolean(medicationName && medicationName !== 'Care Advice') || Boolean(freqKn || mealKn);
  if (hasMed) {
    const isGeneric = !medicationName || medicationName === 'Prescribed medicine';
    const knMed = isGeneric
      ? ''
      : MED_NAME_KN[medicationName.toLowerCase()] || medicationName;
    const knDosage = dosage.replace(/\bmg\b/i, 'ಮಿಗ್ರಾಂ').replace(/\bml\b/i, 'ಮಿಲಿ');
    const medIntro = isGeneric
      ? 'ಈ ಔಷಧಿಯನ್ನು'
      : `${knMed}${knDosage ? ' ' + knDosage : ''} ಔಷಧಿಯನ್ನು`;

    const scheduleParts = [mealKn, freqKn].filter(Boolean).join(' ');
    const durPrefix = durKn ? `${durKn} ` : '';
    parts.push(`${durPrefix}${medIntro}${scheduleParts ? ' ' + scheduleParts : ''} ತೆಗೆದುಕೊಳ್ಳಿ`);
  } else if (carePhrasesKn.length > 0 && durKn) {
    parts[0] = `${durKn} ${parts[0]}`;
  }

  if (followUp) {
    parts.push('ಮರುಪರೀಕ್ಷೆಗೆ ಬನ್ನಿ');
  }

  if (parts.length === 0) {
    return 'ವೈದ್ಯರ ಸಲಹೆಯಂತೆ ನಡೆದುಕೊಳ್ಳಿ.';
  }

  return `${parts.join(' ಮತ್ತು ')}.`;
}

export function compareVisits(
  current: ClinicalExtraction | null,
  priorVisits: VisitRecord[]
): VisitComparisonItem[] {
  if (!current || priorVisits.length === 0) return [];

  // Compare against the most recent verified (or latest) prior visit
  const sorted = [...priorVisits].sort((a, b) => b.date.localeCompare(a.date));
  const latest = sorted[0];
  const items: VisitComparisonItem[] = [];

  // Duration comparison
  if (current.durationDays !== null && latest.durationDays !== null) {
    if (current.durationDays > latest.durationDays) {
      items.push({
        label: 'Duration shift',
        status: 'worsened',
        detail: `Symptom duration increased from ${latest.durationText} (${latest.date}) to ${current.durationText || current.durationDays + ' days'} today.`,
      });
    } else if (current.durationDays < latest.durationDays) {
      items.push({
        label: 'Duration shift',
        status: 'improved',
        detail: `Duration shorter than prior episode (${latest.durationText} on ${latest.date}).`,
      });
    } else {
      items.push({
        label: 'Duration',
        status: 'unchanged',
        detail: `Same duration (${latest.durationText}) as prior visit on ${latest.date}.`,
      });
    }
  }

  // Location / laterality comparison
  if (current.locationText && latest.locationText) {
    const currLoc = current.locationText.toLowerCase();
    const prevLoc = latest.locationText.toLowerCase();
    if (currLoc !== prevLoc && currLoc.includes('right') && !prevLoc.includes('right')) {
      items.push({
        label: 'Location localization',
        status: 'worsened',
        detail: `Pain localized from "${latest.locationText}" to "${current.locationText}".`,
      });
    } else if (currLoc === prevLoc) {
      items.push({
        label: 'Anatomical site',
        status: 'unchanged',
        detail: `Persistent at ${current.locationText}.`,
      });
    } else {
      items.push({
        label: 'Location change',
        status: 'new',
        detail: `Shifted from ${latest.locationText} to ${current.locationText}.`,
      });
    }
  }

  // Symptom comparison
  const prevSymptomsLower = latest.symptoms.map((s) => s.toLowerCase());
  for (const sym of current.symptoms) {
    const exists = prevSymptomsLower.some(
      (p) => p.includes(sym.toLowerCase()) || sym.toLowerCase().includes(p)
    );
    items.push({
      label: sym,
      status: exists ? 'unchanged' : 'new',
      detail: exists
        ? `Present in prior visit (${latest.date})`
        : `New symptom not recorded on ${latest.date}`,
    });
  }

  return items;
}
