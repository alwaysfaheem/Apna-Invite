import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, RotateCcw, Search, X, ExternalLink, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Navbar } from '../components/common/Navbar';
import { LiquidAmbientBackdrop } from '../components/common/LiquidAmbientBackdrop';
import { WEDDING_TEMPLATES, createInvitationFromTemplate } from '../data/templates';
import { TEMPLATE_CATEGORIES, TemplateCategory, TemplateDefinition } from '../types/wedding';
import { TemplateCardPreview } from '../components/invitation/TemplateCardPreview';
import { WeddingWebsiteView } from '../components/invitation/WeddingWebsiteView';

type ColorFamilyId = 'all' | 'red' | 'gold' | 'green' | 'blue' | 'pink' | 'purple' | 'neutral';
type StyleMotifId = 'all' | 'palace-arch' | 'floral' | 'velvet-baroque' | 'envelope' | 'minimal';

const COLOR_FILTERS: { id: ColorFamilyId; label: string; swatch: string }[] = [
  { id: 'all', label: 'All Colors', swatch: 'conic-gradient(#8C1D2C, #C6994B, #2B6A4E, #1C4278, #C96D84, #8C1D2C)' },
  { id: 'red', label: 'Red', swatch: '#8C1D2C' },
  { id: 'gold', label: 'Gold & Cream', swatch: '#C6994B' },
  { id: 'green', label: 'Green', swatch: '#2B6A4E' },
  { id: 'blue', label: 'Blue', swatch: '#1C4278' },
  { id: 'pink', label: 'Pink & Rose', swatch: '#C96D84' },
  { id: 'purple', label: 'Plum & Lilac', swatch: '#6E4F8E' },
  { id: 'neutral', label: 'Ivory & Noir', swatch: '#292524' },
];

const STYLE_MOTIFS: { id: StyleMotifId; label: string }[] = [
  { id: 'all', label: 'All Styles' },
  { id: 'palace-arch', label: 'Palace & Arch' },
  { id: 'floral', label: 'Floral & Botanical' },
  { id: 'velvet-baroque', label: 'Velvet & Baroque' },
  { id: 'envelope', label: 'Envelope & Keepsake' },
  { id: 'minimal', label: 'Minimalist & Modern' },
];

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

function matchesColorFamily(tpl: TemplateDefinition, target: ColorFamilyId): boolean {
  if (target === 'all') return true;
  const hay = `${tpl.name} ${tpl.tagline} ${tpl.sceneVariant || ''}`.toLowerCase();
  const accentHsl = hexToHsl(tpl.design.accentColor);
  const bgHsl = hexToHsl(tpl.design.backgroundColor);

  const classifyHsl = (hsl: { h: number; s: number; l: number } | null): ColorFamilyId | null => {
    if (!hsl) return null;
    if (hsl.s < 14) return 'neutral';
    const { h, l } = hsl;
    if ((h >= 340 || h < 18) && l < 48) return 'red';
    if (h >= 318 && h <= 355 && l >= 44) return 'pink';
    if (h >= 18 && h < 58) return 'gold';
    if (h >= 58 && h < 178) return 'green';
    if (h >= 178 && h < 252) return 'blue';
    if (h >= 252 && h < 318) return 'purple';
    return 'red';
  };

  const accentFamily = classifyHsl(accentHsl);
  const bgFamily = tpl.isDark ? classifyHsl(bgHsl) : null;

  if (accentFamily === target || bgFamily === target) return true;

  // Helpful keyword fallbacks matching explicit template names
  if (target === 'red' && /crimson|burgundy|ruby|maroon|red|song hỷ|sindoor|velvet/.test(hay)) return true;
  if (target === 'gold' && /gold|marigold|saffron|sandstone|amber|champagne|kalash|saraya/.test(hay)) return true;
  if (target === 'green' && /emerald|sage|olive|forest|botanical|jade|mysore|meadow/.test(hay)) return true;
  if (target === 'blue' && /cobalt|navy|sapphire|porcelain|blue|azure|coastal|ocean/.test(hay)) return true;
  if (target === 'pink' && /pink|blush|rose|peony|cherry|sakura|bougainvillea|mahal/.test(hay)) return true;
  if (target === 'purple' && /lavender|plum|lilac|violet|amethyst/.test(hay)) return true;
  if (target === 'neutral' && /obsidian|noir|ivory|blanc|linen|monochrome|minimal|cotton/.test(hay)) return true;

  return false;
}

function matchesStyleMotif(tpl: TemplateDefinition, motif: StyleMotifId): boolean {
  if (motif === 'all') return true;
  const layout = tpl.design.layoutVariant;
  const ornament = tpl.design.ornamentStyle;
  const scene = tpl.sceneVariant || '';

  if (motif === 'palace-arch') {
    return (
      layout === 'arch-royal' ||
      layout === 'islamic-mihrab' ||
      ornament === 'indian-mandala' ||
      ornament === 'islamic-star' ||
      ornament === 'marigold-toran' ||
      /palace|mandapam|courtyard|saraya|mahal|kalash|udaipur/.test(scene)
    );
  }
  if (motif === 'floral') {
    return (
      layout === 'botanical-frame' ||
      ornament === 'floral-vine' ||
      ornament === 'pastel-ribbon' ||
      tpl.category === 'Floral Wedding' ||
      tpl.category === 'Pastel Wedding' ||
      /wreath|watercolor|blossom|porcelain|peony/.test(scene)
    );
  }
  if (motif === 'velvet-baroque') {
    return (
      tpl.isDark ||
      layout === 'art-deco-gatsby' ||
      ornament === 'royal-crest' ||
      ornament === 'art-deco-fan' ||
      /velvet|baroque|filigree|noir|song-hy/.test(scene)
    );
  }
  if (motif === 'envelope') {
    return (
      tpl.design.openingStyle === 'envelope-wax' ||
      layout === 'polaroid-journal' ||
      layout === 'postcard-stamp' ||
      ornament === 'wax-monogram' ||
      /envelope/.test(scene)
    );
  }
  if (motif === 'minimal') {
    return (
      layout === 'minimal-typographic' ||
      layout === 'editorial-split' ||
      layout === 'save-the-date-calendar' ||
      ornament === 'minimal-hairline' ||
      tpl.category === 'Minimalist' ||
      tpl.category === 'Modern Wedding'
    );
  }
  return true;
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<'All' | TemplateCategory>('All');
  const [selectedColor, setSelectedColor] = useState<ColorFamilyId>('all');
  const [selectedStyle, setSelectedStyle] = useState<StyleMotifId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toneFilter, setToneFilter] = useState<'all' | 'light' | 'dark'>('all');
  const [previewTemplate, setPreviewTemplate] = useState<TemplateDefinition | null>(null);
  const [previewKey, setPreviewKey] = useState(0);

  const previewInvitation = useMemo(
    () => (previewTemplate ? createInvitationFromTemplate(previewTemplate, 'preview') : null),
    [previewTemplate]
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WEDDING_TEMPLATES.filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (toneFilter === 'light' && t.isDark) return false;
      if (toneFilter === 'dark' && !t.isDark) return false;
      if (!matchesColorFamily(t, selectedColor)) return false;
      if (!matchesStyleMotif(t, selectedStyle)) return false;
      if (q) {
        const hay = `${t.name} ${t.category} ${t.tagline} ${t.design.layoutVariant} ${t.culturalGreeting}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, selectedColor, selectedStyle, searchQuery, toneFilter]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedColor !== 'all' ||
    selectedStyle !== 'all' ||
    searchQuery.trim().length > 0 ||
    toneFilter !== 'all';

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSelectedColor('all');
    setSelectedStyle('all');
    setSearchQuery('');
    setToneFilter('all');
  };

  const handleUseTemplate = (templateId: string) => {
    setPreviewTemplate(null);
    navigate(`/editor?template=${templateId}`);
  };

  return (
    <div className="min-h-screen liquid-canvas text-[#1C1917] overflow-x-clip">
      <LiquidAmbientBackdrop />

      <div className="relative z-10">
        <Navbar />

        <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 lg:py-10">
          {/* ChungDoi-Style Centered Hero Title */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center max-w-2xl mx-auto mb-7"
          >
            <h1 className="font-editorial text-4xl sm:text-5xl text-stone-900 tracking-tight text-balance">
              Handcrafted wedding invitation templates
            </h1>
            <p className="text-sm text-stone-600 mt-2.5">
              100% Free forever · Unlimited editing · Zero paywalls
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Filter by color palette, artistic style, or wedding tradition — switch templates anytime
            </p>
          </motion.div>

          {/* Compact Filter & Discovery Bar (Search + Color Palette Swatches + Style Motifs + Categories) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.45 }}
            className="liquid-glass-strong rounded-3xl p-4 sm:p-5 mb-7 space-y-4"
          >
            {/* Row 1: Search + Result Counter + Light/Dark Tone */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Mandapam, Envelope, Udaipur, Floral, Song Hỷ..."
                  className="liquid-input w-full pl-10 pr-3.5 py-2 text-sm rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3">
                <span className="text-xs text-stone-500 tabular-nums">
                  {filteredTemplates.length} of {WEDDING_TEMPLATES.length} free designs
                </span>

                <div className="flex items-center p-1 liquid-glass-subtle rounded-xl shrink-0">
                  {(['all', 'light', 'dark'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setToneFilter(tone)}
                      className={`relative px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer whitespace-nowrap ${
                        toneFilter === tone ? 'text-stone-900' : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {toneFilter === tone && (
                        <motion.span
                          layoutId="tpl-tone-pill"
                          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                          className="absolute inset-0 bg-white rounded-lg shadow-xs -z-10"
                        />
                      )}
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: Visual Color Palette Swatches + Style / Motif Segmented Filter */}
            <div className="pt-3.5 border-t border-white/70 grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Color Palette Filter */}
              <div>
                <p className="text-[11px] font-medium text-stone-500 mb-2">Color palette</p>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by color palette">
                  {COLOR_FILTERS.map((cf) => {
                    const active = selectedColor === cf.id;
                    return (
                      <button
                        key={cf.id}
                        type="button"
                        onClick={() => setSelectedColor(cf.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-white/65 text-stone-700 border-stone-200/80 hover:bg-white'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15 flex items-center justify-center"
                          style={{ background: cf.swatch }}
                        >
                          {active && cf.id !== 'all' && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                        </span>
                        <span>{cf.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Artistic Style / Motif Filter */}
              <div>
                <p className="text-[11px] font-medium text-stone-500 mb-2">Design style</p>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by design style">
                  {STYLE_MOTIFS.map((sm) => {
                    const active = selectedStyle === sm.id;
                    return (
                      <button
                        key={sm.id}
                        type="button"
                        onClick={() => setSelectedStyle(sm.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#8C3D4B] text-white border-[#8C3D4B] shadow-xs'
                            : 'bg-white/65 text-stone-700 border-stone-200/80 hover:bg-white'
                        }`}
                      >
                        {sm.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Row 3: Cultural & Occasion Category Filter Bar */}
            <div className="pt-3.5 border-t border-white/70 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === 'All'
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'liquid-glass-subtle text-stone-700 hover:bg-white/80'
                }`}
              >
                All ({WEDDING_TEMPLATES.length})
              </button>

              {TEMPLATE_CATEGORIES.map((category) => {
                const count = WEDDING_TEMPLATES.filter((t) => t.category === category).length;
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-stone-900 text-white shadow-sm'
                        : 'liquid-glass-subtle text-stone-700 hover:bg-white/80'
                    }`}
                  >
                    {category} ({count})
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-auto text-xs text-[#8C3D4B] font-medium hover:underline cursor-pointer px-2 whitespace-nowrap"
                >
                  Reset filters
                </button>
              )}
            </div>
          </motion.div>

          {/* 5-Column ChungDoi-Style Tall Portrait Template Showcase Grid */}
          {filteredTemplates.length === 0 ? (
            <div className="liquid-glass-strong rounded-3xl p-14 text-center">
              <h2 className="font-editorial text-3xl text-stone-900 mb-2">No templates matched your filters</h2>
              <p className="text-sm text-stone-600 mb-6">
                Try clearing a color or style filter to explore all {WEDDING_TEMPLATES.length} handcrafted wedding designs.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="liquid-btn-primary px-5 py-2.5 text-sm font-medium rounded-xl cursor-pointer"
              >
                Show All {WEDDING_TEMPLATES.length} Templates
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
              {filteredTemplates.map((tpl) => (
                <motion.article
                  key={tpl.id}
                  layout
                  whileHover={{ y: -5 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="group liquid-glass liquid-sheen rounded-[22px] p-2 flex flex-col justify-between transition-shadow hover:shadow-xl"
                >
                  {/* Tall ChungDoi-Style Invitation Card */}
                  <div
                    onClick={() => {
                      setPreviewTemplate(tpl);
                      setPreviewKey((k) => k + 1);
                    }}
                    className="relative rounded-[16px] overflow-hidden shadow-xs cursor-pointer"
                  >
                    <div className="transition-transform duration-300 group-hover:scale-[1.02]">
                      <TemplateCardPreview template={tpl} tall showBadges />
                    </div>
                  </div>

                  {/* Clean Card Footer Metadata + Always-Accessible Touch Buttons */}
                  <div className="pt-2.5 px-1 pb-1">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-editorial text-lg text-stone-900 leading-tight truncate">
                        {tpl.name}
                      </h2>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                      {tpl.category} · Free
                    </p>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewTemplate(tpl);
                          setPreviewKey((k) => k + 1);
                        }}
                        className="liquid-btn-secondary flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-medium rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseTemplate(tpl.id)}
                        className="liquid-btn-primary flex-1 py-1.5 px-2 text-[11px] font-medium rounded-xl cursor-pointer whitespace-nowrap"
                      >
                        Use Template
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* ==================== STREAMLINED AUTO-ADAPTABLE TEMPLATE PREVIEW MODAL ==================== */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewTemplate(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass-strong rounded-3xl w-full max-w-5xl h-[92vh] flex flex-col overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 border-b border-white/75 flex items-center justify-between gap-3 bg-white/70">
                <div className="min-w-0">
                  <p className="text-xs text-stone-500 truncate">
                    {previewTemplate.category} <span aria-hidden="true">·</span> 100% Free Template
                  </p>
                  <h2 className="font-editorial text-xl sm:text-2xl text-stone-900 leading-tight truncate">
                    {previewTemplate.name}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/preview/demo/${previewTemplate.id}`}
                    onClick={() => setPreviewTemplate(null)}
                    title="Open full-screen demo"
                    className="liquid-btn-secondary hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Live Demo
                  </Link>

                  <button
                    type="button"
                    onClick={() => setPreviewKey((k) => k + 1)}
                    title="Replay opening animation"
                    aria-label="Replay opening animation"
                    className="liquid-btn-secondary p-2 rounded-xl cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUseTemplate(previewTemplate.id)}
                    className="liquid-btn-primary px-3.5 sm:px-4 py-2 text-xs font-medium rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    Use This Template
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(null)}
                    aria-label="Close preview"
                    className="p-2 rounded-full text-stone-500 hover:text-stone-900 hover:bg-white/60 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto preview-scroll bg-stone-100/70">
                {previewInvitation && (
                  <WeddingWebsiteView
                    key={`${previewTemplate.id}-${previewKey}`}
                    invitation={previewInvitation}
                    isPreviewMode
                    containerMode="modal"
                    startOpened={false}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
