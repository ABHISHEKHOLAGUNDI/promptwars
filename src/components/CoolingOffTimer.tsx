import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import type { RiskLevel } from '../types';

interface Props {
  checkId: string;
  riskLevel: RiskLevel;
}

const TOTAL_SECONDS = 60;

/**
 * 60-second grounding countdown designed to break a scammer's artificial urgency hook.
 */
export function CoolingOffTimer({ checkId, riskLevel }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setSecondsLeft(TOTAL_SECONDS);
    setRunning(true);
  }, [checkId]);

  useEffect(() => {
    if (!running || secondsLeft <= 0 || riskLevel === 'LIKELY_SAFE') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft, riskLevel]);

  if (riskLevel === 'LIKELY_SAFE') return null;

  const progress = Math.round(((TOTAL_SECONDS - secondsLeft) / TOTAL_SECONDS) * 100);
  const finished = secondsLeft === 0;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm transition ${
        finished ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50/90'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`rounded-xl p-2.5 shrink-0 ${
              finished ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
            }`}
          >
            {finished ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-extrabold ${finished ? 'text-emerald-950' : 'text-amber-950'}`}>
                {finished
                  ? '60-Second Cooling-Off Complete — Urgency Hook Broken'
                  : `Pause Before Paying or Sharing Anything: ${secondsLeft}s`}
              </h3>
            </div>
            <p className={`mt-0.5 text-xs leading-relaxed ${finished ? 'text-emerald-800' : 'text-amber-900'}`}>
              {finished
                ? 'You paused and took back control. Real police, courts, and banks never penalize you for hanging up and verifying independently.'
                : 'Scammers force fake 10-minute deadlines so you panic. Wait 60 seconds — real authorities and banks NEVER mind waiting while you verify.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!finished && (
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? 'Pause' : 'Resume'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(TOTAL_SECONDS);
              setRunning(true);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/90 border border-amber-200">
        <div
          className={`h-full transition-all duration-700 ${finished ? 'bg-emerald-600' : 'bg-amber-500'}`}
          style={{ width: `${Math.max(4, progress)}%` }}
        />
      </div>
    </div>
  );
}
