import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Headphones,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  Wifi,
} from 'lucide-react';
import { BhaktiEntry } from '../data/bhaktiLibrary';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  DevotionalTanpuraDrone,
  GeminiTtsVoiceId,
  buildRecitationChunks,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
} from '../lib/bhaktiAudioEngine';

export interface BhaktiRecitationHandle {
  isPlaying: boolean;
  isLoaded: boolean;
  seekToGlobalLine: (globalLineIdx: number) => void;
}

interface BhaktiAudioRecitationBarProps {
  entry: BhaktiEntry;
  onActiveLineChange: (globalLineIdx: number | null) => void;
  onRegisterHandle?: (handle: BhaktiRecitationHandle) => void;
  compact?: boolean;
}

const SPEED_CHOICES = [0.85, 1.0, 1.15] as const;

export const BhaktiAudioRecitationBar: React.FC<BhaktiAudioRecitationBarProps> = ({
  entry,
  onActiveLineChange,
  onRegisterHandle,
  compact = false,
}) => {
  const { isOffline, setMode } = useAppSettings();

  // Flatten all verse lines across stanzas in exact reading order
  const flatLines = useMemo(() => {
    const out: string[] = [];
    for (const st of entry.stanzas) {
      for (const line of st.lines) {
        out.push(line);
      }
    }
    return out;
  }, [entry]);

  const chunks = useMemo(() => buildRecitationChunks(flatLines, 2700), [flatLines]);

  const [voiceId, setVoiceId] = useState<GeminiTtsVoiceId>('Kore');
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [loopEnabled, setLoopEnabled] = useState<boolean>(
    entry.category === 'mantra'
  );
  const [tanpuraOn, setTanpuraOn] = useState<boolean>(false);

  const [activeChunkIdx, setActiveChunkIdx] = useState<number>(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [errorHi, setErrorHi] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const droneRef = useRef<DevotionalTanpuraDrone | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastReportedLineRef = useRef<number | null>(null);

  const currentChunk = chunks[activeChunkIdx] ?? chunks[0];

  // Reset player cleanly when switching Bhakti entry or voice
  useEffect(() => {
    abortRef.current?.abort();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    droneRef.current?.fadeOut();
    setAudioUrl(null);
    setActiveChunkIdx(0);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setErrorHi(null);
    setLoopEnabled(entry.category === 'mantra');
    lastReportedLineRef.current = null;
    onActiveLineChange(null);
  }, [entry.id, entry.category, voiceId, onActiveLineChange]);

  // Dispose tanpura drone on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      droneRef.current?.dispose();
      droneRef.current = null;
    };
  }, []);

  // Sync playback rate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, audioUrl]);

  // Sync Tanpura ambient drone with playing state
  useEffect(() => {
    if (isPlaying && tanpuraOn) {
      if (!droneRef.current) {
        droneRef.current = new DevotionalTanpuraDrone();
      }
      droneRef.current.start();
    } else {
      droneRef.current?.fadeOut();
    }
  }, [isPlaying, tanpuraOn]);

  // Smooth rAF verse highlighter while playing
  useEffect(() => {
    if (!isPlaying || !currentChunk) return;
    let rafId = 0;

    const tick = () => {
      const el = audioRef.current;
      if (el && el.duration > 0 && Number.isFinite(el.duration)) {
        const now = el.currentTime;
        setCurrentTime(now);
        const ratio = Math.max(0, Math.min(0.9999, now / el.duration));
        const matched = currentChunk.lineTimeline.find(
          (seg) => ratio >= seg.startRatio && ratio < seg.endRatio
        );
        const localIdx =
          matched?.index ?? currentChunk.lineTimeline.length - 1;
        const globalIdx = currentChunk.globalLineIndices[localIdx] ?? null;

        if (globalIdx !== lastReportedLineRef.current) {
          lastReportedLineRef.current = globalIdx;
          onActiveLineChange(globalIdx);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, currentChunk, onActiveLineChange]);

  const loadAndPlayChunk = useCallback(
    async (chunkIdx: number, seekRatio?: number) => {
      const targetChunk = chunks[chunkIdx];
      if (!targetChunk) return;

      if (isOffline) {
        setErrorHi(
          'AI ऑडियो पाठ सुनने के लिए ऑनलाइन मोड आवश्यक है। नीचे "ऑनलाइन मोड चालू करें" पर क्लिक करें।'
        );
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorHi(null);
      setIsLoading(true);
      setActiveChunkIdx(chunkIdx);

      try {
        const { objectUrl } = await fetchGeminiTtsAudioUrl({
          scriptHi: targetChunk.scriptText,
          voiceName: voiceId,
          mode: 'bhakti',
          signal: controller.signal,
        });

        setAudioUrl(objectUrl);

        window.requestAnimationFrame(() => {
          const el = audioRef.current;
          if (!el) return;
          el.src = objectUrl;
          el.playbackRate = playbackRate;

          const startPlayback = () => {
            if (
              typeof seekRatio === 'number' &&
              el.duration > 0 &&
              Number.isFinite(el.duration)
            ) {
              el.currentTime = Math.max(
                0,
                Math.min(el.duration - 0.1, el.duration * seekRatio)
              );
            }
            el.play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch(() => {
                setIsPlaying(false);
              });
          };

          if (el.readyState >= 1) {
            setDuration(el.duration || 0);
            startPlayback();
          } else {
            el.onloadedmetadata = () => {
              setDuration(el.duration || 0);
              startPlayback();
            };
          }
        });
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setErrorHi(
          err instanceof Error
            ? err.message
            : 'ऑडियो पाठ तैयार करने में त्रुटि आई। कृपया पुनः प्रयास करें।'
        );
        setIsPlaying(false);
      } finally {
        setIsLoading(false);
      }
    },
    [chunks, isOffline, voiceId, playbackRate]
  );

  const handleTogglePlay = () => {
    if (isLoading) return;
    if (!audioUrl) {
      void loadAndPlayChunk(activeChunkIdx);
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleRestart = () => {
    if (!audioUrl) {
      void loadAndPlayChunk(0);
      return;
    }
    if (activeChunkIdx !== 0) {
      void loadAndPlayChunk(0);
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    el.play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextSec = Number(e.target.value);
    const el = audioRef.current;
    if (!el || !Number.isFinite(nextSec)) return;
    el.currentTime = nextSec;
    setCurrentTime(nextSec);

    if (currentChunk && el.duration > 0) {
      const ratio = Math.max(0, Math.min(0.9999, nextSec / el.duration));
      const matched = currentChunk.lineTimeline.find(
        (seg) => ratio >= seg.startRatio && ratio < seg.endRatio
      );
      const localIdx = matched?.index ?? 0;
      const globalIdx = currentChunk.globalLineIndices[localIdx] ?? null;
      lastReportedLineRef.current = globalIdx;
      onActiveLineChange(globalIdx);
    }
  };

  const seekToGlobalLine = useCallback(
    (globalLineIdx: number) => {
      const targetChunkIdx = chunks.findIndex((c) =>
        c.globalLineIndices.includes(globalLineIdx)
      );
      if (targetChunkIdx < 0) return;

      const chunk = chunks[targetChunkIdx];
      const localIdx = chunk.globalLineIndices.indexOf(globalLineIdx);
      const seg = chunk.lineTimeline[localIdx];
      const startRatio = seg?.startRatio ?? 0;

      lastReportedLineRef.current = globalLineIdx;
      onActiveLineChange(globalLineIdx);

      if (targetChunkIdx === activeChunkIdx && audioUrl && audioRef.current) {
        const el = audioRef.current;
        if (el.duration > 0 && Number.isFinite(el.duration)) {
          el.currentTime = el.duration * startRatio;
          setCurrentTime(el.currentTime);
        }
        if (!isPlaying) {
          el.play()
            .then(() => setIsPlaying(true))
            .catch(() => {});
        }
      } else {
        void loadAndPlayChunk(targetChunkIdx, startRatio);
      }
    },
    [chunks, activeChunkIdx, audioUrl, isPlaying, loadAndPlayChunk, onActiveLineChange]
  );

  // Register handle so clicking any verse in BhaktiPoojaSection jumps audio right to that verse
  useEffect(() => {
    onRegisterHandle?.({
      isPlaying,
      isLoaded: Boolean(audioUrl),
      seekToGlobalLine,
    });
  }, [onRegisterHandle, isPlaying, audioUrl, seekToGlobalLine]);

  const handleAudioEnded = () => {
    // Auto-advance to next chunk if multi-part scripture
    if (activeChunkIdx + 1 < chunks.length) {
      void loadAndPlayChunk(activeChunkIdx + 1);
      return;
    }
    if (loopEnabled) {
      if (chunks.length > 1) {
        void loadAndPlayChunk(0);
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current.play();
      }
      return;
    }
    setIsPlaying(false);
    lastReportedLineRef.current = null;
    onActiveLineChange(null);
  };

  return (
    <div
      aria-label="भक्ति ऑडियो पाठ नियंत्रक"
      className={`bg-[#FAF8F4] dark:bg-[#1D1814] border-b border-[#E4DDD1] dark:border-[#362E26] ${
        compact ? 'px-4 py-2.5' : 'px-4 sm:px-6 py-3'
      } space-y-2.5`}
    >
      <audio
        ref={audioRef}
        preload="none"
        onEnded={handleAudioEnded}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Primary Play / Loading + Label */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            disabled={isLoading}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isPlaying
                ? 'bg-[#1C1814] text-[#FAF8F4] dark:bg-[#F4EFE6] dark:text-[#14110E]'
                : 'bg-[#B83B1D] hover:bg-[#932D15] text-[#FAF8F4]'
            } disabled:opacity-60`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>स्वर तैयार हो रहा है...</span>
              </>
            ) : isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>ऑडियो रोकें</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{audioUrl ? 'पुनः सुनें' : 'AI ऑडियो पाठ सुनें'}</span>
              </>
            )}
          </button>

          {audioUrl && (
            <button
              type="button"
              onClick={handleRestart}
              title="आरंभ से सुनें"
              aria-label="ऑडियो आरंभ से सुनें"
              className="p-2 min-h-[34px] bg-[#FFFFFF] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#645B50] hover:text-[#1C1814] rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#645B50] dark:text-[#B8ADA0] min-w-0">
            <Headphones className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isPlaying
                ? 'पंक्ति-दर-पंक्ति सजीव हाइलाइट सक्रिय · किसी भी पंक्ति पर क्लिक कर सुनें'
                : 'शुद्ध संस्कृत-हिंदी स्वर पाठ · पंक्ति हाइलाइट के साथ'}
            </span>
          </div>
        </div>

        {/* Voice, Speed, Tanpura & Repeat Controls */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {chunks.length > 1 && (
            <span className="px-2 py-1 text-[11px] font-mono tabular-nums text-[#645B50] bg-[#FFFFFF] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] rounded">
              भाग {activeChunkIdx + 1}/{chunks.length}
            </span>
          )}

          <select
            aria-label="पाठ स्वर चुनें"
            value={voiceId}
            onChange={(e) => setVoiceId(e.target.value as GeminiTtsVoiceId)}
            className="px-2.5 py-1.5 min-h-[34px] text-xs font-medium bg-[#FFFFFF] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] focus:border-[#B83B1D] rounded text-[#1C1814] dark:text-[#F4EFE6] outline-none cursor-pointer"
          >
            {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.labelHi}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              setPlaybackRate((prev) => {
                const idx = SPEED_CHOICES.indexOf(
                  prev as (typeof SPEED_CHOICES)[number]
                );
                return SPEED_CHOICES[(idx + 1) % SPEED_CHOICES.length];
              })
            }
            title="उच्चारण गति बदलें"
            className="px-2 py-1.5 min-h-[34px] text-[11px] font-mono tabular-nums font-semibold bg-[#FFFFFF] dark:bg-[#26201A] border border-[#E4DDD1] dark:border-[#362E26] hover:border-[#B83B1D] text-[#1C1814] dark:text-[#F4EFE6] rounded cursor-pointer"
          >
            {playbackRate}x
          </button>

          <button
            type="button"
            onClick={() => setTanpuraOn((prev) => !prev)}
            aria-pressed={tanpuraOn}
            title="136.1 Hz ॐ तानपूरा ध्वनि चालू/बंद करें"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer ${
              tanpuraOn
                ? 'bg-[#FCEEE9] border-[#B83B1D] text-[#B83B1D]'
                : 'bg-[#FFFFFF] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Music2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">तानपूरा</span>
          </button>

          <button
            type="button"
            onClick={() => setLoopEnabled((prev) => !prev)}
            aria-pressed={loopEnabled}
            title="पाठ दोहराएँ (Loop)"
            className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[34px] text-xs font-medium rounded border transition-colors cursor-pointer ${
              loopEnabled
                ? 'bg-[#FCEEE9] border-[#B83B1D] text-[#B83B1D]'
                : 'bg-[#FFFFFF] dark:bg-[#26201A] border-[#E4DDD1] dark:border-[#362E26] text-[#645B50] hover:text-[#1C1814]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Progress Scrubber (shown once audio is loaded) */}
      {audioUrl && (
        <div className="flex items-center gap-3 pt-0.5">
          <Volume2 className="w-3.5 h-3.5 text-[#B83B1D] shrink-0" aria-hidden="true" />
          <span className="text-[11px] font-mono tabular-nums text-[#645B50] dark:text-[#B8ADA0] w-10 shrink-0">
            {formatAudioTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 1}
            step={0.1}
            value={Math.min(currentTime, duration || 1)}
            onChange={handleScrub}
            aria-label="ऑडियो प्रगति नियंत्रण"
            className="flex-1 accent-[#B83B1D] h-1.5 cursor-pointer"
          />
          <span className="text-[11px] font-mono tabular-nums text-[#645B50] dark:text-[#B8ADA0] w-10 text-right shrink-0">
            {formatAudioTime(duration)}
          </span>
        </div>
      )}

      {/* Helpful Error / Offline Switch Notice */}
      {errorHi && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#9F2B2B] dark:text-[#F07373]">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{errorHi}</span>
          </span>
          {isOffline && (
            <button
              type="button"
              onClick={() => {
                setMode('online');
                setErrorHi(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#B83B1D] text-[#FAF8F4] rounded cursor-pointer"
            >
              <Wifi className="w-3 h-3" aria-hidden="true" />
              <span>ऑनलाइन मोड चालू करें</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
