import React from 'react';
import { ChungDoiSceneVariant } from '../../types/wedding';
import { DECORATIVE_FOOTERS, DECORATIVE_PACKS, DESIGNER_ARTWORK, MAHAL_PINK_ASSETS, WEDDING_PHOTOS } from '../../data/assets';

interface ChungDoiArtworkProps {
  variant: ChungDoiSceneVariant;
  brideFirst: string;
  groomFirst: string;
  brideFull?: string;
  groomFull?: string;
  dateLabel: string;
  venueName: string;
  couplePhoto: string;
  headingFont: string;
  bodyFont: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  greeting?: string;
  guestNameGreeting?: string | null;
  showHeroPhoto?: boolean;
  heroPhotoFit?: 'cover' | 'contain';
  heroPhotoPosition?: { x: number; y: number };
  mode: 'card' | 'hero';
  tall?: boolean;
}

/**
 * Wraps full-bleed 9:16 designer stationery artwork so it fills portrait cards edge-to-edge
 * AND remains uncropped in responsive desktop/mobile wedding hero headers (soft ambient
 * backdrop on wide screens framing the crisp 9:15 luxury stationery card).
 */
function DesignerPlateShell({
  mode,
  tall,
  backdropBg,
  backdropImage,
  backdropFilter,
  bodyFont,
  continuousCanvas = false,
  children,
}: {
  mode: 'card' | 'hero';
  tall: boolean;
  backdropBg: string;
  backdropImage?: string;
  backdropFilter?: string;
  bodyFont: string;
  /** True when the hero uses transparent PNG ornaments on the shared continuous template paper */
  continuousCanvas?: boolean;
  children: React.ReactNode;
}) {
  if (mode === 'card') {
    return (
      <div
        className={`relative w-full ${tall ? 'aspect-[9/15]' : 'aspect-[4/5]'} overflow-hidden select-none`}
        style={{ background: backdropBg, fontFamily: bodyFont }}
      >
        {children}
      </div>
    );
  }

  // Seamless full-width continuous stationery slab (matches Sections 2..Last edge-to-edge with zero dead space)
  if (continuousCanvas) {
    return (
      <div
        className="relative w-full min-h-[430px] @2xl:min-h-[510px] overflow-hidden select-none flex items-center justify-center"
        style={{ fontFamily: bodyFont }}
      >
        <div className="relative z-10 w-full flex flex-col items-center justify-center">
          {children}
        </div>
      </div>
    );
  }

  // Illustrated architectural arch plate seamlessly feathered on left, right, and bottom into the continuous paper canvas
  return (
    <div
      className="relative w-full min-h-[500px] @2xl:min-h-[600px] max-h-[680px] overflow-hidden select-none flex items-center justify-center"
      style={{ background: backdropBg, fontFamily: bodyFont }}
    >
      {backdropImage && (
        <img
          src={backdropImage}
          alt=""
          referrerPolicy="no-referrer"
          className="hidden @2xl:block absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-22 pointer-events-none"
          style={backdropFilter ? { filter: backdropFilter } : undefined}
        />
      )}
      <div className="relative z-10 w-full min-h-[500px] @2xl:min-h-[600px] max-h-[680px] @2xl:max-w-[660px] @2xl:mx-auto overflow-hidden flex items-center justify-center">
        {children}
        {/* Soft left & right edge feather on wide screens so the arch blends smoothly into the continuous slab */}
        <div
          aria-hidden="true"
          className="hidden @2xl:block pointer-events-none absolute inset-y-0 left-0 w-16 z-20"
          style={{
            background: `linear-gradient(90deg, ${backdropBg} 0%, transparent 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="hidden @2xl:block pointer-events-none absolute inset-y-0 right-0 w-16 z-20"
          style={{
            background: `linear-gradient(270deg, ${backdropBg} 0%, transparent 100%)`,
          }}
        />
      </div>
      {/* Soft bottom feather blending seamlessly into the Ceremony Info section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 z-20"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${backdropBg} 100%)`,
        }}
      />
    </div>
  );
}

/**
 * Renders high-resolution, fine-art designer wedding stationery artwork for all 20
 * ChungDoi-inspired templates — combining hand-painted illustrations, floral watercolor
 * borders, traditional/religious motifs, baroque gold-foil velvet canvases, and live couple photos.
 */
export function ChungDoiArtwork({
  variant,
  brideFirst,
  groomFirst,
  brideFull,
  groomFull,
  dateLabel,
  venueName,
  couplePhoto,
  headingFont,
  bodyFont,
  accentColor,
  textColor,
  backgroundColor,
  greeting,
  guestNameGreeting,
  showHeroPhoto = true,
  heroPhotoFit = 'cover',
  heroPhotoPosition,
  mode,
  tall = false,
}: ChungDoiArtworkProps) {
  const isHero = mode === 'hero';
  const shouldShowPhoto = showHeroPhoto !== false && Boolean(couplePhoto);
  const photoFitClass =
    heroPhotoFit === 'contain' ? 'object-contain bg-stone-900/5' : 'object-cover';
  const photoPosStyle: React.CSSProperties = {
    objectPosition: `${heroPhotoPosition?.x ?? 50}% ${heroPhotoPosition?.y ?? 35}%`,
  };
  const displayBride = isHero ? brideFull || brideFirst : brideFirst;
  const displayGroom = isHero ? groomFull || groomFirst : groomFirst;
  const customGreeting = greeting?.trim() || '';
  const openingWords = customGreeting || 'Save the Date';

  // 0A. SARAYA GOLD (Arabian Palace Golden Arch, Hanging Moroccan Lanterns & White Rose Corner Sprays)
  if (variant === 'saraya-gold') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#F9F1E6"
        backdropImage={DESIGNER_ARTWORK.sarayaGoldHero}
        bodyFont={bodyFont}
      >
        <img
          src={DESIGNER_ARTWORK.sarayaGoldHero}
          alt="Saraya Gold Arabian palace golden arch with hanging Moroccan lanterns and ivory garden roses"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`relative z-10 w-full h-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[19%] @2xl:px-32 pt-[26%] pb-[14%]' : 'px-8 pt-[36%] pb-[14%]'
          }`}
        >
          {customGreeting && (
            <p
              className={`${
                isHero ? 'text-[11px] @xl:text-xs mb-2' : 'text-[7.5px] mb-1'
              } tracking-[0.24em] uppercase text-[#856231] font-medium`}
            >
              {customGreeting}
            </p>
          )}
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#856231] mb-1.5 tracking-wide">
              Warmly welcoming {guestNameGreeting}
            </p>
          )}
          <h1
            className={`${
              isHero ? 'text-[3rem] @xl:text-[3.75rem] @2xl:text-[4.25rem]' : 'text-[2.25rem] sm:text-[2.6rem]'
            } leading-[0.9] text-[#9E753C] drop-shadow-[0_1px_1px_rgba(249,241,230,0.85)] break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            <span className="block">{groomFirst}</span>
            <span
              className={`block text-[#B28749] ${
                isHero ? 'text-[2.4rem] @xl:text-[3rem] my-0.5' : 'text-xl my-0'
              }`}
            >
              &amp;
            </span>
            <span className="block">{brideFirst}</span>
          </h1>
          <p
            className={`${
              isHero ? 'text-[11px] @xl:text-xs mt-4' : 'text-[7.5px] mt-2'
            } tracking-[0.22em] uppercase text-[#6D512A] tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && (
            <p className="text-[11px] text-[#6D512A]/85 mt-1 tracking-wide">{venueName}</p>
          )}
        </div>
      </DesignerPlateShell>
    );
  }

  // 0B. MAHAL PINK (Exact Layered Transparent PNGs: Cream Mughal Scalloped Arch, Cascading Pink Roses, Sandstone Pavilion & Turquoise Peacock)
  if (variant === 'mahal-pink') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#FCF1E0"
        bodyFont={bodyFont}
        continuousCanvas
      >
        <div
          className="relative w-full h-full overflow-hidden flex flex-col items-center justify-between"
          style={{
            backgroundColor: '#FCF1E0',
            backgroundImage:
              'radial-gradient(ellipse 65% 45% at 0% 10%, rgba(232,193,181,0.34), transparent 72%), radial-gradient(ellipse 65% 45% at 100% 20%, rgba(182,193,154,0.24), transparent 72%)',
          }}
        >
          {/* Top-Left & Top-Right Cascading Blush Rose Garlands (Transparent PNG) */}
          <img
            src={MAHAL_PINK_ASSETS.topFloral}
            alt=""
            draggable={false}
            className="pointer-events-none select-none absolute left-[-6%] top-[-2%] w-[42%] h-auto object-contain z-20"
          />
          <img
            src={MAHAL_PINK_ASSETS.topFloral}
            alt=""
            draggable={false}
            className="pointer-events-none select-none absolute right-[-6%] top-[-2%] w-[42%] h-auto object-contain -scale-x-100 z-20"
          />

          {/* Centered Scalloped Gold Mughal Arch Frame (Transparent PNG) */}
          <div className="relative w-[86%] mx-auto pt-[12%] aspect-[376/520] z-10 flex flex-col items-center">
            <img
              src={MAHAL_PINK_ASSETS.archFrame}
              alt=""
              draggable={false}
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-contain z-10"
            />
            <div className="relative z-20 w-[68%] text-center flex flex-col items-center pt-[21%]">
              <p
                className={`${
                  isHero ? 'text-[11px] @xl:text-xs mb-2' : 'text-[7px] mb-1'
                } tracking-[0.2em] uppercase text-[#667049] font-medium`}
              >
                {openingWords}
              </p>
              <h1
                className={`${
                  isHero ? 'text-[2rem] @xl:text-[2.5rem]' : 'text-[1.05rem] sm:text-[1.2rem]'
                } tracking-[0.05em] uppercase leading-[1.08] text-[#7D2732] break-words max-w-full`}
                style={{ fontFamily: headingFont }}
              >
                <span className="block">{groomFirst}</span>
                <span
                  className={`block lowercase text-[#667049] ${
                    isHero ? 'text-[2.1rem] my-1' : 'text-[1.15rem] leading-[0.82] my-0.5'
                  }`}
                  style={{ fontFamily: "'Alex Brush', cursive" }}
                >
                  &amp;
                </span>
                <span className="block">{brideFirst}</span>
              </h1>
            </div>
          </div>

          {/* Lower Sandstone Palace Courtyard, Roses & Turquoise Peacock (Transparent PNG) */}
          <img
            src={MAHAL_PINK_ASSETS.heroPalace}
            alt="Mahal Pink Mughal palace courtyard with blush roses and turquoise peacock"
            draggable={false}
            className="pointer-events-none select-none relative z-15 -mt-[42%] w-[108%] max-w-none h-auto object-contain"
          />
        </div>
      </DesignerPlateShell>
    );
  }

  // 1. SACRED CRIMSON MANDAPAM (Full-bleed fine-art South Indian temple mandapam)
  if (variant === 'crimson-mandapam') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#3F0409"
        backdropImage={DESIGNER_ARTWORK.crimsonMandapam}
        bodyFont={bodyFont}
      >
        <img
          src={DESIGNER_ARTWORK.crimsonMandapam}
          alt="Sacred Crimson Mandapam wedding border with temple bells, jasmine garlands and brass diyas"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`relative z-10 w-full h-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[22%] @2xl:px-36 py-10' : 'px-10 pt-8 pb-12'
          }`}
        >
          <p
            className={`${
              isHero ? 'text-[11px] @xl:text-xs' : 'text-[8px]'
            } tracking-[0.26em] uppercase text-[#F5D693] mb-2 drop-shadow-xs`}
          >
            {openingWords}
          </p>
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#FDE7A6] mb-2">Warmly welcoming {guestNameGreeting}</p>
          )}
          <h1
            className={`${
              isHero ? 'text-[1.85rem] @xl:text-[2.3rem]' : 'text-xl sm:text-2xl'
            } leading-[1.14] text-[#FFF7E8] drop-shadow-sm break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span
              className={`block italic text-[#F0C26B] ${
                isHero ? 'text-2xl my-1' : 'text-sm my-0.5'
              }`}
            >
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${
              isHero ? 'text-xs mt-4' : 'text-[8px] mt-2'
            } tracking-[0.18em] uppercase text-[#F5D693]/95 tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-[11px] text-[#FFF6E5]/80 mt-1">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 2. UDAIPUR LAKE BOUGAINVILLEA (Fine-art watercolor palace, magenta bougainvillea & Ganesha)
  if (variant === 'udaipur-bougainvillea') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#F4E6D3"
        backdropImage={DESIGNER_ARTWORK.udaipurPalace}
        bodyFont={bodyFont}
      >
        <img
          src={DESIGNER_ARTWORK.udaipurPalace}
          alt="Udaipur lakeside palace wedding illustration with magenta bougainvillea and golden arch"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`relative z-10 w-full h-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[21%] @2xl:px-36 pb-[22%] pt-[12%]' : 'px-8 pb-[26%] pt-[16%]'
          }`}
        >
          {customGreeting && (
            <p
              className={`${
                isHero ? 'text-[11px] @xl:text-xs mb-2' : 'text-[7.5px] mb-1'
              } tracking-[0.24em] uppercase text-[#7C5332] font-medium`}
            >
              {customGreeting}
            </p>
          )}
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#8C3D4B] mb-2">Warmly welcoming {guestNameGreeting}</p>
          )}
          <h1
            className={`${
              isHero ? 'text-[1.95rem] @xl:text-[2.5rem]' : 'text-2xl sm:text-[1.7rem]'
            } leading-[1.12] text-[#6A1C26] break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span className={`block text-[#B67E35] ${isHero ? 'text-2xl my-1' : 'text-sm my-0.5'}`}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${
              isHero ? 'text-xs mt-3.5' : 'text-[8px] mt-2'
            } tracking-[0.2em] uppercase text-[#7C5332] tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-[11px] text-[#7C5332]/85 mt-1">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 3. AUSPICIOUS KALASH & TORAN (Fine-art mango-leaf marigold toran, Ganesha, brass kalash & lotuses)
  if (variant === 'kalash-toran') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#F7EBCC"
        backdropImage={DESIGNER_ARTWORK.kalashToran}
        bodyFont={bodyFont}
      >
        <img
          src={DESIGNER_ARTWORK.kalashToran}
          alt="Auspicious Hindu wedding stationery with mango leaf marigold toran, Ganesha and sacred kalash"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`relative z-10 w-full h-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[21%] @2xl:px-36 pt-[20%] pb-[14%]' : 'px-9 pt-[24%] pb-[18%]'
          }`}
        >
          <p
            className={`${
              isHero ? 'text-[11px]' : 'text-[7.5px]'
            } tracking-[0.24em] uppercase text-[#8A6D3B] mb-1.5`}
          >
            {openingWords}
          </p>
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#4C6D32] mb-2">Warmly welcoming {guestNameGreeting}</p>
          )}
          <h1
            className={`${
              isHero ? 'text-[1.9rem] @xl:text-[2.4rem]' : 'text-xl sm:text-2xl'
            } leading-[1.15] text-[#2F4A23] break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span className={`block italic text-[#B3812E] ${isHero ? 'text-2xl my-1' : 'text-sm my-0.5'}`}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${
              isHero ? 'text-xs mt-3.5' : 'text-[8px] mt-1.5'
            } tracking-[0.18em] uppercase text-[#6D5B34] tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-[11px] text-[#6D5B34]/85 mt-1">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 4. MUGHAL PEACOCK COURTYARD (Fine-art alabaster Mughal arch, pink roses, marble pavilion & peacock)
  if (variant === 'peacock-courtyard') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#F7EDE4"
        backdropImage={DESIGNER_ARTWORK.mughalPeacock}
        bodyFont={bodyFont}
      >
        <img
          src={DESIGNER_ARTWORK.mughalPeacock}
          alt="Mughal marble pavilion and turquoise reflecting pool with royal peacock and pink roses"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`relative z-10 w-full h-full flex flex-col items-center justify-start text-center ${
            isHero ? 'px-[21%] @2xl:px-36 pt-[22%] pb-[14%]' : 'px-9 pt-[28%]'
          }`}
        >
          <p
            className={`${
              isHero ? 'text-[11px]' : 'text-[7.5px]'
            } tracking-[0.24em] uppercase text-[#8A7562] mb-2`}
          >
            {openingWords}
          </p>
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#8C3D4B] mb-2">Warmly welcoming {guestNameGreeting}</p>
          )}
          <h1
            className={`${
              isHero ? 'text-[1.75rem] @xl:text-[2.15rem]' : 'text-lg sm:text-xl'
            } tracking-[0.06em] uppercase leading-[1.2] text-[#63252C] break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span className={`block italic lowercase text-[#A98249] ${isHero ? 'text-2xl my-1' : 'text-sm my-0.5'}`}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${
              isHero ? 'text-xs mt-3' : 'text-[7.5px] mt-1.5'
            } tracking-[0.18em] uppercase text-[#7D6655] tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-[11px] text-[#7D6655]/85 mt-1">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 5 & 6. BURGUNDY WAX ENVELOPE & LAVENDER WAX ENVELOPE (Real architectural backdrop + painted watercolor florals + open velvet envelope + couple photo + embossed gold heart seal)
  if (variant === 'burgundy-envelope' || variant === 'lavender-envelope') {
    const isLavender = variant === 'lavender-envelope';
    const envTop = isLavender ? '#7A64AA' : '#5E1526';
    const envLeft = isLavender ? '#6E599E' : '#531121';
    const envRight = isLavender ? '#634E92' : '#490E1C';
    const envBottom = isLavender ? '#755FA6' : '#5D1526';
    const inkColor = isLavender ? '#4C3D70' : '#5C1826';
    const mutedInk = isLavender ? '#756699' : '#7D4B55';

    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg={isLavender ? '#F6F4FA' : '#F8F4EE'}
        backdropImage={WEDDING_PHOTOS.heroVilla}
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {/* Soft Engraved Architectural Photograph Backdrop (card mode only so hero flows continuously) */}
        {!isHero && (
          <img
            src={WEDDING_PHOTOS.heroVilla}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-[0.14] grayscale contrast-125 pointer-events-none"
          />
        )}
        {/* Dedicated Template-Matched Transparent PNG Watercolor Floral Corner */}
        <img
          src={isLavender ? DECORATIVE_PACKS.lavenderWisteria : DECORATIVE_PACKS.crimsonRose}
          alt=""
          draggable={false}
          className={`absolute left-0 top-0 ${
            isHero ? 'w-[18%] @2xl:w-[132px] h-[72%]' : 'w-[38%] h-[78%]'
          } object-contain object-left-top opacity-88 pointer-events-none ${
            isHero ? 'animate-decor-breeze-a' : ''
          }`}
        />
        {isHero && (
          <img
            src={isLavender ? DECORATIVE_PACKS.lavenderWisteria : DECORATIVE_PACKS.crimsonRose}
            alt=""
            draggable={false}
            className="absolute right-0 bottom-0 w-[18%] @2xl:w-[132px] h-[72%] object-contain object-left-bottom -scale-x-100 opacity-88 pointer-events-none animate-decor-breeze-b"
          />
        )}
        {!isHero && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: isLavender
                ? 'radial-gradient(circle at 50% 48%, rgba(248,246,252,0.55) 0%, rgba(244,240,250,0.85) 100%)'
                : 'radial-gradient(circle at 50% 48%, rgba(251,248,244,0.52) 0%, rgba(245,239,232,0.86) 100%)',
            }}
          />
        )}

        <div
          className={`relative z-10 w-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[18%] @2xl:px-36 py-10 @2xl:py-12 gap-5' : 'h-full justify-between px-4 py-5'
          }`}
        >
          <div>
            <p
              className={`${
                isHero ? 'text-xs' : 'text-[8.5px]'
              } tracking-[0.26em] uppercase font-medium`}
              style={{ color: inkColor }}
            >
              {openingWords}
            </p>
            {guestNameGreeting && isHero && (
              <p className="text-xs mt-1.5" style={{ color: mutedInk }}>
                Specially prepared for {guestNameGreeting}
              </p>
            )}
          </div>

          {/* Open Velvet Envelope + Cropped Watercolor Florals + Tilted Couple Photo + Gold Heart Wax Seal */}
          <div
            className={`relative ${
              isHero ? 'w-full max-w-[290px] @2xl:max-w-[330px] my-1' : 'w-[82%] my-1'
            } aspect-[1/0.96]`}
          >
            {/* Dedicated Transparent PNG Florals Peeking Out Behind Photo */}
            <div className="absolute -left-[8%] top-[2%] w-[44%] h-[68%] z-10 pointer-events-none">
              <img
                src={isLavender ? DECORATIVE_PACKS.lavenderWisteria : DECORATIVE_PACKS.crimsonRose}
                alt=""
                draggable={false}
                className={`w-full h-full object-contain object-left-top ${
                  isHero ? 'animate-decor-breeze-b' : ''
                }`}
              />
            </div>

            {/* Envelope Back Pocket */}
            <div
              className="absolute inset-x-[6%] bottom-0 top-[25%] shadow-xl"
              style={{
                background: `linear-gradient(160deg, ${envTop} 0%, ${envRight} 100%)`,
                clipPath: 'polygon(0 18%, 50% 0%, 100% 18%, 100% 100%, 0% 100%)',
              }}
            />

            {/* Tilted White-Bordered Couple Photograph Tucked Inside */}
            {shouldShowPhoto && (
              <div className="absolute right-[9%] top-[5%] w-[56%] aspect-[4/5] bg-white p-1.5 pb-3 shadow-xl rotate-[9deg] z-10 border border-stone-200/80">
                <img
                  src={couplePhoto}
                  alt={`${displayBride} & ${displayGroom}`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${photoFitClass}`}
                  style={photoPosStyle}
                />
              </div>
            )}

            {/* Layered Velvet Envelope Front Flaps */}
            <div
              className="absolute inset-x-[6%] bottom-0 h-[56%] z-20 pointer-events-none"
              style={{
                background: `linear-gradient(135deg, ${envLeft} 0%, ${envRight} 100%)`,
                clipPath: 'polygon(0 0, 50% 54%, 100% 0, 100% 100%, 0 100%)',
                boxShadow: 'inset 0 12px 24px rgba(0,0,0,0.22)',
              }}
            />
            <div
              className="absolute inset-x-[6%] bottom-0 h-[56%] z-20 pointer-events-none"
              style={{
                background: `linear-gradient(180deg, ${envBottom} 0%, ${envRight} 100%)`,
                clipPath: 'polygon(0 100%, 50% 46%, 100% 100%)',
              }}
            />

            {/* Sculpted Gold Heart Wax Seal */}
            <div
              className={`absolute left-1/2 bottom-[20%] -translate-x-1/2 z-30 rounded-full flex items-center justify-center shadow-lg ${
                isHero ? 'w-11 h-11' : 'w-7 h-7'
              }`}
              style={{
                background: 'radial-gradient(circle at 32% 28%, #FCE4A6 0%, #CFA04B 58%, #8F631C 100%)',
                border: '2px solid rgba(255,244,209,0.55)',
              }}
            >
              <span className={`${isHero ? 'text-base' : 'text-[10px]'} text-[#6B4710] leading-none`}>♥</span>
            </div>
          </div>

          <div className="relative">
            <h1
              className={`leading-[1.15] ${isHero ? 'text-4xl' : 'text-xl sm:text-2xl'}`}
              style={{ fontFamily: headingFont, color: inkColor }}
            >
              <span className="block">{displayBride}</span>
              <span
                className={`block italic ${isHero ? 'text-xl my-0.5' : 'text-xs my-0'}`}
                style={{ color: mutedInk }}
              >
                &amp;
              </span>
              <span className="block">{displayGroom}</span>
            </h1>
            <p
              className={`${
                isHero ? 'text-xs mt-2.5' : 'text-[7.5px] mt-1'
              } tracking-[0.18em] uppercase tabular-nums`}
              style={{ color: mutedInk }}
            >
              {dateLabel}
            </p>
          </div>
        </div>
      </DesignerPlateShell>
    );
  }

  // 7, 8, 9. ROYAL VELVET GOLD FILIGREE TRIO (Crimson, Midnight Navy, Emerald Forest — Screenshots 2 & 3!)
  if (
    variant === 'velvet-crimson-filigree' ||
    variant === 'midnight-navy-filigree' ||
    variant === 'emerald-velvet-filigree' ||
    variant === 'song-hy-red'
  ) {
    const isNavy = variant === 'midnight-navy-filigree';
    const isEmerald = variant === 'emerald-velvet-filigree';
    const isSongHy = variant === 'song-hy-red';

    const velvetBase = isNavy
      ? '#06193B'
      : isEmerald
        ? '#04291B'
        : isSongHy
          ? '#680810'
          : '#3D050B';

    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg={velvetBase}
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {/* Base Velvet Color Plane (card preview only; hero uses continuous article velvet canvas) */}
        {!isHero && (
          <>
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${velvetBase} 0%, #140205 100%)`,
              }}
            />
            <div className="absolute inset-3 border border-[#E8C983]/35 pointer-events-none" />
          </>
        )}

        {/* Alpha-Transparent Baroque Gold Filigree PNG Strictly Inside Outer Safe Gutters */}
        <img
          src={DECORATIVE_PACKS.baroqueGold}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-1/2 -translate-y-1/2 ${
            isHero ? 'h-[84%] w-[15%] @2xl:w-[128px] animate-decor-breeze-a' : 'h-[86%] w-[24%]'
          } object-contain object-left opacity-90 pointer-events-none select-none`}
        />
        <img
          src={DECORATIVE_PACKS.baroqueGold}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 top-1/2 -translate-y-1/2 ${
            isHero ? 'h-[84%] w-[15%] @2xl:w-[128px] animate-decor-breeze-b' : 'h-[86%] w-[24%]'
          } object-contain object-left -scale-x-100 opacity-90 pointer-events-none select-none`}
        />
        <img
          src={DECORATIVE_FOOTERS.baroqueGold}
          alt=""
          aria-hidden="true"
          className={`absolute top-2 left-1/2 -translate-x-1/2 ${
            isHero ? 'w-[44%] max-h-12' : 'w-[54%] max-h-11'
          } object-contain opacity-85 pointer-events-none select-none`}
        />

        <div
          className={`relative z-10 w-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[19%] @2xl:px-40 pt-16 pb-10 @2xl:pt-20 @2xl:pb-12 max-w-[780px] mx-auto' : 'h-full px-8 py-10'
          }`}
        >
          {isSongHy && (
            <div
              className={`${
                isHero ? 'w-14 h-14 text-2xl mb-3.5' : 'w-10 h-10 text-xl mb-2'
              } rounded-full border border-[#E8C375]/80 bg-[#5C060D]/75 flex items-center justify-center text-[#F6D78E] shadow-md`}
            >
              囍
            </div>
          )}
          <p
            className={`${
              isHero ? 'text-[11px] @2xl:text-xs' : 'text-[7.5px]'
            } tracking-[0.26em] uppercase text-[#E8C983]/90 mb-2.5`}
          >
            {customGreeting || (isSongHy ? 'Lễ Thành Hôn · Wedding' : 'The Wedding of')}
          </p>
          {guestNameGreeting && isHero && (
            <p className="text-xs text-[#F5D693] mb-2">Warmly welcoming {guestNameGreeting}</p>
          )}
          <h1
            className={`${
              isHero ? 'text-[2.1rem] @xl:text-[2.75rem] @2xl:text-[3.35rem]' : 'text-xl sm:text-2xl'
            } italic leading-[1.16] text-[#F5DA9A] drop-shadow-xs break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span className={`block not-italic text-[#D8B467] ${isHero ? 'text-xl my-1' : 'text-xs my-0.5'}`}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${
              isHero ? 'text-xs mt-4' : 'text-[8px] mt-2.5'
            } tracking-[0.2em] uppercase text-[#E8C983]/85 tabular-nums`}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-xs text-[#F5DA9A]/75 mt-1.5">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 10. BAROQUE CRIMSON PORTRAIT (Screenshot 2 — Deep velvet with ornate framed couple photo & florals!)
  if (variant === 'baroque-portrait') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#2F070A"
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {!isHero && (
          <div
            className="absolute inset-0"
            style={{
              background: 'radial-gradient(circle at 50% 40%, #4A0D14 0%, #240508 100%)',
            }}
          />
        )}
        <img
          src={DECORATIVE_PACKS.crimsonRose}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-2 ${
            isHero ? 'h-[62%] w-[16%] @2xl:w-[130px] animate-decor-breeze-a' : 'h-[58%] w-[26%]'
          } object-contain object-left-top opacity-88 pointer-events-none select-none`}
          style={{ filter: 'brightness(1.14) saturate(1.1)' }}
        />
        <img
          src={DECORATIVE_PACKS.crimsonRose}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 bottom-2 ${
            isHero ? 'h-[62%] w-[16%] @2xl:w-[130px] animate-decor-breeze-b' : 'h-[58%] w-[26%]'
          } object-contain object-left-bottom -scale-x-100 opacity-88 pointer-events-none select-none`}
          style={{ filter: 'brightness(1.14) saturate(1.1)' }}
        />
        <div
          className={`relative z-10 w-full flex flex-col items-center text-center ${
            isHero ? 'justify-center gap-5 px-[19%] @2xl:px-36 py-10 @2xl:py-12' : 'h-full justify-between px-6 py-7'
          }`}
        >
          <p className={`${isHero ? 'text-xs' : 'text-[8px]'} tracking-[0.26em] uppercase text-[#F2D8A2]`}>
            {openingWords}
          </p>

          {/* Gilded Baroque Framed Couple Photograph */}
          {shouldShowPhoto && (
            <div
              className={`relative ${isHero ? 'w-full max-w-[240px] @2xl:max-w-[280px]' : 'w-[78%]'} aspect-[3/4] p-2 shadow-2xl`}
              style={{
                background: 'linear-gradient(135deg, #F6E2B3 0%, #B88A3D 48%, #EAD29A 100%)',
                boxShadow: '0 14px 32px rgba(0,0,0,0.55), inset 0 0 0 2px #6D4C19',
              }}
            >
              <div className="w-full h-full overflow-hidden border-2 border-[#FFF4D6]/80">
                <img
                  src={couplePhoto}
                  alt={`${displayBride} & ${displayGroom}`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${photoFitClass}`}
                  style={photoPosStyle}
                />
              </div>
            </div>
          )}

          <div className="max-w-full">
            <h1
              className={`${isHero ? 'text-2xl @xl:text-3xl @2xl:text-4xl' : 'text-lg sm:text-xl'} tracking-[0.06em] uppercase text-[#FAF0D7] break-words`}
              style={{ fontFamily: headingFont }}
            >
              {displayBride} <span className="italic text-[#E4BD6E]">&amp;</span> {displayGroom}
            </h1>
            <p className={`${isHero ? 'text-xs mt-1.5' : 'text-[7.5px] mt-0.5'} tracking-[0.18em] uppercase text-[#E4BD6E]/90 tabular-nums`}>
              {dateLabel}
            </p>
          </div>
        </div>
      </DesignerPlateShell>
    );
  }

  // 11. MIDNIGHT PLUM PEONY (Screenshot 3 bottom-right — Deep royal plum velvet, painted floral corners & gold hairline frame)
  if (variant === 'midnight-plum-peony') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#1E0C27"
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {!isHero && (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-[#291036] via-[#1C0A25] to-[#13061A]" />
            <div className="absolute inset-3 border border-[#E2CCE8]/25 pointer-events-none" />
          </>
        )}
        <img
          src={DECORATIVE_PACKS.lavenderWisteria}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-3 ${
            isHero ? 'h-[66%] w-[16%] @2xl:w-[130px] animate-decor-breeze-a' : 'h-[62%] w-[28%]'
          } object-contain object-left-top opacity-88 pointer-events-none select-none`}
          style={{ filter: 'brightness(1.16) saturate(1.08)' }}
        />
        <img
          src={DECORATIVE_PACKS.lavenderWisteria}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 bottom-3 ${
            isHero ? 'h-[66%] w-[16%] @2xl:w-[130px] animate-decor-breeze-b' : 'h-[62%] w-[28%]'
          } object-contain object-left-bottom -scale-x-100 opacity-88 pointer-events-none select-none`}
          style={{ filter: 'brightness(1.16) saturate(1.08)' }}
        />
        <div
          className={`relative z-10 w-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[19%] @2xl:px-40 py-14 @2xl:py-16 max-w-[760px] mx-auto' : 'h-full px-8 py-12'
          }`}
        >
          <p className={`${isHero ? 'text-[11px] @2xl:text-xs' : 'text-[7.5px]'} tracking-[0.24em] uppercase text-[#E2CCE8]/85 mb-3`}>
            {customGreeting || 'Together With Their Family'}
          </p>
          <h1
            className={`${isHero ? 'text-[2.1rem] @xl:text-[2.75rem] @2xl:text-[3.3rem]' : 'text-xl sm:text-2xl'} italic leading-[1.16] text-[#FDF8FF] break-words max-w-full`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride}
            <span className={`block text-[#D8B467] ${isHero ? 'text-2xl my-1' : 'text-sm my-0.5'}`}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p className={`${isHero ? 'text-xs mt-4' : 'text-[8px] mt-2'} tracking-[0.18em] uppercase text-[#E2CCE8]/80 tabular-nums`}>
            {dateLabel}
          </p>
          {isHero && <p className="text-xs text-[#E2CCE8]/70 mt-1.5">{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 12–16. WATERCOLOR FLORAL WREATH COLLECTION (Botanical Gold Wreath, Sage Florals, Porcelain Blue, Cherry Blossom, Emerald Ribbon)
  if (
    variant === 'gold-wreath' ||
    variant === 'sage-watercolor' ||
    variant === 'porcelain-blue' ||
    variant === 'cherry-blossom' ||
    variant === 'emerald-ribbon'
  ) {
    const filterMap: Record<string, string> = {
      'gold-wreath': 'none',
      'sage-watercolor': 'saturate(0.72) hue-rotate(38deg) brightness(1.03)',
      'porcelain-blue': 'hue-rotate(190deg) saturate(1.35) contrast(1.04)',
      'cherry-blossom': 'hue-rotate(-22deg) saturate(1.42) brightness(1.03)',
      'emerald-ribbon': 'hue-rotate(85deg) saturate(1.15) contrast(1.04)',
    };
    const inkMap: Record<string, string> = {
      'gold-wreath': '#2F3629',
      'sage-watercolor': '#394737',
      'porcelain-blue': '#1B4982',
      'cherry-blossom': '#63283A',
      'emerald-ribbon': '#144936',
    };
    const subMap: Record<string, string> = {
      'gold-wreath': '#7B826E',
      'sage-watercolor': '#6C7D67',
      'porcelain-blue': '#4F74A1',
      'cherry-blossom': '#A6556D',
      'emerald-ribbon': '#3E725E',
    };

    const ink = inkMap[variant] || textColor;
    const sub = subMap[variant] || accentColor;

    const pngPackByVariant: Record<string, { side: string; footer: string }> = {
      'gold-wreath': { side: DECORATIVE_PACKS.botanicalFloral, footer: DECORATIVE_FOOTERS.botanicalFloral },
      'sage-watercolor': { side: DECORATIVE_PACKS.minimalOlive, footer: DECORATIVE_FOOTERS.minimalOlive },
      'porcelain-blue': { side: DECORATIVE_PACKS.porcelainBlue, footer: DECORATIVE_FOOTERS.porcelainBlue },
      'cherry-blossom': { side: DECORATIVE_PACKS.asianBlossom, footer: DECORATIVE_FOOTERS.asianBlossom },
      'emerald-ribbon': { side: DECORATIVE_PACKS.minimalOlive, footer: DECORATIVE_FOOTERS.minimalOlive },
    };
    const pack = pngPackByVariant[variant] || pngPackByVariant['gold-wreath'];
    const useNativeColors = variant === 'porcelain-blue' || variant === 'cherry-blossom' || variant === 'sage-watercolor';

    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg={backgroundColor || '#FAF8F4'}
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {!isHero && (
          <div className="absolute inset-3 border pointer-events-none" style={{ borderColor: `${sub}35` }} />
        )}
        {/* Dedicated Alpha-Transparent Floral PNG Strictly in Outer Empty Pockets */}
        <img
          src={pack.side}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-2 ${
            isHero ? 'h-[68%] w-[16%] @2xl:w-[132px] animate-decor-breeze-a' : 'h-[64%] w-[26%]'
          } object-contain object-left-top opacity-92 pointer-events-none select-none`}
          style={{ filter: useNativeColors ? undefined : filterMap[variant] }}
        />
        <img
          src={pack.side}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 bottom-2 ${
            isHero ? 'h-[68%] w-[16%] @2xl:w-[132px] animate-decor-breeze-b' : 'h-[64%] w-[26%]'
          } object-contain object-left-bottom -scale-x-100 opacity-92 pointer-events-none select-none`}
          style={{ filter: useNativeColors ? undefined : filterMap[variant] }}
        />
        {!isHero && (
          <img
            src={pack.footer}
            alt=""
            aria-hidden="true"
            className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[56%] max-h-14 object-contain opacity-85 pointer-events-none select-none"
            style={{ filter: useNativeColors ? undefined : filterMap[variant] }}
          />
        )}
        <div
          className={`relative z-10 w-full flex flex-col items-center justify-center text-center ${
            isHero ? 'px-[19%] @2xl:px-40 py-14 @2xl:py-16 max-w-[760px] mx-auto' : 'h-full px-10'
          }`}
        >
          <p
            className={`${isHero ? 'text-[11px] @2xl:text-xs' : 'text-[7.5px]'} tracking-[0.26em] uppercase mb-2.5`}
            style={{ color: sub }}
          >
            {customGreeting || 'The Wedding of'}
          </p>
          {guestNameGreeting && isHero && (
            <p className="text-xs mb-2" style={{ color: sub }}>
              Warmly welcoming {guestNameGreeting}
            </p>
          )}
          <h1
            className={`${
              isHero ? 'text-[2.1rem] @xl:text-[2.7rem] @2xl:text-[3.2rem]' : 'text-lg sm:text-xl'
            } leading-[1.15] break-words max-w-full`}
            style={{ fontFamily: headingFont, color: ink }}
          >
            {displayBride}
            <span className={`block italic ${isHero ? 'text-2xl my-1' : 'text-xs my-0.5'}`} style={{ color: sub }}>
              &amp;
            </span>
            {displayGroom}
          </h1>
          <p
            className={`${isHero ? 'text-xs mt-4' : 'text-[7.5px] mt-2'} tracking-[0.18em] uppercase tabular-nums`}
            style={{ color: sub }}
          >
            {dateLabel}
          </p>
          {isHero && <p className="text-xs mt-1.5 opacity-80" style={{ color: ink }}>{venueName}</p>}
        </div>
      </DesignerPlateShell>
    );
  }

  // 17. ROYAL COBALT HERITAGE (Architectural watercolor backdrop + crisp navy Save the Date + polaroid keepsake)
  if (variant === 'cobalt-heritage') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#F7F6F1"
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {!isHero && (
          <div className="absolute inset-3 border border-[#163868]/20 pointer-events-none" />
        )}
        <img
          src={DECORATIVE_PACKS.porcelainBlue}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-2 ${
            isHero ? 'h-[62%] w-[16%] @2xl:w-[130px] animate-decor-breeze-a' : 'h-[60%] w-[26%]'
          } object-contain object-left-top opacity-85 pointer-events-none select-none`}
        />
        <img
          src={DECORATIVE_PACKS.porcelainBlue}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 bottom-2 ${
            isHero ? 'h-[62%] w-[16%] @2xl:w-[130px] animate-decor-breeze-b' : 'h-[60%] w-[26%]'
          } object-contain object-left-bottom -scale-x-100 opacity-85 pointer-events-none select-none`}
        />
        <div
          className={`relative z-10 w-full flex flex-col items-center text-center ${
            isHero ? 'justify-center gap-5 px-[19%] @2xl:px-36 py-10 @2xl:py-12' : 'h-full justify-between px-6 py-7'
          }`}
        >
          <div>
            <p className={`${isHero ? 'text-xs' : 'text-[8.5px]'} tracking-[0.26em] uppercase font-semibold text-[#163868]`}>
              {openingWords}
            </p>
          </div>
          {shouldShowPhoto && (
            <div className={`relative ${isHero ? 'w-full max-w-[240px] @2xl:max-w-[270px]' : 'w-[68%]'} aspect-[4/5] bg-white p-1.5 pb-3 shadow-lg -rotate-2 border border-stone-200`}>
              <img
                src={couplePhoto}
                alt={`${displayBride} & ${displayGroom}`}
                referrerPolicy="no-referrer"
                className={`w-full h-full ${photoFitClass}`}
                style={photoPosStyle}
              />
            </div>
          )}
          <div className="max-w-full">
            <h1
              className={`${isHero ? 'text-2xl @xl:text-3xl @2xl:text-4xl' : 'text-lg sm:text-xl'} tracking-[0.06em] uppercase text-[#163868] break-words`}
              style={{ fontFamily: headingFont }}
            >
              {displayBride} <span className="italic text-[#4C71A6]">&amp;</span> {displayGroom}
            </h1>
            <p className={`${isHero ? 'text-xs mt-1.5' : 'text-[7.5px] mt-1'} tracking-[0.2em] uppercase text-[#4B6488] tabular-nums`}>
              {dateLabel}
            </p>
          </div>
        </div>
      </DesignerPlateShell>
    );
  }

  // 18. IVORY COTTON CALLIGRAPHY (Real cotton stationery photograph + taped couple polaroid + editorial italic names)
  if (variant === 'ivory-calligraphy') {
    return (
      <DesignerPlateShell
        mode={mode}
        tall={tall}
        backdropBg="#FAF6F0"
        bodyFont={bodyFont}
        continuousCanvas={isHero}
      >
        {!isHero && (
          <div className="absolute inset-3 border border-[#C7B8A1]/35 pointer-events-none" />
        )}
        <img
          src={DECORATIVE_PACKS.minimalOlive}
          alt=""
          aria-hidden="true"
          className={`absolute left-0 top-2 ${
            isHero ? 'h-[66%] w-[16%] @2xl:w-[128px] animate-decor-breeze-a' : 'h-[84%] w-[22%]'
          } object-contain object-left-top opacity-72 pointer-events-none select-none`}
        />
        <img
          src={DECORATIVE_PACKS.minimalOlive}
          alt=""
          aria-hidden="true"
          className={`absolute right-0 bottom-2 ${
            isHero ? 'h-[66%] w-[16%] @2xl:w-[128px] animate-decor-breeze-b' : 'h-[84%] w-[22%]'
          } object-contain object-left-bottom -scale-x-100 opacity-72 pointer-events-none select-none`}
        />
        <div
          className={`relative z-10 w-full flex flex-col items-center text-center ${
            isHero ? 'justify-center gap-5 px-[19%] @2xl:px-36 py-10 @2xl:py-12' : 'h-full justify-between px-6 py-7'
          }`}
        >
          <div className="max-w-full">
            <p className={`${isHero ? 'text-xs' : 'text-[8px]'} tracking-[0.26em] uppercase text-[#8A7D6B] mb-2`}>
              {customGreeting || 'The Wedding of'}
            </p>
            <h1
              className={`${isHero ? 'text-3xl @xl:text-4xl' : 'text-xl sm:text-2xl'} italic leading-tight text-[#2E2A26] break-words`}
              style={{ fontFamily: headingFont }}
            >
              {displayBride} &amp; {displayGroom}
            </h1>
          </div>

          {shouldShowPhoto && (
            <div className={`relative ${isHero ? 'w-full max-w-[240px] @2xl:max-w-[270px]' : 'w-[74%]'} aspect-[4/5] bg-white p-1.5 pb-4 shadow-lg rotate-1 border border-stone-200/80`}>
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-10 h-4 bg-[#E6D6BE]/85 shadow-2xs -rotate-2" />
              <img
                src={couplePhoto}
                alt={`${displayBride} & ${displayGroom}`}
                referrerPolicy="no-referrer"
                className={`w-full h-full ${photoFitClass}`}
                style={photoPosStyle}
              />
            </div>
          )}

          <p className={`${isHero ? 'text-xs' : 'text-[8px]'} tracking-[0.2em] uppercase text-[#7A6F61] tabular-nums`}>
            {dateLabel}
          </p>
        </div>
      </DesignerPlateShell>
    );
  }

  // 19. OBSIDIAN SATIN NOIR (Screenshot 1 bottom-right — Jet-black silk satin + tilted couple photo + luminous editorial names)
  return (
    <DesignerPlateShell
      mode={mode}
      tall={tall}
      backdropBg="#09090B"
      bodyFont={bodyFont}
      continuousCanvas={isHero}
    >
      {!isHero && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(120% 80% at 24% 18%, #2E2B32 0%, #111014 48%, #060608 100%)',
          }}
        />
      )}
      {/* Subtle silver-gold Art Deco transparent PNG corner accents */}
      <img
        src={DECORATIVE_PACKS.artDecoGatsby}
        alt=""
        aria-hidden="true"
        className={`absolute left-0 top-2 ${
          isHero ? 'h-[60%] w-[16%] @2xl:w-[128px] animate-decor-breeze-a' : 'h-[56%] w-[24%]'
        } object-contain object-left-top opacity-48 pointer-events-none select-none`}
        style={{ filter: 'grayscale(0.6) contrast(1.12)' }}
      />
      <img
        src={DECORATIVE_PACKS.artDecoGatsby}
        alt=""
        aria-hidden="true"
        className={`absolute right-0 bottom-2 ${
          isHero ? 'h-[60%] w-[16%] @2xl:w-[128px] animate-decor-breeze-b' : 'h-[56%] w-[24%]'
        } object-contain object-left-bottom -scale-x-100 -scale-y-100 opacity-48 pointer-events-none select-none`}
        style={{ filter: 'grayscale(0.6) contrast(1.12)' }}
      />
      <div
        className={`relative z-10 w-full flex flex-col items-center text-center ${
          isHero ? 'justify-center gap-5 px-[19%] @2xl:px-36 py-10 @2xl:py-12' : 'h-full justify-between px-6 py-7'
        }`}
      >
        <p className={`${isHero ? 'text-xs' : 'text-[8px]'} tracking-[0.28em] uppercase text-white/85`}>
          {openingWords}
        </p>

        {shouldShowPhoto && (
          <div className={`relative ${isHero ? 'w-full max-w-[240px] @2xl:max-w-[270px]' : 'w-[74%]'} aspect-[4/5] bg-white p-1.5 pb-4 shadow-2xl rotate-[6deg]`}>
            <img
              src={couplePhoto}
              alt={`${displayBride} & ${displayGroom}`}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${photoFitClass}`}
              style={photoPosStyle}
            />
          </div>
        )}

        <div className="max-w-full">
          <h1
            className={`${isHero ? 'text-2xl @xl:text-3xl @2xl:text-4xl' : 'text-lg sm:text-xl'} tracking-[0.08em] uppercase text-white break-words`}
            style={{ fontFamily: headingFont }}
          >
            {displayBride} <span className="italic lowercase text-stone-300">&amp;</span> {displayGroom}
          </h1>
          <p className={`${isHero ? 'text-xs mt-1.5' : 'text-[7.5px] mt-1'} tracking-[0.2em] uppercase text-white/70 tabular-nums`}>
            {dateLabel}
          </p>
        </div>
      </div>
    </DesignerPlateShell>
  );
}
