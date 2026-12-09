import React from 'react';
import { Music, Sparkles } from 'lucide-react';

interface SpinningMusicPlayerProps {
  musicEnabled: boolean;
  musicPlaying: boolean;
  onToggleMusic: () => void;
  songTitle?: string;
  sparklesOn: boolean;
  onToggleSparkles: () => void;
  accentColor: string;
  darkSurface: boolean;
  inModalPreview: boolean;
  reducedMotion: boolean;
}

export function SpinningMusicPlayer({
  musicEnabled,
  musicPlaying,
  onToggleMusic,
  songTitle,
  sparklesOn,
  onToggleSparkles,
  accentColor,
  darkSurface,
  inModalPreview,
  reducedMotion,
}: SpinningMusicPlayerProps) {
  const wrapperClass = inModalPreview
    ? 'sticky top-3 z-40 h-0 overflow-visible flex justify-end px-3 pointer-events-none'
    : 'fixed bottom-14 right-4 z-40 flex flex-col items-end gap-2.5 pointer-events-none';

  const cleanTitle = songTitle?.trim() || 'Wedding Music';

  return (
    <div className={wrapperClass}>
      <div className={`pointer-events-auto flex ${inModalPreview ? 'items-center gap-2' : 'flex-col items-end gap-2.5'}`}>
        {/* Subtle Sparkles Toggle */}
        <button
          type="button"
          onClick={onToggleSparkles}
          aria-label={sparklesOn ? 'Hide celebratory sparkles and petals' : 'Show celebratory sparkles and petals'}
          title={sparklesOn ? 'Hide sparkles' : 'Show sparkles'}
          className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
            darkSurface ? 'bg-black/45 border border-white/20' : 'bg-white/80 border border-stone-200/80'
          }`}
          style={{ color: sparklesOn ? accentColor : darkSurface ? 'rgba(255,255,255,0.55)' : '#78716C' }}
        >
          <Sparkles className="w-4 h-4" />
        </button>

        {/* ChungDoi-Style Spinning Vinyl / CD Disc Player + 4 Equalizer Bars + Track Label */}
        {musicEnabled && (
          <div className="group flex items-center gap-2">
            <span
              className={`max-w-[148px] truncate px-2.5 py-1 rounded-full text-[10px] font-medium tracking-wide backdrop-blur-md shadow-md transition-all duration-300 pointer-events-none ${
                musicPlaying
                  ? 'opacity-95 translate-x-0'
                  : 'opacity-0 translate-x-1.5 group-hover:opacity-95 group-hover:translate-x-0'
              } ${
                darkSurface
                  ? 'bg-black/60 text-white/90 border border-white/15'
                  : 'bg-white/90 text-stone-800 border border-stone-200/90'
              }`}
            >
              {musicPlaying ? cleanTitle : `Play · ${cleanTitle}`}
            </span>

            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicPlaying ? `Pause ${cleanTitle}` : `Play ${cleanTitle}`}
              title={musicPlaying ? `Pause ${cleanTitle}` : `Play ${cleanTitle}`}
              className="relative w-12 h-12 shrink-0 rounded-full flex items-center justify-center shadow-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, #27272A 0%, #18181B 42%, #09090B 66%, #27272A 82%, #09090B 100%)',
                boxShadow: `0 8px 24px -6px rgba(0,0,0,0.48), 0 0 0 2px ${accentColor}AA`,
              }}
            >
              {/* Spinning Vinyl Disc Grooves */}
              <span
                aria-hidden="true"
                className={`absolute inset-0 rounded-full flex items-center justify-center ${
                  musicPlaying && !reducedMotion ? 'animate-spin-cd' : ''
                }`}
              >
                {/* Concentric vinyl sheen */}
                <span className="absolute inset-1 rounded-full border border-white/12" />
                <span className="absolute inset-2.5 rounded-full border border-white/10" />
                <span
                  className="absolute inset-0 rounded-full opacity-35"
                  style={{
                    background:
                      'conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.45) 45deg, transparent 90deg, transparent 180deg, rgba(255,255,255,0.35) 225deg, transparent 270deg)',
                  }}
                />
                {/* Center themed record label */}
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center border border-white/40"
                  style={{ backgroundColor: accentColor }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-black/80" />
                </span>
              </span>

              {/* 4 Dancing Equalizer Bars Overlay (when playing) or Music Icon (when paused) */}
              {musicPlaying ? (
                <span
                  aria-hidden="true"
                  className="relative z-10 flex items-end justify-center gap-[2.5px] h-4 px-1.5 py-0.5 rounded-full bg-black/55 backdrop-blur-2xs"
                >
                  <span className="w-[2.5px] h-full rounded-full origin-bottom bg-white animate-eq-1" />
                  <span className="w-[2.5px] h-full rounded-full origin-bottom bg-white animate-eq-2" />
                  <span className="w-[2.5px] h-full rounded-full origin-bottom bg-white animate-eq-3" />
                  <span className="w-[2.5px] h-full rounded-full origin-bottom bg-white animate-eq-4" />
                </span>
              ) : (
                <span className="relative z-10 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center text-white">
                  <Music className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
