import { TemplateDefinition } from '../../types/wedding';
import { CornerFiligree, OrnamentHeader } from './Ornaments';
import { ChungDoiArtwork } from './ChungDoiArtwork';
import { resolveDecorativePack } from './TemplateOrnamentLayer';

interface Props {
  template: TemplateDefinition;
  compact?: boolean;
  tall?: boolean;
  showBadges?: boolean;
}

function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getInitials(bride: string, groom: string): string {
  const b = bride.trim()[0] || 'A';
  const g = groom.trim()[0] || 'B';
  return `${b}·${g}`;
}

/**
 * Renders a faithful architectural miniature of each template's TRUE distinct layout,
 * ornament system, typography, surface texture, and photography framing.
 */
export function TemplateCardPreview({
  template,
  compact = false,
  tall = false,
  showBadges = false,
}: Props) {
  const { design, sampleCouple, texture } = template;
  const brideFirst = sampleCouple.brideName.split(' ')[0];
  const groomFirst = sampleCouple.groomName.split(' ')[0];
  const dateLabel = formatShortDate(sampleCouple.weddingDate);
  const initials = getInitials(brideFirst, groomFirst);
  const textureClass = texture !== 'none' ? texture : '';
  const aspectClass = tall ? 'aspect-[9/15]' : compact ? 'aspect-[3/4]' : 'aspect-[4/5]';

  const baseStyle = {
    backgroundColor: design.backgroundColor,
    color: design.textColor,
    fontFamily: design.bodyFont,
  };

  const renderBadges = () => {
    if (!showBadges || !template.badges?.length) return null;
    return (
      <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5 pointer-events-none">
        {template.badges.map((badge) => (
          <span
            key={badge}
            className={`px-2 py-0.5 text-[10px] font-semibold tracking-wide rounded-full shadow-sm backdrop-blur-md ${
              badge === 'New'
                ? 'bg-[#FF1F71]/92 text-white'
                : 'bg-[#8B46F7]/92 text-white'
            }`}
          >
            {badge}
          </span>
        ))}
      </div>
    );
  };

  const renderThemedArtworkBackdrop = () => {
    const pack = resolveDecorativePack({
      templateId: template.id,
      category: template.category,
      sceneVariant: template.sceneVariant,
      ornamentStyle: design.ornamentStyle,
      darkSurface: template.isDark,
    });

    const opacityStyle = Math.min(0.68, pack.opacity * 0.65);

    return (
      <>
        {/* Asymmetric top-left & bottom-right empty corner placement */}
        <img
          src={pack.src}
          alt=""
          aria-hidden="true"
          className="absolute -left-1 top-1 h-[54%] w-[26%] object-contain object-left-top pointer-events-none select-none"
          style={{ opacity: opacityStyle, filter: pack.filter }}
        />
        <img
          src={pack.src}
          alt=""
          aria-hidden="true"
          className="absolute -right-1 bottom-1 h-[54%] w-[26%] object-contain object-left-bottom -scale-x-100 pointer-events-none select-none"
          style={{ opacity: opacityStyle, filter: pack.filter }}
        />
      </>
    );
  };

  // 0. BESPOKE CHUNGDOI ILLUSTRATED SCENES
  if (template.sceneVariant) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden select-none`}>
        {renderBadges()}
        <ChungDoiArtwork
          variant={template.sceneVariant}
          brideFirst={brideFirst}
          groomFirst={groomFirst}
          dateLabel={dateLabel}
          venueName={sampleCouple.venueName}
          couplePhoto={sampleCouple.couplePhoto}
          headingFont={design.headingFont}
          bodyFont={design.bodyFont}
          accentColor={design.accentColor}
          textColor={design.textColor}
          backgroundColor={design.backgroundColor}
          greeting={template.culturalGreeting}
          mode="card"
          tall={tall}
        />
      </div>
    );
  }

  // 1. FULL-BLEED CINEMATIC
  if (design.layoutVariant === 'full-bleed-cinematic') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden select-none`}
        style={baseStyle}
      >
        {renderBadges()}
        <img
          src={sampleCouple.couplePhoto}
          alt={template.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/25" />
        <div className="relative h-full flex flex-col justify-between p-5 text-center text-white">
          <div className="pt-2">
            <OrnamentHeader style={design.ornamentStyle} color="#F5E6C8" size="sm" initials={initials} />
            <p className="text-[10px] tracking-[0.2em] uppercase text-white/80 mt-2 truncate">
              {template.culturalGreeting.split('·')[0]}
            </p>
          </div>
          <div className="pb-2">
            <h4
              className="text-2xl leading-tight tracking-tight"
              style={{ fontFamily: design.headingFont }}
            >
              {brideFirst} &amp; {groomFirst}
            </h4>
            <p className="text-[11px] tracking-widest text-white/85 mt-1.5 tabular-nums">{dateLabel}</p>
            <p className="text-[10px] text-white/70 mt-1 truncate">{sampleCouple.venueName}</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. ARCH ROYAL & ISLAMIC MIHRAB
  if (design.layoutVariant === 'arch-royal' || design.layoutVariant === 'islamic-mihrab') {
    const isMihrab = design.layoutVariant === 'islamic-mihrab';
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col items-center justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        {renderThemedArtworkBackdrop()}
        {renderBadges()}
        <CornerFiligree style={design.ornamentStyle} color={design.accentColor} />
        <div className="pt-1 relative z-10 w-full">
          <OrnamentHeader style={design.ornamentStyle} color={design.accentColor} size="sm" initials={initials} />
        </div>

        {/* Carved Arch / Mihrab Portrait Frame */}
        <div
          className="relative z-10 w-[68%] aspect-[3/4] overflow-hidden border p-1.5"
          style={{
            borderColor: design.accentColor,
            borderTopLeftRadius: isMihrab ? '55% 42%' : '999px',
            borderTopRightRadius: isMihrab ? '55% 42%' : '999px',
          }}
        >
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            style={{
              borderTopLeftRadius: isMihrab ? '52% 40%' : '999px',
              borderTopRightRadius: isMihrab ? '52% 40%' : '999px',
            }}
          />
        </div>

        <div className="relative z-10 pb-1 w-full">
          <h4
            className="text-xl leading-tight truncate"
            style={{ fontFamily: design.headingFont, color: design.textColor }}
          >
            {brideFirst} <span style={{ color: design.accentColor }}>&amp;</span> {groomFirst}
          </h4>
          <p className="text-[10px] tracking-[0.16em] uppercase mt-1 opacity-75 tabular-nums">
            {dateLabel}
          </p>
        </div>
      </div>
    );
  }

  // 3. EDITORIAL SPLIT
  if (design.layoutVariant === 'editorial-split') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden grid grid-cols-12 select-none ${textureClass}`}
        style={baseStyle}
      >
        <div className="col-span-6 p-4 flex flex-col justify-between text-left border-r" style={{ borderColor: `${design.accentColor}30` }}>
          <div>
            <p className="text-[9px] tracking-[0.18em] uppercase opacity-65 tabular-nums">{dateLabel}</p>
            <div className="h-px w-8 my-2" style={{ backgroundColor: design.accentColor }} />
          </div>
          <div>
            <p className="text-[10px] opacity-65 mb-1">The Wedding of</p>
            <h4 className="text-2xl leading-[1.05]" style={{ fontFamily: design.headingFont }}>
              {brideFirst}
              <span className="block text-base italic my-0.5" style={{ color: design.accentColor }}>
                and
              </span>
              {groomFirst}
            </h4>
          </div>
          <p className="text-[9px] opacity-70 truncate">{sampleCouple.venueName}</p>
        </div>
        <div className="col-span-6 relative">
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  // 4. ART DECO GATSBY
  if (design.layoutVariant === 'art-deco-gatsby') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col justify-between items-center text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        {renderThemedArtworkBackdrop()}
        {renderBadges()}
        <div
          className="absolute inset-3 border pointer-events-none"
          style={{ borderColor: `${design.accentColor}75` }}
        />
        <div
          className="absolute inset-4 border pointer-events-none"
          style={{ borderColor: `${design.accentColor}35` }}
        />
        <CornerFiligree style="art-deco-fan" color={design.accentColor} />

        <div className="relative z-10 pt-3 w-full">
          <OrnamentHeader style="art-deco-fan" color={design.accentColor} size="sm" initials={initials} />
        </div>

        <div className="relative z-10 px-4">
          <p className="text-[9px] tracking-[0.22em] uppercase opacity-75 mb-2">Together Forever</p>
          <h4
            className="text-2xl tracking-[0.06em] uppercase leading-tight"
            style={{ fontFamily: design.headingFont, color: design.accentColor }}
          >
            {brideFirst}
            <span className="block text-xs my-1 tracking-[0.3em]" style={{ color: design.textColor }}>
              &amp;
            </span>
            {groomFirst}
          </h4>
          <div className="w-16 h-16 mx-auto mt-3 rotate-45 overflow-hidden border" style={{ borderColor: design.accentColor }}>
            <img
              src={sampleCouple.couplePhoto}
              alt={template.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover -rotate-45 scale-150"
            />
          </div>
        </div>

        <div className="relative z-10 pb-3">
          <p className="text-[10px] tracking-[0.2em] uppercase opacity-80 tabular-nums">{dateLabel}</p>
        </div>
      </div>
    );
  }

  // 5. OVAL CAMEO
  if (design.layoutVariant === 'oval-cameo') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-5 flex flex-col items-center justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        <div
          className="absolute inset-3 border pointer-events-none"
          style={{ borderColor: `${design.accentColor}40` }}
        />
        <div className="relative z-10 pt-1">
          <p className="text-[9px] tracking-[0.18em] uppercase opacity-65">Wedding Invitation</p>
        </div>
        <div
          className="relative z-10 w-[58%] aspect-[3/4] rounded-full overflow-hidden border-2 p-1"
          style={{ borderColor: design.accentColor }}
        >
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
        <div className="relative z-10 pb-1">
          <h4 className="text-xl leading-tight" style={{ fontFamily: design.headingFont }}>
            {brideFirst} &amp; {groomFirst}
          </h4>
          <p className="text-[10px] mt-1 opacity-70 tabular-nums">{dateLabel}</p>
        </div>
      </div>
    );
  }

  // 6. SAVE THE DATE CALENDAR
  if (design.layoutVariant === 'save-the-date-calendar') {
    const d = new Date(`${sampleCouple.weddingDate}T12:00:00`);
    const dayNum = Number.isNaN(d.getTime()) ? 14 : d.getDate();
    const monthName = Number.isNaN(d.getTime())
      ? 'November'
      : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const days = Array.from({ length: 28 }, (_, i) => i + 1);

    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        <div className="w-full h-[38%] overflow-hidden">
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="pt-2">
          <p className="text-[9px] tracking-[0.2em] uppercase opacity-70">Save the Date</p>
          <h4 className="text-xl leading-tight mt-0.5" style={{ fontFamily: design.headingFont }}>
            {brideFirst} &amp; {groomFirst}
          </h4>
        </div>
        <div className="px-2 pb-1">
          <p className="text-[9px] font-medium mb-1.5" style={{ color: design.accentColor }}>
            {monthName}
          </p>
          <div className="grid grid-cols-7 gap-y-0.5 text-[8px] tabular-nums opacity-80">
            {days.map((num) => (
              <span
                key={num}
                className="w-4 h-4 mx-auto flex items-center justify-center rounded-full"
                style={
                  num === dayNum
                    ? { backgroundColor: design.accentColor, color: '#FFFFFF', fontWeight: 700 }
                    : undefined
                }
              >
                {num}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 7. POSTCARD STAMP (DESTINATION)
  if (design.layoutVariant === 'postcard-stamp') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col justify-between select-none ${textureClass}`}
        style={baseStyle}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[9px] tracking-[0.18em] uppercase opacity-65">Airmail · Invitation</p>
            <p className="text-[10px] font-medium mt-0.5 truncate max-w-[120px]">{sampleCouple.venueAddress.split(',')[0]}</p>
          </div>
          <div
            className="w-10 h-12 border border-dashed flex flex-col items-center justify-center text-[9px] font-medium"
            style={{ borderColor: design.accentColor, color: design.accentColor }}
          >
            <span>{initials}</span>
            <span className="text-[7px] opacity-70">2027</span>
          </div>
        </div>

        <div className="w-full aspect-[4/3] p-1.5 bg-white shadow-xs">
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="text-center">
          <h4 className="text-xl leading-tight" style={{ fontFamily: design.headingFont }}>
            {brideFirst} &amp; {groomFirst}
          </h4>
          <p className="text-[10px] mt-1 opacity-75 tabular-nums">{dateLabel}</p>
        </div>
      </div>
    );
  }

  // 8. ASIAN SCROLL
  if (design.layoutVariant === 'asian-scroll') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col items-center justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        <div
          className="absolute inset-3 border-2 pointer-events-none"
          style={{ borderColor: `${design.accentColor}65` }}
        />
        <div className="relative z-10 pt-2">
          <OrnamentHeader style="asian-clouds" color={design.accentColor} size="sm" initials={initials} />
        </div>
        <div className="relative z-10 w-[72%] aspect-[4/3] overflow-hidden border" style={{ borderColor: design.accentColor }}>
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="relative z-10 pb-2">
          <h4 className="text-xl leading-tight" style={{ fontFamily: design.headingFont }}>
            {brideFirst} &amp; {groomFirst}
          </h4>
          <p className="text-[10px] tracking-[0.16em] mt-1 opacity-80 tabular-nums">{dateLabel}</p>
        </div>
      </div>
    );
  }

  // 9. POLAROID JOURNAL
  if (design.layoutVariant === 'polaroid-journal') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-5 flex flex-col items-center justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        <p className="text-[9px] tracking-[0.2em] uppercase opacity-65">Our Story · {dateLabel}</p>
        <div className="w-[82%] bg-white p-2 pb-5 shadow-md -rotate-2 transition-transform duration-300 group-hover:rotate-0">
          <div className="aspect-[4/3] overflow-hidden">
            <img
              src={sampleCouple.couplePhoto}
              alt={template.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <p
            className="text-sm mt-2 text-stone-800 truncate"
            style={{ fontFamily: design.headingFont }}
          >
            {brideFirst} &amp; {groomFirst}
          </p>
        </div>
        <p className="text-[10px] opacity-70 truncate max-w-full">{sampleCouple.venueName}</p>
      </div>
    );
  }

  // 10. MINIMAL TYPOGRAPHIC
  if (design.layoutVariant === 'minimal-typographic') {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden p-5 flex flex-col justify-between text-center select-none ${textureClass}`}
        style={baseStyle}
      >
        <CornerFiligree style="minimal-hairline" color={design.accentColor} />
        <div className="pt-2">
          <p className="text-[9px] tracking-[0.22em] uppercase opacity-60">Wedding Invitation</p>
        </div>
        <div className="my-auto py-2">
          <h4 className="text-3xl leading-[1.05]" style={{ fontFamily: design.headingFont }}>
            {brideFirst}
            <span className="block text-sm font-normal my-1 opacity-60">&amp;</span>
            {groomFirst}
          </h4>
          <div className="w-10 h-px mx-auto my-3 opacity-40" style={{ backgroundColor: design.accentColor }} />
          <p className="text-[10px] tracking-[0.18em] uppercase opacity-75 tabular-nums">{dateLabel}</p>
        </div>
        <div className="w-full h-16 overflow-hidden">
          <img
            src={sampleCouple.couplePhoto}
            alt={template.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    );
  }

  // 11. BOTANICAL FRAME (Default)
  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden p-4 flex flex-col items-center justify-between text-center select-none ${textureClass}`}
      style={baseStyle}
    >
      {renderThemedArtworkBackdrop()}
      {renderBadges()}
      <CornerFiligree style={design.ornamentStyle} color={design.accentColor} />
      <div className="relative z-10 pt-1">
        <OrnamentHeader style={design.ornamentStyle} color={design.accentColor} size="sm" initials={initials} />
      </div>
      <div className="relative z-10 w-[76%] aspect-[4/3] overflow-hidden border p-1" style={{ borderColor: `${design.accentColor}50` }}>
        <img
          src={sampleCouple.couplePhoto}
          alt={template.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative z-10 pb-1">
        <h4 className="text-xl leading-tight" style={{ fontFamily: design.headingFont }}>
          {brideFirst} &amp; {groomFirst}
        </h4>
        <p className="text-[10px] mt-1 opacity-75 tabular-nums">{dateLabel}</p>
      </div>
    </div>
  );
}
