import React from 'react';
import {
  ChungDoiSceneVariant,
  OrnamentStyle,
  SurfaceTexture,
  TemplateCategory,
} from '../../types/wedding';
import { DECORATIVE_FOOTERS, DECORATIVE_PACKS } from '../../data/assets';
import { OrnamentHeader } from './Ornaments';

export type DecorativePackKey = keyof typeof DECORATIVE_PACKS;

export type DecorEmptySpacePlacement =
  | 'left-mid'
  | 'right-mid'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'diagonal-tr-bl'
  | 'diagonal-tl-br';

export interface DecorMotionState {
  /** Smooth vertical scroll parallax (-28..28px) */
  y: number;
  /** Subtle pointer-driven horizontal parallax (-10..10px) */
  x: number;
  /** Organic gentle sway angle linked to scroll depth (-2.5..2.5deg) */
  tilt: number;
}

export interface ResolvedDecorativePack {
  key: DecorativePackKey;
  src: string;
  footerSrc: string;
  opacity: number;
  filter?: string;
}

function makePack(
  key: DecorativePackKey,
  opacity = 0.92,
  filter?: string
): ResolvedDecorativePack {
  return {
    key,
    src: DECORATIVE_PACKS[key],
    footerSrc: DECORATIVE_FOOTERS[key],
    opacity,
    filter,
  };
}

/**
 * Resolves each wedding template to its own bespoke alpha-transparent decorative PNG pack
 * (12 distinct hand-painted & metallic-foil PNG packs so templates never reuse generic motifs).
 */
export function resolveDecorativePack({
  templateId,
  category,
  sceneVariant,
  ornamentStyle,
  darkSurface,
}: {
  templateId?: string;
  category: TemplateCategory;
  sceneVariant?: ChungDoiSceneVariant;
  ornamentStyle: OrnamentStyle;
  darkSurface: boolean;
}): ResolvedDecorativePack {
  const id = (templateId || '').toLowerCase();

  // 1. Palace Pavilion Watercolor (Sandstone pavilion over reflecting pool & blush roses — ChungDoi signature)
  if (
    sceneVariant === 'mahal-pink' ||
    sceneVariant === 'udaipur-bougainvillea' ||
    sceneVariant === 'peacock-courtyard' ||
    id === 'udaipur-heritage' ||
    id === 'royal-peacock-darbar'
  ) {
    return makePack(
      'palacePavilion',
      darkSurface ? 0.78 : 0.95,
      darkSurface ? 'brightness(1.08) contrast(1.06)' : undefined
    );
  }

  // 2. Art Deco Gatsby Champagne Gold Foil (Geometric sunburst fans & stepped Deco filigree)
  if (
    ornamentStyle === 'art-deco-fan' ||
    id === 'gatsby-obsidian' ||
    id === 'champagne-gold-foil' ||
    id === 'champagne-soiree' ||
    id === 'versailles-gilt' ||
    id === 'bauhaus-vows' ||
    id === 'gold-leaf-calendar' ||
    id === 'kente-gold'
  ) {
    return makePack(
      'artDecoGatsby',
      darkSurface ? 0.9 : 0.84,
      darkSurface ? undefined : 'brightness(0.84) contrast(1.12) saturate(1.1)'
    );
  }

  // 3. Porcelain Blue Delft / Chinoiserie Hydrangeas & Peonies
  if (
    sceneVariant === 'porcelain-blue' ||
    sceneVariant === 'cobalt-heritage' ||
    id === 'powder-blue-ribbon' ||
    id === 'santorini-azure' ||
    id === 'sapphire-gala'
  ) {
    return makePack(
      'porcelainBlue',
      darkSurface ? 0.85 : 0.94,
      darkSurface ? 'brightness(1.22) saturate(1.1)' : undefined
    );
  }

  // 4. Lavender Wisteria & Lilac Sweet Pea Botanicals
  if (
    sceneVariant === 'lavender-envelope' ||
    sceneVariant === 'midnight-plum-peony' ||
    id === 'lavender-mist' ||
    id === 'pearl-and-silk'
  ) {
    return makePack(
      'lavenderWisteria',
      darkSurface ? 0.84 : 0.94,
      darkSurface ? 'brightness(1.18) saturate(1.08)' : undefined
    );
  }

  // 5. Velvet Crimson & Burgundy Roses with Gold Eucalyptus
  if (
    sceneVariant === 'burgundy-envelope' ||
    sceneVariant === 'baroque-portrait' ||
    id === 'varanasi-brocade' ||
    id === 'mysore-silk' ||
    id === 'chateau-candlelight'
  ) {
    return makePack(
      'crimsonRose',
      darkSurface ? 0.88 : 0.94,
      darkSurface ? 'brightness(1.14) saturate(1.08)' : undefined
    );
  }

  // 6. Amalfi Coastal Citrus, Lemon Branches & Mediterranean Bougainvillea
  if (
    category === 'Destination Wedding' ||
    ornamentStyle === 'coastal-shell' ||
    ornamentStyle === 'vintage-stamp' ||
    id === 'amalfi-sunset' ||
    id === 'tuscany-villa' ||
    id === 'terracotta-studio' ||
    id === 'wildflower-meadow' ||
    id === 'airmail-postcard' ||
    id === 'calendar-keepsake' ||
    id === 'celtic-heritage' ||
    id === 'andean-tapestry'
  ) {
    return makePack('coastalCitrus', 0.92);
  }

  // 7. Indian Marigold Garlands, Kalash & Temple Bells
  if (
    sceneVariant === 'kalash-toran' ||
    sceneVariant === 'crimson-mandapam' ||
    category === 'Traditional Indian' ||
    category === 'Hindu Wedding' ||
    ornamentStyle === 'marigold-toran' ||
    ornamentStyle === 'indian-mandala'
  ) {
    return makePack(
      'indianMarigold',
      darkSurface ? 0.88 : 0.94,
      darkSurface ? 'brightness(1.12)' : undefined
    );
  }

  // 8. Asian Sakura Cherry Blossom & Red Silk Lantern Boughs
  if (
    sceneVariant === 'cherry-blossom' ||
    sceneVariant === 'song-hy-red' ||
    category === 'Asian Wedding' ||
    ornamentStyle === 'asian-clouds' ||
    id === 'kyoto-quiet'
  ) {
    return makePack(
      'asianBlossom',
      darkSurface ? 0.88 : 0.93,
      darkSurface ? 'brightness(1.15)' : undefined
    );
  }

  // 9. Arabian / Mughal Gold Jali Arch, Lanterns & Cream Roses
  if (
    sceneVariant === 'saraya-gold' ||
    category === 'Muslim Wedding' ||
    ornamentStyle === 'islamic-star'
  ) {
    return makePack(
      'mughalHeritage',
      darkSurface ? 0.86 : 0.94,
      darkSurface ? 'brightness(1.14)' : undefined
    );
  }

  // 10. Dark Velvet / Luxury / Obsidian Antique Gold Baroque Filigree
  if (
    darkSurface ||
    sceneVariant === 'velvet-crimson-filigree' ||
    sceneVariant === 'midnight-navy-filigree' ||
    sceneVariant === 'emerald-velvet-filigree' ||
    sceneVariant === 'obsidian-satin'
  ) {
    return makePack(
      'baroqueGold',
      0.88,
      sceneVariant === 'obsidian-satin' || id === 'soho-monochrome' || id === 'gallery-noir'
        ? 'saturate(0.32) brightness(1.1)'
        : undefined
    );
  }

  // 11. Minimal Olive & Eucalyptus Fine-Art Twigs
  if (
    sceneVariant === 'ivory-calligraphy' ||
    sceneVariant === 'emerald-ribbon' ||
    sceneVariant === 'sage-watercolor' ||
    category === 'Minimalist' ||
    category === 'Modern Wedding' ||
    category === 'Christian Wedding' ||
    ornamentStyle === 'minimal-hairline' ||
    ornamentStyle === 'christian-botanical' ||
    id === 'sage-and-almond' ||
    id === 'ivory-letterpress' ||
    id === 'kensington-ivory'
  ) {
    return makePack('minimalOlive', 0.9);
  }

  // 12. Romantic Blush Watercolor Botanical Roses (Floral / Pastel default)
  return makePack('botanicalFloral', 0.93);
}

/**
 * Symmetrical horizontal themed ornamental divider separating every major section uniformly
 * with baroque/botanical tapered wings and zero text intrusion.
 */
export function ThemedSectionDivider({
  ornamentStyle,
  color,
  initials,
}: {
  ornamentStyle: OrnamentStyle;
  color: string;
  initials: string;
}) {
  return (
    <div className="flex items-center justify-center gap-3 px-4 my-1 select-none" aria-hidden="true">
      <svg
        viewBox="0 0 110 18"
        className="w-20 @2xl:w-28 h-4 opacity-75 shrink-0"
        fill="none"
      >
        <path
          d="M4 9 H88 C94 9, 98 4, 105 9 C98 14, 94 9, 88 9"
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M52 9 C60 3, 70 3, 76 9 C70 15, 60 15, 52 9 Z"
          stroke={color}
          strokeWidth="0.9"
          fill={color}
          fillOpacity="0.14"
        />
        <circle cx="38" cy="9" r="1.5" fill={color} fillOpacity="0.65" />
      </svg>

      <div className="shrink-0 opacity-95">
        <OrnamentHeader style={ornamentStyle} color={color} size="sm" initials={initials} />
      </div>

      <svg
        viewBox="0 0 110 18"
        className="w-20 @2xl:w-28 h-4 opacity-75 shrink-0 -scale-x-100"
        fill="none"
      >
        <path
          d="M4 9 H88 C94 9, 98 4, 105 9 C98 14, 94 9, 88 9"
          stroke={color}
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M52 9 C60 3, 70 3, 76 9 C70 15, 60 15, 52 9 Z"
          stroke={color}
          strokeWidth="0.9"
          fill={color}
          fillOpacity="0.14"
        />
        <circle cx="38" cy="9" r="1.5" fill={color} fillOpacity="0.65" />
      </svg>
    </div>
  );
}

/**
 * Compact, crisp corner frame brackets shown strictly on mobile (< @2xl)
 * tucked into reserved corner pockets so mobile typography has 100% clear safe space.
 */
export function MobileCornerFrames({
  color,
  ornamentStyle,
}: {
  color: string;
  ornamentStyle: OrnamentStyle;
}) {
  const isFloral =
    ornamentStyle === 'floral-vine' ||
    ornamentStyle === 'pastel-ribbon' ||
    ornamentStyle === 'marigold-toran';
  const isArch =
    ornamentStyle === 'islamic-star' ||
    ornamentStyle === 'indian-mandala' ||
    ornamentStyle === 'royal-crest';

  const cornerSvg = (posClass: string) => (
    <svg
      viewBox="0 0 44 44"
      className={`pointer-events-none select-none absolute w-7 h-7 opacity-35 @2xl:hidden ${posClass}`}
      fill="none"
      aria-hidden="true"
    >
      {isFloral ? (
        <g stroke={color} strokeWidth="1.15" strokeLinecap="round">
          <path d="M4 38 V10 C4 6, 6 4, 10 4 H38" />
          <path d="M10 14 C14 9, 20 9, 18 15 C16 20, 10 18, 10 14 Z" fill={color} fillOpacity="0.16" />
          <circle cx="24" cy="10" r="1.6" fill={color} fillOpacity="0.5" />
          <circle cx="10" cy="24" r="1.6" fill={color} fillOpacity="0.5" />
        </g>
      ) : isArch ? (
        <g stroke={color} strokeWidth="1.15" strokeLinecap="round">
          <path d="M4 40 V12 L12 4 H40" />
          <path d="M9 34 V14 L14 9 H34" strokeOpacity="0.55" />
          <path d="M12 12 L17 9 L15 15 L9 17 Z" fill={color} fillOpacity="0.24" />
        </g>
      ) : (
        <g stroke={color} strokeWidth="1.1" strokeLinecap="round">
          <path d="M4 36 V6 H36" />
          <path d="M10 28 V10 H28" strokeOpacity="0.45" />
          <circle cx="10" cy="10" r="1.8" fill={color} fillOpacity="0.6" />
        </g>
      )}
    </svg>
  );

  return (
    <>
      {cornerSvg('top-2.5 left-2.5')}
      {cornerSvg('top-2.5 right-2.5 -scale-x-100')}
      {cornerSvg('bottom-2.5 left-2.5 -scale-y-100')}
      {cornerSvg('bottom-2.5 right-2.5 -scale-x-100 -scale-y-100')}
    </>
  );
}

/**
 * ChungDoi-Style Logical Empty-Space PNG Decoration Layer with Smooth Scroll & Pointer Motion:
 * - Places each template's bespoke alpha-transparent PNG artwork strictly in natural empty pockets
 *   (asymmetric left-margin, right-margin, top/bottom corner pockets, or diagonal pairings) rather than
 *   stamping repetitive mirrored curtains on every section.
 * - On Desktop (@2xl): Full lush PNG elements nested cleanly inside the outer 122px empty gutters (@2xl:px-32).
 * - On Mobile (< @2xl): Delicate compact PNG tucked neatly at the outer empty corner/margin edge with soft
 *   inward feathering so the template's watercolor art stays alive while NEVER overlapping text.
 * - Motion: Hardware-accelerated scroll parallax + gentle pointer drift + organic breathing sway.
 */
export function SafeZoneSectionDecor({
  pack,
  color,
  ornamentStyle,
  placement = 'left-mid',
  motion = { y: 0, x: 0, tilt: 0 },
  depth = 1,
  reducedMotion = false,
}: {
  pack: ResolvedDecorativePack;
  color: string;
  ornamentStyle: OrnamentStyle;
  placement?: DecorEmptySpacePlacement;
  motion?: DecorMotionState;
  depth?: number;
  reducedMotion?: boolean;
}) {
  const renderPocketPng = (
    side: 'left' | 'right',
    vPos: 'top' | 'center' | 'bottom',
    breezeVariant: 'a' | 'b'
  ) => {
    const isRight = side === 'right';
    const dirSign = isRight ? -1 : 1;

    const posDesktop =
      vPos === 'top'
        ? 'top-3 @2xl:top-5'
        : vPos === 'bottom'
          ? 'bottom-3 @2xl:bottom-5'
          : 'top-1/2 -translate-y-1/2';

    const sidePos = isRight
      ? '-right-2 @2xl:right-1 justify-end'
      : '-left-2 @2xl:left-1 justify-start';

    const objPos =
      vPos === 'top'
        ? 'object-left-top'
        : vPos === 'bottom'
          ? 'object-left-bottom'
          : 'object-left';

    const tx = reducedMotion ? 0 : motion.x * dirSign * depth * 0.7;
    const ty = reducedMotion ? 0 : motion.y * dirSign * depth;
    const rot = reducedMotion ? 0 : motion.tilt * dirSign * Math.min(1.2, Math.abs(depth));

    // Soft inward mask so mobile corner PNGs dissolve gently before ever nearing centered text
    const mobileMask = isRight
      ? 'linear-gradient(to left, black 55%, transparent 100%)'
      : 'linear-gradient(to right, black 55%, transparent 100%)';

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute ${sidePos} ${posDesktop} z-0 flex items-center w-[76px] h-[140px] @2xl:w-[126px] @2xl:h-[min(86%,360px)]`}
        style={{
          WebkitMaskImage: mobileMask,
          maskImage: mobileMask,
        }}
      >
        <div
          className="w-full h-full flex items-center"
          style={{
            transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          <div
            className={`w-full h-full flex items-center ${
              reducedMotion
                ? ''
                : breezeVariant === 'a'
                  ? 'animate-decor-breeze-a'
                  : 'animate-decor-breeze-b'
            }`}
          >
            <img
              src={pack.src}
              alt=""
              draggable={false}
              className={`w-full h-full object-contain ${objPos} ${
                isRight ? '-scale-x-100' : ''
              } opacity-45 @2xl:opacity-100`}
              style={{
                opacity: undefined,
                filter: pack.filter,
              }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <MobileCornerFrames color={color} ornamentStyle={ornamentStyle} />
      {placement === 'left-mid' && renderPocketPng('left', 'center', 'a')}
      {placement === 'right-mid' && renderPocketPng('right', 'center', 'b')}
      {placement === 'top-left' && renderPocketPng('left', 'top', 'a')}
      {placement === 'top-right' && renderPocketPng('right', 'top', 'b')}
      {placement === 'bottom-left' && renderPocketPng('left', 'bottom', 'b')}
      {placement === 'bottom-right' && renderPocketPng('right', 'bottom', 'a')}
      {placement === 'diagonal-tr-bl' && (
        <>
          {renderPocketPng('right', 'top', 'a')}
          {renderPocketPng('left', 'bottom', 'b')}
        </>
      )}
      {placement === 'diagonal-tl-br' && (
        <>
          {renderPocketPng('left', 'top', 'a')}
          {renderPocketPng('right', 'bottom', 'b')}
        </>
      )}
    </>
  );
}

/**
 * Legacy-compatible side filigree accent (hidden on mobile so it never crowds narrow text).
 */
export function MirroredSideOrnaments({
  color,
  parallaxY = 0,
  variant = 'botanical',
}: {
  color: string;
  parallaxY?: number;
  variant?: 'botanical' | 'baroque' | 'mandap';
}) {
  const renderAccentSvg = (flip: boolean) => (
    <svg
      viewBox="0 0 80 180"
      className={`w-16 @2xl:w-20 h-auto opacity-35 pointer-events-none select-none ${flip ? '-scale-x-100' : ''}`}
      fill="none"
      aria-hidden="true"
    >
      {variant === 'baroque' ? (
        <g stroke={color} strokeWidth="1.2" strokeLinecap="round">
          <path d="M4 10 C32 22, 46 48, 22 72 C6 88, 38 104, 48 128 C54 144, 24 164, 4 172" />
          <path d="M4 36 C24 38, 34 52, 20 66" strokeOpacity="0.7" />
          <path d="M4 114 C24 110, 36 126, 22 142" strokeOpacity="0.7" />
          <circle cx="32" cy="54" r="3" fill={color} fillOpacity="0.4" />
          <circle cx="38" cy="126" r="3" fill={color} fillOpacity="0.4" />
          <path d="M12 88 L20 82 L28 88 L20 94 Z" fill={color} fillOpacity="0.25" />
        </g>
      ) : variant === 'mandap' ? (
        <g stroke={color} strokeWidth="1.2">
          <path d="M4 14 Q42 36 18 68 Q48 96 18 128 Q42 154 4 172" />
          <circle cx="24" cy="48" r="6" fill={color} fillOpacity="0.16" />
          <circle cx="28" cy="96" r="7" fill={color} fillOpacity="0.16" />
          <circle cx="24" cy="144" r="6" fill={color} fillOpacity="0.16" />
          <circle cx="24" cy="48" r="2" fill={color} />
          <circle cx="28" cy="96" r="2" fill={color} />
          <circle cx="24" cy="144" r="2" fill={color} />
        </g>
      ) : (
        <g stroke={color} strokeWidth="1.15" strokeLinecap="round">
          <path d="M4 12 C26 42, 34 86, 16 126 C10 142, 22 158, 6 174" />
          <path d="M22 44 C38 36, 46 44, 34 56 C26 62, 18 54, 22 44 Z" fill={color} fillOpacity="0.16" />
          <path d="M26 84 C46 76, 54 88, 38 98 C28 104, 20 94, 26 84 Z" fill={color} fillOpacity="0.16" />
          <path d="M18 128 C36 122, 42 134, 28 144 C18 148, 12 138, 18 128 Z" fill={color} fillOpacity="0.16" />
          <circle cx="42" cy="64" r="2.2" fill={color} fillOpacity="0.55" />
          <circle cx="38" cy="112" r="2.2" fill={color} fillOpacity="0.55" />
        </g>
      )}
    </svg>
  );

  return (
    <>
      <div
        className="hidden @2xl:block pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 z-0"
        style={{
          transform: `translate3d(0, calc(-50% + ${parallaxY}px), 0)`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {renderAccentSvg(false)}
      </div>
      <div
        className="hidden @2xl:block pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 z-0"
        style={{
          transform: `translate3d(0, calc(-50% + ${parallaxY}px), 0)`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {renderAccentSvg(true)}
      </div>
    </>
  );
}

/**
 * Painted-medallion themed decorative milestone badges tucked beside Wedding Day Schedule rows
 * in dedicated fixed-size slots so they never overlap schedule times or titles.
 */
export function ScheduleMilestoneIcon({
  index,
  color,
  darkSurface = false,
}: {
  index: number;
  color: string;
  darkSurface?: boolean;
}) {
  const kind = index % 5;
  const rose = darkSurface ? '#F2B8C6' : '#D98695';
  const sage = darkSurface ? '#A8C5A2' : '#7B9472';
  const gold = darkSurface ? '#F5D693' : '#C89B4B';

  return (
    <div
      className="w-10 h-10 @2xl:w-12 @2xl:h-12 rounded-full flex items-center justify-center shrink-0 border"
      style={{
        backgroundColor: darkSurface ? 'rgba(255,255,255,0.06)' : `${color}0D`,
        borderColor: `${color}35`,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-7 h-7 @2xl:w-8 @2xl:h-8" fill="none">
        {kind === 0 && (
          <g>
            <path d="M12 28 C15 24, 25 24, 28 28" stroke={sage} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="15" cy="27" r="2.6" fill={rose} fillOpacity="0.85" />
            <circle cx="25" cy="27" r="2.6" fill={rose} fillOpacity="0.85" />
            <rect x="18.5" y="12" width="3" height="14" rx="1.2" fill="#FFF8EE" stroke={gold} strokeWidth="1" />
            <rect x="12.5" y="16" width="2.5" height="9" rx="1" fill="#FFF8EE" stroke={gold} strokeWidth="0.9" />
            <rect x="25" y="16" width="2.5" height="9" rx="1" fill="#FFF8EE" stroke={gold} strokeWidth="0.9" />
            <path d="M20 7.5 C21.6 9.5, 21.6 11, 20 11.8 C18.4 11, 18.4 9.5, 20 7.5 Z" fill={gold} />
            <path d="M13.8 12.2 C14.9 13.6, 14.9 14.8, 13.8 15.4 C12.7 14.8, 12.7 13.6, 13.8 12.2 Z" fill={gold} />
            <path d="M26.2 12.2 C27.3 13.6, 27.3 14.8, 26.2 15.4 C25.1 14.8, 25.1 13.6, 26.2 12.2 Z" fill={gold} />
            <path d="M14 31 H26" stroke={gold} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 26 V31" stroke={gold} strokeWidth="1.5" />
          </g>
        )}
        {kind === 1 && (
          <g>
            <path d="M10 30 L28 11" stroke={gold} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M18 22 C13 18, 15 11, 22 12 C21 17, 19 20, 18 22 Z" fill={rose} fillOpacity="0.65" />
            <path d="M22 18 C27 19, 30 24, 25 28" stroke={rose} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M13 24 C10 22, 9 18, 12 16" stroke={sage} strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="19" cy="21" r="2.2" fill={gold} />
          </g>
        )}
        {kind === 2 && (
          <g>
            <path
              d="M11 31 V18 C11 12.5, 15 9, 20 9 C25 9, 29 12.5, 29 18 V31"
              stroke={gold}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="13" cy="14" r="3" fill={rose} fillOpacity="0.82" />
            <circle cx="20" cy="9.5" r="3.2" fill={rose} fillOpacity="0.88" />
            <circle cx="27" cy="14" r="3" fill={rose} fillOpacity="0.82" />
            <circle cx="16.5" cy="10.8" r="1.8" fill={sage} />
            <circle cx="23.5" cy="10.8" r="1.8" fill={sage} />
            <path d="M9 31 H31" stroke={gold} strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}
        {kind === 3 && (
          <g>
            <circle cx="16" cy="22" r="7" stroke={gold} strokeWidth="2" />
            <circle cx="24" cy="22" r="7" stroke={color} strokeWidth="2" />
            <path d="M20 9 L22.5 12.5 L20 16 L17.5 12.5 Z" fill={gold} fillOpacity="0.85" />
            <circle cx="14" cy="14" r="2" fill={rose} fillOpacity="0.8" />
            <circle cx="26" cy="14" r="2" fill={sage} fillOpacity="0.85" />
          </g>
        )}
        {kind === 4 && (
          <g>
            <rect x="10" y="23" width="20" height="8" rx="2" fill={rose} fillOpacity="0.25" stroke={color} strokeWidth="1.4" />
            <rect x="14" y="15.5" width="12" height="7.5" rx="1.6" fill={gold} fillOpacity="0.22" stroke={gold} strokeWidth="1.4" />
            <circle cx="17" cy="23" r="1.5" fill={rose} />
            <circle cx="23" cy="23" r="1.5" fill={rose} />
            <line x1="20" y1="10" x2="20" y2="15.5" stroke={gold} strokeWidth="1.4" />
            <path d="M20 6.5 C21.8 8.3, 21.8 9.6, 20 10.4 C18.2 9.6, 18.2 8.3, 20 6.5 Z" fill={gold} />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Full-height seamless repeating background texture overlay for the invitation card canvas.
 */
export function CanvasTextureLayer({
  texture,
  darkSurface,
  accentColor,
}: {
  texture: SurfaceTexture;
  darkSurface: boolean;
  accentColor: string;
}) {
  const stroke = encodeURIComponent(darkSurface ? '#ffffff' : accentColor);
  const opacity = darkSurface ? '0.065' : '0.048';
  const damaskDataUri = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Cg fill='none' stroke='${stroke}' stroke-opacity='${opacity}' stroke-width='1'%3E%3Cpath d='M48 8 C58 20 66 28 48 44 C30 28 38 20 48 8 Z'/%3E%3Cpath d='M48 88 C58 76 66 68 48 52 C30 68 38 76 48 88 Z'/%3E%3Cpath d='M8 48 C20 38 28 30 44 48 C28 66 20 58 8 48 Z'/%3E%3Cpath d='M88 48 C76 38 68 30 52 48 C68 66 76 58 88 48 Z'/%3E%3Ccircle cx='48' cy='48' r='5'/%3E%3Ccircle cx='0' cy='0' r='8'/%3E%3Ccircle cx='96' cy='0' r='8'/%3E%3Ccircle cx='0' cy='96' r='8'/%3E%3Ccircle cx='96' cy='96' r='8'/%3E%3C/g%3E%3C/svg%3E")`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 ${texture !== 'none' ? texture : ''}`}
      style={{
        backgroundImage: damaskDataUri,
        backgroundRepeat: 'repeat',
        backgroundSize: '96px 96px',
        mixBlendMode: darkSurface ? 'overlay' : 'multiply',
      }}
    />
  );
}

/**
 * Full-width bottom decorative garland composed strictly from each template's bespoke
 * alpha-transparent PNG decorative pack with subtle scroll & breeze motion.
 */
export function FooterBottomMotif({
  templateId,
  category,
  sceneVariant,
  ornamentStyle,
  darkSurface,
  accentColor,
  motion = { y: 0, x: 0, tilt: 0 },
  reducedMotion = false,
}: {
  templateId?: string;
  category: TemplateCategory;
  sceneVariant?: ChungDoiSceneVariant;
  ornamentStyle?: OrnamentStyle;
  darkSurface: boolean;
  backgroundColor?: string;
  accentColor: string;
  motion?: DecorMotionState;
  reducedMotion?: boolean;
}) {
  const pack = resolveDecorativePack({
    templateId,
    category,
    sceneVariant,
    ornamentStyle: ornamentStyle || 'floral-vine',
    darkSurface,
  });

  const shiftX = reducedMotion ? 0 : motion.x * 0.5;
  const shiftY = reducedMotion ? 0 : Math.max(-10, Math.min(10, motion.y * 0.35));

  return (
    <div
      className="relative w-full h-36 @2xl:h-52 overflow-hidden mt-8 select-none pointer-events-none flex items-end justify-center"
      aria-hidden="true"
    >
      {/* Center horizontal transparent PNG decorative garland with gentle scroll glide */}
      <img
        src={pack.footerSrc}
        alt=""
        draggable={false}
        className={`w-[92%] @2xl:w-[78%] max-h-full object-contain object-bottom ${
          reducedMotion ? '' : 'animate-decor-breeze-a'
        }`}
        style={{
          opacity: pack.opacity,
          filter: pack.filter,
          transform: `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`,
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1"
        style={{ backgroundColor: `${accentColor}55` }}
      />
    </div>
  );
}
