import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Instagram,
  Link2,
  QrCode,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Invitation } from '../../types/wedding';
import { InvitationEditorConfig } from '../../utils/editorConfigStore';
import {
  copyUrlToClipboard,
  generateInstagramStoryCanvas,
  GeneratedStoryResult,
  InstagramStoryLayout,
  triggerStoryDownload,
} from '../../utils/instagramStoryGenerator';

interface InstagramStoryModalProps {
  open: boolean;
  onClose: () => void;
  invitation: Invitation;
  editorConfig?: InvitationEditorConfig;
  shareUrl: string;
}

const HEADLINE_PRESETS = ['Save the Date', "We're Getting Married!", 'Join Our Celebration'];

const LAYOUT_CHOICES: Array<{ id: InstagramStoryLayout; label: string; desc: string }> = [
  { id: 'template', label: 'Template Card', desc: 'Matching theme frame' },
  { id: 'photo', label: 'Full Photo', desc: 'Edge-to-edge portrait' },
  { id: 'minimal', label: 'Minimal Luxe', desc: 'Monogram & clean type' },
];

export function InstagramStoryModal({
  open,
  onClose,
  invitation,
  editorConfig,
  shareUrl,
}: InstagramStoryModalProps) {
  const [layout, setLayout] = useState<InstagramStoryLayout>('template');
  const [headline, setHeadline] = useState(() =>
    editorConfig?.openingWordsMode === 'custom' && editorConfig.openingWordsCustom.trim()
      ? editorConfig.openingWordsCustom.trim()
      : 'Save the Date'
  );
  const [includeQr, setIncludeQr] = useState(true);
  const [includeLinkBadge, setIncludeLinkBadge] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [storyResult, setStoryResult] = useState<GeneratedStoryResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [actionStatus, setActionStatus] = useState<string>('');
  const [sharingBusy, setSharingBusy] = useState(false);

  // Re-generate 1080x1920 PNG canvas live whenever options change while modal is open
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);

    const timer = window.setTimeout(async () => {
      try {
        const result = await generateInstagramStoryCanvas({
          invitation,
          editorConfig,
          shareUrl,
          layout,
          headline,
          includeQr,
          includeLinkBadge,
        });
        if (!cancelled) {
          setStoryResult(result);
        }
      } catch {
        // Keep previous preview if any error occurs
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, invitation, editorConfig, shareUrl, layout, headline, includeQr, includeLinkBadge]);

  const handleCopyLink = async () => {
    await copyUrlToClipboard(shareUrl);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleDirectShareToInstagram = async () => {
    if (!storyResult) return;
    setSharingBusy(true);
    setActionStatus('');

    // Always auto-copy the invitation URL so it is immediately ready for Instagram's Link Sticker
    await copyUrlToClipboard(shareUrl);
    setCopiedLink(true);

    const coupleLabel = `${invitation.brideName.split(' ')[0]} & ${invitation.groomName.split(' ')[0]}`;

    try {
      if (storyResult.blob && typeof navigator !== 'undefined' && typeof File !== 'undefined') {
        const storyFile = new File([storyResult.blob], storyResult.fileName, {
          type: 'image/png',
        });

        const nav = navigator as Navigator & {
          canShare?: (data?: ShareData) => boolean;
        };

        if (nav.share && (!nav.canShare || nav.canShare({ files: [storyFile] }))) {
          await nav.share({
            files: [storyFile],
            title: `${coupleLabel} — Wedding Invitation`,
            text: `You're invited to ${coupleLabel}'s wedding! Open the invitation: ${shareUrl}`,
          });
          setActionStatus(
            'Invitation link copied! In Instagram Stories, tap Sticker → Link and paste it.'
          );
          setSharingBusy(false);
          return;
        }
      }
    } catch (err) {
      // If user dismissed native share sheet, don't force download
      if (err instanceof Error && err.name === 'AbortError') {
        setActionStatus('Invitation link copied to clipboard.');
        setSharingBusy(false);
        return;
      }
    }

    // Desktop / fallback flow: auto-download crisp 1080x1920 PNG + keep link copied
    triggerStoryDownload(storyResult.dataUrl, storyResult.fileName);
    setActionStatus(
      '9:16 Story PNG downloaded & invitation link copied! Upload to Instagram Story and paste your link into the Link Sticker.'
    );
    setSharingBusy(false);
  };

  const handleDownloadOnly = async () => {
    if (!storyResult) return;
    triggerStoryDownload(storyResult.dataUrl, storyResult.fileName);
    await copyUrlToClipboard(shareUrl);
    setCopiedLink(true);
    setActionStatus('1080 × 1920 Story PNG saved & invitation link copied to clipboard.');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[280] bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-3xl max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden text-stone-900"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-stone-300" />
            </div>

            {/* Header */}
            <div className="px-5 py-3.5 border-b border-stone-100 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Instagram className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-stone-900 truncate">
                    Share on Instagram Story
                  </h3>
                  <p className="text-xs text-stone-500 tabular-nums truncate">
                    Auto-sized 1080 × 1920 (9:16) · Link &amp; QR embedded
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Instagram Story studio"
                className="w-10 h-10 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Body: 2-Column Desktop / Stacked Mobile */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-[290px_minmax(0,1fr)]">
              {/* Left: Live 9:16 Story Preview Stage */}
              <div className="bg-stone-950 p-5 flex flex-col items-center justify-center gap-3">
                <div className="relative w-[205px] sm:w-[235px] aspect-[9/16] rounded-2xl overflow-hidden bg-stone-900 shadow-2xl ring-1 ring-white/15">
                  {storyResult ? (
                    <img
                      src={storyResult.dataUrl}
                      alt="9:16 Instagram Story preview"
                      className={`w-full h-full object-cover transition-opacity duration-200 ${
                        rendering ? 'opacity-65' : 'opacity-100'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-stone-400">
                      <ImageIcon className="w-6 h-6 animate-pulse" />
                      <span className="text-xs">Preparing 9:16 canvas...</span>
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-stone-400 tabular-nums text-center">
                  1080 × 1920 px · Instagram Story Ready
                </p>
              </div>

              {/* Right: Controls & Share Actions */}
              <div className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Layout Switcher */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-2">
                      Story Style
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {LAYOUT_CHOICES.map((opt) => {
                        const active = layout === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setLayout(opt.id)}
                            className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer min-h-[56px] ${
                              active
                                ? 'border-[#8C3D4B] bg-[#8C3D4B]/7 text-stone-900'
                                : 'border-stone-200 bg-white hover:bg-stone-50 text-stone-700'
                            }`}
                          >
                            <p className="text-xs font-semibold truncate">{opt.label}</p>
                            <p className="text-[10px] text-stone-500 truncate mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Headline Input + Quick Chips */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                      Story Headline
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="Save the Date"
                      className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {HEADLINE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setHeadline(preset)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                            headline === preset
                              ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 text-[#8C3D4B]'
                              : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Canvas Overlays Toggles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIncludeQr((v) => !v)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors min-h-[44px] ${
                        includeQr
                          ? 'border-[#8C3D4B] bg-[#8C3D4B]/6 text-stone-900'
                          : 'border-stone-200 text-stone-500 hover:bg-stone-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <QrCode className="w-3.5 h-3.5 text-[#8C3D4B] shrink-0" />
                        Scannable QR
                      </span>
                      <span className="text-[11px] font-semibold">
                        {includeQr ? 'On' : 'Off'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIncludeLinkBadge((v) => !v)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors min-h-[44px] ${
                        includeLinkBadge
                          ? 'border-[#8C3D4B] bg-[#8C3D4B]/6 text-stone-900'
                          : 'border-stone-200 text-stone-500 hover:bg-stone-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Link2 className="w-3.5 h-3.5 text-[#8C3D4B] shrink-0" />
                        Link Badge
                      </span>
                      <span className="text-[11px] font-semibold">
                        {includeLinkBadge ? 'On' : 'Off'}
                      </span>
                    </button>
                  </div>

                  {/* Embedded Invitation Link Preview */}
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/85 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-stone-700">
                        Invitation link (auto-copied on share)
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C3D4B] hover:underline cursor-pointer"
                      >
                        {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedLink ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-[11px] font-mono text-stone-600 truncate">{shareUrl}</p>
                  </div>

                  {actionStatus && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{actionStatus}</span>
                    </div>
                  )}
                </div>

                {/* Sticky / Bottom Actions */}
                <div className="space-y-2 pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    disabled={!storyResult || sharingBusy}
                    onClick={handleDirectShareToInstagram}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#8C3D4B] hover:bg-[#76303D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <Share2 className="w-4 h-4" />
                    {sharingBusy ? 'Preparing Story...' : 'Share to Instagram Story'}
                  </button>

                  <button
                    type="button"
                    disabled={!storyResult}
                    onClick={handleDownloadOnly}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download 9:16 Story PNG &amp; Copy Link
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
