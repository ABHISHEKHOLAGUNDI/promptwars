import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Share2, Users } from 'lucide-react';
import type { AnalysisResult, FamilyVerificationRecord } from '../types';

interface Props {
  result: AnalysisResult;
  onFamilyCreated?: () => void;
}

/**
 * Real-time Cloudflare D1 family verification card allowing a trusted relative to confirm a scam via WhatsApp.
 */
export function FamilyCheckInCard({ result, onFamilyCreated }: Props) {
  const [userLabel, setUserLabel] = useState('Mom / Dad');
  const [claimedIdentity, setClaimedIdentity] = useState(result.scamCategory);
  const [safeWordHint, setSafeWordHint] = useState('');
  const [creatingCheck, setCreatingCheck] = useState(false);
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [familyRecord, setFamilyRecord] = useState<FamilyVerificationRecord | null>(null);
  const [copiedFamilyLink, setCopiedFamilyLink] = useState(false);

  useEffect(() => {
    setClaimedIdentity(result.scamCategory);
    setFamilyRecord(null);
    setFamilyError(null);
  }, [result.checkId, result.scamCategory]);

  useEffect(() => {
    if (!familyRecord || familyRecord.status !== 'pending') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/family-checks/${familyRecord.id}`);
        if (!res.ok) return;
        const data = (await res.json()) as { record?: FamilyVerificationRecord };
        if (data.record) {
          setFamilyRecord(data.record);
        }
      } catch {
        // Silent retry on transient polling failure
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [familyRecord]);

  async function handleCreateFamilyCheck() {
    setCreatingCheck(true);
    setFamilyError(null);
    try {
      const res = await fetch('/api/family-checks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLabel: userLabel.trim() || 'Family Member',
          claimedIdentity: claimedIdentity.trim() || result.scamCategory,
          scamCategory: result.scamCategory,
          riskScore: result.riskScore,
          riskLevel: result.riskLevel,
          safeWordHint: safeWordHint.trim() || undefined,
          summary: result.calmSummary,
          redFlags: result.whyItIsATrap.slice(0, 5),
        }),
      });
      const data = (await res.json()) as {
        record?: FamilyVerificationRecord;
        error?: string;
      };
      if (!res.ok || !data.record) {
        throw new Error(data.error ?? 'Could not create family check-in.');
      }
      setFamilyRecord(data.record);
      onFamilyCreated?.();
    } catch (err) {
      setFamilyError(err instanceof Error ? err.message : 'Unable to create family check-in.');
    } finally {
      setCreatingCheck(false);
    }
  }

  const verifyUrl = familyRecord ? `${window.location.origin}/verify/${familyRecord.id}` : '';
  const whatsappShareHref = familyRecord
    ? `https://wa.me/?text=${encodeURIComponent(
        `PauseFirst Scam Check: ${familyRecord.userLabel} is checking a ${familyRecord.scamCategory} (${familyRecord.riskScore}/100 risk). Please verify here right now: ${verifyUrl}`,
      )}`
    : '#';

  return (
    <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-indigo-600 p-2.5 text-white shrink-0">
          <Users className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">Pause &amp; Ask My Family (Live Verification)</h3>
          <p className="mt-1 text-sm text-slate-600">
            Scammers isolate you on purpose. Create a 1-tap check-in link so a trusted family member can review this alert and confirm whether to hang up.
          </p>
        </div>
      </div>

      {!familyRecord ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="family-user-label" className="block text-xs font-semibold text-slate-700">
              Who is checking?
            </label>
            <input
              id="family-user-label"
              type="text"
              value={userLabel}
              onChange={(e) => setUserLabel(e.target.value)}
              placeholder="e.g., Dad, Priya"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="family-claimed-id" className="block text-xs font-semibold text-slate-700">
              Caller / Sender claimed to be
            </label>
            <input
              id="family-claimed-id"
              type="text"
              value={claimedIdentity}
              onChange={(e) => setClaimedIdentity(e.target.value)}
              placeholder="e.g., CBI Officer / SBI Bank"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="family-safeword-hint" className="block text-xs font-semibold text-slate-700">
              Family Safe-Word Hint (optional)
            </label>
            <input
              id="family-safeword-hint"
              type="text"
              value={safeWordHint}
              onChange={(e) => setSafeWordHint(e.target.value)}
              placeholder="e.g., First pet name"
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleCreateFamilyCheck}
              disabled={creatingCheck}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {creatingCheck ? 'Creating Live Check-In...' : 'Create 1-Tap Family Check-In Link'}
            </button>
            {familyError && <span className="text-xs font-semibold text-rose-700">{familyError}</span>}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-indigo-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">Live Check-In ID: {familyRecord.id}</span>
            {familyRecord.status === 'pending' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Waiting for family reply (auto-refreshing)...
              </span>
            )}
            {familyRecord.status === 'confirmed_scam' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">
                FAMILY CONFIRMED: SCAM — HANG UP NOW
              </span>
            )}
            {familyRecord.status === 'marked_safe' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                FAMILY VERIFIED: SAFE
              </span>
            )}
          </div>

          {familyRecord.responderName && (
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-sm">
              <p className="font-semibold text-slate-900">Response from {familyRecord.responderName}:</p>
              <p className="mt-0.5 text-slate-700">
                {familyRecord.responderNote || 'Confirmed via PauseFirst Family Co-Pilot.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Send via WhatsApp
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(verifyUrl);
                  setCopiedFamilyLink(true);
                  setTimeout(() => setCopiedFamilyLink(false), 2000);
                } catch {
                  // Clipboard permission may be blocked in non-HTTPS contexts
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {copiedFamilyLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedFamilyLink ? 'Link Copied' : 'Copy Check-In Link'}
            </button>
            <a
              href={`/verify/${familyRecord.id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              Open Family View
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
