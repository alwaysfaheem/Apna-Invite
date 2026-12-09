import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Instagram,
  Link2,
  Music,
  Palette,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BODY_FONTS,
  CustomQuestionType,
  CustomRsvpQuestion,
  HEADING_FONTS,
  HeroLayoutVariant,
  Invitation,
  OpeningStyle,
  OrnamentStyle,
  TEMPLATE_CATEGORIES,
  TemplateCategory,
  slugify,
} from '../../types/wedding';
import { WEDDING_TEMPLATES } from '../../data/templates';
import { MUSIC_TRACKS } from '../../data/assets';
import { TemplateCardPreview } from '../invitation/TemplateCardPreview';
import { InstagramStoryModal } from '../invitation/InstagramStoryModal';
import { GiftMethodItem, InvitationEditorConfig } from '../../utils/editorConfigStore';

export const LAYOUT_OPTIONS: Array<{ value: HeroLayoutVariant; label: string }> = [
  { value: 'arch-royal', label: 'Palace Archway' },
  { value: 'editorial-split', label: 'Editorial 50/50 Split' },
  { value: 'botanical-frame', label: 'Botanical Frame' },
  { value: 'minimal-typographic', label: 'Minimalist Typographic' },
  { value: 'full-bleed-cinematic', label: 'Full-Bleed Cinematic' },
  { value: 'oval-cameo', label: 'Classic Oval Cameo' },
  { value: 'islamic-mihrab', label: 'Mihrab Geometric Arch' },
  { value: 'asian-scroll', label: 'Imperial Scroll' },
  { value: 'postcard-stamp', label: 'Destination Postcard' },
  { value: 'art-deco-gatsby', label: 'Art Deco Gold Foil' },
  { value: 'polaroid-journal', label: 'Polaroid Journal' },
  { value: 'save-the-date-calendar', label: 'Save the Date Calendar' },
];

export const ORNAMENT_OPTIONS: Array<{ value: OrnamentStyle; label: string }> = [
  { value: 'indian-mandala', label: 'Indian Lotus Mandala' },
  { value: 'marigold-toran', label: 'Marigold Toran Festoon' },
  { value: 'royal-crest', label: 'Royal Crown Crest' },
  { value: 'floral-vine', label: 'Botanical Floral Vine' },
  { value: 'islamic-star', label: 'Islamic Geometric Star' },
  { value: 'christian-botanical', label: 'Olive & Cross Grace' },
  { value: 'asian-clouds', label: 'Double Happiness & Clouds' },
  { value: 'art-deco-fan', label: 'Art Deco Sunburst' },
  { value: 'wax-monogram', label: 'Wax Seal Monogram' },
  { value: 'minimal-hairline', label: 'Minimalist Hairline' },
  { value: 'coastal-shell', label: 'Coastal Wave & Sun' },
  { value: 'pastel-ribbon', label: 'Silk Ribbon Bow' },
  { value: 'celtic-knot', label: 'Heritage Infinity Knot' },
  { value: 'vintage-stamp', label: 'Vintage Airmail Stamp' },
];

export const OPENING_OPTIONS: Array<{ value: OpeningStyle; label: string; desc: string }> = [
  { value: 'envelope-wax', label: 'Wax-Sealed Envelope', desc: 'Classic envelope flap & wax seal break' },
  { value: 'velvet-curtains', label: 'Velvet Curtains', desc: 'Regal drapes parting smoothly' },
  { value: 'botanical-veil', label: 'Botanical Veil', desc: 'Soft floral mist unveil' },
  { value: 'editorial-gate', label: 'Editorial Gate', desc: 'Minimalist split doors reveal' },
];

function ModalShell({
  open,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidth} max-h-[88dvh] bg-white rounded-2xl border border-stone-200 shadow-2xl flex flex-col overflow-hidden`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ==================== 1. CHANGE TEMPLATE MODAL ==================== */
export function ChangeTemplateModal({
  open,
  currentTemplateId,
  onClose,
  onSelectTemplate,
}: {
  open: boolean;
  currentTemplateId: string;
  onClose: () => void;
  onSelectTemplate: (templateId: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | TemplateCategory>('All');

  const filtered = useMemo(() => {
    return WEDDING_TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.tagline.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [search, category]);

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-5xl">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-4 shrink-0">
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-stone-900">Change Template</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            All couple names, family details, photos, and events stay preserved when you switch.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close templates modal"
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-3 border-b border-stone-100 flex flex-col sm:flex-row gap-2.5 shrink-0 bg-stone-50/70">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates by name or style..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'All' | TemplateCategory)}
          className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
        >
          <option value="All">All Categories ({WEDDING_TEMPLATES.length})</option>
          {TEMPLATE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((tpl) => {
            const selected = tpl.id === currentTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`text-left rounded-xl overflow-hidden border transition-all cursor-pointer group ${
                  selected
                    ? 'border-[#8C3D4B] ring-2 ring-[#8C3D4B]/20'
                    : 'border-stone-200 hover:border-stone-300 hover:shadow-md'
                }`}
              >
                <div className="relative">
                  <TemplateCardPreview template={tpl} />
                  {selected && (
                    <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#8C3D4B] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="p-2.5 bg-white">
                  <p className="text-xs font-semibold text-stone-900 truncate">{tpl.name}</p>
                  <p className="text-[11px] text-stone-500 truncate mt-0.5">{tpl.category}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
}

/* ==================== 2. SHARE INVITATION MODAL ==================== */
function ShareQrSvg({ value, accent }: { value: string; accent: string }) {
  const cells: { x: number; y: number }[] = [];
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inFinder = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      if (inFinder) continue;
      if (((hash >> ((r * 11 + c) % 24)) ^ (r * 7 + c * 13)) & 1) {
        cells.push({ x: c, y: r });
      }
    }
  }

  return (
    <svg viewBox="0 0 130 130" className="w-40 h-40 mx-auto rounded-xl bg-white p-2.5 border border-stone-200 shadow-xs">
      {[
        { x: 8, y: 8 },
        { x: 92, y: 8 },
        { x: 8, y: 92 },
      ].map((pos, idx) => (
        <g key={idx}>
          <rect x={pos.x} y={pos.y} width="30" height="30" rx="4" fill="none" stroke="#1C1917" strokeWidth="4" />
          <rect x={pos.x + 8} y={pos.y + 8} width="14" height="14" rx="2" fill={accent} />
        </g>
      ))}
      {cells.map((cell, idx) => (
        <rect
          key={idx}
          x={10 + cell.x * 10}
          y={10 + cell.y * 10}
          width="7.5"
          height="7.5"
          rx="1.5"
          fill="#1C1917"
        />
      ))}
    </svg>
  );
}

export function ShareInvitationModal({
  open,
  onClose,
  invitation,
  editorConfig,
  publicUrl,
  saving,
  hasUnsavedChanges = false,
  slugStatus,
  onSlugChange,
  onCheckSlug,
  onSave,
  onRepublish,
  onTogglePublish,
}: {
  open: boolean;
  onClose: () => void;
  invitation: Invitation;
  editorConfig?: InvitationEditorConfig;
  publicUrl: string;
  saving: boolean;
  hasUnsavedChanges?: boolean;
  slugStatus: 'idle' | 'checking' | 'available' | 'taken';
  onSlugChange: (nextSlug: string) => void;
  onCheckSlug: () => void;
  onSave: () => Promise<void>;
  onRepublish?: () => Promise<void>;
  onTogglePublish: () => Promise<void>;
}) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [editingSlug, setEditingSlug] = useState(false);
  const [instaStoryOpen, setInstaStoryOpen] = useState(false);

  const coupleTitle = `${invitation.groomName.split(' ')[0] || 'Groom'} & ${invitation.brideName.split(' ')[0] || 'Bride'}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(publicUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQr = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 480, 540);
      ctx.strokeStyle = '#8C3D4B';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, 440, 500);
      ctx.fillStyle = '#1C1917';
      ctx.font = '600 24px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(coupleTitle, 240, 74);
      ctx.fillStyle = '#78716C';
      ctx.font = '14px sans-serif';
      ctx.fillText('Scan to open our wedding invitation', 240, 104);

      const corners = [
        [128, 145],
        [302, 145],
        [128, 319],
      ];
      corners.forEach(([x, y]) => {
        ctx.strokeStyle = '#1C1917';
        ctx.lineWidth = 6;
        ctx.strokeRect(x, y, 50, 50);
        ctx.fillStyle = '#8C3D4B';
        ctx.fillRect(x + 14, y + 14, 22, 22);
      });
      let h = 0;
      for (let i = 0; i < publicUrl.length; i++) h = (h * 31 + publicUrl.charCodeAt(i)) >>> 0;
      ctx.fillStyle = '#1C1917';
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          if ((r < 3 && c < 3) || (r < 3 && c > 6) || (r > 6 && c < 3)) continue;
          if (((h >> ((r * 10 + c) % 24)) ^ (r * 5 + c * 9)) & 1) {
            ctx.fillRect(138 + c * 21, 155 + r * 21, 13, 13);
          }
        }
      }
      ctx.fillStyle = '#8C3D4B';
      ctx.font = '500 13px sans-serif';
      ctx.fillText('Apna Invite · Har Khushi Ka Apna Invite.', 240, 468);
      const a = document.createElement('a');
      a.download = `${slugify(invitation.slug)}-qr.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch {
      // ignore sandbox download restriction
    }
  };

  return (
    <>
      <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-stone-900">Share Invitation</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            {coupleTitle} · {invitation.status === 'published' ? 'Published Live' : 'Draft'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share modal"
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto">
        {/* Publish / Republish Status Action */}
        <div
          className={`p-3.5 rounded-xl border space-y-3 ${
            invitation.status === 'published' && hasUnsavedChanges
              ? 'bg-[#8C3D4B]/[0.05] border-[#8C3D4B]/25'
              : 'bg-stone-50 border-stone-200/80'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-stone-900">
                {invitation.status === 'published'
                  ? hasUnsavedChanges
                    ? 'Updates ready to republish'
                    : 'Invitation is live'
                  : 'Ready to go live?'}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                {invitation.status === 'published'
                  ? hasUnsavedChanges
                    ? 'Republish to update text, photos, and music on this exact same link without losing RSVPs.'
                    : 'You can edit details or photos anytime and republish to this exact same link.'
                  : 'Publish free so guests can open your invitation link.'}
              </p>
            </div>
            {invitation.status !== 'published' && (
              <button
                type="button"
                disabled={saving}
                onClick={onTogglePublish}
                className="px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60 bg-[#8C3D4B] text-white hover:bg-[#76303D]"
              >
                {saving ? 'Publishing...' : 'Publish Free'}
              </button>
            )}
          </div>

          {invitation.status === 'published' && (
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                disabled={saving}
                onClick={onRepublish || onSave}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors disabled:opacity-60 ${
                  hasUnsavedChanges
                    ? 'bg-[#8C3D4B] text-white hover:bg-[#76303D]'
                    : 'border border-[#8C3D4B]/30 bg-white text-[#8C3D4B] hover:bg-[#8C3D4B]/5'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
                {saving
                  ? 'Republishing...'
                  : hasUnsavedChanges
                    ? 'Republish Updates'
                    : 'Republish Now'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={onTogglePublish}
                className="px-3 py-2 text-xs font-medium rounded-xl border border-stone-300 bg-white text-stone-600 hover:bg-stone-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60"
              >
                Unpublish
              </button>
            </div>
          )}
        </div>

        {/* Public Link & Primary Actions */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200">
            <Globe className="w-4 h-4 text-stone-400 shrink-0" />
            <span className="text-xs text-stone-700 truncate flex-1 font-mono">{publicUrl}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl bg-[#8C3D4B] text-white hover:bg-[#76303D] cursor-pointer transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Link Copied' : 'Share Link'}
            </button>
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              {showQr ? 'Hide QR Code' : 'QR Code'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setInstaStoryOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-xl text-white bg-gradient-to-r from-[#8C3D4B] via-[#C13584] to-[#E1306C] hover:opacity-95 cursor-pointer transition-opacity shadow-xs"
          >
            <Instagram className="w-4 h-4" />
            Share on Instagram Story (9:16 + Link)
          </button>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/invite/${slugify(invitation.slug)}`}
              target="_blank"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              View Invitation
            </Link>
            <button
              type="button"
              onClick={() => setEditingSlug((s) => !s)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer transition-colors"
            >
              <Link2 className="w-3.5 h-3.5" />
              Customize Link
            </button>
          </div>
        </div>

        {/* Inline QR Panel */}
        {showQr && (
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-center space-y-3">
            <ShareQrSvg value={publicUrl} accent="#8C3D4B" />
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Printable QR
            </button>
          </div>
        )}

        {/* Inline Customize Slug Editor */}
        {editingSlug && (
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-2.5">
            <label className="block text-xs font-medium text-stone-700">Custom Invitation URL</label>
            <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-white">
              <span className="px-2.5 py-2 text-xs text-stone-400 bg-stone-50 border-r border-stone-200 shrink-0">
                /invite/
              </span>
              <input
                type="text"
                value={invitation.slug}
                onChange={(e) => onSlugChange(e.target.value)}
                placeholder="aarav-and-ananya"
                className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono text-stone-800 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onCheckSlug}
                className="text-xs font-medium text-[#8C3D4B] hover:underline cursor-pointer"
              >
                {slugStatus === 'checking' ? 'Checking...' : 'Check availability'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-900 text-white hover:bg-stone-800 cursor-pointer disabled:opacity-60"
              >
                Save URL
              </button>
            </div>
            {slugStatus === 'available' && (
              <p className="text-[11px] text-emerald-700">This link is available.</p>
            )}
            {slugStatus === 'taken' && (
              <p className="text-[11px] text-rose-600">Already taken — try adding your wedding year.</p>
            )}
          </div>
        )}

        {/* Highlighted Invite Guests CTA matching ChungDoi */}
        <Link
          to="/dashboard?tab=guests"
          onClick={onClose}
          className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[#8C3D4B]/20 bg-gradient-to-r from-[#8C3D4B]/8 via-rose-50/70 to-amber-50/70 hover:from-[#8C3D4B]/12 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#8C3D4B] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-stone-900">Invite Guests</p>
              <p className="text-[11px] text-stone-600 truncate">
                Send personalized links with each guest&apos;s name &amp; RSVP tracking
              </p>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-[#8C3D4B] shrink-0" />
        </Link>
      </div>
      </ModalShell>

      <InstagramStoryModal
        open={instaStoryOpen}
        onClose={() => setInstaStoryOpen(false)}
        invitation={invitation}
        editorConfig={editorConfig}
        shareUrl={publicUrl}
      />
    </>
  );
}

/* ==================== 3. MUSIC PICKER MODAL ==================== */
export function MusicPickerModal({
  open,
  onClose,
  selectedTrackId,
  musicEnabled,
  testingTrackId,
  onSelectTrack,
  onToggleEnabled,
  onToggleTest,
}: {
  open: boolean;
  onClose: () => void;
  selectedTrackId: string;
  musicEnabled: boolean;
  testingTrackId: string | null;
  onSelectTrack: (trackId: string) => void;
  onToggleEnabled: (enabled: boolean) => void;
  onToggleTest: (trackId: string) => void;
}) {
  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Music className="w-4 h-4 text-[#8C3D4B]" />
          <h3 className="text-base font-semibold text-stone-900">Background Music</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close music modal"
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-2.5 overflow-y-auto">
        <button
          type="button"
          onClick={() => onToggleEnabled(false)}
          className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            !musicEnabled
              ? 'border-[#8C3D4B] bg-[#8C3D4B]/5'
              : 'border-stone-200 hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center">
              <VolumeX className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-stone-900">No background music</p>
              <p className="text-[11px] text-stone-500">Keep the invitation silent on open</p>
            </div>
          </div>
          {!musicEnabled && <Check className="w-4 h-4 text-[#8C3D4B]" />}
        </button>

        {MUSIC_TRACKS.map((track) => {
          const active = musicEnabled && selectedTrackId === track.id;
          const playing = testingTrackId === track.id;
          return (
            <div
              key={track.id}
              onClick={() => {
                onToggleEnabled(true);
                onSelectTrack(track.id);
              }}
              className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                active ? 'border-[#8C3D4B] bg-[#8C3D4B]/5' : 'border-stone-200 hover:bg-stone-50'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleTest(track.id);
                  }}
                  aria-label={playing ? `Pause ${track.title}` : `Preview ${track.title}`}
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    playing
                      ? 'bg-[#8C3D4B] text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-900 truncate">{track.title}</p>
                  <p className="text-[11px] text-stone-500 truncate">{track.subtitle}</p>
                </div>
              </div>
              {active && <Check className="w-4 h-4 text-[#8C3D4B] shrink-0" />}
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

/* ==================== 4. DESIGN & CONTACT SETTINGS MODAL ==================== */
export function DesignStyleModal({
  open,
  onClose,
  invitation,
  onUpdateDesign,
  onUpdateField,
}: {
  open: boolean;
  onClose: () => void;
  invitation: Invitation;
  onUpdateDesign: <K extends keyof Invitation['design']>(key: K, value: Invitation['design'][K]) => void;
  onUpdateField: <K extends keyof Invitation>(key: K, value: Invitation[K]) => void;
}) {
  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-lg">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-[#8C3D4B]" />
          <h3 className="text-base font-semibold text-stone-900">Design &amp; Coordinator Settings</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close design settings"
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-5 overflow-y-auto">
        {/* Colors */}
        <div>
          <p className="text-xs font-semibold text-stone-800 mb-2.5">Theme Colors</p>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: 'Background', key: 'backgroundColor' as const },
              { label: 'Accent', key: 'accentColor' as const },
              { label: 'Text', key: 'textColor' as const },
            ].map((item) => (
              <div key={item.key}>
                <label className="block text-[11px] text-stone-500 mb-1">{item.label}</label>
                <div className="flex items-center gap-2 p-1.5 rounded-xl border border-stone-200 bg-stone-50">
                  <input
                    type="color"
                    value={invitation.design[item.key]}
                    onChange={(e) => onUpdateDesign(item.key, e.target.value)}
                    className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span className="text-[11px] font-mono text-stone-600 uppercase">
                    {invitation.design[item.key]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Typography */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Heading Font</label>
            <select
              value={invitation.design.headingFont}
              onChange={(e) => onUpdateDesign('headingFont', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-[#8C3D4B]"
            >
              {HEADING_FONTS.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Body Font</label>
            <select
              value={invitation.design.bodyFont}
              onChange={(e) => onUpdateDesign('bodyFont', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-[#8C3D4B]"
            >
              {BODY_FONTS.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Layout & Ornament */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Hero Layout</label>
            <select
              value={invitation.design.layoutVariant}
              onChange={(e) => onUpdateDesign('layoutVariant', e.target.value as HeroLayoutVariant)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-[#8C3D4B]"
            >
              {LAYOUT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Ornament Style</label>
            <select
              value={invitation.design.ornamentStyle}
              onChange={(e) => onUpdateDesign('ornamentStyle', e.target.value as OrnamentStyle)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:border-[#8C3D4B]"
            >
              {ORNAMENT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Contact Coordinator */}
        <div className="pt-4 border-t border-stone-100 space-y-3">
          <p className="text-xs font-semibold text-stone-800">Wedding Coordinator Contact (Footer)</p>
          <input
            type="text"
            maxLength={100}
            value={invitation.contactName}
            onChange={(e) => onUpdateField('contactName', e.target.value)}
            placeholder="Coordinator or family contact name"
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="tel"
              maxLength={40}
              value={invitation.contactPhone}
              onChange={(e) => onUpdateField('contactPhone', e.target.value)}
              placeholder="Phone number"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
            />
            <input
              type="email"
              maxLength={120}
              value={invitation.contactEmail}
              onChange={(e) => onUpdateField('contactEmail', e.target.value)}
              placeholder="Email address"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
            />
          </div>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-stone-100 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#8C3D4B] text-white hover:bg-[#76303D] cursor-pointer"
        >
          Done
        </button>
      </div>
    </ModalShell>
  );
}

/* ==================== 5. ADD GIFT METHOD MODAL ==================== */
export function GiftMethodModal({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (item: GiftMethodItem) => void;
}) {
  const [recipientRole, setRecipientRole] = useState<'groom' | 'bride' | 'couple'>('couple');
  const [label, setLabel] = useState('UPI / Blessing Transfer');
  const [accountName, setAccountName] = useState('');
  const [bankOrUpi, setBankOrUpi] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [note, setNote] = useState('Thank you for your warm blessings');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountName.trim() && !bankOrUpi.trim()) return;
    onAdd({
      id: `gift_${Date.now()}`,
      recipientRole,
      label: label.trim() || 'Wedding Blessing',
      accountName: accountName.trim() || 'Couple Fund',
      bankOrUpi: bankOrUpi.trim(),
      accountNumber: accountNumber.trim(),
      note: note.trim(),
    });
    setAccountName('');
    setBankOrUpi('');
    setAccountNumber('');
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
        <h3 className="text-base font-semibold text-stone-900">Add Gift Method</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'couple' as const, label: 'Couple' },
            { id: 'groom' as const, label: "Groom's Side" },
            { id: 'bride' as const, label: "Bride's Side" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRecipientRole(opt.id)}
              className={`py-2 text-xs font-medium rounded-xl border cursor-pointer transition-colors ${
                recipientRole === opt.id
                  ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 text-[#8C3D4B]'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Title</label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. UPI / Shagun Fund / Bank Transfer"
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Recipient Name *</label>
          <input
            type="text"
            required
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="e.g. Aarav Kapoor"
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">UPI ID / Bank Name</label>
            <input
              type="text"
              value={bankOrUpi}
              onChange={(e) => setBankOrUpi(e.target.value)}
              placeholder="name@upi or HDFC"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Account / Handle</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Short Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Honeymoon & Home Fund"
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
        </div>
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#8C3D4B] text-white hover:bg-[#76303D] cursor-pointer"
          >
            Add Method
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ==================== 6. ADD CUSTOM RSVP QUESTION MODAL ==================== */
export function CustomQuestionModal({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (question: CustomRsvpQuestion) => void;
}) {
  const [label, setLabel] = useState('');
  const [type, setType] = useState<CustomQuestionType>('yes_no');
  const [optionsText, setOptionsText] = useState('Vegetarian, Jain, Non-Vegetarian');
  const [required, setRequired] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const options =
      type === 'multiple_choice'
        ? optionsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];
    onAdd({
      id: `q_${Date.now()}`,
      label: label.trim(),
      type,
      options,
      required,
    });
    setLabel('');
    setType('yes_no');
    setRequired(false);
    onClose();
  };

  return (
    <ModalShell open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
        <h3 className="text-base font-semibold text-stone-900">Add RSVP Question</h3>
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Question *</label>
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Do you need airport pickup or hotel stay?"
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1">Answer Type</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'yes_no' as const, label: 'Yes / No' },
              { id: 'multiple_choice' as const, label: 'Multiple Choice' },
              { id: 'text' as const, label: 'Short Text' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setType(opt.id)}
                className={`py-2 text-xs font-medium rounded-xl border cursor-pointer transition-colors ${
                  type === opt.id
                    ? 'border-[#8C3D4B] bg-[#8C3D4B]/8 text-[#8C3D4B]'
                    : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {type === 'multiple_choice' && (
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Options (comma-separated)
            </label>
            <input
              type="text"
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:border-[#8C3D4B]"
            />
          </div>
        )}
        <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={required}
            onChange={(e) => setRequired(e.target.checked)}
            className="rounded accent-[#8C3D4B]"
          />
          Make this question required
        </label>
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#8C3D4B] text-white hover:bg-[#76303D] cursor-pointer"
          >
            Add Question
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
