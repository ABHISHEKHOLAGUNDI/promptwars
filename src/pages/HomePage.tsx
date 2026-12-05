import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AudioLines,
  Check,
  Eye,
  Hand,
  ImagePlus,
  Link2,
  MessageSquareWarning,
  Mic,
  MicOff,
  PhoneCall,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2,
  Wallet,
} from 'lucide-react';
import { AnalysisReport } from '../components/AnalysisReport';
import { LiveCallSimulator } from '../components/LiveCallSimulator';
import { SCAM_SCENARIOS } from '../data/scenarios';
import type { AnalysisResult, AnalyzeMode, StatsResponse } from '../types';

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

const MODE_TABS: { id: AnalyzeMode; label: string; hint: string; icon: typeof PhoneCall }[] = [
  { id: 'call', label: 'Live Call / Voice', hint: 'Speak, upload a voice note, or paste what the caller says', icon: PhoneCall },
  { id: 'message', label: 'SMS / WhatsApp', hint: 'Paste any scary, urgent, or suspicious message', icon: MessageSquareWarning },
  { id: 'link', label: 'Link / Website', hint: 'Check fake KYC, parcel, or bank URLs', icon: Link2 },
  { id: 'upi', label: 'UPI / Job / Parcel', hint: 'Check fees, QR traps, or urgent money pleas', icon: Wallet },
];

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

const LIVE_RADAR_RULES: { id: string; label: string; regex: RegExp }[] = [
  { id: 'urgency', label: 'Urgency / Deadline', regex: /\b(within\s*\d+|immediately|right now|urgent|last warning|arrest warrant|account.*block)\b/i },
  { id: 'secrecy', label: 'Isolation / Secrecy', regex: /\b(do not hang up|don't hang up|keep camera|tell anyone|secret|confidential)\b/i },
  { id: 'authority', label: 'Authority Spoofing', regex: /\b(cbi|digital arrest|cyber\s*crime|police|rbi|customs|trai|fedex|kyc)\b/i },
  { id: 'coercion', label: 'Money / OTP / AnyDesk', regex: /\b(safe account|transfer|otp|upi\s*pin|anydesk|teamviewer|\.apk|registration fee)\b/i },
  { id: 'emotional', label: 'Relative Emergency', regex: /\b(accident|hospital|new number|phone.*broken|don't tell mom)\b/i },
];

export function HomePage() {
  const [entryView, setEntryView] = useState<'analyzer' | 'triage'>('analyzer');
  const [mode, setMode] = useState<AnalyzeMode>('call');
  const [text, setText] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [simpleMode, setSimpleMode] = useState(false);

  // 2-Tap Guided Panic Triage state
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [selectedDemands, setSelectedDemands] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [listening, setListening] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const liveRadarHits = useMemo(() => {
    const combined = `${text} ${urlInput}`.trim();
    if (combined.length < 4) return [];
    return LIVE_RADAR_RULES.filter((rule) => rule.regex.test(combined));
  }, [text, urlInput]);

  async function loadStats() {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) return;
      const data = (await res.json()) as StatsResponse;
      setStats(data);
    } catch {
      // Non-fatal
    }
  }

  useEffect(() => {
    void loadStats();
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  async function compressAndAttachImage(file: File) {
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
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        setImageDataUrl(compressed);
        setImageName(file.name || 'Pasted screenshot');
      };
      img.onerror = () => {
        setError('Could not read that image. Try another PNG or JPG screenshot.');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  async function handleAudioUpload(file: File) {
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
      setMode('call');
      setText(data.text);
      await runCheck(data.text, 'call', urlInput, imageDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to transcribe audio right now.');
    } finally {
      setTranscribing(false);
    }
  }

  async function runCheck(
    overrideText?: string,
    overrideMode?: AnalyzeMode,
    overrideUrl?: string,
    overrideImage?: string | null,
  ) {
    const payloadText = (overrideText ?? text).trim();
    const payloadMode = overrideMode ?? mode;
    const payloadUrl = (overrideUrl ?? urlInput).trim();
    const payloadImage = overrideImage === undefined ? imageDataUrl : overrideImage;

    if (payloadText.length < 3 && payloadUrl.length < 4 && !payloadImage) {
      setError('Please paste a message, type what the caller said, enter a link, or upload a screenshot.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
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
      void loadStats();
      window.setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze right now.');
    } finally {
      setLoading(false);
    }
  }

  function runGuidedTriage() {
    const role = PANIC_ROLES.find((r) => r.id === selectedRole);
    const demands = PANIC_DEMANDS.filter((d) => selectedDemands.includes(d.id));
    if (!role && demands.length === 0) {
      setError('Tap who is contacting you or what they are demanding.');
      return;
    }
    const triageText = [role?.prompt ?? '', ...demands.map((d) => d.phrase)].filter(Boolean).join(' ');
    const triageMode = role?.mode ?? 'call';
    setMode(triageMode);
    setText(triageText);
    void runCheck(triageText, triageMode, '', null);
  }

  function toggleDemand(id: string) {
    setSelectedDemands((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleMicrophone() {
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
      setError('Live microphone transcription requires Chrome or Edge. You can still type, paste, or upload an audio clip.');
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
  }

  function speakCalmPanicGuide() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(
      'Take a slow breath. You are safe. Real police, CBI, and banks never keep you on a video call or ask for money for verification. Hang up now and check your message here.',
    );
    msg.rate = 0.92;
    window.speechSynthesis.speak(msg);
  }

  return (
    <div className="space-y-8">
      {/* Calm Panic Banner */}
      <div className="rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-600 via-rose-600 to-amber-600 p-5 text-white shadow-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              <Shield className="h-3.5 w-3.5" />
              Real-Time Hook-Stage Scam Interrupter
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Scared or rushed by a call or message? PauseFirst.
            </h1>
            <p className="text-sm text-rose-50 sm:text-base">
              Spot Digital Arrests, fake KYC links, courier threats, job fees, or AI voice-cloned relatives in seconds — before any money or OTP is lost.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSimpleMode((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition ${
                simpleMode
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-white/15 text-white border border-white/30 hover:bg-white/25'
              }`}
            >
              <Eye className="h-4 w-4" />
              {simpleMode ? 'Parent Simple Mode: ON' : 'Parent Simple Mode'}
            </button>
            <button
              type="button"
              onClick={speakCalmPanicGuide}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-rose-700 shadow-sm hover:bg-rose-50 transition"
            >
              <Volume2 className="h-4 w-4" />
              Hear Calm Guide
            </button>
            <a
              href="tel:1930"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900/90 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-900 transition"
            >
              <PhoneCall className="h-4 w-4" />
              Helpline 1930
            </a>
          </div>
        </div>
      </div>

      {/* Main Analyzer Workspace */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          {/* Primary Entry Switch: Full Check vs 2-Tap Zero-Typing Panic Triage */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEntryView('analyzer')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  entryView === 'analyzer'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Check Call / Text / Screenshot / Link
              </button>
              <button
                type="button"
                onClick={() => setEntryView('triage')}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                  entryView === 'triage'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                Can&apos;t Type? 2-Tap Panic Check
              </button>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              English • No login required
            </span>
          </div>

          {entryView === 'triage' ? (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  1. Who does the caller or sender claim to be?
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {PANIC_ROLES.map((role) => {
                    const active = selectedRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setSelectedRole(active ? null : role.id)}
                        className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span>{role.label}</span>
                        {active && <Check className="h-4 w-4 text-indigo-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  2. What are they pressuring you to do? (Tap all that apply)
                </p>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  {PANIC_DEMANDS.map((demand) => {
                    const active = selectedDemands.includes(demand.id);
                    return (
                      <button
                        key={demand.id}
                        type="button"
                        onClick={() => toggleDemand(demand.id)}
                        className={`flex items-center justify-between rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                          active
                            ? 'border-rose-600 bg-rose-50 text-rose-950 shadow-sm'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span>{demand.label}</span>
                        {active && <Check className="h-4 w-4 text-rose-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={runGuidedTriage}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60 transition"
                >
                  <ShieldAlert className="h-4 w-4" />
                  {loading ? 'Checking Instant Verdict...' : 'Get Instant Panic Verdict'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole(null);
                    setSelectedDemands([]);
                    setError(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Reset Taps
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MODE_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const selected = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMode(tab.id)}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${selected ? 'text-indigo-600' : 'text-slate-500'}`} />
                      <span className="text-xs font-bold">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="scam-input" className="text-sm font-bold text-slate-900">
                    {MODE_TABS.find((t) => t.id === mode)?.hint}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={audioInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleAudioUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => audioInputRef.current?.click()}
                      disabled={transcribing}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                    >
                      <AudioLines className="h-3.5 w-3.5 text-indigo-600" />
                      {transcribing ? 'Transcribing Audio...' : 'Upload Voice Note / Call'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleMicrophone}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                        listening
                          ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-indigo-600" />}
                      {listening ? 'Stop Live Mic' : 'Listen to Speakerphone'}
                    </button>
                  </div>
                </div>

                <textarea
                  id="scam-input"
                  rows={5}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onPaste={(e) => {
                    const items = e.clipboardData?.items;
                    if (!items) return;
                    for (let i = 0; i < items.length; i += 1) {
                      if (items[i].type.startsWith('image/')) {
                        const file = items[i].getAsFile();
                        if (file) void compressAndAttachImage(file);
                        break;
                      }
                    }
                  }}
                  placeholder='Example: "This is CBI Cyber Cell. Your Aadhaar parcel has drugs. Stay on video call, tell nobody, and send Rs. 50,000 to RBI safe account in 20 minutes..." (or paste a screenshot directly here!)'
                  className={`w-full rounded-xl border border-slate-300 bg-slate-50 p-4 leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none ${
                    simpleMode ? 'text-base' : 'text-sm'
                  }`}
                />

                {/* Instant Real-Time Client-Side Hook Radar */}
                {liveRadarHits.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-800">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Live Hook Radar Triggered:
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
                  </div>
                )}

                {/* Screenshot / Fake Warrant / UPI QR Uploader */}
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-3.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void compressAndAttachImage(file);
                      e.target.value = '';
                    }}
                  />
                  {!imageDataUrl ? (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
                          <ImagePlus className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            Upload Screenshot, Fake CBI Warrant, or UPI QR (AI Vision)
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Optional — snap or paste a WhatsApp chat, SMS, or payment screen to scan automatically.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition"
                      >
                        Choose Screenshot
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={imageDataUrl}
                          alt="Uploaded scam screenshot preview"
                          className="h-14 w-14 rounded-lg object-cover border border-slate-300 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">{imageName ?? 'Screenshot attached'}</p>
                          <p className="text-[11px] text-emerald-700 font-semibold">
                            Ready for OpenAI Vision OCR &amp; scam detection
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
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="url-input" className="block text-xs font-semibold text-slate-600">
                    Suspicious Website / Link (optional — checked with live Cloudflare DNS forensics)
                  </label>
                  <input
                    id="url-input"
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="e.g., https://sbi-kyc-update-verify.xyz"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
                    {error}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void runCheck()}
                    disabled={loading || transcribing}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
                  >
                    <Sparkles className="h-4 w-4" />
                    {loading ? 'Analyzing Hook & Domain...' : 'Check Scam Risk Now'}
                  </button>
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
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Column: Live Call Interruption Simulator + 1-Click Scam Scenarios + Stats */}
        <div className="space-y-5">
          <LiveCallSimulator
            onSimulationComplete={(transcript, simMode) => {
              setEntryView('analyzer');
              setMode(simMode);
              setText(transcript);
              setUrlInput('');
              setImageDataUrl(null);
              void runCheck(transcript, simMode, '', null);
            }}
          />

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">Test Real Scam Vectors (1-Click)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Covers all major Approach &amp; Hook traps plus a safe genuine bank alert.
            </p>
            <div className="mt-3 space-y-2">
              {SCAM_SCENARIOS.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => {
                    setEntryView('analyzer');
                    setMode(scenario.mode);
                    setText(scenario.text);
                    setUrlInput(scenario.url ?? '');
                    setImageDataUrl(null);
                    setImageName(null);
                    void runCheck(scenario.text, scenario.mode, scenario.url ?? '', null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-indigo-300 hover:bg-indigo-50/60 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{scenario.title}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        scenario.id === 'safe-bank'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {scenario.badge}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <Activity className="h-3.5 w-3.5 text-indigo-600" />
                Live Protection Counter (Cloudflare D1)
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="text-base font-extrabold text-slate-900">{stats?.totalChecks ?? 0}</div>
                  <div className="text-[10px] font-medium text-slate-500">Checks</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="text-base font-extrabold text-rose-600">{stats?.highRiskStopped ?? 0}</div>
                  <div className="text-[10px] font-medium text-slate-500">Stopped</div>
                </div>
                <div className="rounded-lg bg-white p-2 border border-slate-200">
                  <div className="text-base font-extrabold text-amber-600">{stats?.suspiciousFlagged ?? 0}</div>
                  <div className="text-[10px] font-medium text-slate-500">Flagged</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Analysis Result */}
      <div ref={reportRef}>
        {result && (
          <AnalysisReport
            result={result}
            simpleMode={simpleMode}
            onFamilyCreated={() => void loadStats()}
          />
        )}
      </div>
    </div>
  );
}
