import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Eye,
  Hand,
  ImagePlus,
  Link2,
  Mic,
  MicOff,
  Radio,
  Shield,
  ShieldAlert,
  ShieldOff,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { SCAM_SCENARIOS } from '../data/scenarios';
import type { AnalysisResult, AnalyzeMode } from '../types';

const AnalysisReport = lazy(() =>
  import('../components/AnalysisReport').then((m) => ({ default: m.AnalysisReport })),
);
const EmergencyFreezePanel = lazy(() =>
  import('../components/EmergencyFreezePanel').then((m) => ({ default: m.EmergencyFreezePanel })),
);
const LiveCallSimulator = lazy(() =>
  import('../components/LiveCallSimulator').then((m) => ({ default: m.LiveCallSimulator })),
);
const PanicTriagePanel = lazy(() =>
  import('../components/PanicTriagePanel').then((m) => ({ default: m.PanicTriagePanel })),
);

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type WorkspaceTab = 'check' | 'panic_triage' | 'link_upi' | 'emergency_freeze';

const LIVE_RADAR_RULES: { id: string; label: string; regex: RegExp }[] = [
  { id: 'urgency', label: 'Urgency / Deadline', regex: /\b(within\s*\d+|immediately|right now|last warning|arrest warrant|account.*block|turant|band ho jayega)\b/i },
  { id: 'secrecy', label: 'Isolation / Secrecy', regex: /\b(do not hang up|don't hang up|keep camera|tell anyone|secret|confidential|mat batana)\b/i },
  { id: 'authority', label: 'Authority Spoofing', regex: /\b(cbi|digital arrest|cyber\s*crime|police|rbi|customs|trai|fedex|kyc)\b/i },
  { id: 'coercion', label: 'Money / Safe Account / QR / AnyDesk', regex: /\b(safe account|transfer\s*(money|rs|inr|₹)|pay\s*\*?(?:rs\.?|inr|₹)\s*[\d,.]+|via\s*upi|scan(?:ning)?\s*(?:the\s*)?qr|upi\s*pin|share\s*(your\s*)?(bank|card|cvv)\s*(otp|pin)|anydesk|teamviewer|\.apk|\*401\*|registration fee)\b/i },
  { id: 'emotional', label: 'Relative Emergency', regex: /\b(accident|hospital|new number|phone.*broken|don't tell mom)\b/i },
];

const JUDGE_DEMO_IDS = ['digital-arrest', 'voice-clone', 'blinkit-qr', 'safe-uber'];
const SECONDARY_EXAMPLE_IDS = ['meesho-cod', 'bank-kyc', 'safe-bank'];

/**
 * Primary Stage 02 ("The Hook") scam interruption workspace with lazy-loaded panels,
 * debounced live hook detection, and AbortController request cancellation.
 */
export function HomePage() {
  const [tab, setTab] = useState<WorkspaceTab>('check');
  const [text, setText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [debouncedInput, setDebouncedInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [simpleMode, setSimpleMode] = useState(false);
  const [showSimulator, setShowSimulator] = useState(false);

  const [loading, setLoading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const micAutoCheckTimerRef = useRef<number | null>(null);
  const lastAutoCheckedRef = useRef<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // 300ms debounce on live text/URL radar evaluation
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedInput(`${text} ${urlInput}`.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text, urlInput]);

  const liveRadarHits = useMemo(() => {
    if (debouncedInput.length < 4) return [];
    return LIVE_RADAR_RULES.filter((rule) => rule.regex.test(debouncedInput));
  }, [debouncedInput]);

  const judgeDemos = useMemo(
    () => SCAM_SCENARIOS.filter((s) => JUDGE_DEMO_IDS.includes(s.id)),
    [],
  );
  const secondaryExamples = useMemo(
    () => SCAM_SCENARIOS.filter((s) => SECONDARY_EXAMPLE_IDS.includes(s.id)),
    [],
  );

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      abortControllerRef.current?.abort();
      if (micAutoCheckTimerRef.current) {
        window.clearTimeout(micAutoCheckTimerRef.current);
      }
    };
  }, []);

  const runCheck = useCallback(
    async (
      overrideText?: string,
      overrideMode?: AnalyzeMode,
      overrideUrl?: string,
      overrideImage?: string | null,
    ) => {
      const payloadText = (overrideText ?? text).trim();
      const payloadUrl = (overrideUrl ?? urlInput).trim();
      const payloadImage = overrideImage === undefined ? imageDataUrl : overrideImage;
      const payloadMode: AnalyzeMode =
        overrideMode ?? (tab === 'link_upi' ? (payloadUrl ? 'link' : 'upi') : 'call');

      if (payloadText.length < 3 && payloadUrl.length < 4 && !payloadImage) {
        setError('Paste a message, type what the caller said, enter a link, or attach a screenshot.');
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: payloadText,
            mode: payloadMode,
            url: payloadUrl || undefined,
            imageDataUrl: payloadImage || undefined,
          }),
        });
        const data = (await res.json()) as AnalysisResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error ?? 'Analysis failed.');
        }
        setResult(data);
        window.setTimeout(() => {
          reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to analyze right now.');
      } finally {
        if (abortControllerRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [text, urlInput, imageDataUrl, tab],
  );

  // Auto-analyze live speakerphone speech after brief pause
  useEffect(() => {
    if (!listening) return;
    const trimmed = text.trim();
    if (trimmed.length < 24 || trimmed === lastAutoCheckedRef.current) return;

    if (micAutoCheckTimerRef.current) {
      window.clearTimeout(micAutoCheckTimerRef.current);
    }
    micAutoCheckTimerRef.current = window.setTimeout(() => {
      lastAutoCheckedRef.current = trimmed;
      void runCheck(trimmed, 'call', '', null);
    }, 1500);

    return () => {
      if (micAutoCheckTimerRef.current) {
        window.clearTimeout(micAutoCheckTimerRef.current);
      }
    };
  }, [listening, text, runCheck]);

  const compressAndAttachImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, or WebP screenshot.');
      return;
    }
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) return;

      const img = new Image();
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setImageDataUrl(rawUrl);
          setImageName(file.name);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImageDataUrl(canvas.toDataURL('image/jpeg', 0.85));
        setImageName(file.name || 'Pasted screenshot');
      };
      img.onerror = () => {
        setError('Could not read that image. Try another PNG or JPG screenshot.');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleAudioUpload = useCallback(
    async (file: File) => {
      setTranscribing(true);
      setError(null);
      try {
        const form = new FormData();
        form.append('audio', file);
        const res = await fetch('/api/transcribe', { method: 'POST', body: form });
        const data = (await res.json()) as { text?: string; error?: string };
        if (!res.ok || !data.text) {
          throw new Error(data.error ?? 'Could not transcribe audio clip.');
        }
        setTab('check');
        setText(data.text);
        await runCheck(data.text, 'call', urlInput, imageDataUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to transcribe audio right now.');
      } finally {
        setTranscribing(false);
      }
    },
    [runCheck, urlInput, imageDataUrl],
  );

  const toggleMicrophone = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Live speakerphone mic works in Chrome or Edge. You can also upload a voice note or paste text.');
      return;
    }

    setError(null);
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += `${event.results[i][0].transcript} `;
      }
      setText(transcript.trim());
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }, [listening]);

  const speakCalmPanicGuide = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(
      'Take a slow breath. You are safe. Real police, CBI, and banks never keep you on a video call or ask for money to prove your innocence. Hang up right now and verify here.',
    );
    msg.rate = 0.92;
    window.speechSynthesis.speak(msg);
  }, []);

  const triggerScenario = useCallback(
    (scenarioId: string) => {
      const scenario = SCAM_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) return;
      setTab(scenario.url ? 'link_upi' : 'check');
      setText(scenario.text);
      setUrlInput(scenario.url ?? '');
      setImageDataUrl(null);
      setImageName(null);
      void runCheck(scenario.text, scenario.mode, scenario.url ?? '', null);
    },
    [runCheck],
  );

  const handlePanicSubmit = useCallback(
    (triageText: string, triageMode: AnalyzeMode) => {
      setText(triageText);
      void runCheck(triageText, triageMode, '', null);
    },
    [runCheck],
  );

  const handleSimulationComplete = useCallback(
    (transcript: string, simMode: AnalyzeMode) => {
      setTab('check');
      setText(transcript);
      setUrlInput('');
      setImageDataUrl(null);
      void runCheck(transcript, simMode, '', null);
    },
    [runCheck],
  );

  const handleValidationError = useCallback((msg: string) => setError(msg), []);
  const handleClearError = useCallback(() => setError(null), []);

  return (
    <div className="space-y-6">
      {/* Calm High-Trust Hero */}
      <section className="rounded-3xl bg-slate-900 px-6 py-6 text-white shadow-sm sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Stop Scams Before Any Money or OTP Is Lost
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Someone pressuring you right now? Pause first.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Real Police, CBI, and Banks never hold video trials, forbid you from telling family, or ask for &ldquo;safe account&rdquo; transfers. Check any call, message, screenshot, or link in 5 seconds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={speakCalmPanicGuide}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition"
            >
              <Volume2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
              Hear Calm Guide
            </button>
            <button
              type="button"
              aria-pressed={simpleMode}
              onClick={() => setSimpleMode((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition ${
                simpleMode
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              {simpleMode ? 'Simple Mode: ON' : 'Parent Simple Mode'}
            </button>
            <button
              type="button"
              aria-pressed={showSimulator}
              onClick={() => setShowSimulator((s) => !s)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 transition ${
                showSimulator
                  ? 'bg-rose-600 text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Radio className="h-4 w-4" aria-hidden="true" />
              {showSimulator ? 'Hide Live Demo' : 'Live Call Demo'}
            </button>
          </div>
        </div>
      </section>

      {/* Prominent 1-Click Judge Attack Simulator Strip */}
      <section className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm" aria-label="1-Click Demo Scenarios">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-rose-600 animate-pulse" aria-hidden="true" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Test Live Scam Scenarios (1-Click Demo)
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Instant real-time test — includes safe calibration check
          </span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {judgeDemos.map((scenario) => {
            const isSafe = scenario.id.startsWith('safe-');
            return (
              <button
                key={scenario.id}
                type="button"
                disabled={loading}
                onClick={() => triggerScenario(scenario.id)}
                className={`flex flex-col items-start justify-between gap-1.5 rounded-xl border p-3 text-left transition disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  isSafe
                    ? 'border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100/80'
                    : 'border-rose-200 bg-rose-50/60 hover:bg-rose-100/70'
                }`}
              >
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                    isSafe ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {isSafe ? 'Zero-False-Positive Test' : scenario.badge}
                </span>
                <span className="text-xs font-extrabold text-slate-900">{scenario.title}</span>
              </button>
            );
          })}
        </div>
      </section>

      {showSimulator && (
        <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">Loading simulator...</div>}>
          <LiveCallSimulator onSimulationComplete={handleSimulationComplete} />
        </Suspense>
      )}

      {/* Single Focused Workspace Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 space-y-5">
        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5" role="tablist" aria-label="Shield modes">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'check'}
            onClick={() => setTab('check')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
              tab === 'check' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Call / Message / Screenshot
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'panic_triage'}
            onClick={() => setTab('panic_triage')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
              tab === 'panic_triage' ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
            Can&apos;t Type? 2-Tap Panic Check
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'link_upi'}
            onClick={() => setTab('link_upi')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
              tab === 'link_upi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            Check Link / UPI / Job
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'emergency_freeze'}
            onClick={() => setTab('emergency_freeze')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
              tab === 'emergency_freeze'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-amber-800 hover:bg-amber-50'
            }`}
          >
            <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
            Already Clicked / Paid?
          </button>
        </div>

        {tab === 'emergency_freeze' ? (
          <Suspense fallback={<div className="p-4 text-xs text-slate-500">Loading emergency freeze protocol...</div>}>
            <EmergencyFreezePanel />
          </Suspense>
        ) : tab === 'panic_triage' ? (
          <Suspense fallback={<div className="p-4 text-xs text-slate-500">Loading 2-tap panic triage...</div>}>
            <PanicTriagePanel
              loading={loading}
              error={error}
              onValidationError={handleValidationError}
              onClearError={handleClearError}
              onSubmit={handlePanicSubmit}
            />
          </Suspense>
        ) : (
          <div className="space-y-4">
            {tab === 'link_upi' && (
              <div>
                <label htmlFor="url-input" className="block text-sm font-bold text-slate-900">
                  Paste suspicious website, KYC link, or `.apk` URL
                </label>
                <input
                  id="url-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://sbi-kyc-update-verify.xyz"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="scam-input" className="text-sm font-bold text-slate-900">
                  {tab === 'link_upi'
                    ? 'Add context (UPI request, job fee, parcel message — optional if link entered)'
                    : 'Paste message, type what the caller said, or attach audio / screenshot'}
                </label>

                {tab === 'check' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={audioInputRef}
                      type="file"
                      aria-label="Upload call recording or WhatsApp voice note"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleAudioUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      aria-label="Upload scam screenshot or UPI QR code"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) compressAndAttachImage(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      aria-pressed={listening}
                      onClick={toggleMicrophone}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                        listening
                          ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {listening ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />}
                      {listening ? 'Stop Mic' : 'Speakerphone Mic'}
                    </button>
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      disabled={transcribing}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <AudioLines className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      {transcribing ? 'Transcribing...' : 'Voice Note'}
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      Screenshot / QR
                    </button>
                  </div>
                )}
              </div>

              <textarea
                id="scam-input"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onPaste={(e) => {
                  const items = e.clipboardData?.items;
                  if (!items) return;
                  for (let i = 0; i < items.length; i += 1) {
                    if (items[i].type.startsWith('image/')) {
                      const file = items[i].getAsFile();
                      if (file) compressAndAttachImage(file);
                      break;
                    }
                  }
                }}
                placeholder={
                  tab === 'link_upi'
                    ? 'Example: "Join Telegram task group, pay Rs. 1,000 refundable registration fee via UPI or install salary.apk..."'
                    : 'Example: "This is CBI Cyber Cell. Your Aadhaar parcel has drugs. Stay on video call, tell nobody, send Rs. 50,000..." (or paste a screenshot here with Ctrl+V / Cmd+V)'
                }
                className={`mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 p-4 leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none ${
                  simpleMode ? 'text-base' : 'text-sm'
                }`}
              />
            </div>

            {imageDataUrl && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded screenshot preview"
                    className="h-12 w-12 rounded-lg object-cover border border-slate-300 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">{imageName ?? 'Screenshot attached'}</p>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      Ready for Vision OCR &amp; fake-notice inspection
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(null);
                    setImageName(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            )}

            {liveRadarHits.length > 0 && (
              <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-800">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Pressure Hook Detected:
                </span>
                {liveRadarHits.map((hit) => (
                  <span
                    key={hit.id}
                    className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white"
                  >
                    {hit.label}
                  </span>
                ))}
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void runCheck()}
                  disabled={loading || transcribing}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 transition"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  {loading ? 'Analyzing Hook & Domain...' : 'Check Now — Am I Safe?'}
                </button>
                {(text || urlInput || imageDataUrl || result) && (
                  <button
                    type="button"
                    onClick={() => {
                      setText('');
                      setUrlInput('');
                      setImageDataUrl(null);
                      setImageName(null);
                      setResult(null);
                      setError(null);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                More tests:
              </span>
              {secondaryExamples.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => triggerScenario(scenario.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    scenario.id.startsWith('safe-')
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {scenario.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <div ref={reportRef}>
        {result && (
          <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Rendering verdict report...</div>}>
            <AnalysisReport result={result} simpleMode={simpleMode} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
