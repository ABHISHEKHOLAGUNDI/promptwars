import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  MessageCircleReply,
  PhoneCall,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CoolingOffTimer } from './CoolingOffTimer';
import type { AnalysisResult, FamilyVerificationRecord } from '../types';

interface Props {
  result: AnalysisResult;
  simpleMode?: boolean;
  onFamilyCreated?: () => void;
}

export function AnalysisReport({ result, simpleMode = false, onFamilyCreated }: Props) {
  const [copiedScriptIdx, setCopiedScriptIdx] = useState<number | null>(null);
  const [copiedComplaint, setCopiedComplaint] = useState(false);
  const [showForensics, setShowForensics] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [speaking, setSpeaking] = useState(false);
  const [deterrentSpeaking, setDeterrentSpeaking] = useState(false);

  // Live follow-up scammer rebuttal coach state
  const [followUpInput, setFollowUpInput] = useState('');
  const [rebuttalLoading, setRebuttalLoading] = useState(false);
  const [rebuttal, setRebuttal] = useState<{
    realityTruth: string;
    sayNow: string;
    nextAction: string;
  } | null>(null);

  // Family co-pilot check-in state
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
    setCheckedSteps({});
    setRebuttal(null);
    setFollowUpInput('');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      setDeterrentSpeaking(false);
    }
  }, [result.checkId, result.scamCategory]);

  // Poll live status once a family check-in is active and pending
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
        // Silent retry on transient network error
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [familyRecord]);

  const theme =
    result.riskLevel === 'HIGH_RISK'
      ? {
          bg: 'bg-rose-50 border-rose-300',
          badge: 'bg-rose-600 text-white',
          text: 'text-rose-900',
          subtext: 'text-rose-800',
          bar: 'bg-rose-600',
          Icon: ShieldAlert,
          label: 'HIGH SCAM RISK — STOP & HANG UP',
        }
      : result.riskLevel === 'SUSPICIOUS'
        ? {
            bg: 'bg-amber-50 border-amber-300',
            badge: 'bg-amber-600 text-white',
            text: 'text-amber-950',
            subtext: 'text-amber-900',
            bar: 'bg-amber-500',
            Icon: AlertTriangle,
            label: 'SUSPICIOUS — PAUSE & VERIFY',
          }
        : {
            bg: 'bg-emerald-50 border-emerald-300',
            badge: 'bg-emerald-600 text-white',
            text: 'text-emerald-950',
            subtext: 'text-emerald-900',
            bar: 'bg-emerald-600',
            Icon: ShieldCheck,
            label: 'LOW SCAM RISK',
          };

  const VerdictIcon = theme.Icon;

  function toggleSpeak() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const scriptText = [
      result.headline,
      result.calmSummary,
      'What to do right now:',
      ...result.actionSteps.map((s, idx) => `Step ${idx + 1}: ${s}`),
      result.realityCheck,
    ].join('. ');
    const utterance = new SpeechSynthesisUtterance(scriptText);
    utterance.rate = 0.94;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    setDeterrentSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function toggleSpeakerphoneDeterrent() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (deterrentSpeaking) {
      window.speechSynthesis.cancel();
      setDeterrentSpeaking(false);
      return;
    }
    const deterrentText =
      'Warning. This call is being screened by PauseFirst Fraud Shield. Official agencies never demand immediate UPI transfers, remote access, or secrecy. Please provide your official department callback number. Ending call now.';
    const utterance = new SpeechSynthesisUtterance(deterrentText);
    utterance.rate = 0.94;
    utterance.pitch = 0.95;
    utterance.onend = () => setDeterrentSpeaking(false);
    utterance.onerror = () => setDeterrentSpeaking(false);
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setDeterrentSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function speakSingleScript(scriptText: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    const utterance = new SpeechSynthesisUtterance(scriptText);
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  async function copyScript(idx: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScriptIdx(idx);
      setTimeout(() => setCopiedScriptIdx(null), 2000);
    } catch {
      // Ignore clipboard permission failure
    }
  }

  async function askFollowUpRebuttal(promptText?: string) {
    const query = (promptText ?? followUpInput).trim();
    if (query.length < 2) return;
    setFollowUpInput(query);
    setRebuttalLoading(true);
    try {
      const res = await fetch('/api/rebuttal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scamCategory: result.scamCategory,
          originalSummary: result.calmSummary,
          scammerFollowUp: query,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        realityTruth: string;
        sayNow: string;
        nextAction: string;
      };
      setRebuttal(data);
    } catch {
      // Silent ignore
    } finally {
      setRebuttalLoading(false);
    }
  }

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

  async function copyComplaintDraft() {
    const urls = result.urlInspections.map((u) => u.url).join(', ') || 'None';
    const draft = [
      'PAUSEFIRST AI — CYBERCRIME INCIDENT SUMMARY (1930 / cybercrime.gov.in)',
      `Check ID: ${result.checkId}`,
      `Timestamp (UTC): ${result.analyzedAt}`,
      `Suspected Scam Category: ${result.scamCategory}`,
      `Risk Score: ${result.riskScore}/100 (${result.riskLevel})`,
      `Suspect URLs: ${urls}`,
      `Key Red Flags:\n- ${result.whyItIsATrap.join('\n- ')}`,
      result.extractedText ? `Extracted Screenshot Text:\n${result.extractedText.slice(0, 600)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(draft);
      setCopiedComplaint(true);
      setTimeout(() => setCopiedComplaint(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  }

  const verifyUrl = familyRecord
    ? `${window.location.origin}/verify/${familyRecord.id}`
    : '';

  const whatsappShareHref = familyRecord
    ? `https://wa.me/?text=${encodeURIComponent(
        `PauseFirst Scam Check: ${familyRecord.userLabel} is checking a ${familyRecord.scamCategory} (${familyRecord.riskScore}/100 risk). Please verify here right now: ${verifyUrl}`,
      )}`
    : '#';

  const activeTactics = result.tactics.filter((t) => t.score > 0);
  const tacticMap = new Map(result.tactics.map((t) => [t.id, t]));
  const authorityTactic = tacticMap.get('authority');
  const urgencyTactic = tacticMap.get('urgency');
  const secrecyTactic = tacticMap.get('secrecy');
  const emotionalTactic = tacticMap.get('emotional');
  const coercionTactic = tacticMap.get('coercion');

  const hookAnatomyBars = [
    {
      label: 'Authority Impersonation',
      example: authorityTactic?.matches[0] ?? 'e.g., CBI / Bank / TRAI / Meesho',
      score: authorityTactic?.score ?? 0,
    },
    {
      label: 'Artificial Urgency',
      example: urgencyTactic?.matches[0] ?? 'e.g., "30 minutes", "Immediate arrest"',
      score: urgencyTactic?.score ?? 0,
    },
    {
      label: 'Isolation / Secrecy',
      example:
        secrecyTactic?.matches[0] ??
        emotionalTactic?.matches[0] ??
        'e.g., "Don\'t tell family", "Stay on line"',
      score: Math.max(secrecyTactic?.score ?? 0, emotionalTactic?.score ?? 0),
    },
    {
      label: 'Asset Extraction',
      example: coercionTactic?.matches[0] ?? 'e.g., UPI QR, OTP, AnyDesk, *401*',
      score: coercionTactic?.score ?? 0,
    },
  ];

  return (
    <section className="space-y-6" aria-live="polite">
      {/* Main Verdict Card */}
      <div className={`rounded-2xl border-2 p-6 shadow-sm ${theme.bg}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className={`rounded-xl p-3 ${theme.badge} shrink-0`}>
              <VerdictIcon className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide ${theme.badge}`}>
                  {theme.label}
                </span>
                <span className="inline-flex items-center rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
                  Risk Score: {result.riskScore}/100
                </span>
                {result.aiPowered && (
                  <span className="inline-flex items-center rounded-full bg-slate-900/10 px-2.5 py-1 text-xs font-semibold text-slate-800">
                    {result.aiModel?.includes('gpt-4.1')
                      ? 'GPT-4.1 Fraud Shield'
                      : result.aiModel?.startsWith('openai/')
                        ? 'OpenAI Fraud Shield'
                        : 'Edge AI Verified'}
                  </span>
                )}
              </div>
              <h2 className={`mt-2 font-extrabold tracking-tight ${simpleMode ? 'text-2xl sm:text-3xl' : 'text-2xl'} ${theme.text}`}>
                {result.headline}
              </h2>
              <p className={`mt-2 leading-relaxed ${simpleMode ? 'text-base sm:text-lg font-medium' : 'text-base'} ${theme.subtext}`}>
                {result.calmSummary}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            {result.riskLevel !== 'LIKELY_SAFE' && (
              <button
                type="button"
                aria-pressed={deterrentSpeaking}
                onClick={toggleSpeakerphoneDeterrent}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold shadow-sm transition ${
                  deterrentSpeaking
                    ? 'bg-slate-900 text-white'
                    : 'bg-rose-600 text-white hover:bg-rose-700'
                }`}
              >
                {deterrentSpeaking ? (
                  <VolumeX className="h-4 w-4 text-rose-300" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                {deterrentSpeaking
                  ? 'Stop Deterrent Voice'
                  : 'Play Shield Voice on Speakerphone'}
              </button>
            )}
            <button
              type="button"
              aria-pressed={speaking}
              onClick={toggleSpeak}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm border border-slate-200 hover:bg-slate-100 transition"
            >
              {speaking ? <VolumeX className="h-4 w-4 text-rose-600" /> : <Volume2 className="h-4 w-4 text-indigo-600" />}
              {speaking ? 'Stop Voice' : 'Listen Calmly'}
            </button>
          </div>
        </div>

        {/* Risk Meter Bar */}
        <div className="mt-5">
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/80 border border-slate-200">
            <div
              className={`h-full transition-all duration-500 ${theme.bar}`}
              style={{ width: `${Math.max(6, result.riskScore)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 60-Second Cooling-Off Shield Timer */}
      <CoolingOffTimer checkId={result.checkId} riskLevel={result.riskLevel} />

      {/* Stage 02: Visual Hook Anatomy Meter */}
      {!simpleMode && (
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
              {hookAnatomyBars.filter((b) => b.score > 0).length} / 4 levers active
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {hookAnatomyBars.map((bar) => {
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
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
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
      )}

      {/* What To Do Right Now + Official Reality Check */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">What To Do Right Now</h3>
          <ol className="mt-4 space-y-3">
            {result.actionSteps.map((step, index) => (
              <li key={index} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <span className="text-sm font-medium leading-relaxed text-slate-800">{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-xl bg-indigo-50 p-4 border border-indigo-100">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">Official Reality Check</p>
            <p className="mt-1 text-sm font-medium leading-relaxed text-indigo-950">{result.realityCheck}</p>
          </div>

          {result.verifyChecklist && result.verifyChecklist.length > 0 && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                5-Second Verification Checklist (Tap to Confirm)
              </p>
              <div className="mt-2.5 space-y-2">
                {result.verifyChecklist.map((item, idx) => {
                  const done = Boolean(checkedSteps[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition ${
                        done
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Say This Exact Reply + Red Flags */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Say or Reply With This Exact Script</h3>
            <p className="mt-1 text-sm text-slate-600">Read this aloud calmly or copy-paste it before ending the chat.</p>
            <div className="mt-4 space-y-3">
              {result.sayThisScripts.map((script, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold leading-relaxed text-slate-900">"{script}"</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyScript(idx, script)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100"
                    >
                      {copiedScriptIdx === idx ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Script
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakSingleScript(script)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Play Aloud
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">
              {result.riskLevel === 'LIKELY_SAFE' ? 'Why It Looks Safe' : 'Detected Red Flags'}
            </h3>
            <ul className="mt-3 space-y-2">
              {result.whyItIsATrap.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      result.riskLevel === 'LIKELY_SAFE' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Live Follow-Up Rebuttal Coach (Active during ongoing high-risk/suspicious call) */}
      {result.riskLevel !== 'LIKELY_SAFE' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-rose-600 p-2.5 text-white shrink-0">
              <MessageCircleReply className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Still on the call? What is the caller threatening right now?
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Tap or type their latest threat to get an instant 10-second counter-truth &amp; reply to break their pressure.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'They say police van is coming in 15 minutes',
              'They refuse to give our Family Safe-Word',
              'They say my bank account freezes if I hang up',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={rebuttalLoading}
                onClick={() => void askFollowUpRebuttal(chip)}
                className="rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 transition"
              >
                &ldquo;{chip}&rdquo;
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={followUpInput}
              onChange={(e) => setFollowUpInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void askFollowUpRebuttal();
              }}
              placeholder='Type what they just said (e.g., "They told me not to tell my son")...'
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void askFollowUpRebuttal()}
              disabled={rebuttalLoading || followUpInput.trim().length < 2}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {rebuttalLoading ? 'Thinking...' : 'Counter'}
            </button>
          </div>

          {rebuttal && (
            <div className="rounded-xl border border-rose-200 bg-white p-4 space-y-2.5">
              <p className="text-xs font-bold text-rose-800">
                Reality Check: <span className="font-semibold text-slate-800">{rebuttal.realityTruth}</span>
              </p>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">Say right now: &ldquo;{rebuttal.sayNow}&rdquo;</p>
                <button
                  type="button"
                  onClick={() => speakSingleScript(rebuttal.sayNow)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Play Aloud
                </button>
              </div>
              <p className="text-xs font-bold text-emerald-800">Next action: {rebuttal.nextAction}</p>
            </div>
          )}
        </div>
      )}

      {/* Verified Official Channels vs Scammer Claim */}
      {result.officialMatches && result.officialMatches.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-emerald-700" />
            <h3 className="text-lg font-bold text-slate-900">
              Verified Official Channels (Always Check Here Instead)
            </h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.officialMatches.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-emerald-200 bg-white p-4">
                <p className="text-sm font-extrabold text-slate-900">{item.entity}</p>
                <p className="mt-1.5 text-xs text-slate-600">
                  Official Website:{' '}
                  <span className="font-bold text-emerald-700">{item.officialDomain}</span>
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  Official Helpline:{' '}
                  <span className="font-bold text-slate-900">{item.officialHelpline}</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{item.verificationRule}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Detailed Forensics (Hidden in Parent Simple Mode) */}
      {!simpleMode && (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowForensics((prev) => !prev)}
            className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Detailed Forensic Evidence ({activeTactics.length} of 5 hook triggers
                {result.urlInspections.length > 0 ? ` • ${result.urlInspections.length} link checked` : ''})
              </h3>
              <p className="text-xs text-slate-500">
                Psychological hook scores, live DNS inspection, and screenshot OCR details.
              </p>
            </div>
            {showForensics ? (
              <ChevronUp className="h-5 w-5 text-slate-500 shrink-0" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-500 shrink-0" />
            )}
          </button>

          {showForensics && (
            <div className="space-y-6 border-t border-slate-200 p-6">
              {result.matchedPatterns && result.matchedPatterns.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-sm font-bold text-slate-900">
                    Matched Threat Intelligence Signatures (RAG Dataset)
                  </h4>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {result.matchedPatterns.map((pat) => (
                      <div
                        key={pat.id}
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          pat.expectedLevel === 'HIGH_RISK'
                            ? 'border-rose-200 bg-rose-50 text-rose-900'
                            : pat.expectedLevel === 'SUSPICIOUS'
                              ? 'border-amber-200 bg-amber-50 text-amber-900'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        }`}
                      >
                        <div className="font-bold">
                          {pat.title} ({Math.round(pat.similarity * 100)}% match)
                        </div>
                        <div className="mt-0.5 text-[11px] opacity-80">
                          Matched cues: {pat.matchedTerms.join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(result.extractedText || (result.imageFindings && result.imageFindings.length > 0)) && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
                  <h4 className="text-sm font-bold text-slate-900">Screenshot OCR &amp; Visual Scam Inspection</h4>
                  {result.imageFindings && result.imageFindings.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {result.imageFindings.map((finding, idx) => (
                        <li key={idx} className="text-xs font-semibold text-rose-800">
                          • {finding}
                        </li>
                      ))}
                    </ul>
                  )}
                  {result.extractedText && (
                    <div className="mt-3 rounded-lg border border-indigo-100 bg-white p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Text Read From Screenshot
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                        {result.extractedText}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-sm font-bold text-slate-900">5 Psychological &ldquo;Hook&rdquo; Triggers</h4>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {result.tactics.map((tactic) => {
                    const active = tactic.score > 0;
                    return (
                      <div
                        key={tactic.id}
                        className={`rounded-xl border p-3.5 ${
                          active ? 'border-rose-200 bg-rose-50/70' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{tactic.label}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                              active ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {tactic.score}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600">{tactic.description}</p>
                        {tactic.matches.length > 0 && (
                          <p className="mt-2 text-xs font-semibold text-rose-800 break-words">
                            {tactic.matches[0]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {result.urlInspections.length > 0 && (
                <div>
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-indigo-600" />
                    <h4 className="text-sm font-bold text-slate-900">Link &amp; Live DNS Forensics</h4>
                  </div>
                  <div className="mt-3 space-y-3">
                    {result.urlInspections.map((u, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <code className="text-sm font-bold text-slate-900 break-all">{u.hostname}</code>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              u.isOfficialAllowlisted
                                ? 'bg-emerald-100 text-emerald-800'
                                : u.riskFlags.length > 0
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {u.isOfficialAllowlisted
                              ? 'Official Allowlisted Domain'
                              : u.riskFlags.length > 0
                                ? 'Suspicious Lookalike / Phishing Flags'
                                : 'Unverified External Domain'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          DNS Status: <span className="font-semibold text-slate-700">{u.dnsStatus}</span>
                          {u.dnsRecords.length > 0 ? ` (${u.dnsRecords.join(', ')})` : ''}
                        </p>
                        {u.riskFlags.length > 0 && (
                          <ul className="mt-2 space-y-1">
                            {u.riskFlags.map((flag, fIdx) => (
                              <li key={fIdx} className="text-xs font-semibold text-rose-700">
                                • {flag}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Pause & Ask My Family Co-Pilot (D1 Live Check-In) */}
      <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-indigo-600 p-2.5 text-white shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Pause & Ask My Family (Live Verification)</h3>
            <p className="mt-1 text-sm text-slate-600">
              Scammers isolate you on purpose. Create a 1-tap check-in link so a trusted family member can review this alert and confirm whether to hang up.
            </p>
          </div>
        </div>

        {!familyRecord ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Who is checking?</label>
              <input
                type="text"
                value={userLabel}
                onChange={(e) => setUserLabel(e.target.value)}
                placeholder="e.g., Dad, Priya"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Caller / Sender claimed to be</label>
              <input
                type="text"
                value={claimedIdentity}
                onChange={(e) => setClaimedIdentity(e.target.value)}
                placeholder="e.g., CBI Officer / SBI Bank"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Family Safe-Word Hint (optional)</label>
              <input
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
                <Share2 className="h-4 w-4" />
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
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  FAMILY VERIFIED: SAFE
                </span>
              )}
            </div>

            {familyRecord.responderName && (
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-sm">
                <p className="font-semibold text-slate-900">
                  Response from {familyRecord.responderName}:
                </p>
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
                <Share2 className="h-3.5 w-3.5" />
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
                    // Ignore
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
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Official Helplines + 1930 Complaint Export */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-slate-900">Verified Official Helplines</h3>
          </div>
          <button
            type="button"
            onClick={copyComplaintDraft}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 transition"
          >
            {copiedComplaint ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied 1930 Incident Summary
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5 text-indigo-600" />
                Copy 1930 / cybercrime.gov.in Report
              </>
            )}
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {result.helplines.map((item, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{item.label}</p>
              {item.value.startsWith('http') ? (
                <a
                  href={item.value}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-base font-extrabold text-indigo-700 hover:underline break-all"
                >
                  {item.value.replace('https://', '')}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : (
                <a href={`tel:${item.value}`} className="mt-1 block text-xl font-extrabold text-rose-700 hover:underline">
                  {item.value}
                </a>
              )}
              <p className="mt-1.5 text-xs text-slate-600">{item.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
