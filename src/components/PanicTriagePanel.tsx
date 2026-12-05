import { useState } from 'react';
import { Check, ShieldAlert } from 'lucide-react';
import type { AnalyzeMode } from '../types';

const PANIC_ROLES: { id: string; label: string; mode: AnalyzeMode; prompt: string }[] = [
  { id: 'police', label: 'Police / CBI / Customs / Court', mode: 'call', prompt: 'Caller claims to be Police, CBI, Cyber Crime, or Customs officer.' },
  { id: 'bank', label: 'Bank / KYC / Electricity Board', mode: 'message', prompt: 'Caller or message claims to be my bank, KYC department, or electricity office.' },
  { id: 'relative', label: 'Relative / Friend in Emergency', mode: 'call', prompt: 'Caller sounds like my relative calling from a new number claiming an urgent accident or emergency.' },
  { id: 'courier', label: 'Courier / Drugs Parcel (FedEx / Post)', mode: 'call', prompt: 'Caller claims a parcel in my name was seized with illegal items.' },
  { id: 'job', label: 'Job / Part-Time / Investment Offer', mode: 'upi', prompt: 'Sender offers a part-time job, Telegram task, or high-return investment asking for a fee.' },
];

const PANIC_DEMANDS: { id: string; label: string; phrase: string }[] = [
  { id: 'stay', label: 'Stay on video call / Do not hang up', phrase: 'They are telling me not to hang up and to stay on video call.' },
  { id: 'secret', label: 'Keep it secret from family', phrase: 'They told me not to tell anyone in my family.' },
  { id: 'safe_account', label: 'Send money / "Safe account" verification', phrase: 'They want me to transfer money immediately to a safe or verification account.' },
  { id: 'otp_qr', label: 'Share OTP / PIN or scan QR to receive money', phrase: 'They are asking for my OTP, PIN, or telling me to enter UPI PIN to receive money.' },
  { id: 'screenshare', label: 'Install AnyDesk / TeamViewer / .apk app', phrase: 'They want me to install a screen-sharing app or APK file.' },
  { id: 'deadline', label: 'Pay within minutes or arrest / account block', phrase: 'They gave a strict deadline of minutes threatening arrest or account freeze.' },
];

interface Props {
  loading: boolean;
  error: string | null;
  onSubmit: (triageText: string, mode: AnalyzeMode) => void;
  onValidationError: (message: string) => void;
  onClearError: () => void;
}

/**
 * Zero-typing 2-tap guided triage interface for panicked or elderly users.
 */
export function PanicTriagePanel({
  loading,
  error,
  onSubmit,
  onValidationError,
  onClearError,
}: Props) {
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [selectedDemands, setSelectedDemands] = useState<string[]>([]);

  function toggleDemand(id: string) {
    setSelectedDemands((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSubmit() {
    const role = PANIC_ROLES.find((r) => r.id === selectedRole);
    const demands = PANIC_DEMANDS.filter((d) => selectedDemands.includes(d.id));
    if (!role && demands.length === 0) {
      onValidationError('Tap who is contacting you or what they are demanding.');
      return;
    }
    const triageText = [role?.prompt ?? '', ...demands.map((d) => d.phrase)].filter(Boolean).join(' ');
    onSubmit(triageText, role?.mode ?? 'call');
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-extrabold text-slate-900">1. Who do they claim to be?</p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {PANIC_ROLES.map((role) => {
            const active = selectedRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedRole(active ? null : role.id)}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>{role.label}</span>
                {active && <Check className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-sm font-extrabold text-slate-900">
          2. What are they forcing you to do?
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {PANIC_DEMANDS.map((demand) => {
            const active = selectedDemands.includes(demand.id);
            return (
              <button
                key={demand.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDemand(demand.id)}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                  active
                    ? 'border-rose-600 bg-rose-50 text-rose-950'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>{demand.label}</span>
                {active && <Check className="h-4 w-4 text-rose-600 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60 transition"
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Checking Verdict...' : 'Get Instant Verdict'}
        </button>
        <button
          type="button"
          onClick={() => {
            setSelectedRole(null);
            setSelectedDemands([]);
            onClearError();
          }}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
