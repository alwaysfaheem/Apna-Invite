import React, { useMemo } from 'react';
import { Check, Copy, Heart, Instagram, Share2, Wand2 } from 'lucide-react';
import { motion } from 'motion/react';
import { GalleryLayout, GalleryPhoto, GuestWish, Invitation, WeddingEvent } from '../../types/wedding';
import { MAHAL_PINK_ASSETS } from '../../data/assets';
import {
  formatTimeDisplay,
  InvitationEditorConfig,
} from '../../utils/editorConfigStore';
import { PhotoGallerySection } from './PhotoGallerySection';
import { InteractiveGiftBox } from './InteractiveGiftBox';
import { DecorMotionState } from './TemplateOrnamentLayer';

interface FamilyDisplay {
  lines: string[];
  address: string;
}

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  past?: boolean;
}

interface DateParts {
  dateObj: Date;
  dayNum: number;
  dayPadded: string;
  weekday: string;
  monthUpper: string;
  monthLong: string;
  year: number;
  monthIndex: number;
}

export interface MahalPinkTemplateViewProps {
  invitation: Invitation;
  resolvedConfig: InvitationEditorConfig;
  heroOpeningWords: string;
  guestNameGreeting?: string | null;
  guestPersonalGreeting?: string | null;
  isPreviewMode?: boolean;
  reducedMotion?: boolean;
  decorMotion: DecorMotionState;
  // Names & families
  groomFirst: string;
  brideFirst: string;
  groomFull: string;
  brideFull: string;
  primaryBirthOrder?: string;
  secondaryBirthOrder?: string;
  showBirthOrderBadges?: boolean;
  groomFamilyDisplay: FamilyDisplay;
  brideFamilyDisplay: FamilyDisplay;
  // Dates & times
  weddingDateParts: DateParts;
  ceremonyDateParts: DateParts;
  receptionDateParts: DateParts;
  daysInWeddingMonth: number;
  firstWeekdayMonStart: number;
  ceremonyEvent?: WeddingEvent;
  receptionEvent?: WeddingEvent;
  timelineItems: WeddingEvent[];
  weddingCountdown: CountdownState;
  countdown: CountdownState;
  googleCalendarUrl: string;
  mapsEmbedUrl: string;
  mapsSearchUrl: string;
  // Gallery
  galleryPhotos: GalleryPhoto[];
  galleryLayout: GalleryLayout;
  // Dress code
  dressCodeLabel: string;
  dressSwatches: { color: string; label: string }[];
  // Guestbook
  wishName: string;
  setWishName: (v: string) => void;
  wishMessage: string;
  setWishMessage: (v: string) => void;
  wishSubmitting: boolean;
  wishError: string;
  wishSuccess: boolean;
  onWishSubmit: (e: React.FormEvent) => void;
  onSuggestWish: () => void;
  combinedWishes: GuestWish[];
  formatWishDate: (createdAt: unknown) => string;
  // RSVP inline & modal
  rsvpSubmitted: boolean;
  rsvpName: string;
  setRsvpName: (v: string) => void;
  rsvpAttendance: 'accepted' | 'declined';
  setRsvpAttendance: (v: 'accepted' | 'declined') => void;
  rsvpCount: number;
  setRsvpCount: (v: number) => void;
  effectiveMaxGuests: number;
  rsvpError: string;
  rsvpSubmitting: boolean;
  onRsvpSubmit: (e: React.FormEvent) => void;
  // Actions
  onOpenRsvp: () => void;
  copiedLink: boolean;
  onCopyLink: () => void;
  whatsappShareHref: string;
  onOpenInstaStory: () => void;
}

const MAHAL_SAMPLE_WISHES: Array<{
  id: string;
  authorName: string;
  dateLabel: string;
  message: string;
}> = [
  {
    id: 'mahal-w-1',
    authorName: 'The Petersens',
    dateLabel: '1/28/2027, 2:30:00 PM',
    message:
      "Can't believe we used to fight over the remote and now you're getting married. Love you both, have the best day 🥺",
  },
  {
    id: 'mahal-w-2',
    authorName: 'The Okonkwo Cousins',
    dateLabel: '1/27/2027, 3:30:00 PM',
    message:
      "From all of us at home: we love you, we're proud of you and we can't wait to celebrate. Have the most beautiful day.",
  },
  {
    id: 'mahal-w-3',
    authorName: 'Nana Efua',
    dateLabel: '1/26/2027, 4:30:00 PM',
    message:
      'Our prayer for you is simple: that God keeps you healthy, keeps you patient and keeps you laughing together for many, many years. Congratulations, my dears.',
  },
  {
    id: 'mahal-w-4',
    authorName: 'Tía Carmen',
    dateLabel: '1/25/2027, 5:30:00 PM',
    message:
      'Marriage is not always easy, but with love, respect and a sense of humour it is the greatest blessing. We are so happy for you both.',
  },
  {
    id: 'mahal-w-5',
    authorName: 'Tío Ramón',
    dateLabel: '1/24/2027, 6:30:00 PM',
    message:
      'Congratulations! Wishing you a home that is warm, a table that is full and hearts that are always at peace 🏡',
  },
  {
    id: 'mahal-w-6',
    authorName: 'Claire Fontaine',
    dateLabel: '1/23/2027, 7:30:00 PM',
    message:
      'On behalf of the whole team, congratulations! Wishing you a beautiful celebration and a wonderful life together.',
  },
  {
    id: 'mahal-w-7',
    authorName: 'Diego Morales',
    dateLabel: '3/8/2027, 8:30:00 PM',
    message:
      "It has been a pleasure working with you, and it's an even bigger pleasure to see you this happy. Congratulations to you both 🎉",
  },
  {
    id: 'mahal-w-8',
    authorName: 'Auntie Salma',
    dateLabel: '3/7/2027, 9:30:00 PM',
    message:
      'May Allah bless your union with Barakah, endless joy, and a lifetime of mercy and tenderness between your hearts.',
  },
  {
    id: 'mahal-w-9',
    authorName: 'Uncle Hassan',
    dateLabel: '3/6/2027, 10:15:00 PM',
    message:
      'Mabrook to our beloved Abdullah and Reem! May your wedding night be unforgettable and your future bright together.',
  },
];

/** Golden baroque Mughal arch crown above CEREMONY INFO */
function GoldArchCrownSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="mahalGoldCrown" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B88E44" />
          <stop offset="50%" stopColor="#DFB96E" />
          <stop offset="100%" stopColor="#B88E44" />
        </linearGradient>
      </defs>
      <path
        d="M14 48 C48 48 64 26 92 22 C102 20 108 12 110 5 C112 12 118 20 128 22 C156 26 172 48 206 48"
        stroke="url(#mahalGoldCrown)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M34 48 C62 44 76 32 98 28 C105 26 108 21 110 15 C112 21 115 26 122 28 C144 32 158 44 186 48"
        stroke="url(#mahalGoldCrown)"
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      {/* Central Mughal lotus finial */}
      <path
        d="M110 6 C113 13 115 17 110 23 C105 17 107 13 110 6 Z"
        fill="url(#mahalGoldCrown)"
        fillOpacity="0.45"
        stroke="url(#mahalGoldCrown)"
        strokeWidth="1.1"
      />
      {/* Scrollwork curls */}
      <path
        d="M78 36 C70 30 62 32 61 38 C60 43 66 46 72 43 M142 36 C150 30 158 32 159 38 C160 43 154 46 148 43"
        stroke="url(#mahalGoldCrown)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M95 34 C91 29 85 31 85 36 M125 34 C129 29 135 31 135 36"
        stroke="url(#mahalGoldCrown)"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      <circle cx="110" cy="31" r="2.2" fill="#C9A255" />
      <circle cx="48" cy="45" r="1.6" fill="#C9A255" />
      <circle cx="172" cy="45" r="1.6" fill="#C9A255" />
      <line x1="22" y1="51" x2="198" y2="51" stroke="url(#mahalGoldCrown)" strokeWidth="0.8" strokeOpacity="0.65" />
    </svg>
  );
}

/** Vertical golden ornamental divider between Groom's Family and Bride's Family */
function GoldFamilyDividerSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 150"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="mahalGoldVert" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#C9A255" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#B88E44" />
          <stop offset="100%" stopColor="#C9A255" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <line x1="28" y1="8" x2="28" y2="142" stroke="url(#mahalGoldVert)" strokeWidth="1.2" />
      {/* Top & bottom diamonds */}
      <path d="M28 8 L32 14 L28 20 L24 14 Z" fill="#C9A255" fillOpacity="0.7" />
      <path d="M28 130 L32 136 L28 142 L24 136 Z" fill="#C9A255" fillOpacity="0.7" />
      {/* Central filigree quatrefoil & leaves */}
      <path
        d="M28 52 C36 60 36 68 28 75 C20 68 20 60 28 52 Z"
        stroke="#B88E44"
        strokeWidth="1.2"
        fill="#DFB96E"
        fillOpacity="0.22"
      />
      <path
        d="M28 75 C36 82 36 90 28 98 C20 90 20 82 28 75 Z"
        stroke="#B88E44"
        strokeWidth="1.2"
        fill="#DFB96E"
        fillOpacity="0.22"
      />
      <path
        d="M28 75 C19 71 11 71 8 75 C11 79 19 79 28 75 Z M28 75 C37 71 45 71 48 75 C45 79 37 79 28 75 Z"
        stroke="#B88E44"
        strokeWidth="1.1"
        fill="#DFB96E"
        fillOpacity="0.28"
      />
      <circle cx="28" cy="75" r="2.8" fill="#B88E44" />
      <path
        d="M28 35 C20 35 16 40 18 46 M28 35 C36 35 40 40 38 46 M28 115 C20 115 16 110 18 104 M28 115 C36 115 40 110 38 104"
        stroke="#B88E44"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Horizontal golden baroque scroll flourish divider */
function GoldFlourishLineSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="mahalGoldLine" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#C9A255" stopOpacity="0.15" />
          <stop offset="25%" stopColor="#B88E44" />
          <stop offset="50%" stopColor="#DFB96E" />
          <stop offset="75%" stopColor="#B88E44" />
          <stop offset="100%" stopColor="#C9A255" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <path
        d="M12 16 C38 16 52 16 74 16 C88 16 96 9 107 9 C116 9 122 14 130 6 C138 14 144 9 153 9 C164 9 172 16 186 16 C208 16 222 16 248 16"
        stroke="url(#mahalGoldLine)"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M52 16 C64 23 76 23 86 16 C96 22 114 23 130 16 C146 23 164 22 174 16 C184 23 196 23 208 16"
        stroke="url(#mahalGoldLine)"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M130 5 L134 12 L130 19 L126 12 Z"
        fill="#DFB96E"
        fillOpacity="0.65"
        stroke="#B88E44"
        strokeWidth="0.9"
      />
      <circle cx="98" cy="14" r="1.5" fill="#B88E44" />
      <circle cx="162" cy="14" r="1.5" fill="#B88E44" />
      <circle cx="28" cy="16" r="1.4" fill="#C9A255" />
      <circle cx="232" cy="16" r="1.4" fill="#C9A255" />
    </svg>
  );
}

/** Ornate golden double-hairline rectangular frame with Mughal filigree corners for the Calendar */
function GoldCalendarFrameSvg() {
  return (
    <svg
      viewBox="0 0 360 300"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    >
      <rect
        x="6"
        y="6"
        width="348"
        height="288"
        rx="10"
        stroke="#C59C50"
        strokeWidth="1.25"
        strokeOpacity="0.72"
      />
      <rect
        x="12"
        y="12"
        width="336"
        height="276"
        rx="7"
        stroke="#C59C50"
        strokeWidth="0.75"
        strokeOpacity="0.52"
      />
      {/* Corner filigree accents */}
      <path d="M12 34 C12 20 20 12 34 12" stroke="#B68B3F" strokeWidth="2" />
      <path d="M326 12 C340 12 348 20 348 34" stroke="#B68B3F" strokeWidth="2" />
      <path d="M12 266 C12 280 20 288 34 288" stroke="#B68B3F" strokeWidth="2" />
      <path d="M326 288 C340 288 348 280 348 266" stroke="#B68B3F" strokeWidth="2" />
      {/* Top & bottom center crown diamonds */}
      <path d="M180 2 L186 7 L180 12 L174 7 Z" fill="#C59C50" />
      <path d="M180 288 L186 293 L180 298 L174 293 Z" fill="#C59C50" />
    </svg>
  );
}

/** Three hand-painted watercolor-style schedule medallions beside 19:30, 20:00, and 21:00 */
function ScheduleWatercolorMedallion({ variant }: { variant: 0 | 1 | 2 }) {
  if (variant === 0) {
    // 19:30 — Golden candelabra with ivory candles, blush pink roses & olive leaves
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-11 h-11 @2xl:w-13 @2xl:h-13 shrink-0">
        {/* Candle flames */}
        <path d="M32 7 C33.8 10 33.8 12.5 32 14 C30.2 12.5 30.2 10 32 7 Z" fill="#E6AE4B" />
        <path d="M21 14 C22.5 16.5 22.5 18.5 21 19.5 C19.5 18.5 19.5 16.5 21 14 Z" fill="#E6AE4B" />
        <path d="M43 14 C44.5 16.5 44.5 18.5 43 19.5 C41.5 18.5 41.5 16.5 43 14 Z" fill="#E6AE4B" />
        {/* Ivory tapers */}
        <rect x="30" y="14.5" width="4" height="17" rx="1" fill="#FFF8EB" stroke="#D2B582" strokeWidth="0.8" />
        <rect x="19.3" y="20" width="3.4" height="13" rx="1" fill="#FFF8EB" stroke="#D2B582" strokeWidth="0.8" />
        <rect x="41.3" y="20" width="3.4" height="13" rx="1" fill="#FFF8EB" stroke="#D2B582" strokeWidth="0.8" />
        {/* Brass arms & stem */}
        <path
          d="M21 33 C21 41 27 42 32 42 C37 42 43 41 43 33 M32 32 L32 54 M24 55 L40 55"
          stroke="#B99044"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Olive foliage & blush roses at base */}
        <ellipse cx="18" cy="44" rx="6" ry="2.6" transform="rotate(-24 18 44)" fill="#859369" fillOpacity="0.72" />
        <ellipse cx="46" cy="44" rx="6" ry="2.6" transform="rotate(24 46 44)" fill="#859369" fillOpacity="0.72" />
        <ellipse cx="22" cy="50" rx="5.5" ry="2.2" transform="rotate(14 22 50)" fill="#6E7C52" fillOpacity="0.65" />
        <ellipse cx="42" cy="50" rx="5.5" ry="2.2" transform="rotate(-14 42 50)" fill="#6E7C52" fillOpacity="0.65" />
        <circle cx="32" cy="43" r="6" fill="#F0B5BC" stroke="#D68B96" strokeWidth="0.8" />
        <circle cx="32" cy="43" r="3.1" fill="#E496A1" />
        <circle cx="24" cy="46" r="4.3" fill="#F7CBD0" stroke="#D68B96" strokeWidth="0.7" />
        <circle cx="40" cy="46" r="4.3" fill="#F7CBD0" stroke="#D68B96" strokeWidth="0.7" />
      </svg>
    );
  }
  if (variant === 1) {
    // 20:00 — Gold calligraphy fountain pen tied with blush pink satin ribbon & tiny flowers
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-11 h-11 @2xl:w-13 @2xl:h-13 shrink-0">
        {/* Soft olive leaves */}
        <ellipse cx="25" cy="28" rx="6.5" ry="2.5" transform="rotate(-55 25 28)" fill="#869469" fillOpacity="0.7" />
        <ellipse cx="38" cy="37" rx="6.5" ry="2.5" transform="rotate(28 38 37)" fill="#869469" fillOpacity="0.7" />
        {/* Blush satin ribbon tails */}
        <path
          d="M28 36 C36 39 46 46 53 54 M26 39 C31 44 38 51 46 56"
          stroke="#EBAFB8"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M28 36 C36 39 46 46 53 54"
          stroke="#D48894"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
        {/* Diagonal golden fountain pen */}
        <g transform="rotate(-42 32 32)">
          <rect x="11" y="29" width="32" height="6" rx="3" fill="#C9A255" stroke="#9D7630" strokeWidth="0.9" />
          <path d="M43 29.5 L53 32 L43 34.5 Z" fill="#E3C17B" stroke="#9D7630" strokeWidth="0.8" />
          <line x1="28" y1="29" x2="28" y2="35" stroke="#FFF4D8" strokeWidth="1.2" />
        </g>
        {/* Tiny blush roses at ribbon knot */}
        <circle cx="29" cy="34" r="4.8" fill="#F2B8C0" stroke="#D48894" strokeWidth="0.7" />
        <circle cx="29" cy="34" r="2.3" fill="#E2919C" />
        <circle cx="22" cy="38" r="3.4" fill="#F8D2D7" stroke="#D48894" strokeWidth="0.6" />
        <circle cx="35" cy="39" r="3.2" fill="#FFF3E4" stroke="#D8B68A" strokeWidth="0.6" />
      </svg>
    );
  }
  // 21:00 — Floral wedding arch with pink drapery & English roses
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-11 h-11 @2xl:w-13 @2xl:h-13 shrink-0">
      {/* Golden arch pillars */}
      <path
        d="M17 54 L17 28 C17 17 23 11 32 11 C41 11 47 17 47 28 L47 54"
        stroke="#C49B4E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Blush tulle curtains draped inside */}
      <path
        d="M18 22 C23 26 24 38 18 53 M46 22 C41 26 40 38 46 53"
        stroke="#F1B9C1"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <path
        d="M18 22 C23 26 24 38 18 53 M46 22 C41 26 40 38 46 53"
        stroke="#D88E99"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      {/* Sage leaves around arch crown */}
      <ellipse cx="21" cy="17" rx="5" ry="2.2" transform="rotate(-35 21 17)" fill="#859368" fillOpacity="0.75" />
      <ellipse cx="43" cy="17" rx="5" ry="2.2" transform="rotate(35 43 17)" fill="#859368" fillOpacity="0.75" />
      <ellipse cx="32" cy="10" rx="5.5" ry="2.2" fill="#7C8A5E" fillOpacity="0.75" />
      {/* Crown blush roses */}
      <circle cx="24" cy="15" r="4.2" fill="#F3BAC2" stroke="#D48894" strokeWidth="0.7" />
      <circle cx="32" cy="12" r="4.8" fill="#F7CDD3" stroke="#D48894" strokeWidth="0.7" />
      <circle cx="32" cy="12" r="2.2" fill="#E3939E" />
      <circle cx="40" cy="15" r="4.2" fill="#F3BAC2" stroke="#D48894" strokeWidth="0.7" />
      {/* Base clusters */}
      <circle cx="17" cy="51" r="3.4" fill="#F3BAC2" stroke="#D48894" strokeWidth="0.6" />
      <circle cx="47" cy="51" r="3.4" fill="#F3BAC2" stroke="#D48894" strokeWidth="0.6" />
    </svg>
  );
}

export function MahalPinkTemplateView({
  invitation,
  resolvedConfig,
  heroOpeningWords,
  guestNameGreeting,
  guestPersonalGreeting,
  isPreviewMode = false,
  reducedMotion = false,
  decorMotion,
  groomFirst,
  brideFirst,
  groomFull,
  brideFull,
  primaryBirthOrder,
  secondaryBirthOrder,
  showBirthOrderBadges = false,
  groomFamilyDisplay,
  brideFamilyDisplay,
  weddingDateParts,
  ceremonyDateParts,
  receptionDateParts,
  daysInWeddingMonth,
  firstWeekdayMonStart,
  ceremonyEvent,
  receptionEvent,
  timelineItems,
  weddingCountdown,
  countdown,
  googleCalendarUrl,
  mapsEmbedUrl,
  mapsSearchUrl,
  galleryPhotos,
  galleryLayout,
  dressCodeLabel,
  dressSwatches,
  wishName,
  setWishName,
  wishMessage,
  setWishMessage,
  wishSubmitting,
  wishError,
  wishSuccess,
  onWishSubmit,
  onSuggestWish,
  combinedWishes,
  formatWishDate,
  rsvpSubmitted,
  rsvpName,
  setRsvpName,
  rsvpAttendance,
  setRsvpAttendance,
  rsvpCount,
  setRsvpCount,
  effectiveMaxGuests,
  rsvpError,
  rsvpSubmitting,
  onRsvpSubmit,
  onOpenRsvp,
  copiedLink,
  onCopyLink,
  whatsappShareHref,
  onOpenInstaStory,
}: MahalPinkTemplateViewProps) {
  const showBrideFirst = resolvedConfig.displayOrder === 'bride-first';
  const topShortName = showBrideFirst ? brideFirst : groomFirst;
  const bottomShortName = showBrideFirst ? groomFirst : brideFirst;
  const topFullName = showBrideFirst ? brideFull : groomFull;
  const bottomFullName = showBrideFirst ? groomFull : brideFull;

  const ceremonyTitle =
    ceremonyEvent?.title?.trim() || 'KATB AL-KITAB';
  const ceremonyHall =
    ceremonyEvent?.venueName?.trim() || invitation.venueName || 'Al Faisaliah Ballroom';
  const ceremonyTimeRaw = ceremonyEvent?.time?.trim() || '18:30';
  const ceremonyTimeDisplay = formatTimeDisplay(
    ceremonyTimeRaw,
    resolvedConfig.timeFormat || '24h'
  );
  const receptionHeaderTimeRaw =
    resolvedConfig.receptionTime?.trim() || receptionEvent?.time?.trim() || ceremonyTimeRaw;
  const receptionHeaderTimeDisplay = formatTimeDisplay(
    receptionHeaderTimeRaw,
    resolvedConfig.timeFormat || '24h'
  );

  const welcomeTimeRaw =
    resolvedConfig.welcomeTime?.trim() || timelineItems[0]?.time?.trim() || '17:30';
  const receptionStartRaw =
    resolvedConfig.receptionStartTime?.trim() ||
    receptionEvent?.time?.trim() ||
    timelineItems[3]?.time?.trim() ||
    '20:00';
  const welcomeTimeDisplay = formatTimeDisplay(
    welcomeTimeRaw,
    resolvedConfig.timeFormat || '24h'
  );
  const receptionStartDisplay = formatTimeDisplay(
    receptionStartRaw,
    resolvedConfig.timeFormat || '24h'
  );

  const familyColumns = showBrideFirst
    ? [
        {
          heading: "Bride's Family",
          parentTitle: resolvedConfig.brideFamilyStructured.parentTitle?.trim() || 'Mr. & Mrs.',
          data: brideFamilyDisplay,
        },
        {
          heading: "Groom's Family",
          parentTitle: resolvedConfig.groomFamilyStructured.parentTitle?.trim() || 'Mr. & Mrs.',
          data: groomFamilyDisplay,
        },
      ]
    : [
        {
          heading: "Groom's Family",
          parentTitle: resolvedConfig.groomFamilyStructured.parentTitle?.trim() || 'Mr. & Mrs.',
          data: groomFamilyDisplay,
        },
        {
          heading: "Bride's Family",
          parentTitle: resolvedConfig.brideFamilyStructured.parentTitle?.trim() || 'Mr. & Mrs.',
          data: brideFamilyDisplay,
        },
      ];

  // Merge user wishes with the 9 authentic Mahal Pink sample wishes in preview/demo mode
  const displayWishes = useMemo(() => {
    const hasRealUserWishes = combinedWishes.some(
      (w) => !w.id.startsWith('sample-w-')
    );
    if (hasRealUserWishes) {
      return combinedWishes.map((w) => ({
        id: w.id,
        authorName: w.authorName,
        dateLabel: formatWishDate(w.createdAt),
        message: w.message,
      }));
    }
    if (isPreviewMode || combinedWishes.length === 0) {
      return MAHAL_SAMPLE_WISHES;
    }
    return combinedWishes.map((w) => ({
      id: w.id,
      authorName: w.authorName,
      dateLabel: formatWishDate(w.createdAt),
      message: w.message,
    }));
  }, [combinedWishes, isPreviewMode, formatWishDate]);

  const effectiveSwatches = useMemo(() => {
    if (
      resolvedConfig.dressCodeColors &&
      resolvedConfig.dressCodeColors.length > 0
    ) {
      return resolvedConfig.dressCodeColors.map((c, idx) => ({
        color: c,
        label: `Attire shade ${idx + 1}`,
      }));
    }
    if (dressSwatches.length > 0) return dressSwatches;
    return [
      { color: '#3A332C', label: 'Rich Umber' },
      { color: '#B9A48A', label: 'Warm Sandstone' },
      { color: '#F6F1E8', label: 'Ivory Cream' },
    ];
  }, [resolvedConfig.dressCodeColors, dressSwatches]);

  const scrollParallax = (factorY: number, factorX = 0) =>
    reducedMotion
      ? undefined
      : {
          transform: `translate3d(${(decorMotion.x * factorX).toFixed(1)}px, ${(
            decorMotion.y * factorY
          ).toFixed(1)}px, 0)`,
          transition: 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
        };

  const revealProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
        transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const },
      };

  const sectionHeadingStyle: React.CSSProperties = {
    fontFamily: "'Times New Roman', 'Libre Baskerville', Georgia, serif",
    color: '#7D2732',
  };

  return (
    <article
      className="relative w-full max-w-[480px] @2xl:max-w-[900px] mx-auto overflow-hidden @2xl:border @2xl:border-[#7d273226] @2xl:shadow-2xl isolate"
      style={{
        backgroundColor: '#FCF1E0',
        color: '#667049',
        fontFamily: "'Libre Baskerville', Georgia, serif",
      }}
    >
      {/* Continuous Repeating Soft Watercolor Paper Wash — Seamless Top-to-Bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 52% 280px at 0% 8%, rgba(232,193,181,0.34), transparent 72%)',
            'radial-gradient(ellipse 52% 280px at 100% 18%, rgba(182,193,154,0.24), transparent 72%)',
            'radial-gradient(ellipse 55% 320px at 0% 34%, rgba(182,193,154,0.22), transparent 72%)',
            'radial-gradient(ellipse 55% 320px at 100% 48%, rgba(232,193,181,0.30), transparent 72%)',
            'radial-gradient(ellipse 55% 340px at 0% 66%, rgba(232,193,181,0.28), transparent 72%)',
            'radial-gradient(ellipse 55% 340px at 100% 80%, rgba(182,193,154,0.25), transparent 72%)',
            'radial-gradient(ellipse 70% 340px at 50% 96%, rgba(232,193,181,0.24), transparent 75%)',
          ].join(', '),
        }}
      />

      {/* ==================== SECTION 1: HERO / SAVE THE DATE ==================== */}
      <section className="relative z-10 w-full">
        <div className="relative max-w-[480px] @2xl:max-w-[680px] mx-auto pt-[11%] @2xl:pt-[9%]">
          {/* Top-Left Cascading Blush Roses PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute left-[-6%] @2xl:left-[-18%] top-0 z-[12] w-[42%] @2xl:w-[40%]"
            style={scrollParallax(0.45, 0.35)}
          >
            <img
              src={MAHAL_PINK_ASSETS.topFloral}
              alt=""
              draggable={false}
              className={`w-full h-auto object-contain ${reducedMotion ? '' : 'animate-decor-breeze-a'}`}
            />
          </div>

          {/* Top-Right Mirrored Cascading Blush Roses PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-[-6%] @2xl:right-[-18%] top-0 z-[12] w-[42%] @2xl:w-[40%]"
            style={scrollParallax(0.45, -0.35)}
          >
            <img
              src={MAHAL_PINK_ASSETS.topFloral}
              alt=""
              draggable={false}
              className={`w-full h-auto object-contain -scale-x-100 ${reducedMotion ? '' : 'animate-decor-breeze-b'}`}
            />
          </div>

          {/* Centered Scalloped Golden Mughal Arch Frame + Hero Typography */}
          <div className="relative mx-auto w-[85.26%] aspect-[376/564] z-[8]">
            <img
              src={MAHAL_PINK_ASSETS.archFrame}
              alt=""
              draggable={false}
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-contain z-[8]"
            />

            {/* Hero Text Centered Safely in the Upper Open Arch Interior (Zero Overlap with Palace Below) */}
            <div className="absolute left-1/2 -translate-x-1/2 top-[21.5%] @2xl:top-[21%] w-[68%] text-center flex flex-col items-center z-[14]">
              <p className="text-[10px] @2xl:text-[13px] tracking-[0.16em] uppercase text-[#667049] font-medium">
                {heroOpeningWords || 'Save the Date'}
              </p>

              {guestNameGreeting && (
                <p className="text-[10px] @2xl:text-[12px] text-[#7D2732] mt-1.5 italic">
                  Warmly welcoming {guestNameGreeting}
                </p>
              )}

              <h1
                className="mt-[10%] @2xl:mt-[11%] flex flex-col items-center uppercase text-[#7D2732] break-words w-full"
                style={{ fontFamily: "'Viaoda Libre', Georgia, serif" }}
              >
                <span className="block text-[30px] @xl:text-[34px] @2xl:text-[46px] leading-[1.06] tracking-[0.04em]">
                  {topShortName}
                </span>
                <span
                  className="block lowercase text-[#667049] text-[34px] @xl:text-[38px] @2xl:text-[50px] leading-[0.82] my-1 @2xl:my-1.5"
                  style={{ fontFamily: "'Alex Brush', cursive" }}
                >
                  &amp;
                </span>
                <span className="block text-[30px] @xl:text-[34px] @2xl:text-[46px] leading-[1.06] tracking-[0.04em]">
                  {bottomShortName}
                </span>
              </h1>
            </div>
          </div>

          {/* Lower Sandstone Mughal Palace, Reflecting Pool, Roses & Peacock PNG */}
          <div
            className="relative z-[10] -mt-[42%] @2xl:-mt-[43%] w-[106%] -ml-[3%] @2xl:w-[116%] @2xl:-ml-[8%] pointer-events-none select-none"
            style={scrollParallax(-0.35, 0.15)}
          >
            <img
              src={MAHAL_PINK_ASSETS.heroPalace}
              alt="Sandstone Mughal palace courtyard with blush roses and turquoise peacock"
              draggable={false}
              className="w-full h-auto object-contain block"
            />
          </div>
        </div>
      </section>

      {/* ==================== SECTION 2: CEREMONY INFO ==================== */}
      <motion.section
        {...revealProps}
        className="relative z-10 px-[7.5%] @2xl:px-[11%] pt-[8%] @2xl:pt-[7%] pb-[5%] text-center"
      >
        {/* Side Watercolor PNG Accent — Right Upper Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-[-11%] @2xl:right-[-6%] top-[4%] w-[32%] @2xl:w-[22%] opacity-85 z-0"
          style={scrollParallax(0.5, -0.25)}
        >
          <img
            src={MAHAL_PINK_ASSETS.topFloral}
            alt=""
            draggable={false}
            className={`w-full h-auto object-contain -scale-x-100 ${reducedMotion ? '' : 'animate-decor-breeze-b'}`}
          />
        </div>

        {/* Side Watercolor PNG Accent — Left Lower Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute left-[-10%] @2xl:left-[-4%] bottom-[4%] w-[30%] @2xl:w-[22%] opacity-80 z-0"
          style={scrollParallax(-0.4, 0.2)}
        >
          <img
            src={MAHAL_PINK_ASSETS.sidePavilion}
            alt=""
            draggable={false}
            className="w-full h-auto object-contain"
          />
        </div>

        <div className="relative z-10">
          {/* Baroque Gold Arch Crown */}
          <GoldArchCrownSvg className="w-[155px] @2xl:w-[205px] mx-auto mb-2" />

          <h2
            className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase mb-7 @2xl:mb-9"
            style={sectionHeadingStyle}
          >
            {resolvedConfig.ceremonyHeading?.trim() || 'CEREMONY INFO'}
          </h2>

          {resolvedConfig.showHeroPhoto !== false &&
            invitation.couplePhoto?.startsWith('data:') && (
              <div className="flex justify-center mb-7 @2xl:mb-9">
                <div
                  className="w-44 @2xl:w-56 aspect-[3/4] overflow-hidden p-1.5 shadow-lg border-2 border-[#C9A255]"
                  style={{
                    backgroundColor: '#FCF1E0',
                    borderTopLeftRadius: '55% 42%',
                    borderTopRightRadius: '55% 42%',
                  }}
                >
                  <img
                    src={invitation.couplePhoto}
                    alt={`${groomFull} and ${brideFull}`}
                    className={`w-full h-full ${
                      resolvedConfig.heroPhotoFit === 'contain'
                        ? 'object-contain bg-[#F6E9D4]'
                        : 'object-cover'
                    }`}
                    style={{
                      borderTopLeftRadius: '52% 40%',
                      borderTopRightRadius: '52% 40%',
                      objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                    }}
                  />
                </div>
              </div>
            )}

          {guestPersonalGreeting && (
            <p className="max-w-md mx-auto mb-6 text-[13px] @2xl:text-[15px] italic text-[#7D2732]/90">
              &ldquo;{guestPersonalGreeting}&rdquo;
            </p>
          )}

          {/* 3-Column Family Block with Central Golden Divider */}
          {resolvedConfig.showFamily && (
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 @2xl:gap-6 max-w-[430px] @2xl:max-w-[660px] mx-auto">
              {familyColumns.map((fam, colIdx) => (
                <React.Fragment key={fam.heading}>
                  {colIdx === 1 && (
                    <div className="flex items-center justify-center">
                      <GoldFamilyDividerSvg className="w-[34px] @2xl:w-[52px] h-[112px] @2xl:h-[144px]" />
                    </div>
                  )}
                  <div className="text-center px-1">
                    <p className="text-[10px] @2xl:text-[12px] tracking-[0.08em] uppercase text-[#667049] mb-1">
                      {fam.heading}
                    </p>
                    {fam.parentTitle && (
                      <p className="text-[11px] @2xl:text-[13px] text-[#667049] italic mb-1">
                        {fam.parentTitle}
                      </p>
                    )}
                    <div className="space-y-0.5 text-[13px] @2xl:text-[16px] font-semibold text-[#7D2732] leading-[1.35]">
                      {fam.data.lines.map((line, i) => (
                        <p key={i} className="break-words">
                          {line
                            .replace(/^(Mr\.?\s*&\s*Mrs\.?|Smt\.?\s*&\s*Shri|Dr\.?\s*&\s*Mrs\.?)\s*/i, '')
                            .replace(/^&\s*/, '')}
                        </p>
                      ))}
                    </div>
                    {fam.data.address && (
                      <p className="mt-2 text-[10px] @2xl:text-[12px] text-[#667049]/90 leading-[1.45] break-words">
                        {fam.data.address}
                      </p>
                    )}
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Formal Announcement */}
          {resolvedConfig.showAnnouncement && (
            <div className="mt-8 @2xl:mt-10">
              <p className="text-[13px] @2xl:text-[18px] tracking-[0.08em] uppercase text-[#667049] leading-[1.65]">
                WE JOYFULLY ANNOUNCE
                <br />
                THE WEDDING OF OUR CHILDREN
              </p>
              {invitation.introduction?.trim() && (
                <p className="mt-3 max-w-md mx-auto text-[12px] @2xl:text-[14px] italic text-[#667049]/90 leading-relaxed">
                  {invitation.introduction}
                </p>
              )}
            </div>
          )}

          {/* Full Stacked Couple Names */}
          <div className="mt-6 @2xl:mt-8">
            {showBirthOrderBadges && primaryBirthOrder && (
              <p className="text-[10px] @2xl:text-[12px] tracking-[0.18em] uppercase text-[#667049] mb-1">
                {primaryBirthOrder}
              </p>
            )}
            <p
              className="text-[31px] @2xl:text-[43px] text-[#7D2732] leading-[1.12] break-words"
              style={{ fontFamily: "'Viaoda Libre', Georgia, serif" }}
            >
              {topFullName}
            </p>
            <p
              className="text-[34px] @2xl:text-[46px] text-[#7D2732] leading-[0.85] my-1.5"
              style={{ fontFamily: "'Alex Brush', cursive" }}
            >
              &amp;
            </p>
            {showBirthOrderBadges && secondaryBirthOrder && (
              <p className="text-[10px] @2xl:text-[12px] tracking-[0.18em] uppercase text-[#667049] mb-1">
                {secondaryBirthOrder}
              </p>
            )}
            <p
              className="text-[31px] @2xl:text-[43px] text-[#7D2732] leading-[1.12] break-words"
              style={{ fontFamily: "'Viaoda Libre', Georgia, serif" }}
            >
              {bottomFullName}
            </p>
          </div>

          {/* Ceremony Name & Ballroom */}
          <div className="mt-8 @2xl:mt-10">
            <p className="text-[14px] @2xl:text-[18px] uppercase tracking-[0.07em] text-[#667049] leading-[1.65]">
              {ceremonyTitle}
            </p>
            <p className="text-[14px] @2xl:text-[18px] uppercase tracking-[0.05em] text-[#667049] leading-[1.5]">
              {ceremonyHall}
            </p>
          </div>

          {/* Time & Weekday */}
          <div className="mt-4 flex items-center justify-center gap-5 text-[12px] @2xl:text-[14px] tracking-[0.12em] uppercase text-[#7D2732] font-medium tabular-nums">
            <span>AT {ceremonyTimeDisplay}</span>
            <span>{ceremonyDateParts.weekday}</span>
          </div>

          {/* Editorial Date Lockup: 09 | MARCH / 2027 */}
          <div className="mt-3 inline-flex items-center justify-center text-[#7D2732] tabular-nums">
            <span className="text-[48px] @2xl:text-[57px] leading-none font-normal">
              {ceremonyDateParts.dayPadded}
            </span>
            <span
              aria-hidden="true"
              className="mx-4 h-[46px] @2xl:h-[54px] w-[1px] bg-[#7D2732]/55"
            />
            <div className="text-left leading-tight">
              <p className="text-[15px] @2xl:text-[19px] tracking-[0.12em] uppercase pb-1 border-b border-[#7D2732]/40">
                {ceremonyDateParts.monthUpper}
              </p>
              <p className="text-[19px] @2xl:text-[23px] tracking-[0.14em] pt-1">
                {ceremonyDateParts.year}
              </p>
            </div>
          </div>

          {/* Real-Time Wedding Ceremony Countdown (Toggleable via showWeddingCountdown) */}
          {resolvedConfig.showWeddingCountdown && (
            <div className="mt-6">
              <p className="text-[11px] @2xl:text-[13px] tracking-[0.16em] uppercase text-[#667049] mb-1.5">
                {weddingCountdown.past ? 'CELEBRATING OUR WEDDING' : 'WEDDING COUNTDOWN'}
              </p>
              <p className="text-[15px] @2xl:text-[18px] font-bold text-[#7D2732] tabular-nums tracking-[0.02em]">
                {weddingCountdown.days} days {weddingCountdown.hours} hours {weddingCountdown.minutes} min{' '}
                {weddingCountdown.seconds} sec
              </p>
            </div>
          )}

          {/* Golden Flourish Divider */}
          <GoldFlourishLineSvg className="w-[210px] @2xl:w-[260px] mx-auto mt-8 @2xl:mt-10" />
        </div>
      </motion.section>

      {/* ==================== SECTION 3: PHOTO GALLERY ==================== */}
      {resolvedConfig.showGallery && galleryPhotos.length > 0 && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[6%] @2xl:px-[10%] py-[7%] text-center"
        >
          <h2
            className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase mb-6 @2xl:mb-8"
            style={sectionHeadingStyle}
          >
            PHOTO GALLERY
          </h2>

          <div className="max-w-[360px] @2xl:max-w-[600px] mx-auto">
            <PhotoGallerySection
              photos={galleryPhotos}
              layout={galleryLayout}
              accentColor="#7D2732"
              textColor="#667049"
              mutedText="rgba(102, 112, 73, 0.78)"
              subtleBorder="rgba(125, 39, 50, 0.25)"
              headingFont="'Times New Roman', serif"
              darkSurface={false}
              reducedMotion={reducedMotion}
            />
          </div>
        </motion.section>
      )}

      {/* ==================== SECTION 4: RECEPTION INFO & GOLD-FRAMED CALENDAR ==================== */}
      {resolvedConfig.showReception && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[7.5%] @2xl:px-[11%] pt-[8%] pb-[6%] text-center"
        >
          {/* Left-Side Cascading Roses Watercolor PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute left-[-11%] @2xl:left-[-5%] top-[1%] w-[34%] @2xl:w-[23%] opacity-88 z-0"
            style={scrollParallax(0.45, 0.25)}
          >
            <img
              src={MAHAL_PINK_ASSETS.topFloral}
              alt=""
              draggable={false}
              className={`w-full h-auto object-contain ${reducedMotion ? '' : 'animate-decor-breeze-a'}`}
            />
          </div>

          {/* Right-Side Perched Turquoise Peacock & Blush Rose Spray PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-[-12%] @2xl:right-[-4%] top-[14%] w-[40%] @2xl:w-[27%] opacity-90 z-0"
            style={scrollParallax(-0.45, -0.3)}
          >
            <img
              src={MAHAL_PINK_ASSETS.peacockSpray}
              alt=""
              draggable={false}
              className={`w-full h-auto object-contain ${reducedMotion ? '' : 'animate-decor-breeze-b'}`}
            />
          </div>

          <div className="relative z-10">
            <h2
              className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase"
              style={sectionHeadingStyle}
            >
              {resolvedConfig.receptionHeading?.trim() || 'RECEPTION INFO'}
            </h2>

            <p className="mt-3 text-[11px] @2xl:text-[14px] tracking-[0.08em] uppercase text-[#667049]">
              {resolvedConfig.partyType === 'engagement'
                ? 'THE ENGAGEMENT PARTY WILL TAKE PLACE AT:'
                : resolvedConfig.partyType === 'celebration'
                  ? 'THE CELEBRATION PARTY WILL TAKE PLACE AT:'
                  : 'THE RECEPTION WILL TAKE PLACE AT:'}
            </p>

            {/* Time & Weekday */}
            <div className="mt-3.5 flex items-center justify-center gap-5 text-[12px] @2xl:text-[14px] tracking-[0.12em] uppercase text-[#7D2732] font-medium tabular-nums">
              <span>{receptionHeaderTimeDisplay}</span>
              <span>{receptionDateParts.weekday}</span>
            </div>

            {/* Editorial Date Lockup */}
            <div className="mt-2.5 inline-flex items-center justify-center text-[#7D2732] tabular-nums">
              <span className="text-[48px] @2xl:text-[57px] leading-none font-normal">
                {receptionDateParts.dayPadded}
              </span>
              <span
                aria-hidden="true"
                className="mx-4 h-[46px] @2xl:h-[54px] w-[1px] bg-[#7D2732]/55"
              />
              <div className="text-left leading-tight">
                <p className="text-[15px] @2xl:text-[19px] tracking-[0.12em] uppercase pb-1 border-b border-[#7D2732]/40">
                  {receptionDateParts.monthUpper}
                </p>
                <p className="text-[19px] @2xl:text-[23px] tracking-[0.14em] pt-1">
                  {receptionDateParts.year}
                </p>
              </div>
            </div>

            {/* Two-Column Borderless Welcome / Reception Times */}
            {resolvedConfig.showWelcomeReceptionTimes && (
              <div className="mt-6 grid grid-cols-2 max-w-[260px] @2xl:max-w-[340px] mx-auto gap-4">
                <div>
                  <p className="text-[10px] @2xl:text-[12px] tracking-[0.12em] uppercase text-[#667049]">
                    WELCOME
                  </p>
                  <p className="mt-0.5 text-[20px] @2xl:text-[24px] font-semibold text-[#7D2732] tabular-nums">
                    {welcomeTimeDisplay}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] @2xl:text-[12px] tracking-[0.12em] uppercase text-[#667049]">
                    RECEPTION
                  </p>
                  <p className="mt-0.5 text-[20px] @2xl:text-[24px] font-semibold text-[#7D2732] tabular-nums">
                    {receptionStartDisplay}
                  </p>
                </div>
              </div>
            )}

            {/* Inline Single-Line Reception Countdown */}
            {resolvedConfig.showCountdown && (
              <div className="mt-7">
                <p className="text-[11px] @2xl:text-[13px] tracking-[0.16em] uppercase text-[#667049] mb-1.5">
                  {countdown.past ? 'CELEBRATING OUR MARRIAGE' : 'COUNTDOWN'}
                </p>
                <p className="text-[15px] @2xl:text-[18px] font-bold text-[#7D2732] tabular-nums tracking-[0.02em]">
                  {countdown.days} days {countdown.hours} hours {countdown.minutes} min{' '}
                  {countdown.seconds} sec
                </p>
              </div>
            )}

            {/* Ornate Gold-Framed Calendar with Burgundy Heart on Wedding Day */}
            <div className="mt-7 max-w-[348px] @2xl:max-w-[468px] mx-auto relative px-6 py-7 @2xl:px-10 @2xl:py-9 bg-[#FCF1E0]/55 rounded-[12px]">
              <GoldCalendarFrameSvg />
              <div className="relative z-10">
                <p className="text-[18px] @2xl:text-[22px] text-[#7D2732] font-normal mb-4">
                  {weddingDateParts.monthLong} {weddingDateParts.year}
                </p>

                <div className="grid grid-cols-7 gap-y-2 text-center text-[11px] @2xl:text-[13px] font-medium text-[#667049] mb-2">
                  {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1.5 text-center text-[13px] @2xl:text-[15px] text-[#667049] tabular-nums">
                  {Array.from({ length: firstWeekdayMonStart }).map((_, i) => (
                    <span key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: daysInWeddingMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const isWeddingDay = day === weddingDateParts.dayNum;
                    return (
                      <div
                        key={day}
                        className="h-8 @2xl:h-9 flex items-center justify-center relative"
                      >
                        {isWeddingDay ? (
                          <span className="relative inline-flex items-center justify-center w-8 h-8 @2xl:w-9 @2xl:h-9">
                            <svg
                              viewBox="0 0 36 34"
                              aria-hidden="true"
                              className="absolute inset-0 w-full h-full drop-shadow-xs"
                            >
                              <path
                                d="M18 32 C18 32 3 22.5 3 11.5 C3 6.2 7.2 2 12.2 2 C15.2 2 17.2 3.8 18 5.6 C18.8 3.8 20.8 2 23.8 2 C28.8 2 33 6.2 33 11.5 C33 22.5 18 32 18 32 Z"
                                fill="#7D2732"
                              />
                            </svg>
                            <span className="relative z-10 text-white font-semibold text-[12px] @2xl:text-[13px] -mt-0.5">
                              {day}
                            </span>
                          </span>
                        ) : (
                          <span>{day}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Add to Calendar Link + Confirm Attendance Pill or Inline Form */}
            <div className="mt-5 flex flex-col items-center gap-4">
              <a
                href={googleCalendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] @2xl:text-[14px] text-[#7D2732] underline underline-offset-4 hover:opacity-80 transition"
              >
                Add to Calendar
              </a>

              {resolvedConfig.showRsvp && (
                resolvedConfig.rsvpDisplayMode === 'inline' && !rsvpSubmitted ? (
                  <form
                    onSubmit={onRsvpSubmit}
                    className="w-full max-w-[360px] mx-auto mt-2 p-4 rounded-xl border border-[#7D2732]/30 bg-white/30 space-y-3 text-left"
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Your full name *"
                      className="w-full bg-transparent border border-[#7D2732]/55 rounded-lg px-3 py-2 text-sm text-[#667049] placeholder:text-[#7D2732]/50 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRsvpAttendance('accepted')}
                        className={`py-2 px-3 text-xs font-medium rounded-lg border cursor-pointer transition ${
                          rsvpAttendance === 'accepted'
                            ? 'bg-[#7D2732] text-white border-[#7D2732]'
                            : 'bg-transparent text-[#7D2732] border-[#7D2732]/40'
                        }`}
                      >
                        Joyfully Accepts
                      </button>
                      <button
                        type="button"
                        onClick={() => setRsvpAttendance('declined')}
                        className={`py-2 px-3 text-xs font-medium rounded-lg border cursor-pointer transition ${
                          rsvpAttendance === 'declined'
                            ? 'bg-[#7D2732] text-white border-[#7D2732]'
                            : 'bg-transparent text-[#7D2732] border-[#7D2732]/40'
                        }`}
                      >
                        Regretfully Declines
                      </button>
                    </div>
                    {rsvpAttendance === 'accepted' && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#7D2732]/35">
                        <span className="text-xs text-[#667049]">
                          Guests (max {effectiveMaxGuests})
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={effectiveMaxGuests}
                          value={rsvpCount}
                          onChange={(e) =>
                            setRsvpCount(
                              Math.max(1, Math.min(effectiveMaxGuests, Number(e.target.value) || 1))
                            )
                          }
                          className="w-16 text-center py-1 text-sm rounded border border-[#7D2732]/40 bg-transparent text-[#7D2732] tabular-nums"
                        />
                      </div>
                    )}
                    {rsvpError && <p className="text-xs text-[#7D2732]">{rsvpError}</p>}
                    <button
                      type="submit"
                      disabled={rsvpSubmitting}
                      className="w-full py-2.5 rounded-full bg-[#7D2732] text-white text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer hover:opacity-90 disabled:opacity-60"
                    >
                      {rsvpSubmitting ? 'SENDING...' : 'CONFIRM ATTENDANCE'}
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenRsvp}
                    className="inline-flex items-center justify-center rounded-full bg-[#7D2732] text-white px-8 py-2.5 text-[11px] @2xl:text-[13px] font-medium tracking-[0.14em] uppercase shadow-sm hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    {rsvpSubmitted ? 'UPDATE ATTENDANCE' : 'CONFIRM ATTENDANCE'}
                  </button>
                )
              )}
            </div>
          </div>
        </motion.section>
      )}

      {/* ==================== SECTION 5: WEDDING RECEPTION VENUE ==================== */}
      {resolvedConfig.showMap && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[7.5%] @2xl:px-[11%] py-[7%] text-center"
        >
          <h2
            className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase"
            style={sectionHeadingStyle}
          >
            WEDDING RECEPTION VENUE
          </h2>

          <div className="mt-3 text-[13px] @2xl:text-[16px] uppercase tracking-[0.06em] text-[#667049] leading-[1.65]">
            <p className="font-semibold">{invitation.venueName || 'Al Faisaliah Hotel'}</p>
            {invitation.venueAddress && <p>{invitation.venueAddress}</p>}
          </div>

          {/* Rounded Google Maps Embed */}
          <div className="mt-5 w-full max-w-[390px] @2xl:max-w-[650px] mx-auto h-[267px] @2xl:h-[340px] rounded-[15px] overflow-hidden border border-[#7D2732]/20 bg-[#F5E8D4] shadow-xs">
            <iframe
              title={`Map of ${invitation.venueName}`}
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0"
            />
          </div>

          {/* Borderless Paper-Plane Get Directions Link */}
          <div className="mt-4">
            <a
              href={mapsSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[14px] @2xl:text-[16px] font-semibold text-[#667049] hover:text-[#7D2732] transition"
              style={{ fontFamily: "'Roboto', sans-serif" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="w-4 h-4"
              >
                <path d="M22 2L11 13" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" />
              </svg>
              <span>Get directions</span>
            </a>
          </div>

          {/* Golden Flourish Divider */}
          <GoldFlourishLineSvg className="w-[190px] @2xl:w-[240px] mx-auto mt-7 @2xl:mt-9" />
        </motion.section>
      )}

      {/* ==================== SECTION 6: DRESS CODE ==================== */}
      {resolvedConfig.showDressCode && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[7.5%] @2xl:px-[11%] pt-[5%] pb-[9%] text-center"
        >
          {/* Left Sandstone Pavilion & Reflecting Pool Watercolor PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute left-[-10%] @2xl:left-[-4%] top-[-8%] w-[38%] @2xl:w-[26%] z-0"
            style={scrollParallax(0.4, 0.25)}
          >
            <img
              src={MAHAL_PINK_ASSETS.sidePavilion}
              alt=""
              draggable={false}
              className="w-full h-auto object-contain"
            />
          </div>

          <div className="relative z-10">
            <h2
              className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase"
              style={sectionHeadingStyle}
            >
              {resolvedConfig.dressCodeHeading?.trim() || 'DRESS CODE'}
            </h2>

            <p className="mt-2.5 text-[15px] @2xl:text-[18px] text-[#667049]">
              {dressCodeLabel || 'Party Attire'}
            </p>

            {/* 3 Circular Color Swatches */}
            <div className="mt-6 flex items-center justify-center gap-4 @2xl:gap-6">
              {effectiveSwatches.slice(0, 4).map((swatch, idx) => (
                <div
                  key={`${swatch.color}-${idx}`}
                  title={swatch.label}
                  className="w-[46px] h-[46px] @2xl:w-[56px] @2xl:h-[56px] rounded-full shadow-sm transition-transform duration-300 hover:scale-105"
                  style={{
                    backgroundColor: swatch.color,
                    border: '1.5px solid rgba(125, 39, 50, 0.19)',
                  }}
                />
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* ==================== SECTION 7: WEDDING DAY SCHEDULE ==================== */}
      {resolvedConfig.showSchedule && timelineItems.length > 0 && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[6.5%] @2xl:px-[11%] py-[7%] text-center"
        >
          {/* Soft Faded Right-Side Palace Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-[-8%] @2xl:right-[-2%] top-[24%] w-[56%] @2xl:w-[38%] opacity-[0.18] z-0"
            style={scrollParallax(-0.3, -0.15)}
          >
            <img
              src={MAHAL_PINK_ASSETS.sidePavilion}
              alt=""
              draggable={false}
              className="w-full h-auto object-contain -scale-x-100"
            />
          </div>

          {/* Crisp Right-Edge Blush Rose Cluster PNG */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-[-12%] @2xl:right-[-6%] bottom-[4%] w-[34%] @2xl:w-[22%] opacity-90 z-0"
            style={scrollParallax(0.45, -0.25)}
          >
            <img
              src={MAHAL_PINK_ASSETS.topFloral}
              alt=""
              draggable={false}
              className={`w-full h-auto object-contain -scale-x-100 ${reducedMotion ? '' : 'animate-decor-breeze-b'}`}
            />
          </div>

          <div className="relative z-10">
            <h2
              className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase mb-8 @2xl:mb-10"
              style={sectionHeadingStyle}
            >
              {resolvedConfig.scheduleHeading?.trim() || 'WEDDING DAY SCHEDULE'}
            </h2>

            <ol className="relative max-w-[430px] @2xl:max-w-[560px] mx-auto">
              {timelineItems.map((ev, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === timelineItems.length - 1;
                const medallionIdx =
                  idx === 2 ? 0 : idx === 3 ? 1 : idx === 4 ? 2 : null;
                const formattedTime = formatTimeDisplay(
                  ev.time,
                  resolvedConfig.timeFormat || '24h'
                );

                return (
                  <li
                    key={ev.id || idx}
                    className="relative grid grid-cols-[minmax(0,1fr)_24px_minmax(0,1.25fr)] items-center py-4 @2xl:py-5"
                    style={{ fontFamily: "'Roboto', sans-serif" }}
                  >
                    {/* Left Column: Optional Watercolor Medallion + Right-Aligned Time */}
                    <div className="flex items-center justify-end gap-3 @2xl:gap-6 pr-3 @2xl:pr-5">
                      {medallionIdx !== null && (
                        <ScheduleWatercolorMedallion variant={medallionIdx} />
                      )}
                      <span className="text-[15px] @2xl:text-[17px] font-normal text-[#667049] tabular-nums shrink-0">
                        {formattedTime}
                      </span>
                    </div>

                    {/* Center Column: Continuous Hairline + Burgundy Dot */}
                    <div className="relative flex items-center justify-center self-stretch">
                      {!isFirst && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0 bottom-1/2 left-1/2 -translate-x-1/2 w-[1px]"
                          style={{ backgroundColor: 'rgba(125, 39, 50, 0.4)' }}
                        />
                      )}
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 bottom-0 left-1/2 -translate-x-1/2 w-[1px]"
                          style={{ backgroundColor: 'rgba(125, 39, 50, 0.4)' }}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-[11px] h-[11px] rounded-full bg-[#7D2732] ring-4 ring-[#7D2732]/15"
                      />
                    </div>

                    {/* Right Column: Left-Aligned Event Title */}
                    <div className="pl-3 @2xl:pl-5 text-left">
                      <p className="text-[14px] @2xl:text-[16px] font-normal text-[#667049] leading-[1.45]">
                        {ev.title}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </motion.section>
      )}

      {/* ==================== SECTION 8: GUESTBOOK ==================== */}
      {resolvedConfig.showGuestbook && (
        <motion.section
          {...revealProps}
          className="relative z-10 px-[7.5%] @2xl:px-[11%] py-[7%] text-center"
        >
          <h2
            className="text-[20px] @2xl:text-[26px] font-bold tracking-[0.06em] uppercase mb-6"
            style={sectionHeadingStyle}
          >
            GUESTBOOK
          </h2>

          <form
            onSubmit={onWishSubmit}
            className="max-w-[390px] @2xl:max-w-[560px] mx-auto space-y-3.5 text-left"
          >
            <input
              type="text"
              value={wishName}
              onChange={(e) => setWishName(e.target.value)}
              placeholder="Enter your name*"
              maxLength={80}
              className="w-full bg-transparent border border-[#7D2732] rounded-[6px] px-3.5 py-2.5 text-[14px] text-[#667049] placeholder:text-[#7D2732]/50 focus:outline-none focus:ring-2 focus:ring-[#7D2732]/20"
              style={{ fontFamily: "'Roboto', sans-serif" }}
            />

            <textarea
              rows={4}
              value={wishMessage}
              onChange={(e) => setWishMessage(e.target.value)}
              placeholder="Enter your wishes*"
              maxLength={500}
              className="w-full bg-transparent border border-[#7D2732] rounded-[6px] px-3.5 py-3 text-[14px] text-[#667049] placeholder:text-[#7D2732]/50 focus:outline-none focus:ring-2 focus:ring-[#7D2732]/20 resize-none"
              style={{ fontFamily: "'Roboto', sans-serif" }}
            />

            <div className="flex items-center justify-between pt-0.5">
              <button
                type="button"
                onClick={onSuggestWish}
                title="Suggest a heartfelt wedding wish"
                aria-label="Suggest a heartfelt wedding wish"
                className="w-10 h-10 rounded-[7px] bg-[#7D2732]/10 text-[#7D2732] flex items-center justify-center hover:bg-[#7D2732]/18 active:scale-95 transition cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
              </button>

              <button
                type="submit"
                disabled={wishSubmitting}
                className="bg-[#7D2732] text-white rounded-[7px] px-6 py-2.5 text-[12px] @2xl:text-[13px] font-semibold tracking-[0.06em] uppercase hover:opacity-90 active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
                style={{ fontFamily: "'Roboto', sans-serif" }}
              >
                {wishSubmitting ? 'SENDING...' : 'SEND WISHES'}
              </button>
            </div>

            {wishError && (
              <p className="text-xs text-[#7D2732] font-medium">{wishError}</p>
            )}
            {wishSuccess && (
              <p className="text-xs text-[#667049] font-medium">
                Thank you! Your warm wishes have been added to the guestbook.
              </p>
            )}
          </form>

          {/* Guestbook Wishes List */}
          <div className="mt-7 max-w-[390px] @2xl:max-w-[560px] mx-auto space-y-3.5 text-left">
            {displayWishes.map((w) => (
              <div
                key={w.id}
                className="rounded-[8px] border border-[#7D2732]/28 bg-white/25 p-4"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="font-bold text-[15px] text-[#7D2732] leading-snug">
                    {w.authorName}
                  </p>
                  <span className="text-[11px] text-[#667049]/80 shrink-0 tabular-nums text-right">
                    {w.dateLabel}
                  </span>
                </div>
                <p className="text-[14px] text-[#667049] leading-[1.6] whitespace-pre-line">
                  {w.message}
                </p>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* ==================== SECTION 9: GIFT BOX & PANORAMIC PALACE FOOTER ==================== */}
      <footer className="relative z-10 pt-[7%] text-center">
        {resolvedConfig.showGiftBox && (
          <motion.div {...revealProps} className="px-[7.5%] @2xl:px-[11%]">
            <InteractiveGiftBox
              brideName={brideFull}
              groomName={groomFull}
              title={resolvedConfig.giftBoxTitle || 'Gift Box'}
              mode={resolvedConfig.giftBoxMode || 'box'}
              giftMethods={resolvedConfig.giftMethods}
              accentColor="#7D2732"
              backgroundColor="#FCF1E0"
              textColor="#667049"
              mutedText="rgba(102, 112, 73, 0.8)"
              subtleBorder="rgba(125, 39, 50, 0.25)"
              cardBg="rgba(255, 255, 255, 0.35)"
              headingFont="'Times New Roman', serif"
              darkSurface={false}
              reducedMotion={reducedMotion}
            />
          </motion.div>
        )}

        {/* Closing Gratitude Message */}
        {resolvedConfig.showThankYou && (
          <p className="mt-9 px-8 text-[14px] @2xl:text-[16px] italic text-[#7D2732] leading-relaxed max-w-md mx-auto">
            {resolvedConfig.thankYouMessage?.trim() ||
              'Your presence would be the greatest gift we could receive!'}
          </p>
        )}

        {/* Share Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 px-6">
          <button
            type="button"
            onClick={onCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#7D2732]/30 text-[11px] font-medium text-[#7D2732] hover:bg-[#7D2732]/8 transition cursor-pointer"
            style={{ fontFamily: "'Roboto', sans-serif" }}
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Link Copied' : 'Copy Link'}
          </button>

          <a
            href={whatsappShareHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#7D2732]/30 text-[11px] font-medium text-[#7D2732] hover:bg-[#7D2732]/8 transition"
            style={{ fontFamily: "'Roboto', sans-serif" }}
          >
            <Share2 className="w-3.5 h-3.5" />
            WhatsApp
          </a>

          <button
            type="button"
            onClick={onOpenInstaStory}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#7D2732]/30 text-[11px] font-medium text-[#7D2732] hover:bg-[#7D2732]/8 transition cursor-pointer"
            style={{ fontFamily: "'Roboto', sans-serif" }}
          >
            <Instagram className="w-3.5 h-3.5" />
            Story Card
          </button>
        </div>

        {/* Subtle Brand Mark */}
        <p className="mt-5 inline-flex items-center justify-center gap-1.5 text-[11px] tracking-[0.14em] uppercase text-[#667049]/80">
          <Heart className="w-3 h-3 text-[#7D2732]" />
          <span>Apna Invite</span>
        </p>

        {/* Full-Width Panoramic Mughal Palace Courtyard, Reflecting Pool, Roses & Peacock Footer PNG */}
        <div
          className="relative w-[108%] -ml-[4%] @2xl:w-[104%] @2xl:-ml-[2%] mt-4 pointer-events-none select-none overflow-hidden"
          style={scrollParallax(-0.22, 0.12)}
        >
          <img
            src={MAHAL_PINK_ASSETS.footerScene}
            alt="Panoramic Mughal palace courtyard with turquoise reflecting pool, cypress garden, peacock and blush roses"
            draggable={false}
            className="w-full h-auto object-contain block"
          />
        </div>
      </footer>
    </article>
  );
}
