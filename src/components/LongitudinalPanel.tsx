import React from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileScan,
  History,
  RotateCcw,
  TrendingDown,
  TrendingUp,
  Minus,
  Sparkles,
} from 'lucide-react';
import { ClinicalExtraction, PatientProfile, VisitComparisonItem, VisitRecord } from '../types/clinical';
import { compareVisits } from '../utils/clinicalParser';

interface LongitudinalPanelProps {
  patient: PatientProfile;
  currentExtraction: ClinicalExtraction | null;
  onFetchAbha: () => void;
  onScanPaper: () => void;
  onVerifyOcrVisit: (visitId: string) => void;
  onResetDemo: () => void;
  hasAbhaImported: boolean;
  hasOcrScanned: boolean;
}

export const LongitudinalPanel: React.FC<LongitudinalPanelProps> = ({
  patient,
  currentExtraction,
  onFetchAbha,
  onScanPaper,
  onVerifyOcrVisit,
  onResetDemo,
  hasAbhaImported,
  hasOcrScanned,
}) => {
  const comparisons: VisitComparisonItem[] = compareVisits(currentExtraction, patient.visits);
  const sortedVisits = [...patient.visits].sort((a, b) => b.date.localeCompare(a.date));

  const getOriginBadge = (visit: VisitRecord) => {
    switch (visit.origin) {
      case 'emr-abha':
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
            ABHA / EMR Import
          </span>
        );
      case 'handwritten-ocr':
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-300">
            Paper Slip OCR
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FDFBF7] text-[#581C87] border border-[#581C87]">
            SahaVani Visit
          </span>
        );
    }
  };

  const getStatusBadge = (status: VisitComparisonItem['status']) => {
    switch (status) {
      case 'worsened':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-[#E11D48]">
            <TrendingUp className="w-3.5 h-3.5" /> Worsened
          </span>
        );
      case 'improved':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F3E8FF] text-[#581C87] border border-[#581C87]">
            <TrendingDown className="w-3.5 h-3.5" /> Improved
          </span>
        );
      case 'new':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
            <Sparkles className="w-3.5 h-3.5" /> New
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
            <Minus className="w-3.5 h-3.5" /> Unchanged
          </span>
        );
    }
  };

  return (
    <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <History className="w-6 h-6 text-[#581C87]" />
          <div>
            <h3 className="text-xl font-extrabold text-[#2E1065]">
              Longitudinal Records &amp; Visit Comparison
            </h3>
            <p className="text-sm text-[#2E1065]/75">
              ABHA ID: {patient.abhaId} • Persisted in localStorage
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] text-sm font-bold border-2 border-[#2E1065]/40"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Demo Data
        </button>
      </div>

      {/* Record Ingestion Actions */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onFetchAbha}
          disabled={hasAbhaImported}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#581C87] hover:bg-[#4C1D95] disabled:bg-[#581C87]/25 disabled:text-[#2E1065] text-white text-sm font-bold border-2 border-[#2E1065] transition-colors"
        >
          <Building2 className="w-4 h-4" />
          {hasAbhaImported ? 'ABHA Record Imported' : 'Fetch Digital Record (EMR / ABHA)'}
        </button>

        <button
          type="button"
          onClick={onScanPaper}
          disabled={hasOcrScanned}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-[#E11D48]/25 disabled:text-[#2E1065] text-white text-sm font-bold border-2 border-[#2E1065] transition-colors"
        >
          <FileScan className="w-4 h-4" />
          {hasOcrScanned ? 'Paper Prescription Scanned' : 'Scan Paper Prescription'}
        </button>
      </div>

      {/* Visit-over-Visit Comparison */}
      {comparisons.length > 0 && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Visit-over-Visit Delta (Current vs. Prior Record)
          </div>
          <div className="space-y-2">
            {comparisons.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 bg-white p-2.5 rounded-lg border border-slate-200/80"
              >
                <div>
                  <span className="text-xs font-bold text-slate-900">{item.label}: </span>
                  <span className="text-xs text-slate-700">{item.detail}</span>
                </div>
                <div className="shrink-0">{getStatusBadge(item.status)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-3">
        {sortedVisits.map((visit) => (
          <div
            key={visit.id}
            className={`rounded-xl border p-3.5 ${
              visit.requiresVerification && !visit.verifiedByDoctor
                ? 'bg-amber-50/70 border-amber-300'
                : 'bg-slate-50/60 border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900">{visit.date}</span>
                {getOriginBadge(visit)}
              </div>
              {visit.verifiedByDoctor ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Doctor Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-950">
                  <AlertTriangle className="w-3.5 h-3.5" /> Low confidence — Doctor verification required
                </span>
              )}
            </div>

            <div className="text-xs font-medium text-slate-600 mb-1">{visit.facilityName}</div>
            <div className="text-sm font-semibold text-slate-900">{visit.chiefComplaint}</div>
            <div className="text-xs text-slate-700 mt-1">
              <strong>Location:</strong> {visit.locationText} • <strong>Duration:</strong> {visit.durationText}
            </div>
            {visit.diagnosis && (
              <div className="text-xs text-slate-700 mt-0.5">
                <strong>Diagnosis:</strong> {visit.diagnosis}
              </div>
            )}
            {visit.medications && visit.medications.length > 0 && (
              <div className="text-xs text-slate-700 mt-0.5">
                <strong>Medications:</strong> {visit.medications.join(', ')}
              </div>
            )}

            {/* OCR Tokens */}
            {visit.ocrTokens && visit.ocrTokens.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  OCR Extracted Lines:
                </div>
                {visit.ocrTokens.map((tok, i) => (
                  <div
                    key={i}
                    className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                      tok.confidence === 'low'
                        ? 'bg-amber-100 border-amber-400 text-amber-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono">{tok.text}</span>
                      {tok.confidence === 'low' && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-300 text-amber-950">
                          Low confidence
                        </span>
                      )}
                    </div>
                    {tok.note && (
                      <div className="text-[11px] text-amber-900 mt-0.5">{tok.note}</div>
                    )}
                  </div>
                ))}

                {!visit.verifiedByDoctor && (
                  <button
                    type="button"
                    onClick={() => onVerifyOcrVisit(visit.id)}
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm &amp; Add to Verified Record
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
