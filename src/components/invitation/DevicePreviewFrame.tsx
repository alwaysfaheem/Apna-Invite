import React from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

interface DevicePreviewFrameProps {
  device: 'desktop' | 'mobile';
  slug?: string;
  children: React.ReactNode;
}

/**
 * Renders either a sleek macOS-style Liquid Glass desktop browser frame
 * or an authentic iPhone Liquid Glass mobile frame with status bar, Dynamic Island,
 * smooth internal scroll viewport, and home indicator bar.
 */
export function DevicePreviewFrame({ device, slug, children }: DevicePreviewFrameProps) {
  if (device === 'mobile') {
    return (
      <div className="h-full max-h-[820px] w-[382px] max-w-full flex flex-col relative select-none">
        {/* Outer Titanium / Liquid Glass Phone Shell */}
        <div className="relative flex-1 min-h-0 flex flex-col rounded-[48px] p-[9px] bg-gradient-to-b from-stone-800 via-stone-900 to-stone-950 shadow-[0_28px_70px_-18px_rgba(20,14,18,0.48),0_0_0_1px_rgba(255,255,255,0.45)_inset]">
          {/* Subtle hardware side buttons */}
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -left-[3px] top-24 w-[3px] h-7 rounded-l-full bg-stone-700"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -left-[3px] top-36 w-[3px] h-12 rounded-l-full bg-stone-700"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -right-[3px] top-32 w-[3px] h-16 rounded-r-full bg-stone-700"
          />

          {/* Inner OLED Glass Display */}
          <div className="relative flex-1 min-h-0 flex flex-col rounded-[39px] overflow-hidden bg-white ring-1 ring-black/40">
            {/* iOS Status Bar + Dynamic Island */}
            <div className="shrink-0 h-11 px-6 bg-white/92 backdrop-blur-md border-b border-stone-200/60 flex items-center justify-between text-stone-900 z-30">
              <span className="text-[11px] font-semibold tracking-tight tabular-nums">9:41</span>

              {/* Dynamic Island Pill */}
              <div
                aria-hidden="true"
                className="w-[86px] h-[22px] rounded-full bg-stone-950 flex items-center justify-end px-2 shadow-inner"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-stone-800 ring-1 ring-stone-700/80" />
              </div>

              <div className="flex items-center gap-1 text-stone-800">
                <Signal className="w-3 h-3" />
                <Wifi className="w-3 h-3" />
                <Battery className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Scrollable Mobile Invitation Viewport */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden preview-scroll relative select-text">
              {children}
            </div>

            {/* iOS Home Indicator Bar */}
            <div className="shrink-0 h-5 bg-white/88 backdrop-blur-md border-t border-stone-200/40 flex items-center justify-center z-30">
              <span className="w-28 h-1 rounded-full bg-stone-900/75" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl h-full flex flex-col rounded-2xl overflow-hidden bg-white shadow-2xl border border-white/80">
      {/* Subtle Desktop Browser Chrome */}
      <div className="shrink-0 h-9 px-4 bg-white/85 backdrop-blur-md border-b border-stone-200/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-300/90" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-300/90" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-300/90" />
        </div>
        <div className="px-3 py-0.5 rounded-full bg-stone-100/90 border border-stone-200/70 text-[11px] font-mono text-stone-500 truncate max-w-[260px] sm:max-w-sm">
          apnainvite.in/invite/{slug || 'preview'}
        </div>
        <div className="w-10 shrink-0" />
      </div>

      {/* Scrollable Desktop Invitation Viewport */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden preview-scroll relative">
        {children}
      </div>
    </div>
  );
}
