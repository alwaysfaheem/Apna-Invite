import React, { useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Scissors } from 'lucide-react';
import { formatAudioDuration } from '../../utils/audioUpload';

interface SongTimelineTrimmerProps {
  trackSeed: string;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  clipStart: number;
  clipEnd: number;
  onChangeClip: (start: number, end: number) => void;
  onPlaySelection: () => void;
  onPause: () => void;
  onSeek: (seconds: number) => void;
  disabled?: boolean;
}

const MIN_CLIP_SECONDS = 5;
const BAR_COUNT = 46;

function buildWaveformBars(seed: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    hash = Math.imul(hash ^ (i * 374761393), 668265263);
    const n = ((hash >>> 0) % 1000) / 1000;
    // Shape slightly fuller near the middle (typical chorus contour)
    const arch = Math.sin((i / (BAR_COUNT - 1)) * Math.PI);
    const height = Math.round(24 + (n * 0.65 + arch * 0.35) * 72);
    bars.push(Math.max(18, Math.min(98, height)));
  }
  return bars;
}

export function SongTimelineTrimmer({
  trackSeed,
  duration,
  currentTime,
  isPlaying,
  clipStart,
  clipEnd,
  onChangeClip,
  onPlaySelection,
  onPause,
  onSeek,
  disabled = false,
}: SongTimelineTrimmerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<'start' | 'end' | 'window' | null>(null);
  const dragOriginRef = useRef<{
    clientX: number;
    initStart: number;
    initEnd: number;
  }>({ clientX: 0, initStart: 0, initEnd: 0 });

  const bars = useMemo(() => buildWaveformBars(trackSeed || 'wedding-song'), [trackSeed]);

  const safeDuration = Math.max(0, Math.round(duration));
  const effectiveEnd =
    safeDuration > 0
      ? clipEnd > clipStart && clipEnd <= safeDuration
        ? clipEnd
        : safeDuration
      : 0;
  const effectiveStart =
    safeDuration > 0
      ? Math.max(0, Math.min(clipStart, Math.max(0, effectiveEnd - Math.min(MIN_CLIP_SECONDS, safeDuration))))
      : 0;

  const selectedLength = Math.max(0, Math.round(effectiveEnd - effectiveStart));
  const startPct = safeDuration > 0 ? (effectiveStart / safeDuration) * 100 : 0;
  const endPct = safeDuration > 0 ? (effectiveEnd / safeDuration) * 100 : 100;
  const playheadPct =
    safeDuration > 0 ? Math.max(0, Math.min(100, (currentTime / safeDuration) * 100)) : 0;

  const minGap = Math.min(MIN_CLIP_SECONDS, Math.max(1, safeDuration));

  const clientXToSeconds = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || safeDuration <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Math.round(ratio * safeDuration);
  };

  const commitRange = (nextStart: number, nextEnd: number) => {
    if (safeDuration <= 0) return;
    const clampedStart = Math.max(0, Math.min(safeDuration - minGap, Math.round(nextStart)));
    const clampedEnd = Math.max(clampedStart + minGap, Math.min(safeDuration, Math.round(nextEnd)));
    // Store 0 as clipEnd when full track end is selected
    const persistedEnd = clampedEnd >= safeDuration ? 0 : clampedEnd;
    onChangeClip(clampedStart, persistedEnd);
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    mode: 'start' | 'end' | 'window'
  ) => {
    if (disabled || safeDuration <= 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragMode(mode);
    dragOriginRef.current = {
      clientX: e.clientX,
      initStart: effectiveStart,
      initEnd: effectiveEnd,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragMode || safeDuration <= 0) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;

    if (dragMode === 'start') {
      const sec = clientXToSeconds(e.clientX);
      const nextStart = Math.max(0, Math.min(effectiveEnd - minGap, sec));
      commitRange(nextStart, effectiveEnd);
    } else if (dragMode === 'end') {
      const sec = clientXToSeconds(e.clientX);
      const nextEnd = Math.min(safeDuration, Math.max(effectiveStart + minGap, sec));
      commitRange(effectiveStart, nextEnd);
    } else if (dragMode === 'window') {
      const deltaPx = e.clientX - dragOriginRef.current.clientX;
      const deltaSec = Math.round((deltaPx / rect.width) * safeDuration);
      const span = dragOriginRef.current.initEnd - dragOriginRef.current.initStart;
      let nextStart = dragOriginRef.current.initStart + deltaSec;
      nextStart = Math.max(0, Math.min(safeDuration - span, nextStart));
      commitRange(nextStart, nextStart + span);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragMode) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const modeWas = dragMode;
    setDragMode(null);
    if (modeWas === 'start' || modeWas === 'window') {
      onSeek(effectiveStart);
    }
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || safeDuration <= 0 || dragMode) return;
    const clickedSec = clientXToSeconds(e.clientX);
    onSeek(clickedSec);
  };

  const applyPresetLength = (seconds: number | 'full') => {
    if (safeDuration <= 0) return;
    if (seconds === 'full') {
      onChangeClip(0, 0);
      onSeek(0);
      return;
    }
    const span = Math.min(seconds, safeDuration);
    const nextStart = Math.min(effectiveStart, Math.max(0, safeDuration - span));
    commitRange(nextStart, nextStart + span);
    onSeek(nextStart);
  };

  if (safeDuration <= 0) {
    return (
      <div className="rounded-xl border border-stone-200/90 bg-white px-3.5 py-3 text-xs text-stone-500 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <Scissors className="w-3.5 h-3.5 text-[#8C3D4B]" />
          Tap Play once to load the full song timeline so you can pick the best part.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Scissors className="w-3.5 h-3.5 text-[#8C3D4B]" />
          <p className="text-xs font-semibold text-stone-800">Select Best Part of Song</p>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-[#8C3D4B]/10 text-[#8C3D4B] text-[11px] font-semibold tabular-nums">
          {formatAudioDuration(effectiveStart)} – {formatAudioDuration(effectiveEnd)} ({selectedLength}s)
        </span>
      </div>

      {/* Interactive Waveform Timeline with Draggable Start / End Handles & Movable Highlight Window */}
      <div className="pt-1 pb-0.5 select-none touch-none">
        <div
          ref={trackRef}
          onClick={handleTrackClick}
          className="relative h-14 rounded-xl bg-stone-100/90 border border-stone-200/90 px-1.5 flex items-center gap-[2px] cursor-pointer overflow-visible"
        >
          {/* Dimmed Left Outside Region */}
          {startPct > 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-l-xl bg-stone-900/12 pointer-events-none z-10"
              style={{ width: `${startPct}%` }}
            />
          )}

          {/* Dimmed Right Outside Region */}
          {endPct < 100 && (
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 rounded-r-xl bg-stone-900/12 pointer-events-none z-10"
              style={{ width: `${100 - endPct}%` }}
            />
          )}

          {/* Selected Best-Part Window (Draggable to slide whole segment along timeline) */}
          <div
            role="slider"
            aria-label="Drag selected song segment along timeline"
            aria-valuemin={0}
            aria-valuemax={safeDuration}
            aria-valuenow={effectiveStart}
            onPointerDown={(e) => handlePointerDown(e, 'window')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="absolute inset-y-0 border-y-2 border-[#8C3D4B] bg-[#8C3D4B]/12 z-20 cursor-grab active:cursor-grabbing"
            style={{
              left: `${startPct}%`,
              width: `${Math.max(2, endPct - startPct)}%`,
            }}
          />

          {/* Waveform Bars */}
          {bars.map((height, idx) => {
            const barPct = ((idx + 0.5) / bars.length) * 100;
            const inSelection = barPct >= startPct && barPct <= endPct;
            const played = isPlaying && barPct >= startPct && barPct <= playheadPct;
            return (
              <span
                key={idx}
                aria-hidden="true"
                className={`flex-1 rounded-full transition-colors duration-100 ${
                  played
                    ? 'bg-[#6F2B38]'
                    : inSelection
                      ? 'bg-[#8C3D4B]/80'
                      : 'bg-stone-300/90'
                }`}
                style={{ height: `${height}%` }}
              />
            );
          })}

          {/* Live Moving Playhead Indicator */}
          {currentTime > 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-y-0.5 w-0.5 bg-stone-900 rounded-full z-25 pointer-events-none shadow-xs"
              style={{ left: `${playheadPct}%` }}
            />
          )}

          {/* Left Draggable Start Handle */}
          <button
            type="button"
            disabled={disabled}
            aria-label={`Start time ${formatAudioDuration(effectiveStart)}`}
            onPointerDown={(e) => handlePointerDown(e, 'start')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-30 w-4 h-12 rounded-md bg-[#8C3D4B] hover:bg-[#76303D] text-white shadow-md border border-white flex flex-col items-center justify-center gap-0.5 cursor-ew-resize"
            style={{ left: `${startPct}%` }}
            title="Drag to set start of best part"
          >
            <span className="w-0.5 h-3.5 rounded-full bg-white/90" />
          </button>

          {/* Right Draggable End Handle */}
          <button
            type="button"
            disabled={disabled}
            aria-label={`End time ${formatAudioDuration(effectiveEnd)}`}
            onPointerDown={(e) => handlePointerDown(e, 'end')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-30 w-4 h-12 rounded-md bg-[#8C3D4B] hover:bg-[#76303D] text-white shadow-md border border-white flex flex-col items-center justify-center gap-0.5 cursor-ew-resize"
            style={{ left: `${endPct}%` }}
            title="Drag to set end of best part"
          >
            <span className="w-0.5 h-3.5 rounded-full bg-white/90" />
          </button>
        </div>

        {/* Timeline Axis Labels */}
        <div className="flex items-center justify-between text-[10px] text-stone-400 tabular-nums mt-1.5 px-0.5">
          <span>0:00</span>
          <span className="text-stone-500 font-medium">
            {isPlaying ? `Playing ${formatAudioDuration(currentTime)}` : 'Drag handles or slide highlight'}
          </span>
          <span>{formatAudioDuration(safeDuration)}</span>
        </div>
      </div>

      {/* Fine-Tune Start & End Time Steppers */}
      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200/80">
          <span className="text-[11px] text-stone-500 font-medium">Start</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={disabled || effectiveStart <= 0}
              onClick={() => commitRange(effectiveStart - 1, effectiveEnd)}
              aria-label="Decrease start time by 1 second"
              className="w-5 h-5 rounded bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:border-[#8C3D4B] disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="text-xs font-semibold text-stone-900 tabular-nums w-9 text-center">
              {formatAudioDuration(effectiveStart)}
            </span>
            <button
              type="button"
              disabled={disabled || effectiveStart >= effectiveEnd - minGap}
              onClick={() => commitRange(effectiveStart + 1, effectiveEnd)}
              aria-label="Increase start time by 1 second"
              className="w-5 h-5 rounded bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:border-[#8C3D4B] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-stone-50 border border-stone-200/80">
          <span className="text-[11px] text-stone-500 font-medium">End</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={disabled || effectiveEnd <= effectiveStart + minGap}
              onClick={() => commitRange(effectiveStart, effectiveEnd - 1)}
              aria-label="Decrease end time by 1 second"
              className="w-5 h-5 rounded bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:border-[#8C3D4B] disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="text-xs font-semibold text-stone-900 tabular-nums w-9 text-center">
              {formatAudioDuration(effectiveEnd)}
            </span>
            <button
              type="button"
              disabled={disabled || effectiveEnd >= safeDuration}
              onClick={() => commitRange(effectiveStart, effectiveEnd + 1)}
              aria-label="Increase end time by 1 second"
              className="w-5 h-5 rounded bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:border-[#8C3D4B] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Action Row: Preview Selected Part + Quick Clip Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          disabled={disabled}
          onClick={isPlaying ? onPause : onPlaySelection}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors disabled:opacity-50"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {isPlaying ? 'Pause Preview' : 'Play Selected Part'}
        </button>

        <div className="flex items-center gap-1">
          {[30, 45, 60].map((sec) => {
            if (safeDuration < sec) return null;
            const active = selectedLength === sec;
            return (
              <button
                key={sec}
                type="button"
                disabled={disabled}
                onClick={() => applyPresetLength(sec)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                  active
                    ? 'border-[#8C3D4B] bg-[#8C3D4B]/10 text-[#8C3D4B]'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                {sec}s
              </button>
            );
          })}
          <button
            type="button"
            disabled={disabled}
            onClick={() => applyPresetLength('full')}
            title="Reset to full song"
            className={`px-2 py-1 rounded-md text-[11px] font-medium border inline-flex items-center gap-1 cursor-pointer transition-colors ${
              effectiveStart === 0 && effectiveEnd === safeDuration
                ? 'border-[#8C3D4B] bg-[#8C3D4B]/10 text-[#8C3D4B]'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
            }`}
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Full
          </button>
        </div>
      </div>
    </div>
  );
}
