import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Maximize2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GalleryLayout, GalleryPhoto } from '../../types/wedding';

interface PhotoGallerySectionProps {
  photos: GalleryPhoto[];
  layout?: GalleryLayout;
  headingFont: string;
  accentColor: string;
  textColor: string;
  mutedText: string;
  subtleBorder: string;
  darkSurface: boolean;
  reducedMotion: boolean;
}

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - activeIndex;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

function getCoverflowStyle(offset: number, darkSurface: boolean): React.CSSProperties {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : 1;

  if (abs === 0) {
    return {
      transform: 'translateX(0%) translateZ(0px) rotateY(0deg) scale(1)',
      opacity: 1,
      zIndex: 100,
      boxShadow: darkSurface
        ? '0 24px 60px -12px rgba(0,0,0,0.72), 0 0 0 2px rgba(255,255,255,0.32)'
        : '0 22px 50px -14px rgba(28,25,23,0.32), 0 0 0 2px rgba(255,255,255,0.85)',
    };
  }
  if (abs === 1) {
    return {
      transform: `translateX(${sign * 60}%) translateZ(-150px) rotateY(${sign * 45}deg) scale(0.85)`,
      opacity: 0.75,
      zIndex: 99,
      boxShadow: darkSurface
        ? '0 18px 40px -12px rgba(0,0,0,0.58)'
        : '0 16px 36px -14px rgba(28,25,23,0.22)',
    };
  }
  if (abs === 2) {
    return {
      transform: `translateX(${sign * 120}%) translateZ(-300px) rotateY(${sign * 90}deg) scale(0.7)`,
      opacity: 0.5,
      zIndex: 98,
    };
  }
  return {
    transform: `translateX(${sign * 180}%) translateZ(-450px) rotateY(${sign * 135}deg) scale(0.7)`,
    opacity: abs === 3 ? 0.3 : 0,
    zIndex: Math.max(90, 97 - abs),
    pointerEvents: abs > 3 ? 'none' : 'auto',
  };
}

export function PhotoGallerySection({
  photos,
  layout = 'cards',
  headingFont,
  accentColor,
  textColor,
  mutedText,
  subtleBorder,
  darkSurface,
  reducedMotion,
}: PhotoGallerySectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const lightboxTouchStartX = useRef<number | null>(null);
  const thumbStripRef = useRef<HTMLDivElement | null>(null);

  const count = photos.length;

  useEffect(() => {
    if (activeIndex >= count && count > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setIsPaused(true);
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setIsPaused(true);
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  // Gentle auto-advance for 3D Coverflow, pausing immediately on interaction or lightbox open
  useEffect(() => {
    if (layout !== 'cards' || count <= 1 || isPaused || lightboxIndex !== null || reducedMotion) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [layout, count, isPaused, lightboxIndex, reducedMotion]);

  // Keyboard controls for fullscreen lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + count) % count));
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % count));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, count]);

  // Keep active thumbnail centered in lightbox filmstrip
  useEffect(() => {
    if (lightboxIndex === null || !thumbStripRef.current) return;
    const activeThumb = thumbStripRef.current.children[lightboxIndex] as HTMLElement | undefined;
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [lightboxIndex, reducedMotion]);

  if (count === 0) return null;

  const handleStageTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleStageTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 36) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    lightboxTouchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    if (lightboxTouchStartX.current === null || lightboxIndex === null) return;
    const endX = e.changedTouches[0]?.clientX ?? lightboxTouchStartX.current;
    const delta = endX - lightboxTouchStartX.current;
    lightboxTouchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) {
        setLightboxIndex((lightboxIndex + 1) % count);
      } else {
        setLightboxIndex((lightboxIndex - 1 + count) % count);
      }
    }
  };

  const activePhoto = photos[activeIndex] || photos[0];

  return (
    <div className="w-full">
      {/* Section Heading */}
      <div className="text-center mb-6 @2xl:mb-9 px-4">
        <p
          className="text-[10px] @2xl:text-xs tracking-[0.26em] uppercase mb-2"
          style={{ color: mutedText }}
        >
          Captured Moments
        </p>
        <h2
          className="text-2xl @2xl:text-4xl tracking-[0.14em] uppercase"
          style={{ fontFamily: headingFont, color: accentColor }}
        >
          Photo Gallery
        </h2>
      </div>

      {/* MODE 1: 3D PERSPECTIVE COVERFLOW CAROUSEL (FLAGSHIP DEFAULT) */}
      {layout === 'cards' && (
        <div
          className="relative w-full select-none"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            className="relative w-full h-[340px] @2xl:h-[520px] flex items-center justify-center overflow-hidden touch-pan-y"
            style={{ perspective: '1000px' }}
            onTouchStart={handleStageTouchStart}
            onTouchEnd={handleStageTouchEnd}
          >
            {/* 3D Card Stack */}
            <div
              className="relative w-full h-full flex items-center justify-center"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {photos.map((photo, idx) => {
                const offset = getCircularOffset(idx, activeIndex, count);
                const isActive = offset === 0;
                const style = getCoverflowStyle(offset, darkSurface);
                return (
                  <button
                    key={photo.id || idx}
                    type="button"
                    aria-label={
                      isActive
                        ? `Open photograph ${idx + 1} of ${count} fullscreen`
                        : `View photograph ${idx + 1}`
                    }
                    onClick={() => {
                      setIsPaused(true);
                      if (isActive) {
                        setLightboxIndex(idx);
                      } else {
                        setActiveIndex(idx);
                      }
                    }}
                    className={`group absolute h-[92%] aspect-[3/4] rounded-2xl overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                      reducedMotion
                        ? 'transition-opacity duration-200'
                        : 'transition-all duration-[1100ms] ease-in-out'
                    }`}
                    style={style}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `Wedding photograph ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                    {/* Subtle Vignette + Active Lightbox Hint */}
                    <div
                      className={`absolute inset-0 transition-opacity duration-500 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                      {photo.caption && (
                        <p className="absolute inset-x-3.5 bottom-3 text-[11px] @2xl:text-xs text-white/95 text-center leading-snug line-clamp-2 drop-shadow-xs">
                          {photo.caption}
                        </p>
                      )}
                      <span
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/38 backdrop-blur-sm text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Translucent Circular Prev / Next Navigation Buttons */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 @2xl:left-7 top-1/2 -translate-y-1/2 z-[200] w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: darkSurface ? 'rgba(0,0,0,0.46)' : 'rgba(255,255,255,0.78)',
                    border: `1px solid ${darkSurface ? 'rgba(255,255,255,0.22)' : subtleBorder}`,
                    color: darkSurface ? '#FFFFFF' : textColor,
                  }}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 @2xl:right-7 top-1/2 -translate-y-1/2 z-[200] w-10 h-10 @2xl:w-11 @2xl:h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: darkSurface ? 'rgba(0,0,0,0.46)' : 'rgba(255,255,255,0.78)',
                    border: `1px solid ${darkSurface ? 'rgba(255,255,255,0.22)' : subtleBorder}`,
                    color: darkSurface ? '#FFFFFF' : textColor,
                  }}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Pagination Counter + Expanding Indicator Dots */}
          <div className="mt-4 @2xl:mt-5 flex flex-col items-center gap-2.5 px-4">
            <p
              className="text-xs @2xl:text-sm tracking-[0.2em] tabular-nums"
              style={{ color: mutedText }}
            >
              {activeIndex + 1} / {count}
            </p>
            {count > 1 && (
              <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Gallery slides">
                {photos.map((photo, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={photo.id || idx}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show photo ${idx + 1}`}
                      onClick={() => {
                        setIsPaused(true);
                        setActiveIndex(idx);
                      }}
                      className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                      style={{
                        width: active ? 24 : 7,
                        backgroundColor: active ? accentColor : `${accentColor}45`,
                      }}
                    />
                  );
                })}
              </div>
            )}
            {activePhoto?.caption && (
              <p className="sr-only">{activePhoto.caption}</p>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: EDITORIAL FRAMED GRID */}
      {layout === 'grid' && (
        <div className="px-5 @2xl:px-10">
          <div className="grid grid-cols-2 @2xl:grid-cols-3 gap-3 @2xl:gap-4">
            {photos.map((photo, idx) => (
              <motion.button
                key={photo.id || idx}
                type="button"
                initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: Math.min(idx * 0.06, 0.3) }}
                onClick={() => setLightboxIndex(idx)}
                className="group relative aspect-[4/5] rounded-xl overflow-hidden border text-left cursor-pointer"
                style={{ borderColor: subtleBorder }}
              >
                <img
                  src={photo.url}
                  alt={photo.caption || `Wedding photograph ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {photo.caption && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-2.5 @2xl:p-3">
                    <p className="text-[10px] @2xl:text-xs text-white/95 line-clamp-1">{photo.caption}</p>
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* MODE 3: ASYMMETRIC MASONRY COLLAGE */}
      {layout === 'masonry' && (
        <div className="px-5 @2xl:px-10">
          <div className="columns-2 @2xl:columns-3 gap-3 @2xl:gap-4 space-y-3 @2xl:space-y-4">
            {photos.map((photo, idx) => {
              const aspectClass =
                idx % 3 === 0 ? 'aspect-[3/4]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-[4/5]';
              return (
                <motion.button
                  key={photo.id || idx}
                  type="button"
                  initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
                  whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.55, delay: Math.min(idx * 0.06, 0.3) }}
                  onClick={() => setLightboxIndex(idx)}
                  className={`group relative block w-full break-inside-avoid ${aspectClass} rounded-xl overflow-hidden border text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1`}
                  style={{ borderColor: subtleBorder }}
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || `Wedding photograph ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {photo.caption && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-2.5">
                      <p className="text-[10px] @2xl:text-xs text-white/95 line-clamp-2">{photo.caption}</p>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== FULLSCREEN LIGHTBOX MODAL WITH THUMBNAIL FILMSTRIP ==================== */}
      <AnimatePresence>
        {lightboxIndex !== null && photos[lightboxIndex] && (
          <motion.div
            key="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[300] h-[100dvh] w-screen bg-black/88 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
            onClick={() => setLightboxIndex(null)}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
          >
            {/* Top Bar: Counter + Close */}
            <div
              className="flex items-center justify-between text-white shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs sm:text-sm tracking-[0.2em] tabular-nums text-white/85 px-3 py-1.5 rounded-full bg-white/10">
                {lightboxIndex + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close lightbox"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Center High-Res Photo + Arrows */}
            <div
              className="relative flex-1 min-h-0 flex items-center justify-center my-3 sm:my-4"
              onClick={(e) => e.stopPropagation()}
            >
              {count > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex - 1 + count) % count)}
                  aria-label="Previous photo"
                  className="absolute left-0 sm:left-3 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={photos[lightboxIndex].id || lightboxIndex}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                  className="max-h-full max-w-[90%] sm:max-w-[80%] flex flex-col items-center justify-center"
                >
                  <img
                    src={photos[lightboxIndex].url}
                    alt={photos[lightboxIndex].caption || `Wedding photograph ${lightboxIndex + 1}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[68dvh] max-w-full object-contain rounded-xl shadow-2xl"
                  />
                  {photos[lightboxIndex].caption && (
                    <p className="mt-3 text-xs sm:text-sm text-white/85 text-center max-w-xl">
                      {photos[lightboxIndex].caption}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>

              {count > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % count)}
                  aria-label="Next photo"
                  className="absolute right-0 sm:right-3 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/50 hover:bg-black/75 border border-white/20 text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Bottom Scrollable Thumbnail Filmstrip */}
            {count > 1 && (
              <div
                ref={thumbStripRef}
                onClick={(e) => e.stopPropagation()}
                className="shrink-0 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto py-1.5 px-2 preview-scroll"
              >
                {photos.map((photo, idx) => {
                  const isCurrent = idx === lightboxIndex;
                  return (
                    <button
                      key={photo.id || idx}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View thumbnail ${idx + 1}`}
                      className={`relative h-12 w-12 sm:h-16 sm:w-16 shrink-0 rounded-lg overflow-hidden transition-all cursor-pointer ${
                        isCurrent ? 'opacity-100 scale-105' : 'opacity-50 hover:opacity-80'
                      }`}
                      style={
                        isCurrent
                          ? { boxShadow: `0 0 0 2px ${accentColor}, 0 0 0 4px rgba(255,255,255,0.28)` }
                          : undefined
                      }
                    >
                      <img
                        src={photo.url}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
