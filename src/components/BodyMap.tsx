import React, { useEffect, useState } from 'react';
import { BodyRegionId } from '../types/clinical';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface BodyMapProps {
  selectedRegions: BodyRegionId[];
  onToggleRegion?: (region: BodyRegionId) => void;
  editable?: boolean;
  isUncertain?: boolean;
  hasFever?: boolean;
  language?: 'kn' | 'en';
}

export const REGION_LABELS: Record<BodyRegionId, string> = {
  head: 'Head',
  neck: 'Neck / Throat',
  'chest-center': 'Central Chest',
  'chest-right': 'Right Chest',
  'chest-left': 'Left Chest',
  'abdomen-upper': 'Upper Abdomen (Epigastric)',
  'abdomen-rlq': 'Right Lower Abdomen (RLQ)',
  'abdomen-llq': 'Left Lower Abdomen (LLQ)',
  'abdomen-suprapubic': 'Suprapubic / Lower Abdomen',
  'shoulder-right': 'Right Shoulder',
  'shoulder-left': 'Left Shoulder',
  'arm-right': 'Right Arm',
  'arm-left': 'Left Arm',
  'knee-right': 'Right Knee',
  'knee-left': 'Left Knee',
  'leg-right': 'Right Lower Leg',
  'leg-left': 'Left Lower Leg',
  right_ankle: 'Right Ankle',
  left_ankle: 'Left Ankle',
  right_foot: 'Right Foot',
  left_foot: 'Left Foot',
  'back-upper': 'Upper Back / Thoracic',
  'back-lower': 'Lower Back / Lumbar',
};

export const REGION_LABELS_KN: Record<BodyRegionId, string> = {
  head: 'ತಲೆ',
  neck: 'ಕತ್ತು / ಗಂಟಲು',
  'chest-center': 'ಮಧ್ಯ ಎದೆ',
  'chest-right': 'ಬಲ ಎದೆ',
  'chest-left': 'ಎಡ ಎದೆ',
  'abdomen-upper': 'ಮೇಲ್ ಹೊಟ್ಟೆ',
  'abdomen-rlq': 'ಬಲ ಕೆಳ ಹೊಟ್ಟೆ',
  'abdomen-llq': 'ಎಡ ಕೆಳ ಹೊಟ್ಟೆ',
  'abdomen-suprapubic': 'ಕೆಳ ಹೊಟ್ಟೆ',
  'shoulder-right': 'ಬಲ ಭುಜ',
  'shoulder-left': 'ಎಡ ಭುಜ',
  'arm-right': 'ಬಲ ತೋಳು',
  'arm-left': 'ಎಡ ತೋಳು',
  'knee-right': 'ಬಲ ಮೊಣಕಾಲು',
  'knee-left': 'ಎಡ ಮೊಣಕಾಲು',
  'leg-right': 'ಬಲ ಕಾಲು',
  'leg-left': 'ಎಡ ಕಾಲು',
  right_ankle: 'ಬಲ ಹಿಮ್ಮಡಿ / ಕಣಕಾಲು',
  left_ankle: 'ಎಡ ಹಿಮ್ಮಡಿ / ಕಣಕಾಲು',
  right_foot: 'ಬಲ ಪಾದ',
  left_foot: 'ಎಡ ಪಾದ',
  'back-upper': 'ಮೇಲ್ ಬೆನ್ನು',
  'back-lower': 'ಕೆಳ ಬೆನ್ನು / ಸೊಂಟ',
};

export const BodyMap: React.FC<BodyMapProps> = ({
  selectedRegions,
  onToggleRegion,
  editable = false,
  isUncertain = false,
  hasFever = false,
  language = 'en',
}) => {
  const [view, setView] = useState<'front' | 'back'>('front');
  const isKn = language === 'kn';

  useEffect(() => {
    if (
      selectedRegions.includes('back-lower') ||
      selectedRegions.includes('back-upper')
    ) {
      setView('back');
    } else if (selectedRegions.length > 0) {
      setView('front');
    }
  }, [selectedRegions]);

  const isSelected = (id: BodyRegionId) => selectedRegions.includes(id);

  const getRegionStyle = (id: BodyRegionId) => {
    const active = isSelected(id);
    if (active) {
      return isUncertain
        ? 'fill-[#FB7185]/85 stroke-[#E11D48] stroke-[2.5] cursor-pointer drop-shadow-[0_0_8px_rgba(225,29,72,0.65)]'
        : 'fill-[#E11D48] stroke-[#881337] stroke-[2.5] cursor-pointer drop-shadow-[0_0_10px_rgba(225,29,72,0.85)]';
    }
    return editable
      ? 'fill-[#F5F0FA] hover:fill-[#F3E8FF] stroke-[#2E1065]/50 hover:stroke-[#581C87] stroke-[1.75] cursor-pointer transition-colors'
      : 'fill-[#F5F0FA] stroke-[#2E1065]/40 stroke-[1.5]';
  };

  const handleRegionClick = (id: BodyRegionId) => {
    if (editable && onToggleRegion) {
      onToggleRegion(id);
    }
  };

  return (
    <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-kannada text-xl sm:text-2xl font-extrabold text-[#2E1065]">
            {isKn ? 'ದೇಹದ ನೋವಿನ ನಕ್ಷೆ' : 'Body Pain Map'}
          </h3>
          <p className="font-kannada text-base text-[#2E1065]/80 mt-0.5">
            {isKn
              ? 'ನೋವಿರುವ ಭಾಗವನ್ನು ಸರಿಪಡಿಸಲು ದೇಹದ ಭಾಗವನ್ನು ಒತ್ತಿರಿ'
              : editable
              ? 'Tap any body zone to adjust pain area'
              : 'Highlighted in coral from patient voice'}
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-[#FDFBF7] p-1.5 border-2 border-[#2E1065]">
          <button
            type="button"
            onClick={() => setView('front')}
            className={`font-kannada px-4 py-2 text-base font-bold rounded-xl transition-colors ${
              view === 'front'
                ? 'bg-[#581C87] text-white shadow-sm'
                : 'text-[#2E1065] hover:bg-[#581C87]/10'
            }`}
          >
            {isKn ? 'ಮುಂಭಾಗ' : 'Front'}
          </button>
          <button
            type="button"
            onClick={() => setView('back')}
            className={`font-kannada px-4 py-2 text-base font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 ${
              view === 'back'
                ? 'bg-[#581C87] text-white shadow-sm'
                : 'text-[#2E1065] hover:bg-[#581C87]/10'
            }`}
          >
            <RotateCw className="w-4 h-4" />
            {isKn ? 'ಹಿಂಭಾಗ' : 'Back'}
          </button>
        </div>
      </div>

      {isUncertain && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-[#FFF1F2] border-2 border-[#E11D48] px-4 py-3 text-base font-semibold text-[#881337]">
          <AlertTriangle className="w-5 h-5 text-[#E11D48] shrink-0" />
          <span className="font-kannada">
            {isKn
              ? 'ನೋವಿರುವ ಭಾಗ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ — ದಯವಿಟ್ಟು ಮೇಲಿನ ದೇಹದ ಭಾಗವನ್ನು ಒತ್ತಿ ತೋರಿಸಿ.'
              : 'Broad or uncertain zone — clinical refinement recommended.'}
          </span>
        </div>
      )}

      {/* Anatomical Orientation Bar */}
      <div className="relative flex justify-center bg-[#FDFBF7] rounded-2xl border-2 border-[#2E1065]/25 py-4 px-4">
        <span className="font-kannada absolute left-3 top-3 text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#2E1065] text-white">
          {isKn
            ? view === 'front'
              ? 'ಬಲ (R)'
              : 'ಎಡ (L)'
            : view === 'front'
            ? 'R (Right)'
            : 'L (Left)'}
        </span>
        <span className="font-kannada absolute right-3 top-3 text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#2E1065] text-white">
          {isKn
            ? view === 'front'
              ? 'ಎಡ (L)'
              : 'ಬಲ (R)'
            : view === 'front'
            ? 'L (Left)'
            : 'R (Right)'}
        </span>

        {view === 'front' ? (
          <svg
            viewBox="0 0 240 465"
            className="w-56 h-[355px] select-none"
            role="img"
            aria-label="Front human body map"
          >
            {/* Head */}
            <ellipse
              cx="120"
              cy="36"
              rx="22"
              ry="26"
              className={getRegionStyle('head')}
              onClick={() => handleRegionClick('head')}
            >
              <title>Head</title>
            </ellipse>

            {/* Neck */}
            <rect
              x="108"
              y="62"
              width="24"
              height="18"
              rx="4"
              className={getRegionStyle('neck')}
              onClick={() => handleRegionClick('neck')}
            >
              <title>Neck / Throat</title>
            </rect>

            {/* Right Shoulder (viewer's left) */}
            <path
              d="M72 86 Q88 78 104 82 L104 106 L74 108 Z"
              className={getRegionStyle('shoulder-right')}
              onClick={() => handleRegionClick('shoulder-right')}
            >
              <title>Right Shoulder</title>
            </path>

            {/* Left Shoulder (viewer's right) */}
            <path
              d="M168 86 Q152 78 136 82 L136 106 L166 108 Z"
              className={getRegionStyle('shoulder-left')}
              onClick={() => handleRegionClick('shoulder-left')}
            >
              <title>Left Shoulder</title>
            </path>

            {/* Right Chest (viewer's left) */}
            <rect
              x="82"
              y="84"
              width="28"
              height="52"
              rx="6"
              className={getRegionStyle('chest-right')}
              onClick={() => handleRegionClick('chest-right')}
            >
              <title>Right Chest</title>
            </rect>

            {/* Central Chest */}
            <rect
              x="110"
              y="84"
              width="20"
              height="52"
              rx="4"
              className={getRegionStyle('chest-center')}
              onClick={() => handleRegionClick('chest-center')}
            >
              <title>Central Chest</title>
            </rect>

            {/* Left Chest (viewer's right) */}
            <rect
              x="130"
              y="84"
              width="28"
              height="52"
              rx="6"
              className={getRegionStyle('chest-left')}
              onClick={() => handleRegionClick('chest-left')}
            >
              <title>Left Chest</title>
            </rect>

            {/* Upper Abdomen */}
            <rect
              x="84"
              y="138"
              width="72"
              height="34"
              rx="6"
              className={getRegionStyle('abdomen-upper')}
              onClick={() => handleRegionClick('abdomen-upper')}
            >
              <title>Upper Abdomen</title>
            </rect>

            {/* Right Lower Abdomen (RLQ - viewer's left) */}
            <rect
              x="84"
              y="174"
              width="26"
              height="40"
              rx="6"
              className={getRegionStyle('abdomen-rlq')}
              onClick={() => handleRegionClick('abdomen-rlq')}
            >
              <title>Right Lower Abdomen (RLQ)</title>
            </rect>

            {/* Suprapubic / Lower Center */}
            <rect
              x="110"
              y="174"
              width="20"
              height="40"
              rx="4"
              className={getRegionStyle('abdomen-suprapubic')}
              onClick={() => handleRegionClick('abdomen-suprapubic')}
            >
              <title>Lower Abdomen (Center)</title>
            </rect>

            {/* Left Lower Abdomen (LLQ - viewer's right) */}
            <rect
              x="130"
              y="174"
              width="26"
              height="40"
              rx="6"
              className={getRegionStyle('abdomen-llq')}
              onClick={() => handleRegionClick('abdomen-llq')}
            >
              <title>Left Lower Abdomen (LLQ)</title>
            </rect>

            {/* Right Arm (viewer's left) */}
            <rect
              x="54"
              y="110"
              width="22"
              height="96"
              rx="10"
              className={getRegionStyle('arm-right')}
              onClick={() => handleRegionClick('arm-right')}
            >
              <title>Right Arm</title>
            </rect>

            {/* Left Arm (viewer's right) */}
            <rect
              x="164"
              y="110"
              width="22"
              height="96"
              rx="10"
              className={getRegionStyle('arm-left')}
              onClick={() => handleRegionClick('arm-left')}
            >
              <title>Left Arm</title>
            </rect>

            {/* Right Thigh (non-clickable visual) */}
            <rect
              x="86"
              y="220"
              width="30"
              height="68"
              rx="10"
              className="fill-slate-100 stroke-slate-300 stroke-[1.5]"
            />
            {/* Left Thigh (non-clickable visual) */}
            <rect
              x="124"
              y="220"
              width="30"
              height="68"
              rx="10"
              className="fill-slate-100 stroke-slate-300 stroke-[1.5]"
            />

            {/* Right Knee (viewer's left) */}
            <ellipse
              cx="101"
              cy="302"
              rx="16"
              ry="14"
              className={getRegionStyle('knee-right')}
              onClick={() => handleRegionClick('knee-right')}
            >
              <title>Right Knee</title>
            </ellipse>

            {/* Left Knee (viewer's right) */}
            <ellipse
              cx="139"
              cy="302"
              rx="16"
              ry="14"
              className={getRegionStyle('knee-left')}
              onClick={() => handleRegionClick('knee-left')}
            >
              <title>Left Knee</title>
            </ellipse>

            {/* Right Lower Leg (viewer's left) */}
            <rect
              x="88"
              y="320"
              width="26"
              height="70"
              rx="10"
              className={getRegionStyle('leg-right')}
              onClick={() => handleRegionClick('leg-right')}
            >
              <title>Right Lower Leg</title>
            </rect>

            {/* Left Lower Leg (viewer's right) */}
            <rect
              x="126"
              y="320"
              width="26"
              height="70"
              rx="10"
              className={getRegionStyle('leg-left')}
              onClick={() => handleRegionClick('leg-left')}
            >
              <title>Left Lower Leg</title>
            </rect>

            {/* Right Ankle (viewer's left) */}
            <ellipse
              cx="101"
              cy="404"
              rx="14"
              ry="10"
              className={getRegionStyle('right_ankle')}
              onClick={() => handleRegionClick('right_ankle')}
            >
              <title>Right Ankle</title>
            </ellipse>

            {/* Left Ankle (viewer's right) */}
            <ellipse
              cx="139"
              cy="404"
              rx="14"
              ry="10"
              className={getRegionStyle('left_ankle')}
              onClick={() => handleRegionClick('left_ankle')}
            >
              <title>Left Ankle</title>
            </ellipse>

            {/* Right Foot (viewer's left) */}
            <rect
              x="82"
              y="418"
              width="34"
              height="26"
              rx="10"
              className={getRegionStyle('right_foot')}
              onClick={() => handleRegionClick('right_foot')}
            >
              <title>Right Foot</title>
            </rect>

            {/* Left Foot (viewer's right) */}
            <rect
              x="124"
              y="418"
              width="34"
              height="26"
              rx="10"
              className={getRegionStyle('left_foot')}
              onClick={() => handleRegionClick('left_foot')}
            >
              <title>Left Foot</title>
            </rect>
          </svg>
        ) : (
          <svg
            viewBox="0 0 240 465"
            className="w-56 h-[355px] select-none"
            role="img"
            aria-label="Back human body map"
          >
            {/* Head */}
            <ellipse
              cx="120"
              cy="36"
              rx="22"
              ry="26"
              className={getRegionStyle('head')}
              onClick={() => handleRegionClick('head')}
            >
              <title>Head (Occipital)</title>
            </ellipse>

            {/* Neck */}
            <rect
              x="108"
              y="62"
              width="24"
              height="18"
              rx="4"
              className={getRegionStyle('neck')}
              onClick={() => handleRegionClick('neck')}
            >
              <title>Back of Neck</title>
            </rect>

            {/* Left Shoulder (viewer's left in back view) */}
            <path
              d="M72 86 Q88 78 104 82 L104 106 L74 108 Z"
              className={getRegionStyle('shoulder-left')}
              onClick={() => handleRegionClick('shoulder-left')}
            >
              <title>Left Shoulder</title>
            </path>

            {/* Right Shoulder (viewer's right in back view) */}
            <path
              d="M168 86 Q152 78 136 82 L136 106 L166 108 Z"
              className={getRegionStyle('shoulder-right')}
              onClick={() => handleRegionClick('shoulder-right')}
            >
              <title>Right Shoulder</title>
            </path>

            {/* Upper Back */}
            <rect
              x="84"
              y="84"
              width="72"
              height="68"
              rx="8"
              className={getRegionStyle('back-upper')}
              onClick={() => handleRegionClick('back-upper')}
            >
              <title>Upper Back / Thoracic</title>
            </rect>

            {/* Lower Back / Lumbar */}
            <rect
              x="86"
              y="156"
              width="68"
              height="58"
              rx="8"
              className={getRegionStyle('back-lower')}
              onClick={() => handleRegionClick('back-lower')}
            >
              <title>Lower Back / Lumbar</title>
            </rect>

            {/* Left Arm (viewer's left in back view) */}
            <rect
              x="54"
              y="110"
              width="22"
              height="96"
              rx="10"
              className={getRegionStyle('arm-left')}
              onClick={() => handleRegionClick('arm-left')}
            >
              <title>Left Arm</title>
            </rect>

            {/* Right Arm (viewer's right in back view) */}
            <rect
              x="164"
              y="110"
              width="22"
              height="96"
              rx="10"
              className={getRegionStyle('arm-right')}
              onClick={() => handleRegionClick('arm-right')}
            >
              <title>Right Arm</title>
            </rect>

            {/* Left & Right Thighs */}
            <rect
              x="86"
              y="220"
              width="30"
              height="68"
              rx="10"
              className="fill-slate-100 stroke-slate-300 stroke-[1.5]"
            />
            <rect
              x="124"
              y="220"
              width="30"
              height="68"
              rx="10"
              className="fill-slate-100 stroke-slate-300 stroke-[1.5]"
            />

            {/* Left Knee (viewer's left in back view) */}
            <ellipse
              cx="101"
              cy="302"
              rx="16"
              ry="14"
              className={getRegionStyle('knee-left')}
              onClick={() => handleRegionClick('knee-left')}
            >
              <title>Left Knee</title>
            </ellipse>

            {/* Right Knee (viewer's right in back view) */}
            <ellipse
              cx="139"
              cy="302"
              rx="16"
              ry="14"
              className={getRegionStyle('knee-right')}
              onClick={() => handleRegionClick('knee-right')}
            >
              <title>Right Knee</title>
            </ellipse>

            {/* Left Lower Leg (viewer's left in back view) */}
            <rect
              x="88"
              y="320"
              width="26"
              height="70"
              rx="10"
              className={getRegionStyle('leg-left')}
              onClick={() => handleRegionClick('leg-left')}
            >
              <title>Left Lower Leg</title>
            </rect>

            {/* Right Lower Leg (viewer's right in back view) */}
            <rect
              x="126"
              y="320"
              width="26"
              height="70"
              rx="10"
              className={getRegionStyle('leg-right')}
              onClick={() => handleRegionClick('leg-right')}
            >
              <title>Right Lower Leg</title>
            </rect>

            {/* Left Ankle (viewer's left in back view) */}
            <ellipse
              cx="101"
              cy="404"
              rx="14"
              ry="10"
              className={getRegionStyle('left_ankle')}
              onClick={() => handleRegionClick('left_ankle')}
            >
              <title>Left Ankle</title>
            </ellipse>

            {/* Right Ankle (viewer's right in back view) */}
            <ellipse
              cx="139"
              cy="404"
              rx="14"
              ry="10"
              className={getRegionStyle('right_ankle')}
              onClick={() => handleRegionClick('right_ankle')}
            >
              <title>Right Ankle</title>
            </ellipse>

            {/* Left Foot (viewer's left in back view) */}
            <rect
              x="82"
              y="418"
              width="34"
              height="26"
              rx="10"
              className={getRegionStyle('left_foot')}
              onClick={() => handleRegionClick('left_foot')}
            >
              <title>Left Foot</title>
            </rect>

            {/* Right Foot (viewer's right in back view) */}
            <rect
              x="124"
              y="418"
              width="34"
              height="26"
              rx="10"
              className={getRegionStyle('right_foot')}
              onClick={() => handleRegionClick('right_foot')}
            >
              <title>Right Foot</title>
            </rect>
          </svg>
        )}
      </div>

      {/* Selected Regions Chips */}
      <div className="mt-4">
        <div className="font-kannada text-base font-bold text-[#2E1065] mb-2">
          {isKn ? 'ಗುರುತಿಸಿದ ನೋವಿನ ಭಾಗಗಳು:' : 'Highlighted Pain Zones:'}
        </div>
        {hasFever && (
          <div className="mb-2">
            <span className="font-kannada inline-flex items-center gap-1.5 text-base font-bold px-3.5 py-1.5 rounded-xl border-2 bg-[#FFF1F2] text-[#E11D48] border-[#E11D48]">
              🌡️ {isKn ? 'ಜ್ವರ (Fever)' : 'Systemic Fever'}
            </span>
          </div>
        )}
        {selectedRegions.length === 0 ? (
          !hasFever && (
            <span className="font-kannada inline-block text-base font-semibold text-[#2E1065] bg-[#FDFBF7] border-2 border-[#2E1065]/30 px-4 py-2 rounded-xl">
              {isKn ? 'ಇನ್ನೂ ಯಾವುದೇ ಭಾಗವನ್ನು ಗುರುತಿಸಿಲ್ಲ' : 'No specific area marked yet'}
            </span>
          )
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedRegions.map((id) => (
              <button
                key={id}
                type="button"
                disabled={!editable}
                onClick={() => handleRegionClick(id)}
                className={`font-kannada inline-flex items-center gap-1.5 text-base font-bold px-3.5 py-1.5 rounded-xl border-2 ${
                  isUncertain
                    ? 'bg-[#FFF1F2] text-[#9F1239] border-[#FB7185]'
                    : 'bg-[#FFF1F2] text-[#E11D48] border-[#E11D48]'
                } ${editable ? 'hover:opacity-85 cursor-pointer' : ''}`}
              >
                <span>{isKn ? REGION_LABELS_KN[id] : REGION_LABELS[id]}</span>
                {editable && <span className="text-[#E11D48] ml-1">×</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
