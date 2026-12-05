import { useEffect, useRef, useState } from 'react';
import { Play, Radio, ShieldAlert, Square, Volume2, VolumeX } from 'lucide-react';
import type { AnalyzeMode } from '../types';

interface SimBeat {
  line: string;
  triggerLabel: string;
}

interface SimPreset {
  id: string;
  label: string;
  mode: AnalyzeMode;
  beats: SimBeat[];
}

const SIM_PRESETS: SimPreset[] = [
  {
    id: 'sim-digital-arrest',
    label: 'Digital Arrest (CBI Call)',
    mode: 'call',
    beats: [
      {
        line: 'This is Inspector Vikram from Mumbai Cyber Crime Cell and CBI.',
        triggerLabel: 'Authority Spoofing',
      },
      {
        line: 'Your Aadhaar is linked to a seized drugs parcel. You are under Digital Arrest.',
        triggerLabel: 'Fear & Legal Threat',
      },
      {
        line: 'Do not hang up, keep your camera on, and do not tell anyone in your family.',
        triggerLabel: 'Secrecy & Isolation',
      },
      {
        line: 'Transfer Rs. 85,000 to the RBI verification safe account within 30 minutes.',
        triggerLabel: 'Urgency + Safe-Account Coercion',
      },
    ],
  },
  {
    id: 'sim-voice-clone',
    label: 'AI Voice-Cloned Relative',
    mode: 'call',
    beats: [
      {
        line: "Papa it's me, my phone is broken so I am calling from a friend's number.",
        triggerLabel: 'Unknown Number Impersonation',
      },
      {
        line: 'I just had a bike accident and the hospital needs Rs. 18,000 right now.',
        triggerLabel: 'Emotional Emergency',
      },
      {
        line: "Please don't tell Mom yet, just send it urgent on UPI right now.",
        triggerLabel: 'Secrecy + Instant UPI Pressure',
      },
    ],
  },
];

interface Props {
  onSimulationComplete: (transcript: string, mode: AnalyzeMode) => void;
}

/**
 * Interactive real-time call interruption demo showing hook triggers firing phrase by phrase.
 */
export function LiveCallSimulator({ onSimulationComplete }: Props) {
  const [selectedId, setSelectedId] = useState(SIM_PRESETS[0].id);
  const [playing, setPlaying] = useState(false);
  const [withAudio, setWithAudio] = useState(true);
  const [beatIndex, setBeatIndex] = useState(-1);
  const timerRef = useRef<number | null>(null);

  const preset = SIM_PRESETS.find((p) => p.id === selectedId) ?? SIM_PRESETS[0];

  function stopSimulation() {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  }

  useEffect(() => () => stopSimulation(), []);

  function speakLine(line: string) {
    if (!withAudio || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(line);
    msg.rate = 1.04;
    window.speechSynthesis.speak(msg);
  }

  function startSimulation() {
    stopSimulation();
    setPlaying(true);
    setBeatIndex(0);
    speakLine(preset.beats[0].line);

    const advance = (idx: number) => {
      timerRef.current = window.setTimeout(() => {
        const nextIdx = idx + 1;
        if (nextIdx < preset.beats.length) {
          setBeatIndex(nextIdx);
          speakLine(preset.beats[nextIdx].line);
          advance(nextIdx);
        } else {
          setPlaying(false);
          const fullText = preset.beats.map((b) => b.line).join(' ');
          onSimulationComplete(fullText, preset.mode);
        }
      }, 2400);
    };

    advance(0);
  }

  const visibleBeats = beatIndex >= 0 ? preset.beats.slice(0, beatIndex + 1) : [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className={`h-4 w-4 ${playing ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`} />
          <h2 className="text-sm font-extrabold tracking-tight">
            Live Call Interruption Demo
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setWithAudio((a) => !a)}
          className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/20"
        >
          {withAudio ? <Volume2 className="h-3.5 w-3.5 text-emerald-300" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
          {withAudio ? 'Voice On' : 'Muted'}
        </button>
      </div>

      <p className="mt-1 text-xs text-slate-300">
        Hear how PauseFirst detects psychological hook triggers line-by-line before any money is lost.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SIM_PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={playing}
            onClick={() => {
              setSelectedId(item.id);
              setBeatIndex(-1);
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              selectedId === item.id
                ? 'bg-indigo-500 text-white'
                : 'bg-white/10 text-slate-300 hover:bg-white/20'
            } disabled:opacity-60`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {!playing ? (
          <button
            type="button"
            onClick={startSimulation}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-rose-500 transition"
          >
            <Play className="h-3.5 w-3.5" />
            Simulate Live Scam Call & Auto-Interrupt
          </button>
        ) : (
          <button
            type="button"
            onClick={stopSimulation}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-600 transition"
          >
            <Square className="h-3.5 w-3.5" />
            Stop Simulation
          </button>
        )}
      </div>

      {visibleBeats.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          {visibleBeats.map((beat, idx) => (
            <div key={idx} className="rounded-lg bg-white/10 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-rose-300">
                  <ShieldAlert className="h-3 w-3" />
                  Hook Trigger #{idx + 1}: {beat.triggerLabel}
                </span>
              </div>
              <p className="mt-1 text-slate-100">"{beat.line}"</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
