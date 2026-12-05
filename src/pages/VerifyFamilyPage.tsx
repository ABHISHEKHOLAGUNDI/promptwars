import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldAlert, Users } from 'lucide-react';
import type { FamilyVerificationRecord } from '../types';

export function VerifyFamilyPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<FamilyVerificationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [responderName, setResponderName] = useState('');
  const [responderNote, setResponderNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/family-checks/${id}`);
        const data = (await res.json()) as { record?: FamilyVerificationRecord; error?: string };
        if (!res.ok || !data.record) {
          throw new Error(data.error ?? 'Check-in not found.');
        }
        setRecord(data.record);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load family check-in.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [id]);

  async function submitDecision(status: 'confirmed_scam' | 'marked_safe') {
    if (!id) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/family-checks/${id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          responderName: responderName.trim() || 'Trusted Family Member',
          responderNote:
            responderNote.trim() ||
            (status === 'confirmed_scam'
              ? 'This is definitely a scam. Hang up now and call me directly.'
              : 'Verified with family — this looks legitimate.'),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        responderName?: string;
        responderNote?: string;
        respondedAt?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? 'Failed to save decision.');
      }
      setRecord((prev) =>
        prev
          ? {
              ...prev,
              status,
              responderName: data.responderName ?? responderName,
              responderNote: data.responderNote ?? responderNote,
              respondedAt: data.respondedAt ?? new Date().toISOString(),
            }
          : prev,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit response.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Loading family verification check-in...
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3">
        <p className="text-base font-bold text-rose-900">{error ?? 'Verification link not found.'}</p>
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Return to PauseFirst Shield
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to Shield Analyzer
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-600 p-2.5 text-white shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Family Co-Pilot Check-In
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {record.userLabel} needs a second opinion right now
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Caller/Sender claimed: <span className="font-bold text-slate-900">{record.claimedIdentity}</span> •
              Risk Score: <span className="font-bold text-rose-700">{record.riskScore}/100</span>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
            PauseFirst AI Assessment ({record.scamCategory})
          </p>
          <p className="mt-1 text-sm font-medium text-amber-950">{record.summary}</p>
          {record.redFlags.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-amber-900">
              {record.redFlags.map((flag, idx) => (
                <li key={idx}>• {flag}</li>
              ))}
            </ul>
          )}
        </div>

        {record.safeWordHint && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">Family Safe-Word Reminder</p>
            <p className="mt-1 text-sm font-semibold text-indigo-950">Hint: {record.safeWordHint}</p>
          </div>
        )}

        {record.status !== 'pending' && (
          <div
            className={`rounded-xl p-4 border ${
              record.status === 'confirmed_scam'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <p className="text-sm font-extrabold">
              {record.status === 'confirmed_scam'
                ? 'Marked as CONFIRMED SCAM — Tell them to hang up!'
                : 'Marked as SAFE'}
            </p>
            <p className="mt-1 text-xs">
              By {record.responderName}: {record.responderNote}
            </p>
          </div>
        )}

        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Your Name</label>
              <input
                type="text"
                value={responderName}
                onChange={(e) => setResponderName(e.target.value)}
                placeholder="e.g., Abhishek (Son)"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Short Calm Message</label>
              <input
                type="text"
                value={responderNote}
                onChange={(e) => setResponderNote(e.target.value)}
                placeholder="e.g., Hang up right now, I'm calling you!"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitDecision('confirmed_scam')}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              <ShieldAlert className="h-4 w-4" />
              Confirm: It's a Scam — Hang Up!
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitDecision('marked_safe')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              Verified Safe
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
