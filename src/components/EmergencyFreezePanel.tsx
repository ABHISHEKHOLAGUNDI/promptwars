import { useState } from 'react';
import { PhoneCall, ShieldOff, WifiOff } from 'lucide-react';

type FreezeScenario = 'money_sent' | 'otp_shared' | 'remote_app';

const FREEZE_PROTOCOLS: Record<
  FreezeScenario,
  { title: string; urgency: string; steps: string[]; warning: string }
> = {
  money_sent: {
    title: 'Money / UPI Already Sent — Golden Hour Freeze',
    urgency: 'Act within 15–60 minutes to put a lien/hold on the scammer’s receiving account.',
    steps: [
      'Call 1930 (India National Cyber Crime Helpline) immediately — give your UTR / transaction ID so banks can freeze the trail.',
      'Open your bank or UPI app’s Dispute / Report Fraud section and raise an unauthorized/fraudulent transfer dispute.',
      'File on https://cybercrime.gov.in under "Financial Fraud" with screenshots of the chat, UPI ID, and bank debit SMS.',
    ],
    warning: 'Never pay a "refund agent" or "recovery expert" online — those are second-wave scams.',
  },
  otp_shared: {
    title: 'Shared Bank OTP / Card CVV / Clicked KYC Link',
    urgency: 'Block cards and freeze netbanking before an unauthorized debit executes.',
    steps: [
      'Call your bank’s official fraud/card-block helpline (printed on the back of your debit/credit card) and block the card & netbanking immediately.',
      'Change your netbanking, UPI, and email passwords from a clean device.',
      'Dial 1930 right away if any debit SMS arrives, and save screenshots of the phishing link/SMS.',
    ],
    warning: 'Do not answer follow-up calls claiming to "cancel" the transaction for another OTP.',
  },
  remote_app: {
    title: 'Installed AnyDesk / TeamViewer / .apk or Dialed *401*',
    urgency: 'Cut the attacker’s live remote control & call-forwarding hijack right now.',
    steps: [
      'Turn ON Airplane Mode (or turn OFF Wi-Fi & Mobile Data) immediately to kick the attacker off your screen.',
      'If you dialed *401* or *21*, dial ##002# right now to erase all unconditional call-forwarding.',
      'Uninstall AnyDesk / TeamViewer / unknown .apk apps while offline, then change your UPI & banking PINs from a DIFFERENT family phone.',
    ],
    warning: 'Do not turn mobile data back on until the remote-access app is completely uninstalled.',
  },
};

/**
 * 120-second post-incident damage containment protocol for users who already clicked or paid.
 */
export function EmergencyFreezePanel() {
  const [freezeType, setFreezeType] = useState<FreezeScenario>('money_sent');
  const active = FREEZE_PROTOCOLS[freezeType];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-extrabold text-slate-900">
          120-Second Damage Containment Protocol
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Already shared an OTP, clicked a bad link, installed AnyDesk, or sent money? Tap what happened right now:
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-3" role="tablist" aria-label="Incident type">
        {(
          [
            { id: 'money_sent', label: 'Sent Money / UPI' },
            { id: 'otp_shared', label: 'Shared OTP / Clicked Link' },
            { id: 'remote_app', label: 'AnyDesk / .apk / *401*' },
          ] as { id: FreezeScenario; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={freezeType === item.id}
            onClick={() => setFreezeType(item.id)}
            className={`rounded-xl border px-4 py-3 text-left text-xs font-bold transition ${
              freezeType === item.id
                ? 'border-amber-600 bg-amber-50 text-amber-950 shadow-sm'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-slate-900">{active.title}</h3>
          </div>
          {freezeType === 'remote_app' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white">
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Turn Off Internet First
            </span>
          )}
        </div>
        <p className="text-xs font-semibold text-amber-900">{active.urgency}</p>
        <ol className="space-y-2.5">
          {active.steps.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-white p-3 text-xs font-medium leading-relaxed text-slate-800"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-600 text-[11px] font-bold text-white">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs font-bold text-rose-800">Warning: {active.warning}</p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <a
            href="tel:1930"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-700"
          >
            <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
            Call 1930 Cyber Crime Now
          </a>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Open cybercrime.gov.in
          </a>
        </div>
      </div>
    </div>
  );
}
