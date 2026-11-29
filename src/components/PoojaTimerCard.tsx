import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  DHYANA_SOUNDSCAPE_OPTIONS,
  DhyanaSoundscapeEngine,
  SoundscapeId,
} from '../lib/dhyanaSoundscape';

type PracticeModeId = 'japa' | 'dhyana' | 'pooja' | 'swadhyaya';
type ChimeToneId = 'temple-bell' | 'singing-bowl';

export interface RitualTimerSnapshot {
  status: 'idle' | 'running' | 'paused' | 'completed';
  formattedTime: string;
  modeLabelHi: string;
}

const PRACTICE_MODES: { id: PracticeModeId; labelHi: string; defaultMin: number }[] = [
  { id: 'japa', labelHi: 'मंत्र जप', defaultMin: 11 },
  { id: 'dhyana', labelHi: 'मौन ध्यान', defaultMin: 15 },
  { id: 'pooja', labelHi: 'पूजा व आरती', defaultMin: 21 },
  { id: 'swadhyaya', labelHi: 'स्तोत्र पाठ', defaultMin: 10 },
];

const QUICK_PRESET_MINUTES = [3, 5, 11, 15, 21, 30];

const STORAGE_SESSIONS_PREFIX = 'surya_pooja_timer_sessions_v1:';

interface DailyTimerStats {
  sessions: number;
  totalMinutes: number;
}

function getTodayStatsKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${STORAGE_SESSIONS_PREFIX}${y}-${m}-${d}`;
}

function loadDailyStats(key: string): DailyTimerStats {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { sessions: 0, totalMinutes: 0 };
    const parsed = JSON.parse(raw) as Partial<DailyTimerStats>;
    return {
      sessions:
        typeof parsed.sessions === 'number' && parsed.sessions >= 0
          ? parsed.sessions
          : 0,
      totalMinutes:
        typeof parsed.totalMinutes === 'number' && parsed.totalMinutes >= 0
          ? parsed.totalMinutes
          : 0,
    };
  } catch {
    return { sessions: 0, totalMinutes: 0 };
  }
}

function saveDailyStats(key: string, stats: DailyTimerStats): void {
  try {
    localStorage.setItem(key, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Plays a gentle, resonant temple-bell or singing-bowl completion chime via Web Audio API.
 */
function playSubtleRitualChime(
  tone: ChimeToneId = 'temple-bell',
  strikeCount = 1
): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const partials =
      tone === 'singing-bowl'
        ? [
            { freq: 256, gain: 0.14, decay: 3.6 },
            { freq: 514, gain: 0.055, decay: 2.8 },
            { freq: 768, gain: 0.022, decay: 2.0 },
          ]
        : [
            { freq: 432, gain: 0.14, decay: 2.9 },
            { freq: 864, gain: 0.055, decay: 2.1 },
            { freq: 1296, gain: 0.024, decay: 1.4 },
          ];

    const playStrike = (offsetSec: number) => {
      const now = ctx.currentTime + offsetSec;
      for (const p of partials) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(p.gain, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + p.decay + 0.05);
      }
    };

    for (let i = 0; i < strikeCount; i++) {
      playStrike(i * 1.1);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, strikeCount * 1100 + 3900);
  } catch {
    // Ignore audio restriction gracefully
  }
}

interface PoojaTimerCardProps {
  selectedDate: Date;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onClose?: () => void;
  onSnapshotChange?: (snapshot: RitualTimerSnapshot) => void;
}

export const PoojaTimerCard: React.FC<PoojaTimerCardProps> = ({
  selectedDate,
  isOpen = true,
  onToggleOpen,
  onClose,
  onSnapshotChange,
}) => {
  const statsKey = getTodayStatsKey(selectedDate);

  const [practiceMode, setPracticeMode] = useState<PracticeModeId>('japa');
  const [chimeTone, setChimeTone] = useState<ChimeToneId>('temple-bell');
  const [customMinutes, setCustomMinutes] = useState<number>(11);
  const [customSeconds, setCustomSeconds] = useState<number>(0);
  const [chimeEnabled, setChimeEnabled] = useState<boolean>(true);

  // Dhyana Soundscape state
  const [soundscape, setSoundscape] = useState<SoundscapeId>('om-chanting');
  const [soundscapeVolume, setSoundscapeVolume] = useState<number>(0.55);
  const [soundscapeMuted, setSoundscapeMuted] = useState<boolean>(false);
  const [isPreviewingSoundscape, setIsPreviewingSoundscape] =
    useState<boolean>(false);

  const [totalDurationSec, setTotalDurationSec] = useState<number>(11 * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(11 * 60);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>(
    'idle'
  );
  const [completionBannerHi, setCompletionBannerHi] = useState<string | null>(
    null
  );
  const [dailyStats, setDailyStats] = useState<DailyTimerStats>(() =>
    loadDailyStats(statsKey)
  );

  const endTimestampRef = useRef<number | null>(null);
  const activePracticeLabelRef = useRef<string>('मंत्र जप');
  const activeTotalSecRef = useRef<number>(11 * 60);
  const soundscapeEngineRef = useRef<DhyanaSoundscapeEngine | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const getSoundscapeEngine = useCallback((): DhyanaSoundscapeEngine => {
    if (!soundscapeEngineRef.current) {
      soundscapeEngineRef.current = new DhyanaSoundscapeEngine();
    }
    return soundscapeEngineRef.current;
  }, []);

  const stopPreview = useCallback(() => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    setIsPreviewingSoundscape(false);
  }, []);

  // Clean up audio engine on unmount
  useEffect(() => {
    return () => {
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
      soundscapeEngineRef.current?.dispose();
      soundscapeEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    setDailyStats(loadDailyStats(statsKey));
  }, [statsKey]);

  const activePracticeMeta =
    PRACTICE_MODES.find((m) => m.id === practiceMode) ?? PRACTICE_MODES[0];

  const activeSoundscapeMeta =
    DHYANA_SOUNDSCAPE_OPTIONS.find((s) => s.id === soundscape) ??
    DHYANA_SOUNDSCAPE_OPTIONS[0];

  useEffect(() => {
    onSnapshotChange?.({
      status,
      formattedTime: formatCountdown(secondsLeft),
      modeLabelHi: activePracticeMeta.labelHi,
    });
  }, [status, secondsLeft, activePracticeMeta.labelHi, onSnapshotChange]);

  // Synchronize Dhyana Soundscape playback with timer status & soundscape selection
  useEffect(() => {
    if (status === 'running') {
      stopPreview();
      const engine = getSoundscapeEngine();
      if (soundscape !== 'off' && !soundscapeMuted) {
        engine.start(soundscape, soundscapeVolume);
      } else {
        engine.stop();
      }
    } else if (!isPreviewingSoundscape) {
      soundscapeEngineRef.current?.stop();
    }
  }, [
    status,
    soundscape,
    soundscapeMuted,
    isPreviewingSoundscape,
    getSoundscapeEngine,
    stopPreview,
  ]);

  // Real-time volume update without restarting oscillators
  useEffect(() => {
    soundscapeEngineRef.current?.setVolume(
      soundscapeMuted ? 0 : soundscapeVolume
    );
  }, [soundscapeVolume, soundscapeMuted]);

  const handleTogglePreview = () => {
    if (status === 'running') return;
    if (isPreviewingSoundscape) {
      stopPreview();
      soundscapeEngineRef.current?.stop();
      return;
    }
    if (soundscape === 'off') return;
    setSoundscapeMuted(false);
    const engine = getSoundscapeEngine();
    engine.start(soundscape, soundscapeVolume);
    setIsPreviewingSoundscape(true);
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      setIsPreviewingSoundscape(false);
      soundscapeEngineRef.current?.stop();
    }, 6000);
  };

  const handleSelectSoundscape = (nextMode: SoundscapeId) => {
    setSoundscape(nextMode);
    if (nextMode !== 'off') {
      setSoundscapeMuted(false);
    }
    if (status !== 'running' && isPreviewingSoundscape) {
      if (nextMode === 'off') {
        stopPreview();
        soundscapeEngineRef.current?.stop();
      } else {
        if (previewTimerRef.current !== null) {
          window.clearTimeout(previewTimerRef.current);
        }
        getSoundscapeEngine().start(nextMode, soundscapeVolume);
        previewTimerRef.current = window.setTimeout(() => {
          previewTimerRef.current = null;
          setIsPreviewingSoundscape(false);
          soundscapeEngineRef.current?.stop();
        }, 6000);
      }
    }
  };

  const applyCustomDuration = useCallback((mins: number, secs: number) => {
    const safeMin = Math.max(
      0,
      Math.min(180, Math.floor(Number.isFinite(mins) ? mins : 0))
    );
    const safeSec = Math.max(
      0,
      Math.min(59, Math.floor(Number.isFinite(secs) ? secs : 0))
    );
    const computed = Math.max(10, safeMin * 60 + safeSec);
    setCustomMinutes(safeMin);
    setCustomSeconds(safeSec);
    setTotalDurationSec(computed);
    setSecondsLeft(computed);
    setStatus('idle');
    setCompletionBannerHi(null);
    endTimestampRef.current = null;
  }, []);

  const handleSelectMode = (mode: PracticeModeId) => {
    setPracticeMode(mode);
    const meta = PRACTICE_MODES.find((m) => m.id === mode);
    if (meta && status === 'idle') {
      applyCustomDuration(meta.defaultMin, 0);
    }
  };

  const handleComplete = useCallback(() => {
    stopPreview();
    soundscapeEngineRef.current?.stop();

    setStatus('completed');
    setSecondsLeft(0);
    endTimestampRef.current = null;

    if (chimeEnabled) {
      window.setTimeout(() => {
        playSubtleRitualChime(chimeTone, 3);
      }, 280);
    }

    const completedMin = Math.max(1, Math.round(activeTotalSecRef.current / 60));
    const label = activePracticeLabelRef.current;

    setCompletionBannerHi(
      `${label} (${formatCountdown(activeTotalSecRef.current)}) पूर्ण हुआ — ॐ शांतिः।`
    );

    setDailyStats((prev) => {
      const next: DailyTimerStats = {
        sessions: prev.sessions + 1,
        totalMinutes: prev.totalMinutes + completedMin,
      };
      saveDailyStats(statsKey, next);
      return next;
    });

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification('सूर्य पंचांग — अनुष्ठान पूर्ण हुआ', {
          body: `${label} का समय पूरा हो गया। ॐ शांतिः।`,
          silent: chimeEnabled,
        });
      } catch {
        // Ignore notification errors in restricted iframes
      }
    }
  }, [chimeEnabled, chimeTone, statsKey, stopPreview]);

  // Wall-clock accurate countdown
  useEffect(() => {
    if (status !== 'running') return;

    const timer = window.setInterval(() => {
      if (endTimestampRef.current === null) return;
      const remaining = Math.ceil((endTimestampRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        window.clearInterval(timer);
        handleComplete();
      } else {
        setSecondsLeft(remaining);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [status, handleComplete]);

  const handleStartOrResume = () => {
    stopPreview();
    setCompletionBannerHi(null);
    const startingDuration =
      status === 'paused' && secondsLeft > 0
        ? secondsLeft
        : Math.max(10, customMinutes * 60 + customSeconds);

    if (status === 'idle' || status === 'completed') {
      setTotalDurationSec(startingDuration);
      setSecondsLeft(startingDuration);
      activeTotalSecRef.current = startingDuration;
      activePracticeLabelRef.current = activePracticeMeta.labelHi;
      if (chimeEnabled && soundscape === 'off') {
        playSubtleRitualChime(chimeTone, 1);
      }
    }

    endTimestampRef.current = Date.now() + startingDuration * 1000;
    setStatus('running');
  };

  const handlePause = () => {
    if (endTimestampRef.current !== null) {
      const remaining = Math.max(
        1,
        Math.ceil((endTimestampRef.current - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
    }
    endTimestampRef.current = null;
    setStatus('paused');
  };

  const handleReset = () => {
    stopPreview();
    soundscapeEngineRef.current?.stop();
    const nextSec = Math.max(10, customMinutes * 60 + customSeconds);
    endTimestampRef.current = null;
    setTotalDurationSec(nextSec);
    setSecondsLeft(nextSec);
    setStatus('idle');
    setCompletionBannerHi(null);
  };

  const elapsedPct =
    totalDurationSec > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(((totalDurationSec - secondsLeft) / totalDurationSec) * 100)
          )
        )
      : 0;

  // When collapsed: render nothing if idle, or a slim 1-line active bar while ticking/paused/completed
  if (!isOpen) {
    if (status === 'idle') return null;

    return (
      <div
        id="pooja-timer-card"
        role="status"
        aria-live="polite"
        className={`px-4 py-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
          status === 'completed'
            ? 'bg-[#EAF3EE] border-[#1B6B46]/40'
            : 'bg-[#FFFFFF] border-[#E4DDD1]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {status === 'completed' ? (
            <CheckCircle2
              className="w-4 h-4 text-[#1B6B46] shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Timer
              className="w-4 h-4 text-[#B83B1D] shrink-0"
              aria-hidden="true"
            />
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="font-semibold text-[#1C1814]">
              {activePracticeMeta.labelHi}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums text-[#B83B1D]">
              {formatCountdown(secondsLeft)}
            </span>
            {completionBannerHi ? (
              <span className="text-[#1B6B46] font-medium">
                {completionBannerHi}
              </span>
            ) : (
              <span className="text-[#645B50]">
                {status === 'running' ? 'चल रहा है' : 'विराम पर'}
                {soundscape !== 'off' && (
                  <>
                    {' '}
                    · {activeSoundscapeMeta.labelHi}
                    {soundscapeMuted ? ' (मौन)' : ''}
                  </>
                )}
              </span>
            )}
          </div>
          {status !== 'completed' && (
            <div className="hidden sm:block w-24 h-1.5 bg-[#E4DDD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B83B1D] rounded-full transition-[width] duration-300"
                style={{ width: `${elapsedPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {soundscape !== 'off' && status === 'running' && (
            <button
              type="button"
              onClick={() => setSoundscapeMuted((m) => !m)}
              aria-label={soundscapeMuted ? 'ध्वनि चालू करें' : 'ध्वनि मौन करें'}
              className="p-1.5 min-h-[32px] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded cursor-pointer"
            >
              {soundscapeMuted ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#1B6B46]" aria-hidden="true" />
              )}
            </button>
          )}
          {status === 'running' ? (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] text-xs font-medium bg-[#1C1814] text-[#FAF8F4] rounded cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3 h-3" aria-hidden="true" />
              <span>विराम</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStartOrResume}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] text-xs font-medium bg-[#B83B1D] text-[#FAF8F4] rounded cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              <span>{status === 'paused' ? 'जारी' : 'पुनः'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            aria-label="टाइमर रीसेट करें"
            className="p-1.5 min-h-[32px] bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {onToggleOpen && (
            <button
              type="button"
              onClick={onToggleOpen}
              className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] text-xs font-medium text-[#645B50] hover:text-[#1C1814] bg-[#FAF8F4] border border-[#E4DDD1] rounded cursor-pointer whitespace-nowrap"
            >
              <span>विस्तार</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    );
  }

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - elapsedPct / 100);

  return (
    <section
      id="pooja-timer-card"
      aria-labelledby="pooja-timer-heading"
      className="bg-[#FFFFFF] border border-[#E4DDD1] rounded-lg overflow-hidden scroll-mt-24"
    >
      {/* Compact Header */}
      <div className="px-4 py-2.5 bg-[#FAF8F4] border-b border-[#E4DDD1] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Timer className="w-4 h-4 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <h3
            id="pooja-timer-heading"
            className="text-xs sm:text-sm font-semibold text-[#1C1814] truncate"
          >
            अनुष्ठान, मंत्र जप व ध्यान टाइमर (Ritual Timer)
          </h3>
          <span className="hidden md:inline text-[11px] text-[#645B50] font-mono tabular-nums">
            · आज: {dailyStats.sessions} सत्र ({dailyStats.totalMinutes} मि.)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setChimeEnabled((prev) => !prev)}
            aria-pressed={chimeEnabled}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              chimeEnabled
                ? 'bg-[#EAF3EE] border-[#1B6B46]/35 text-[#1B6B46]'
                : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50]'
            }`}
          >
            {chimeEnabled ? (
              <Bell className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <BellOff className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>{chimeEnabled ? 'समापन घंटी चालू' : 'घंटी मौन'}</span>
          </button>

          {chimeEnabled && (
            <button
              type="button"
              onClick={() => playSubtleRitualChime(chimeTone, 1)}
              title="समापन घंटी ध्वनि जांचें"
              aria-label="समापन घंटी ध्वनि जांचें"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#FFFFFF] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">घंटी जांचें</span>
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={status === 'idle' ? 'टाइमर बंद करें' : 'टाइमर संक्षिप्त करें'}
              className="p-1 text-[#645B50] hover:text-[#1C1814] rounded cursor-pointer"
            >
              {status === 'idle' ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Compact Horizontal Body (Left Dial + Right Controls) */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Left 4 Columns: Archival Countdown Ring + Start/Pause/Reset */}
        <div className="md:col-span-4 flex items-center justify-center sm:justify-start gap-4">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 92 92"
              aria-hidden="true"
            >
              <circle
                cx="46"
                cy="46"
                r={ringRadius}
                fill="none"
                stroke="#E4DDD1"
                strokeWidth="4.5"
              />
              <circle
                cx="46"
                cy="46"
                r={ringRadius}
                fill="none"
                stroke={status === 'completed' ? '#1B6B46' : '#B83B1D'}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-lg font-bold tabular-nums text-[#1C1814]">
                {formatCountdown(secondsLeft)}
              </span>
              <span className="text-[10px] font-medium text-[#645B50] leading-tight">
                {status === 'running'
                  ? 'सक्रिय'
                  : status === 'paused'
                  ? 'विराम'
                  : status === 'completed'
                  ? 'पूर्ण'
                  : activePracticeMeta.labelHi}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 min-w-[132px]">
            {status === 'running' ? (
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#1C1814] hover:bg-[#332C25] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>विराम दें</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartOrResume}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {status === 'paused'
                    ? 'जारी रखें'
                    : status === 'completed'
                    ? 'पुनः प्रारंभ'
                    : 'प्रारंभ करें'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium bg-[#FAF8F4] border border-[#E4DDD1] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>रीसेट करें</span>
            </button>
          </div>
        </div>

        {/* Right 8 Columns: Mode, Presets, Dhyana Soundscape & Chime Tone */}
        <div className="md:col-span-8 space-y-3 md:pl-4 md:border-l md:border-[#E4DDD1]">
          {/* Row A: Practice Modes */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRACTICE_MODES.map((mode) => {
              const active = practiceMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  disabled={status === 'running'}
                  onClick={() => handleSelectMode(mode.id)}
                  className={`px-2.5 py-1.5 min-h-[32px] text-xs font-medium rounded border transition-colors cursor-pointer disabled:opacity-55 whitespace-nowrap ${
                    active
                      ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                      : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                  }`}
                >
                  {mode.labelHi}
                </button>
              );
            })}
          </div>

          {/* Row B: Quick Presets + Custom Min:Sec */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_PRESET_MINUTES.map((min) => {
                const isSelected =
                  customMinutes === min &&
                  customSeconds === 0 &&
                  status !== 'running';
                return (
                  <button
                    key={min}
                    type="button"
                    disabled={status === 'running'}
                    onClick={() => applyCustomDuration(min, 0)}
                    className={`px-2 py-1 min-h-[30px] text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#FAF8F4] border-[#B83B1D] text-[#B83B1D] font-semibold'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:border-[#B83B1D] hover:text-[#1C1814]'
                    }`}
                  >
                    {min} मि.
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#645B50]">
              <input
                type="number"
                min={0}
                max={180}
                disabled={status === 'running'}
                value={customMinutes}
                onChange={(e) =>
                  applyCustomDuration(Number(e.target.value), customSeconds)
                }
                aria-label="कस्टम मिनट"
                className="w-14 px-2 py-1 text-center font-mono tabular-nums bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none disabled:opacity-50"
              />
              <span>मि.</span>
              <input
                type="number"
                min={0}
                max={59}
                disabled={status === 'running'}
                value={customSeconds}
                onChange={(e) =>
                  applyCustomDuration(customMinutes, Number(e.target.value))
                }
                aria-label="कस्टम सेकंड"
                className="w-12 px-2 py-1 text-center font-mono tabular-nums bg-[#FAF8F4] border border-[#E4DDD1] focus:border-[#B83B1D] rounded text-[#1C1814] outline-none disabled:opacity-50"
              />
              <span>से.</span>
            </div>
          </div>

          {/* Row C: Dhyana Soundscape (Ambient Audio While Running) */}
          <div className="pt-2.5 border-t border-[#E4DDD1]/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#1C1814]">
                <Waves
                  className="w-3.5 h-3.5 text-[#B83B1D] shrink-0"
                  aria-hidden="true"
                />
                <span>ध्यान ध्वनि-परिवेश (Dhyana Soundscape)</span>
              </div>

              {soundscape !== 'off' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSoundscapeMuted((m) => !m)}
                    aria-label={
                      soundscapeMuted ? 'ध्वनि चालू करें' : 'ध्वनि मौन करें'
                    }
                    className="p-1 text-[#645B50] hover:text-[#1C1814] cursor-pointer"
                  >
                    {soundscapeMuted ? (
                      <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Volume2
                        className="w-3.5 h-3.5 text-[#1B6B46]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={Math.round(soundscapeVolume * 100)}
                    onChange={(e) => {
                      setSoundscapeMuted(false);
                      setSoundscapeVolume(Number(e.target.value) / 100);
                    }}
                    aria-label="ध्यान ध्वनि स्तर"
                    className="w-20 sm:w-24 accent-[#B83B1D] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] tabular-nums text-[#645B50] w-8 text-right">
                    {soundscapeMuted
                      ? '0%'
                      : `${Math.round(soundscapeVolume * 100)}%`}
                  </span>
                  {status !== 'running' && (
                    <button
                      type="button"
                      onClick={handleTogglePreview}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        isPreviewingSoundscape
                          ? 'bg-[#1C1814] border-[#1C1814] text-[#FAF8F4]'
                          : 'bg-[#FAF8F4] border-[#E4DDD1] text-[#1C1814] hover:border-[#B83B1D]'
                      }`}
                    >
                      {isPreviewingSoundscape ? 'रोकें' : 'सुनें'}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div
              role="group"
              aria-label="ध्यान ध्वनि चुनें"
              className="flex flex-wrap items-center gap-1.5"
            >
              {DHYANA_SOUNDSCAPE_OPTIONS.map((opt) => {
                const active = soundscape === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSoundscape(opt.id)}
                    title={opt.shortDescHi}
                    className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FAF8F4] border-[#B83B1D] text-[#B83B1D]'
                        : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                    }`}
                  >
                    {opt.labelHi}
                  </button>
                );
              })}
              <span className="text-[11px] text-[#645B50] ml-1">
                {activeSoundscapeMeta.shortDescHi}
              </span>
            </div>
          </div>

          {/* Row D: Subtle Completion Chime Tone + Mobile Today Summary */}
          <div className="pt-2 border-t border-[#E4DDD1]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#645B50]">
            <div className="flex items-center gap-1.5">
              <span>समापन ध्वनि:</span>
              <button
                type="button"
                onClick={() => {
                  setChimeTone('temple-bell');
                  setChimeEnabled(true);
                  playSubtleRitualChime('temple-bell', 1);
                }}
                className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                  chimeEnabled && chimeTone === 'temple-bell'
                    ? 'bg-[#FAF8F4] border-[#B83B1D] text-[#B83B1D] font-medium'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                मंदिर घंटी
              </button>
              <button
                type="button"
                onClick={() => {
                  setChimeTone('singing-bowl');
                  setChimeEnabled(true);
                  playSubtleRitualChime('singing-bowl', 1);
                }}
                className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                  chimeEnabled && chimeTone === 'singing-bowl'
                    ? 'bg-[#FAF8F4] border-[#B83B1D] text-[#B83B1D] font-medium'
                    : 'bg-[#FFFFFF] border-[#E4DDD1] text-[#645B50] hover:text-[#1C1814]'
                }`}
              >
                ध्यान बाउल
              </button>
            </div>

            <span className="inline-flex items-center gap-1 md:hidden">
              <Flame className="w-3 h-3 text-[#B83B1D]" aria-hidden="true" />
              <span className="font-mono tabular-nums text-[#1C1814]">
                {dailyStats.sessions} सत्र · {dailyStats.totalMinutes} मि.
              </span>
            </span>
          </div>

          {/* Completion Banner */}
          {completionBannerHi && (
            <div
              role="status"
              aria-live="polite"
              className="px-3 py-2 bg-[#EAF3EE] border border-[#1B6B46]/35 rounded-md flex items-center gap-2 text-xs text-[#144D32]"
            >
              <CheckCircle2
                className="w-4 h-4 text-[#1B6B46] shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium">{completionBannerHi}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
