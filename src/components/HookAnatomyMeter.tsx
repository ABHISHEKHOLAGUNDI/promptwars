import type { TacticScore } from '../types';

interface Props {
  tactics: TacticScore[];
}

/**
 * Visual Stage 02 ("The Hook") breakdown displaying the 4 primary manipulation levers.
 */
export function HookAnatomyMeter({ tactics }: Props) {
  const tacticMap = new Map(tactics.map((t) => [t.id, t]));
  const authority = tacticMap.get('authority');
  const urgency = tacticMap.get('urgency');
  const secrecy = tacticMap.get('secrecy');
  const emotional = tacticMap.get('emotional');
  const coercion = tacticMap.get('coercion');

  const bars = [
    {
      label: 'Authority Impersonation',
      example: authority?.matches[0] ?? 'e.g., CBI / Bank / TRAI / Meesho',
      score: authority?.score ?? 0,
    },
    {
      label: 'Artificial Urgency',
      example: urgency?.matches[0] ?? 'e.g., "30 minutes", "Immediate arrest"',
      score: urgency?.score ?? 0,
    },
    {
      label: 'Isolation / Secrecy',
      example:
        secrecy?.matches[0] ??
        emotional?.matches[0] ??
        'e.g., "Don\'t tell family", "Stay on line"',
      score: Math.max(secrecy?.score ?? 0, emotional?.score ?? 0),
    },
    {
      label: 'Asset Extraction',
      example: coercion?.matches[0] ?? 'e.g., UPI QR, OTP, AnyDesk, *401*',
      score: coercion?.score ?? 0,
    },
  ];

  const activeCount = bars.filter((b) => b.score > 0).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
            Stage 02: Psychological &ldquo;Hook&rdquo; Anatomy
          </h3>
          <p className="text-xs text-slate-500">
            Real-time breakdown of the 4 manipulation levers scammers use before money or data is lost.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {activeCount} / 4 levers active
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {bars.map((bar) => {
          const active = bar.score > 0;
          return (
            <div key={bar.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">{bar.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    active ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {bar.score}%
                </span>
              </div>
              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuenow={bar.score}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={bar.label}
              >
                <div
                  className={`h-full transition-all duration-500 ${
                    active ? 'bg-rose-600' : 'bg-emerald-500/40'
                  }`}
                  style={{ width: `${active ? Math.max(12, bar.score) : 4}%` }}
                />
              </div>
              <p className="mt-1.5 truncate text-[11px] text-slate-600" title={bar.example}>
                {bar.example}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
