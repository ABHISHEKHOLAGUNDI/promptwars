import { useState } from 'react';
import { Check, Copy, KeyRound, ShieldCheck, ShieldOff } from 'lucide-react';

const NEVER_DO_LIST = [
  'Real Police, CBI, ED, or Courts NEVER conduct a "Digital Arrest" over WhatsApp, Skype, or Zoom video calls.',
  'Real RBI or Government agencies NEVER have a "safe account" or "verification account" to hold your money.',
  'Real banks NEVER ask for OTP, PIN, CVV, or screen-sharing apps (AnyDesk / TeamViewer) to update KYC.',
  'You NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money.',
  'Legitimate jobs NEVER ask for upfront registration fees, security deposits, or prepaid Telegram tasks.',
];

export function PlaybookPage() {
  const [safeWord, setSafeWord] = useState(() => localStorage.getItem('pausefirst_safeword') ?? 'Mango-42');
  const [copied, setCopied] = useState(false);

  const agreementText = `FAMILY ANTI-VOICE-CLONE RULE: If anyone calls from an unknown or "new" number sounding like me and asking for urgent money, ask for our Safe-Word: "${safeWord}". No Safe-Word = Hang Up & call my saved number.`;

  function saveWord(value: string) {
    setSafeWord(value);
    localStorage.setItem('pausefirst_safeword', value);
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-600 p-2.5 text-white shrink-0">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">2-Minute Family Safe-Word Setup</h1>
            <p className="mt-1 text-sm text-slate-600">
              AI can clone a relative's voice in 5 seconds, but it cannot guess a secret word shared privately with your family.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
              Your Family Safe-Word / Code
            </label>
            <input
              type="text"
              value={safeWord}
              onChange={(e) => saveWord(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
            <p className="text-xs text-slate-500">
              Saved locally in your browser only — never sent to any public server.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 flex flex-col justify-between">
            <p className="text-sm font-semibold leading-relaxed text-indigo-950">{agreementText}</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(agreementText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // Ignore
                }
              }}
              className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied for Family WhatsApp Group' : 'Copy for Family WhatsApp Group'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldOff className="h-5 w-5 text-rose-600" />
          <h2 className="text-xl font-extrabold text-slate-900">5 Things Real Police & Banks NEVER Do</h2>
        </div>
        <div className="mt-4 space-y-3">
          {NEVER_DO_LIST.map((item, idx) => (
            <div key={idx} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
              <p className="text-sm font-medium text-slate-800">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
