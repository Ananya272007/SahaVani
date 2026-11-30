import React, { useState } from 'react';
import { Check, CheckCircle2, ClipboardCheck, Copy, ShieldAlert } from 'lucide-react';
import { SoapNote } from '../types/clinical';

interface SoapNoteEditorProps {
  soap: SoapNote;
  onChange: (updated: SoapNote) => void;
  onApproveAndSave: () => void;
  canSave: boolean;
}

export const SoapNoteEditor: React.FC<SoapNoteEditorProps> = ({
  soap,
  onChange,
  onApproveAndSave,
  canSave,
}) => {
  const [copied, setCopied] = useState(false);

  const updateField = (field: keyof Pick<SoapNote, 'subjective' | 'objective' | 'assessment' | 'plan'>, value: string) => {
    onChange({
      ...soap,
      [field]: value,
      approved: false,
    });
  };

  const handleCopyNote = async () => {
    const formatted = [
      `S — Subjective:\n${soap.subjective || 'N/A'}`,
      `O — Objective:\n${soap.objective || 'N/A'}`,
      `A — Assessment:\n${soap.assessment || 'N/A'}`,
      `P — Plan:\n${soap.plan || 'N/A'}`,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="bg-white border-2 border-[#2E1065] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-6 h-6 text-[#581C87]" />
          <h3 className="text-xl font-extrabold text-[#2E1065]">English Clinical SOAP Note</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#FFF1F2] text-[#E11D48] border border-[#E11D48]">
          <ShieldAlert className="w-4 h-4 text-[#E11D48]" />
          AI-generated draft — Doctor review required
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-extrabold uppercase tracking-wider text-[#581C87] mb-1.5">
            S — Subjective (Patient-reported symptoms, duration, location)
          </label>
          <textarea
            rows={3}
            value={soap.subjective}
            onChange={(e) => updateField('subjective', e.target.value)}
            placeholder="Captured from patient voice..."
            className="w-full text-base px-4 py-3 rounded-2xl border-2 border-[#2E1065]/40 focus:border-[#581C87] outline-none bg-[#FDFBF7] text-[#2E1065]"
          />
        </div>

        <div>
          <label className="block text-sm font-extrabold uppercase tracking-wider text-[#581C87] mb-1.5">
            O — Objective (Doctor-entered vitals &amp; exam findings)
          </label>
          <textarea
            rows={2}
            value={soap.objective}
            onChange={(e) => updateField('objective', e.target.value)}
            placeholder="Enter vitals (BP, Pulse, Temp, SpO2) and physical examination findings..."
            className="w-full text-base px-4 py-3 rounded-2xl border-2 border-[#2E1065]/40 focus:border-[#581C87] outline-none bg-white text-[#2E1065]"
          />
        </div>

        <div>
          <label className="block text-sm font-extrabold uppercase tracking-wider text-[#581C87] mb-1.5">
            A — Assessment (Doctor&apos;s clinical assessment)
          </label>
          <textarea
            rows={2}
            value={soap.assessment}
            onChange={(e) => updateField('assessment', e.target.value)}
            placeholder="Enter clinical impression / differential diagnosis..."
            className="w-full text-base px-4 py-3 rounded-2xl border-2 border-[#2E1065]/40 focus:border-[#581C87] outline-none bg-white text-[#2E1065]"
          />
        </div>

        <div>
          <label className="block text-sm font-extrabold uppercase tracking-wider text-[#581C87] mb-1.5">
            P — Plan (Medications, investigations &amp; follow-up)
          </label>
          <textarea
            rows={3}
            value={soap.plan}
            onChange={(e) => updateField('plan', e.target.value)}
            placeholder="Enter treatment plan, dosage, duration, and follow-up instructions..."
            className="w-full text-base px-4 py-3 rounded-2xl border-2 border-[#2E1065]/40 focus:border-[#581C87] outline-none bg-white text-[#2E1065]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#2E1065]/15">
        {soap.approved ? (
          <div className="inline-flex items-center gap-2 text-base font-bold text-[#581C87]">
            <CheckCircle2 className="w-5 h-5" />
            <span>Approved &amp; saved to longitudinal record</span>
          </div>
        ) : (
          <span className="text-sm font-medium text-[#2E1065]/75">
            Explicit doctor approval is required before saving to the patient&apos;s record.
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyNote}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#FDFBF7] hover:bg-[#581C87]/10 text-[#2E1065] font-bold text-base border-2 border-[#2E1065] transition-colors"
          >
            {copied ? <Check className="w-5 h-5 text-[#581C87]" /> : <Copy className="w-5 h-5" />}
            <span>{copied ? 'Copied!' : 'Copy Clinical Note'}</span>
          </button>

          <button
            type="button"
            onClick={onApproveAndSave}
            disabled={!canSave || soap.approved}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#581C87] hover:bg-[#4C1D95] disabled:bg-[#2E1065]/25 text-white font-bold text-base border-2 border-[#2E1065] transition-colors"
          >
            <CheckCircle2 className="w-5 h-5" />
            {soap.approved ? 'Visit Saved' : 'Approve & Save Visit'}
          </button>
        </div>
      </div>
    </div>
  );
};
