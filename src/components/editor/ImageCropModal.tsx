import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, Maximize2, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HeroPhotoFit } from '../../types/wedding';
import { cropAndCompressImage } from '../../utils/imageUpload';

export interface ImageCropResult {
  croppedDataUrl: string;
  focalX: number;
  focalY: number;
  fit?: HeroPhotoFit;
}

interface ImageCropModalProps {
  open: boolean;
  title?: string;
  imageSrc: string;
  initialAspect?: 'portrait' | 'fullbody' | 'square' | 'landscape' | 'original';
  initialFocalX?: number;
  initialFocalY?: number;
  showFitToggle?: boolean;
  initialFit?: HeroPhotoFit;
  onClose: () => void;
  onApply: (result: ImageCropResult) => void;
}

type AspectPresetKey = 'portrait' | 'fullbody' | 'square' | 'landscape' | 'original';

const ASPECT_PRESETS: Array<{
  key: AspectPresetKey;
  label: string;
  ratio: number | null;
  frameClass: string;
}> = [
  { key: 'portrait', label: 'Portrait 3:4', ratio: 3 / 4, frameClass: 'aspect-[3/4] max-w-[270px]' },
  { key: 'fullbody', label: 'Full Body 2:3', ratio: 2 / 3, frameClass: 'aspect-[2/3] max-w-[245px]' },
  { key: 'square', label: 'Square 1:1', ratio: 1, frameClass: 'aspect-square max-w-[300px]' },
  { key: 'landscape', label: 'Wide 4:3', ratio: 4 / 3, frameClass: 'aspect-[4/3] max-w-[360px]' },
  { key: 'original', label: 'Original', ratio: null, frameClass: 'aspect-[4/3] max-w-[340px]' },
];

export function ImageCropModal({
  open,
  title = 'Crop & Reposition Photo',
  imageSrc,
  initialAspect = 'portrait',
  initialFocalX = 50,
  initialFocalY = 38,
  showFitToggle = false,
  initialFit = 'cover',
  onClose,
  onApply,
}: ImageCropModalProps) {
  const [aspectKey, setAspectKey] = useState<AspectPresetKey>(initialAspect);
  const [zoom, setZoom] = useState(1);
  const [focalX, setFocalX] = useState(initialFocalX);
  const [focalY, setFocalY] = useState(initialFocalY);
  const [fitMode, setFitMode] = useState<HeroPhotoFit>(initialFit);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origFocalX: number;
    origFocalY: number;
  }>({ active: false, startX: 0, startY: 0, origFocalX: 50, origFocalY: 50 });

  useEffect(() => {
    if (!open) return;
    setAspectKey(initialAspect);
    setZoom(1);
    setFocalX(initialFocalX);
    setFocalY(initialFocalY);
    setFitMode(initialFit);
    setError('');
  }, [open, imageSrc, initialAspect, initialFocalX, initialFocalY, initialFit]);

  const activePreset = ASPECT_PRESETS.find((p) => p.key === aspectKey) || ASPECT_PRESETS[0];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origFocalX: focalX,
      origFocalY: focalY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const sensitivity = 0.36 / Math.max(1, zoom * 0.65);
    const nextX = Math.max(0, Math.min(100, dragRef.current.origFocalX - dx * sensitivity));
    const nextY = Math.max(0, Math.min(100, dragRef.current.origFocalY - dy * sensitivity));
    setFocalX(Math.round(nextX * 10) / 10);
    setFocalY(Math.round(nextY * 10) / 10);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleReset = () => {
    setZoom(1);
    setFocalX(50);
    setFocalY(38);
    setError('');
  };

  const handleConfirm = async () => {
    setApplying(true);
    setError('');
    try {
      // If user chose full-body contain with no crop/zoom change, keep crisp image + focal coords
      if (showFitToggle && fitMode === 'contain' && zoom === 1 && aspectKey === 'original') {
        onApply({
          croppedDataUrl: imageSrc,
          focalX,
          focalY,
          fit: fitMode,
        });
        onClose();
        return;
      }

      const cropped = await cropAndCompressImage(
        imageSrc,
        {
          aspectRatio: activePreset.ratio,
          zoom,
          centerX: focalX,
          centerY: focalY,
        },
        1040,
        0.84
      );
      onApply({
        croppedDataUrl: cropped,
        focalX: 50,
        focalY: 42,
        fit: showFitToggle ? fitMode : undefined,
      });
      onClose();
    } catch (err) {
      // Fallback: if remote image blocks canvas export, still apply focal repositioning & fit
      if (showFitToggle) {
        onApply({
          croppedDataUrl: imageSrc,
          focalX,
          focalY,
          fit: fitMode,
        });
        onClose();
      } else {
        setError(err instanceof Error ? err.message : 'Could not crop this photograph.');
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-stone-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#8C3D4B]/10 text-[#8C3D4B] flex items-center justify-center shrink-0">
                  <Crop className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-stone-900 truncate">{title}</h3>
                  <p className="text-[11px] text-stone-500">
                    Drag photo to reposition · Use slider to zoom &amp; frame
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close crop dialog"
                className="w-8 h-8 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Interactive Crop Canvas Preview */}
              <div className="w-full rounded-2xl bg-stone-900/95 p-4 flex items-center justify-center min-h-[280px] sm:min-h-[320px] select-none">
                <div
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className={`relative w-full ${activePreset.frameClass} mx-auto rounded-xl overflow-hidden border-2 border-white/85 shadow-2xl cursor-grab active:cursor-grabbing touch-none bg-stone-950`}
                >
                  <img
                    src={imageSrc}
                    alt="Crop preview"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full pointer-events-none transition-transform duration-75 ${
                      showFitToggle && fitMode === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                    style={{
                      objectPosition: `${focalX}% ${focalY}%`,
                      transform: `scale(${zoom})`,
                      transformOrigin: `${focalX}% ${focalY}%`,
                    }}
                  />

                  {/* Subtle Rule-of-Thirds Guides */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                  >
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="border border-white/18" />
                    ))}
                  </div>

                  {/* Drag Hint Pill */}
                  <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-medium text-white/90 inline-flex items-center gap-1 whitespace-nowrap">
                    <Move className="w-3 h-3" />
                    Drag to reposition
                  </div>
                </div>
              </div>

              {/* Framing Mode (Hero Photo: Portrait Fill vs Full-Body Fit) */}
              {showFitToggle && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-stone-700">
                    Photo Framing Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFitMode('cover')}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        fitMode === 'cover'
                          ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 text-stone-900'
                          : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-600'
                      }`}
                    >
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        <Crop className="w-3.5 h-3.5 text-[#8C3D4B]" />
                        Portrait Fill
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        Fills frame edge-to-edge cleanly
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFitMode('contain');
                        setAspectKey('fullbody');
                      }}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        fitMode === 'contain'
                          ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 text-stone-900'
                          : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-600'
                      }`}
                    >
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        <Maximize2 className="w-3.5 h-3.5 text-[#8C3D4B]" />
                        Full-Body Fit
                      </p>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        Shows full head-to-toe outfit uncropped
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {/* Aspect Ratio Presets */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">Crop Aspect</label>
                <div className="flex flex-wrap gap-1.5">
                  {ASPECT_PRESETS.map((preset) => {
                    const active = aspectKey === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setAspectKey(preset.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#8C3D4B] border-[#8C3D4B] text-white'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Zoom Slider + Fine Focal Controls */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-700 inline-flex items-center gap-1.5">
                    <ZoomIn className="w-3.5 h-3.5 text-[#8C3D4B]" />
                    Zoom
                  </span>
                  <span className="text-stone-500 tabular-nums font-medium">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.15) * 100) / 100))}
                    aria-label="Zoom out"
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="flex-1 accent-[#8C3D4B] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.15) * 100) / 100))}
                    aria-label="Zoom in"
                    className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Quick Focal Presets */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setFocalX(50);
                        setFocalY(22);
                      }}
                      className="px-2.5 py-1 rounded-md border border-stone-200 text-[11px] text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      Top / Faces
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFocalX(50);
                        setFocalY(50);
                      }}
                      className="px-2.5 py-1 rounded-md border border-stone-200 text-[11px] text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      Center
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFocalX(50);
                        setFocalY(78);
                      }}
                      className="px-2.5 py-1 rounded-md border border-stone-200 text-[11px] text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      Lower
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {error}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200/80 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={applying}
                onClick={handleConfirm}
                className="px-4 py-2 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                {applying ? 'Applying...' : 'Apply Crop'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
