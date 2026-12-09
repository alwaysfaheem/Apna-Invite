import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Heart,
  Check,
  Send,
  Phone,
  Mail,
  Share2,
  X,
  Navigation,
  Copy,
  Wand2,
  Instagram,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChungDoiSceneVariant,
  CustomRsvpAnswer,
  CustomRsvpQuestion,
  GuestWish,
  Invitation,
} from '../../types/wedding';
import { getTemplateById } from '../../data/templates';
import { DEFAULT_GALLERY_PHOTOS, MUSIC_TRACKS } from '../../data/assets';
import { musicEngine } from '../../utils/musicPlayer';
import { getStoredGalleryLayout } from '../../utils/galleryPreference';
import {
  computeCountdownToDateTime,
  formatTimeDisplay,
  getEditorConfig,
  InvitationEditorConfig,
  parseFamilyString,
  StructuredFamily,
} from '../../utils/editorConfigStore';
import { CornerFiligree, OrnamentHeader } from './Ornaments';
import { ChungDoiArtwork } from './ChungDoiArtwork';
import { PhotoGallerySection } from './PhotoGallerySection';
import { InteractiveGiftBox } from './InteractiveGiftBox';
import { SpinningMusicPlayer } from './SpinningMusicPlayer';
import { InstagramStoryModal } from './InstagramStoryModal';
import {
  CanvasTextureLayer,
  DecorMotionState,
  FooterBottomMotif,
  MirroredSideOrnaments,
  resolveDecorativePack,
  SafeZoneSectionDecor,
  ScheduleMilestoneIcon,
  ThemedSectionDivider,
} from './TemplateOrnamentLayer';
import { InvitationAmbientOverlay } from '../common/LiquidAmbientBackdrop';
import { useAmbient } from '../../context/AmbientContext';
import { MahalPinkTemplateView } from './MahalPinkTemplateView';
import { loadCustomAudioUrl } from '../../services/firestoreService';

interface WeddingWebsiteViewProps {
  invitation: Invitation;
  guestNameGreeting?: string | null;
  guestPersonalGreeting?: string | null;
  guestMaxGuests?: number;
  customQuestions?: CustomRsvpQuestion[];
  guestToken?: string;
  isPreviewMode?: boolean;
  containerMode?: 'modal' | 'demo-page' | 'full-page';
  viewportMode?: 'desktop' | 'mobile';
  startOpened?: boolean;
  wishes?: GuestWish[];
  editorConfig?: InvitationEditorConfig;
  customAudioUrl?: string | null;
  onSubmitRsvp?: (payload: {
    guestName: string;
    guestToken: string;
    attendance: 'accepted' | 'declined';
    guestCount: number;
    attendingEvents: string[];
    dietaryNotes: string;
    phone: string;
    additionalGuestNames?: string[];
    privateMessage?: string;
    customAnswers?: CustomRsvpAnswer[];
  }) => Promise<void>;
  onSubmitWish?: (payload: {
    authorName: string;
    relationship: string;
    message: string;
  }) => Promise<void>;
}

const WISH_SUGGESTIONS = [
  'Wishing you both a lifetime of love, laughter, and endless happiness together!',
  'May your marriage be filled with warmth, trust, and unforgettable memories every single day.',
  'So honored to celebrate this joyful milestone with you two. Cheers to forever!',
  'May your home always be blessed with peace, kindness, and boundless joy.',
  'Sending our warmest love and deepest blessings as you begin this beautiful chapter together.',
  'From all of us at home: we are so proud of you and cannot wait to celebrate your big day!',
  'Here is to a lifetime of shared dreams, quiet mornings, and joyful adventures side by side.',
];

function resolveStructuredFamilyDisplay(
  structured: StructuredFamily | undefined,
  rawString: string
): { lines: string[]; address: string } {
  const trimmedRaw = (rawString || '').trim();

  // Check if structured fields were explicitly edited
  const hasStructured =
    structured &&
    Boolean(
      structured.fatherName?.trim() ||
        structured.motherName?.trim() ||
        structured.address?.trim()
    );

  let effective: StructuredFamily;
  if (hasStructured && structured) {
    effective = structured;
  } else if (trimmedRaw.includes('·')) {
    const [head, ...rest] = trimmedRaw.split('·').map((p) => p.trim());
    const parsed = parseFamilyString(head);
    effective = {
      ...parsed,
      address: parsed.address || rest.join(', '),
    };
  } else {
    effective = parseFamilyString(trimmedRaw);
  }

  const title = effective.parentTitle?.trim() || '';
  const father = effective.fatherName?.trim() || '';
  const mother = effective.motherName?.trim() || '';
  const address = effective.address?.trim() || '';

  const lines: string[] = [];
  if (father && mother) {
    lines.push(title ? `${title} ${father}` : father);
    lines.push(`& ${mother}`);
  } else if (father) {
    lines.push(title ? `${title} ${father}` : father);
  } else if (mother) {
    lines.push(title ? `${title} ${mother}` : mother);
  } else if (trimmedRaw) {
    lines.push(trimmedRaw);
  } else {
    lines.push('Mr. & Mrs. Loving Parents');
  }

  return { lines, address };
}

function formatLongDate(dateStr: string): string {
  if (!dateStr) return 'Date to be announced';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function parseDateParts(dateStr: string) {
  const d = new Date(`${dateStr || '2027-02-14'}T12:00:00`);
  const safe = Number.isNaN(d.getTime()) ? new Date('2027-02-14T12:00:00') : d;
  return {
    dateObj: safe,
    dayNum: safe.getDate(),
    dayPadded: String(safe.getDate()).padStart(2, '0'),
    weekday: safe.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase(),
    monthUpper: safe.toLocaleDateString('en-US', { month: 'long' }).toUpperCase(),
    monthLong: safe.toLocaleDateString('en-US', { month: 'long' }),
    year: safe.getFullYear(),
    monthIndex: safe.getMonth(),
  };
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.45;
}

function formatWishDate(createdAt: unknown): string {
  if (!createdAt) return 'Just now';
  try {
    const raw = createdAt as { toDate?: () => Date; seconds?: number };
    const date =
      typeof raw.toDate === 'function'
        ? raw.toDate()
        : typeof raw.seconds === 'number'
          ? new Date(raw.seconds * 1000)
          : new Date(String(createdAt));
    if (Number.isNaN(date.getTime())) return 'Recently';
    return date.toLocaleString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently';
  }
}

function buildGoogleCalendarUrl(invitation: Invitation): string {
  const { dateObj } = parseDateParts(invitation.weddingDate);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const start = `${y}${m}${d}T110000`;
  const end = `${y}${m}${d}T220000`;
  const text = encodeURIComponent(`Wedding of ${invitation.brideName} & ${invitation.groomName}`);
  const location = encodeURIComponent(
    `${invitation.venueName || ''}${invitation.venueAddress ? `, ${invitation.venueAddress}` : ''}`
  );
  const details = encodeURIComponent(
    invitation.introduction ||
      `We joyfully invite you to celebrate the wedding of ${invitation.brideName} & ${invitation.groomName}.`
  );
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&details=${details}&location=${location}`;
}

function deriveDressCodeSwatches(
  bg: string,
  accent: string,
  text: string,
  darkSurface: boolean,
  sceneVariant?: ChungDoiSceneVariant
) {
  if (sceneVariant === 'saraya-gold') {
    return [
      { color: '#432b14', label: 'Deep Espresso' },
      { color: '#6b533c', label: 'Warm Bronze' },
      { color: '#e3cbb4', label: 'Champagne Sand' },
    ];
  }
  if (sceneVariant === 'mahal-pink') {
    return [
      { color: '#3a332c', label: 'Rich Umber' },
      { color: '#b9a48a', label: 'Warm Sandstone' },
      { color: '#f6f1e8', label: 'Ivory Cream' },
    ];
  }
  if (darkSurface) {
    return [
      { color: accent, label: 'Signature Gold / Accent' },
      { color: '#F3E5CE', label: 'Warm Champagne' },
      { color: bg, label: 'Deep Velvet' },
      { color: '#6E2833', label: 'Burgundy Rose' },
    ];
  }
  return [
    { color: accent, label: 'Signature Accent' },
    { color: '#D8B67A', label: 'Soft Gold' },
    { color: '#E8DFD5', label: 'Ivory Silk' },
    { color: text, label: 'Classic Charcoal' },
  ];
}

function EditorialDateLockup({
  dayPadded,
  monthUpper,
  year,
  headingFont,
  accentColor,
  textColor,
  subtleBorder,
}: {
  dayPadded: string;
  monthUpper: string;
  year: number;
  headingFont: string;
  accentColor: string;
  textColor: string;
  subtleBorder: string;
}) {
  return (
    <div className="inline-flex items-center justify-center gap-4 @2xl:gap-6 my-3 px-5 py-2.5">
      <span
        className="text-5xl @2xl:text-6xl leading-none font-normal tabular-nums"
        style={{ fontFamily: headingFont, color: accentColor }}
      >
        {dayPadded}
      </span>
      <span
        aria-hidden="true"
        className="w-px h-11 @2xl:h-14"
        style={{ backgroundColor: subtleBorder }}
      />
      <div className="text-left leading-tight">
        <p
          className="text-sm @2xl:text-lg tracking-[0.22em] uppercase"
          style={{ fontFamily: headingFont, color: textColor }}
        >
          {monthUpper}
        </p>
        <p
          className="text-xs @2xl:text-sm tracking-[0.26em] mt-1 tabular-nums opacity-80"
          style={{ color: textColor }}
        >
          {year}
        </p>
      </div>
    </div>
  );
}

export function WeddingWebsiteView({
  invitation,
  guestNameGreeting,
  guestPersonalGreeting,
  guestMaxGuests,
  customQuestions = [],
  guestToken = '',
  isPreviewMode = false,
  containerMode,
  viewportMode,
  startOpened = false,
  wishes = [],
  editorConfig: editorConfigProp,
  customAudioUrl: customAudioUrlProp,
  onSubmitRsvp,
  onSubmitWish,
}: WeddingWebsiteViewProps) {
  const resolvedConfig = useMemo(
    () => editorConfigProp ?? getEditorConfig(invitation),
    [editorConfigProp, invitation]
  );
  const template = useMemo(() => getTemplateById(invitation.templateId), [invitation.templateId]);
  const { design } = invitation;
  const darkSurface = isDarkHex(design.backgroundColor);
  const cardBg = darkSurface ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.78)';
  const subtleBorder = `${design.accentColor}42`;
  const mutedText = darkSurface ? 'rgba(255,255,255,0.74)' : 'rgba(28,25,23,0.68)';

  const { reducedMotion } = useAmbient();
  const [opened, setOpened] = useState(startOpened);
  const [isUnveiling, setIsUnveiling] = useState(false);
  const [clickRippleKey, setClickRippleKey] = useState(0);
  const unveilTimerRef = useRef<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [hydratedCustomAudioUrl, setHydratedCustomAudioUrl] = useState<string | null>(null);
  const [sparklesOn, setSparklesOn] = useState(!reducedMotion);
  const [copiedLink, setCopiedLink] = useState(false);
  const [instaStoryOpen, setInstaStoryOpen] = useState(false);
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [wishSuggestionIdx, setWishSuggestionIdx] = useState(0);
  const [decorMotion, setDecorMotion] = useState<DecorMotionState>({ y: 0, x: 0, tilt: 0 });
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Dual real-time countdown states (Ceremony/Wedding & Reception)
  const [weddingCountdown, setWeddingCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    past: false,
  });
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    past: false,
  });

  // RSVP form state
  const configMaxLimit =
    resolvedConfig.rsvpGuestLimitMode === 'limited'
      ? Math.max(1, Math.min(20, resolvedConfig.rsvpMaxGuests || 4))
      : 20;
  const effectiveMaxGuests =
    guestMaxGuests && guestMaxGuests >= 1 ? Math.min(20, guestMaxGuests) : configMaxLimit;
  const [rsvpName, setRsvpName] = useState(guestNameGreeting || '');
  const [rsvpAttendance, setRsvpAttendance] = useState<'accepted' | 'declined'>('accepted');
  const [rsvpCount, setRsvpCount] = useState(() => Math.min(2, effectiveMaxGuests));
  const [rsvpAdditionalNames, setRsvpAdditionalNames] = useState('');
  const [rsvpEvents, setRsvpEvents] = useState<string[]>(() => invitation.events.map((e) => e.title));
  const [rsvpDietary, setRsvpDietary] = useState('');
  const [rsvpPhone, setRsvpPhone] = useState('');
  const [rsvpPrivateMessage, setRsvpPrivateMessage] = useState('');
  const [rsvpCustomAnswers, setRsvpCustomAnswers] = useState<Record<string, string>>({});
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [rsvpError, setRsvpError] = useState('');

  // Guest wishes state
  const [localWishes, setLocalWishes] = useState<GuestWish[]>([]);
  const [wishName, setWishName] = useState(guestNameGreeting || '');
  const [wishRelation, setWishRelation] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishSuccess, setWishSuccess] = useState(false);
  const [wishError, setWishError] = useState('');

  useEffect(() => {
    if (guestNameGreeting) {
      setRsvpName((prev) => prev || guestNameGreeting);
      setWishName((prev) => prev || guestNameGreeting);
    }
  }, [guestNameGreeting]);

  useEffect(() => {
    setRsvpCount((prev) => Math.max(1, Math.min(prev, effectiveMaxGuests)));
  }, [effectiveMaxGuests]);

  useEffect(() => {
    setRsvpEvents((prev) => {
      const titles = invitation.events.map((e) => e.title);
      if (prev.length === 0) return titles;
      const valid = prev.filter((t) => titles.includes(t));
      return valid.length > 0 ? valid : titles;
    });
  }, [invitation.events]);

  useEffect(() => {
    if (unveilTimerRef.current !== null) {
      window.clearTimeout(unveilTimerRef.current);
      unveilTimerRef.current = null;
    }
    setIsUnveiling(false);
    setOpened(startOpened);
  }, [startOpened]);

  useEffect(() => {
    const unsubscribe = musicEngine.subscribe((state) => {
      setMusicPlaying(state.playing);
    });
    return () => {
      unsubscribe();
      if (unveilTimerRef.current !== null) {
        window.clearTimeout(unveilTimerRef.current);
      }
      musicEngine.stop();
    };
  }, []);

  // Hydrate persisted custom audio chunks from Firestore for public guests & reopened invitations
  useEffect(() => {
    if (customAudioUrlProp) {
      setHydratedCustomAudioUrl(null);
      return;
    }
    if (
      resolvedConfig.musicSource !== 'custom' ||
      !resolvedConfig.customAudioId ||
      !invitation.id
    ) {
      setHydratedCustomAudioUrl(null);
      return;
    }
    let cancelled = false;
    let createdObjectUrl: string | null = null;
    loadCustomAudioUrl(
      invitation.id,
      resolvedConfig.customAudioId,
      resolvedConfig.customAudioMime || 'audio/mpeg'
    ).then((res) => {
      if (cancelled) {
        if (res?.objectUrl) URL.revokeObjectURL(res.objectUrl);
        return;
      }
      if (res?.objectUrl) {
        createdObjectUrl = res.objectUrl;
        setHydratedCustomAudioUrl(res.objectUrl);
      } else {
        setHydratedCustomAudioUrl(null);
      }
    });
    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [
    customAudioUrlProp,
    invitation.id,
    resolvedConfig.musicSource,
    resolvedConfig.customAudioId,
    resolvedConfig.customAudioMime,
  ]);

  // Keep live volume, loop, and master music enable switch synced in real-time
  useEffect(() => {
    musicEngine.setVolume(
      typeof resolvedConfig.musicVolume === 'number' ? resolvedConfig.musicVolume : 0.75
    );
  }, [resolvedConfig.musicVolume]);

  useEffect(() => {
    musicEngine.setLoop(resolvedConfig.musicLoop !== false);
  }, [resolvedConfig.musicLoop]);

  useEffect(() => {
    musicEngine.setClipRange(
      resolvedConfig.musicClipStart || 0,
      resolvedConfig.musicClipEnd || 0
    );
  }, [resolvedConfig.musicClipStart, resolvedConfig.musicClipEnd]);

  useEffect(() => {
    if (!invitation.musicEnabled && musicEngine.isPlaying()) {
      musicEngine.stop();
    }
  }, [invitation.musicEnabled]);

  // Smooth scroll & pointer-reactive motion for decorative PNG elements across full-page, modal, and editor containers
  useEffect(() => {
    if (reducedMotion) {
      setDecorMotion({ y: 0, x: 0, tilt: 0 });
      return;
    }

    let rafId = 0;
    let latestScrollY = 0;
    let latestPointerX = 0;
    let latestPointerY = 0;

    // Detect nearest scrollable ancestor (Templates preview modal / Live Editor preview) as well as window
    const findScrollParent = (el: HTMLElement | null): HTMLElement | null => {
      let cur = el?.parentElement || null;
      while (cur && cur !== document.body) {
        const style = window.getComputedStyle(cur);
        if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const scrollParent = findScrollParent(scrollContainerRef.current);

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const scrollTop = (scrollParent ? scrollParent.scrollTop : 0) + (window.scrollY || 0);
        latestScrollY = scrollTop;
        const yWave = Math.sin(latestScrollY / 210) * 18 + latestPointerY * 5;
        const tiltWave = Math.cos(latestScrollY / 250) * 2.1 + latestPointerX * 0.9;
        const xDrift = latestPointerX * 8 + Math.sin(latestScrollY / 340) * 3.5;
        setDecorMotion({
          y: Math.max(-26, Math.min(26, yWave)),
          x: Math.max(-12, Math.min(12, xDrift)),
          tilt: Math.max(-3, Math.min(3, tiltWave)),
        });
        rafId = 0;
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      const vw = Math.max(window.innerWidth, 1);
      const vh = Math.max(window.innerHeight, 1);
      latestPointerX = (e.clientX / vw - 0.5) * 2;
      latestPointerY = (e.clientY / vh - 0.5) * 2;
      scheduleUpdate();
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    scrollParent?.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      scrollParent?.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, opened]);

  const ceremonyEventForTimer = useMemo(
    () =>
      invitation.events.find((e) => /nikah|katb|ceremony|vows|matrimony/i.test(e.title)) ||
      invitation.events[0],
    [invitation.events]
  );
  const receptionEventForTimer = useMemo(
    () =>
      invitation.events.find((e) => /walima|reception|kosha|dinner|banquet/i.test(e.title)) ||
      invitation.events[invitation.events.length - 1] ||
      ceremonyEventForTimer,
    [invitation.events, ceremonyEventForTimer]
  );

  useEffect(() => {
    const compute = () => {
      setWeddingCountdown(
        computeCountdownToDateTime(
          ceremonyEventForTimer?.date || invitation.weddingDate,
          ceremonyEventForTimer?.time,
          '11:00'
        )
      );
      setCountdown(
        computeCountdownToDateTime(
          invitation.receptionDate || receptionEventForTimer?.date || invitation.weddingDate,
          resolvedConfig.receptionTime || receptionEventForTimer?.time,
          '19:00'
        )
      );
    };
    compute();
    const id = window.setInterval(compute, 1000);
    return () => window.clearInterval(id);
  }, [
    ceremonyEventForTimer?.date,
    ceremonyEventForTimer?.time,
    receptionEventForTimer?.date,
    receptionEventForTimer?.time,
    invitation.weddingDate,
    invitation.receptionDate,
    resolvedConfig.receptionTime,
  ]);

  const brideFirst = resolvedConfig.brideShortName?.trim() || invitation.brideName.split(' ')[0] || 'Bride';
  const groomFirst = resolvedConfig.groomShortName?.trim() || invitation.groomName.split(' ')[0] || 'Groom';
  const isBrideFirstOrder = resolvedConfig.displayOrder === 'bride-first';
  const primaryShortName = isBrideFirstOrder ? brideFirst : groomFirst;
  const secondaryShortName = isBrideFirstOrder ? groomFirst : brideFirst;
  const primaryFullName = isBrideFirstOrder ? invitation.brideName : invitation.groomName;
  const secondaryFullName = isBrideFirstOrder ? invitation.groomName : invitation.brideName;
  const primaryBirthOrder = (
    isBrideFirstOrder ? resolvedConfig.brideBirthOrder : resolvedConfig.groomBirthOrder
  )?.trim();
  const secondaryBirthOrder = (
    isBrideFirstOrder ? resolvedConfig.groomBirthOrder : resolvedConfig.brideBirthOrder
  )?.trim();
  const showBirthOrderBadges = Boolean(
    (primaryBirthOrder && !/^(bride|groom)$/i.test(primaryBirthOrder)) ||
      (secondaryBirthOrder && !/^(bride|groom)$/i.test(secondaryBirthOrder))
  );
  const groomFamilyDisplay = useMemo(
    () => resolveStructuredFamilyDisplay(resolvedConfig.groomFamilyStructured, invitation.groomFamily),
    [resolvedConfig.groomFamilyStructured, invitation.groomFamily]
  );
  const brideFamilyDisplay = useMemo(
    () => resolveStructuredFamilyDisplay(resolvedConfig.brideFamilyStructured, invitation.brideFamily),
    [resolvedConfig.brideFamilyStructured, invitation.brideFamily]
  );
  const heroOpeningWords =
    resolvedConfig.openingWordsMode === 'custom' && resolvedConfig.openingWordsCustom.trim()
      ? resolvedConfig.openingWordsCustom.trim()
      : 'Save the Date';
  const initials = `${primaryShortName[0] || 'A'}·${secondaryShortName[0] || 'B'}`;
  const activeTrack = MUSIC_TRACKS.find((t) => t.id === invitation.musicTrackId) || MUSIC_TRACKS[0];

  const resolvedGalleryLayout =
    resolvedConfig.galleryLayout || design.galleryLayout || getStoredGalleryLayout(invitation.id);
  const resolvedGalleryPhotos = useMemo(() => {
    if (invitation.gallery && invitation.gallery.length > 0) return invitation.gallery;
    return DEFAULT_GALLERY_PHOTOS;
  }, [invitation.gallery]);

  const decorativePack = useMemo(
    () =>
      resolveDecorativePack({
        templateId: template.id,
        category: template.category,
        sceneVariant: template.sceneVariant,
        ornamentStyle: design.ornamentStyle,
        darkSurface,
      }),
    [template.id, template.category, template.sceneVariant, design.ornamentStyle, darkSurface]
  );

  const sideOrnamentVariant: 'botanical' | 'baroque' | 'mandap' = useMemo(() => {
    if (
      design.ornamentStyle === 'indian-mandala' ||
      design.ornamentStyle === 'marigold-toran' ||
      design.ornamentStyle === 'islamic-star'
    ) {
      return 'mandap';
    }
    if (darkSurface || design.ornamentStyle === 'royal-crest' || design.ornamentStyle === 'art-deco-fan') {
      return 'baroque';
    }
    return 'botanical';
  }, [design.ornamentStyle, darkSurface]);

  const sectionHeadingFont =
    template.sceneVariant === 'saraya-gold'
      ? "'EB Garamond', 'Cormorant Garamond', Georgia, serif"
      : design.headingFont;

  const welcomeEvent =
    invitation.events.find((e) => /welcome|arrival/i.test(e.title)) || invitation.events[0];
  const ceremonyEvent =
    invitation.events.find((e) => /nikah|katb|ceremony|vows|matrimony/i.test(e.title)) ||
    invitation.events[0];
  const receptionEvent =
    invitation.events.find((e) => /walima|reception|kosha|dinner|banquet/i.test(e.title)) ||
    invitation.events[invitation.events.length - 1] ||
    ceremonyEvent;

  const ceremonyDateParts = parseDateParts(ceremonyEvent?.date || invitation.weddingDate);
  const receptionDateParts = parseDateParts(invitation.receptionDate || receptionEvent?.date || invitation.weddingDate);

  // Mon–Sun 7-column calendar math for Wedding Date month
  const weddingDateParts = parseDateParts(invitation.weddingDate);
  const daysInWeddingMonth = new Date(
    weddingDateParts.year,
    weddingDateParts.monthIndex + 1,
    0
  ).getDate();
  const firstWeekdayMonStart =
    (new Date(weddingDateParts.year, weddingDateParts.monthIndex, 1).getDay() + 6) % 7;

  const dressCodeLabel =
    resolvedConfig.dressCodeSubtitle?.trim() ||
    ceremonyEvent?.dressCode ||
    receptionEvent?.dressCode ||
    (darkSurface ? 'Formal Evening & Heritage Attire' : 'Garden Formal & Festive Attire');
  const dressSwatches = useMemo(() => {
    if (resolvedConfig.dressCodeColors && resolvedConfig.dressCodeColors.length > 0) {
      return resolvedConfig.dressCodeColors.map((hex, i) => ({
        color: hex,
        label: `Attire color ${i + 1}`,
      }));
    }
    return deriveDressCodeSwatches(
      design.backgroundColor,
      design.accentColor,
      design.textColor,
      darkSurface,
      template.sceneVariant
    );
  }, [
    resolvedConfig.dressCodeColors,
    design.backgroundColor,
    design.accentColor,
    design.textColor,
    darkSurface,
    template.sceneVariant,
  ]);

  const effectiveCustomAudioUrl = customAudioUrlProp ?? hydratedCustomAudioUrl;
  const isCustomAudioReady =
    resolvedConfig.musicSource === 'custom' && Boolean(effectiveCustomAudioUrl);
  const isYouTubeAudioReady =
    resolvedConfig.musicSource === 'youtube' && Boolean(resolvedConfig.youtubeVideoId?.trim());
  const resolvedSongTitle =
    isYouTubeAudioReady && resolvedConfig.youtubeTitle?.trim()
      ? resolvedConfig.youtubeTitle.trim()
      : resolvedConfig.musicSource === 'custom' && resolvedConfig.customAudioName?.trim()
        ? resolvedConfig.customAudioName.trim().replace(/\.[^.]+$/, '')
        : activeTrack.title.split('—')[0].trim();

  const startConfiguredMusic = (delayMs = 0) => {
    const volume =
      typeof resolvedConfig.musicVolume === 'number' ? resolvedConfig.musicVolume : 0.75;
    const loop = resolvedConfig.musicLoop !== false;
    const clipStart = resolvedConfig.musicClipStart || 0;
    const clipEnd = resolvedConfig.musicClipEnd || 0;

    if (isYouTubeAudioReady && resolvedConfig.youtubeVideoId) {
      musicEngine
        .playYouTube(resolvedConfig.youtubeVideoId, {
          volume,
          loop,
          delayMs,
          clipStart,
          clipEnd,
        })
        .then((started) => {
          setMusicPlaying(started);
        });
    } else if (isCustomAudioReady && effectiveCustomAudioUrl) {
      musicEngine
        .playCustom(effectiveCustomAudioUrl, resolvedConfig.customAudioId || 'custom-audio', {
          volume,
          loop,
          delayMs,
          clipStart,
          clipEnd,
        })
        .then((started) => {
          setMusicPlaying(started);
        });
    } else {
      musicEngine.play(invitation.musicTrackId || 'canon-harp', {
        volume,
        loop,
        delayMs,
      });
      setMusicPlaying(true);
    }
  };

  const handleOpenInvitation = () => {
    if (isUnveiling || opened) return;

    setClickRippleKey((k) => k + 1);
    musicEngine.playOpenUnveilSound(design.openingStyle || 'envelope-wax');

    if (invitation.musicEnabled) {
      startConfiguredMusic(460);
    }

    setIsUnveiling(true);
    const unveilDurationMs = reducedMotion ? 220 : 820;
    unveilTimerRef.current = window.setTimeout(() => {
      setOpened(true);
      setIsUnveiling(false);
      unveilTimerRef.current = null;
    }, unveilDurationMs);
  };

  const handleToggleMusic = () => {
    if (musicPlaying) {
      const activeMode = musicEngine.getMode();
      if (activeMode === 'custom' || activeMode === 'youtube') {
        musicEngine.pause();
      } else {
        musicEngine.stop();
      }
      setMusicPlaying(false);
    } else {
      startConfiguredMusic(0);
    }
  };

  const toggleEventSelection = (title: string) => {
    setRsvpEvents((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError('');
    if (!rsvpName.trim()) {
      setRsvpError('Please enter your name.');
      return;
    }
    for (const q of customQuestions) {
      if (q.required && !(rsvpCustomAnswers[q.id] || '').trim()) {
        setRsvpError(`Please answer: "${q.label}"`);
        return;
      }
    }
    setRsvpSubmitting(true);
    try {
      const parsedAdditionalNames = rsvpAdditionalNames
        .split(/[\n,]/)
        .map((n) => n.trim())
        .filter(Boolean)
        .slice(0, 15);

      const formattedCustomAnswers: CustomRsvpAnswer[] = customQuestions
        .map((q) => ({
          questionId: q.id,
          questionLabel: q.label,
          answer: (rsvpCustomAnswers[q.id] || '').trim(),
        }))
        .filter((a) => a.answer.length > 0);

      if (onSubmitRsvp) {
        await onSubmitRsvp({
          guestName: rsvpName.trim(),
          guestToken,
          attendance: rsvpAttendance,
          guestCount: rsvpAttendance === 'declined' ? 0 : Math.min(rsvpCount, effectiveMaxGuests),
          attendingEvents: rsvpAttendance === 'declined' ? [] : rsvpEvents,
          dietaryNotes: rsvpDietary.trim(),
          phone: rsvpPhone.trim(),
          additionalGuestNames: rsvpAttendance === 'declined' ? [] : parsedAdditionalNames,
          privateMessage: rsvpPrivateMessage.trim(),
          customAnswers: formattedCustomAnswers,
        });
      }
      setRsvpSubmitted(true);
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Could not save your RSVP. Please try again.');
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWishError('');
    if (!wishName.trim() || !wishMessage.trim()) {
      setWishError('Please share your name and a wedding wish.');
      return;
    }
    setWishSubmitting(true);
    try {
      if (onSubmitWish) {
        await onSubmitWish({
          authorName: wishName.trim(),
          relationship: wishRelation.trim(),
          message: wishMessage.trim(),
        });
      } else {
        setLocalWishes((prev) => [
          {
            id: `local-${Date.now()}`,
            invitationId: invitation.id,
            ownerId: invitation.ownerId,
            published: true,
            authorName: wishName.trim(),
            relationship: wishRelation.trim(),
            message: wishMessage.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setWishMessage('');
      setWishSuccess(true);
      setTimeout(() => setWishSuccess(false), 3500);
    } catch (err) {
      setWishError(err instanceof Error ? err.message : 'Could not post your wish right now.');
    } finally {
      setWishSubmitting(false);
    }
  };

  const handleSuggestWish = () => {
    const nextWish = WISH_SUGGESTIONS[wishSuggestionIdx % WISH_SUGGESTIONS.length];
    setWishMessage(nextWish);
    setWishSuggestionIdx((i) => i + 1);
  };

  const combinedWishes = useMemo(() => {
    const base = wishes.length > 0 ? wishes : localWishes;
    if (base.length > 0) return base;
    if (isPreviewMode) {
      return [
        {
          id: 'sample-w-1',
          invitationId: invitation.id,
          ownerId: invitation.ownerId,
          published: true,
          authorName: 'Aarav & Meera',
          relationship: 'Close Friends',
          message: `Wishing ${brideFirst} and ${groomFirst} a lifetime filled with laughter, patience, and unforgettable adventures together.`,
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          id: 'sample-w-2',
          invitationId: invitation.id,
          ownerId: invitation.ownerId,
          published: true,
          authorName: 'Dr. Kavita Sharma',
          relationship: 'Family Elder',
          message: 'May your home always be warm, peaceful, and blessed with abundance. So thrilled to celebrate with you both!',
          createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        },
      ];
    }
    return [];
  }, [wishes, localWishes, isPreviewMode, invitation.id, invitation.ownerId, brideFirst, groomFirst]);

  const mapsQuery = encodeURIComponent(
    `${invitation.venueName || ''} ${invitation.venueAddress || ''}`.trim() || 'Wedding Venue'
  );
  const resolvedMapsUrl =
    invitation.mapsUrl?.trim() || `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;
  const mapsEmbedUrl = `https://maps.google.com/maps?q=${mapsQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const googleCalendarUrl = useMemo(() => buildGoogleCalendarUrl(invitation), [invitation]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/invite/${invitation.slug}`
      : `/invite/${invitation.slug}`;

  const handleCopyShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `You are warmly invited to the wedding of ${invitation.brideName} & ${invitation.groomName} on ${formatLongDate(
      invitation.weddingDate
    )}. View our wedding invitation: ${shareUrl}`
  )}`;

  const resolvedMode = containerMode || (isPreviewMode ? 'modal' : 'full-page');
  const isCompactMobile = viewportMode === 'mobile';
  const openingHeightClass =
    resolvedMode === 'full-page'
      ? 'min-h-screen'
      : resolvedMode === 'demo-page'
        ? 'min-h-[calc(100vh-44px)]'
        : 'min-h-full h-full';

  const revealMotionProps = reducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.1 },
        transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const },
      };

  const timelineItems = useMemo(() => {
    if (invitation.events && invitation.events.length > 0) {
      return invitation.events;
    }
    return [
      {
        id: 'default-1',
        title: 'Guest Arrival & Welcome Drinks',
        date: invitation.weddingDate,
        time: '10:30 AM',
        venueName: invitation.venueName,
        address: invitation.venueAddress,
        mapsUrl: '',
        dressCode: '',
      },
      {
        id: 'default-2',
        title: 'Wedding Ceremony & Vows',
        date: invitation.weddingDate,
        time: '11:30 AM',
        venueName: invitation.venueName,
        address: invitation.venueAddress,
        mapsUrl: '',
        dressCode: '',
      },
      {
        id: 'default-3',
        title: 'Grand Reception Banquet',
        date: invitation.receptionDate || invitation.weddingDate,
        time: '07:00 PM',
        venueName: invitation.venueName,
        address: invitation.venueAddress,
        mapsUrl: '',
        dressCode: '',
      },
    ];
  }, [invitation.events, invitation.weddingDate, invitation.receptionDate, invitation.venueName, invitation.venueAddress]);

  const outerAmbientBg = darkSurface
    ? `radial-gradient(circle at 50% 0%, ${design.backgroundColor} 0%, #090708 100%)`
    : `linear-gradient(180deg, ${design.backgroundColor} 0%, ${design.accentColor}12 100%)`;

  return (
    <div
      ref={scrollContainerRef}
      className={`@container relative w-full overflow-x-hidden ${!opened ? openingHeightClass : 'min-h-full'}`}
      style={{
        background: outerAmbientBg,
        color: design.textColor,
        fontFamily: design.bodyFont,
      }}
    >
      {/* ==================== ANIMATED OPENING SCREEN (4 DISTINCT UNVEILING ANIMATIONS) ==================== */}
      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="opening-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              transition: { duration: reducedMotion ? 0.18 : 0.32, ease: [0.16, 1, 0.3, 1] },
            }}
            className={`relative w-full ${openingHeightClass} flex items-center justify-center p-4 @xl:p-6 overflow-hidden`}
            style={{ backgroundColor: design.backgroundColor, perspective: '1400px' }}
          >
            {invitation.couplePhoto && (
              <motion.div
                animate={isUnveiling ? { opacity: 0.38, scale: 1.12 } : { opacity: 0.2, scale: 1.05 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 pointer-events-none"
              >
                <img
                  src={invitation.couplePhoto}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover blur-xs"
                />
              </motion.div>
            )}

            {sparklesOn && !reducedMotion && (
              <InvitationAmbientOverlay accentColor={design.accentColor} density="opening" />
            )}

            {/* UNVEILING LAYER A: VELVET CURTAINS */}
            {design.openingStyle === 'velvet-curtains' && (
              <>
                <motion.div
                  initial={{ x: '0%' }}
                  animate={isUnveiling ? { x: '-104%' } : { x: '0%' }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-y-0 left-0 w-1/2 border-r z-10 pointer-events-none"
                  style={{
                    background: `linear-gradient(90deg, ${design.backgroundColor} 0%, ${design.backgroundColor}F2 82%, ${design.accentColor}26 100%)`,
                    borderColor: `${design.accentColor}65`,
                    boxShadow: 'inset -18px 0 36px rgba(0,0,0,0.18)',
                  }}
                />
                <motion.div
                  initial={{ x: '0%' }}
                  animate={isUnveiling ? { x: '104%' } : { x: '0%' }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-y-0 right-0 w-1/2 border-l z-10 pointer-events-none"
                  style={{
                    background: `linear-gradient(270deg, ${design.backgroundColor} 0%, ${design.backgroundColor}F2 82%, ${design.accentColor}26 100%)`,
                    borderColor: `${design.accentColor}65`,
                    boxShadow: 'inset 18px 0 36px rgba(0,0,0,0.18)',
                  }}
                />
              </>
            )}

            {/* UNVEILING LAYER B: EDITORIAL GATE */}
            {design.openingStyle === 'editorial-gate' && (
              <>
                <motion.div
                  initial={{ rotateY: 0 }}
                  animate={isUnveiling ? { rotateY: -102, opacity: 0.35 } : { rotateY: 0, opacity: 0.94 }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'left center',
                    backgroundColor: design.backgroundColor,
                    borderColor: `${design.accentColor}55`,
                  }}
                  className="absolute inset-y-0 left-0 w-1/2 border-r z-10 pointer-events-none shadow-xl"
                >
                  <div
                    className="absolute inset-4 border pointer-events-none opacity-45"
                    style={{ borderColor: design.accentColor }}
                  />
                </motion.div>
                <motion.div
                  initial={{ rotateY: 0 }}
                  animate={isUnveiling ? { rotateY: 102, opacity: 0.35 } : { rotateY: 0, opacity: 0.94 }}
                  transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'right center',
                    backgroundColor: design.backgroundColor,
                    borderColor: `${design.accentColor}55`,
                  }}
                  className="absolute inset-y-0 right-0 w-1/2 border-l z-10 pointer-events-none shadow-xl"
                >
                  <div
                    className="absolute inset-4 border pointer-events-none opacity-45"
                    style={{ borderColor: design.accentColor }}
                  />
                </motion.div>
              </>
            )}

            {/* UNVEILING LAYER C: BOTANICAL VEIL */}
            {design.openingStyle === 'botanical-veil' && (
              <>
                <motion.div
                  initial={{ y: '0%', opacity: 0.72 }}
                  animate={isUnveiling ? { y: '-105%', opacity: 0 } : { y: '0%', opacity: 0.72 }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 top-0 h-1/2 backdrop-blur-xs border-b z-10 pointer-events-none"
                  style={{
                    background: `linear-gradient(180deg, ${design.backgroundColor}EE 0%, ${design.backgroundColor}99 100%)`,
                    borderColor: `${design.accentColor}30`,
                  }}
                />
                <motion.div
                  initial={{ y: '0%', opacity: 0.72 }}
                  animate={isUnveiling ? { y: '105%', opacity: 0 } : { y: '0%', opacity: 0.72 }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 bottom-0 h-1/2 backdrop-blur-xs border-t z-10 pointer-events-none"
                  style={{
                    background: `linear-gradient(0deg, ${design.backgroundColor}EE 0%, ${design.backgroundColor}99 100%)`,
                    borderColor: `${design.accentColor}30`,
                  }}
                />
              </>
            )}

            {/* Celebratory Shimmer Sparkle Burst on Click */}
            {isUnveiling && !reducedMotion && (
              <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const dist = idx % 2 === 0 ? 125 : 95;
                  return (
                    <motion.span
                      key={deg}
                      initial={{ opacity: 0.95, scale: 0.3, x: 0, y: 0 }}
                      animate={{
                        opacity: 0,
                        scale: 1.25,
                        x: Math.cos(rad) * dist,
                        y: Math.sin(rad) * dist,
                        rotate: deg + 45,
                      }}
                      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: idx % 2 === 0 ? design.accentColor : '#F5D693',
                        boxShadow: `0 0 12px ${design.accentColor}`,
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Opening Invitation Card */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={
                isUnveiling
                  ? design.openingStyle === 'envelope-wax'
                    ? { opacity: 0, y: -56, scale: 1.04 }
                    : design.openingStyle === 'velvet-curtains'
                      ? { opacity: 0, scale: 0.88, y: -12 }
                      : design.openingStyle === 'botanical-veil'
                        ? { opacity: 0, scale: 1.12, filter: 'blur(8px)' }
                        : { opacity: 0, scale: 1.1, y: -6 }
                  : { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
              }
              transition={{
                duration: isUnveiling ? (reducedMotion ? 0.2 : 0.74) : 0.55,
                delay: isUnveiling && design.openingStyle === 'envelope-wax' ? 0.14 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative z-20 max-w-md @xl:max-w-lg w-full px-8 py-9 @xl:px-14 @xl:py-12 text-center border shadow-2xl overflow-hidden rounded-2xl"
              style={{
                backgroundColor: design.backgroundColor,
                borderColor: `${design.accentColor}70`,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Theme-matched repeating subtle texture inside Cover Card */}
              <CanvasTextureLayer
                texture={template.texture}
                darkSurface={darkSurface}
                accentColor={design.accentColor}
              />

              {/* Theme-matched transparent PNG corner accents in logical empty pockets with gentle motion */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -left-1 top-2 w-14 h-28 @xl:w-18 @xl:h-44 overflow-hidden z-0"
                style={{
                  transform: reducedMotion
                    ? undefined
                    : `translate3d(${(decorMotion.x * 0.5).toFixed(1)}px, ${(decorMotion.y * 0.25).toFixed(1)}px, 0)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <img
                  src={decorativePack.src}
                  alt=""
                  draggable={false}
                  className={`w-full h-full object-contain object-left-top ${
                    reducedMotion ? '' : 'animate-decor-breeze-a'
                  }`}
                  style={{ opacity: decorativePack.opacity * 0.82, filter: decorativePack.filter }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-1 bottom-2 w-14 h-28 @xl:w-18 @xl:h-44 overflow-hidden z-0"
                style={{
                  transform: reducedMotion
                    ? undefined
                    : `translate3d(${(-decorMotion.x * 0.5).toFixed(1)}px, ${(-decorMotion.y * 0.25).toFixed(1)}px, 0)`,
                  transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <img
                  src={decorativePack.src}
                  alt=""
                  draggable={false}
                  className={`w-full h-full object-contain object-left-bottom -scale-x-100 ${
                    reducedMotion ? '' : 'animate-decor-breeze-b'
                  }`}
                  style={{ opacity: decorativePack.opacity * 0.82, filter: decorativePack.filter }}
                />
              </div>

              {/* Inner Double-Hairline Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2.5 rounded-xl border opacity-55 z-0"
                style={{ borderColor: `${design.accentColor}60` }}
              />

              {design.openingStyle === 'envelope-wax' && (
                <motion.div
                  initial={{ rotateX: 0 }}
                  animate={isUnveiling ? { rotateX: -168, opacity: 0.25 } : { rotateX: 0, opacity: 1 }}
                  transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'top center',
                    clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                    background: `linear-gradient(180deg, ${design.accentColor}26 0%, ${design.accentColor}0D 100%)`,
                  }}
                  className="absolute inset-x-0 top-0 h-20 @xl:h-24 pointer-events-none z-10 border-b"
                />
              )}

              <CornerFiligree style={design.ornamentStyle} color={design.accentColor} />

              <div className="relative z-10">
              {design.openingStyle === 'envelope-wax' ? (
                <motion.div
                  animate={
                    isUnveiling
                      ? { scale: 1.35, opacity: 0, y: -14, rotate: -12 }
                      : { scale: 1, opacity: 1, y: 0, rotate: 0 }
                  }
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-20 mx-auto mb-4 @xl:mb-5 w-14 h-14 rounded-full flex items-center justify-center border-2 font-editorial text-xs @xl:text-sm tracking-widest shadow-md"
                  style={{
                    background: `radial-gradient(circle at 32% 28%, ${design.accentColor}EE 0%, ${design.accentColor} 70%)`,
                    borderColor: `${design.backgroundColor}B0`,
                    color: '#FFFFFF',
                  }}
                >
                  {initials}
                </motion.div>
              ) : (
                <div className="mb-3.5 @xl:mb-4">
                  <OrnamentHeader
                    style={design.ornamentStyle}
                    color={design.accentColor}
                    size={isCompactMobile ? 'sm' : 'md'}
                    initials={initials}
                  />
                </div>
              )}

              <p
                className="text-[10px] @xl:text-xs tracking-[0.2em] uppercase mb-2.5 @xl:mb-3 px-2"
                style={{ color: mutedText }}
              >
                {resolvedConfig.envelopeGreeting?.trim() || template.culturalGreeting}
              </p>

              <h1
                className="text-[2rem] @xl:text-5xl leading-[1.1] mb-2.5 @xl:mb-3 break-words"
                style={{ fontFamily: design.headingFont, color: design.textColor }}
              >
                {primaryShortName}{' '}
                <span className="italic" style={{ color: design.accentColor }}>
                  &amp;
                </span>{' '}
                {secondaryShortName}
              </h1>

              <p
                className="text-xs @xl:text-sm tracking-[0.14em] uppercase tabular-nums mb-5 @xl:mb-6"
                style={{ color: mutedText }}
              >
                {formatLongDate(invitation.weddingDate)}
              </p>

              {guestNameGreeting && (
                <div
                  className="mb-5 @xl:mb-6 py-2.5 px-3.5 @xl:py-3 @xl:px-4 border text-sm"
                  style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                >
                  <p className="text-[10px] @xl:text-xs uppercase tracking-widest mb-0.5" style={{ color: mutedText }}>
                    Specially Invited
                  </p>
                  <p className="font-medium text-sm @xl:text-base" style={{ color: design.textColor }}>
                    Dear {guestNameGreeting}
                  </p>
                  {guestPersonalGreeting && (
                    <p className="text-xs mt-1.5 italic leading-relaxed" style={{ color: mutedText }}>
                      &ldquo;{guestPersonalGreeting}&rdquo;
                    </p>
                  )}
                </div>
              )}

              <motion.button
                type="button"
                onClick={handleOpenInvitation}
                disabled={isUnveiling}
                whileHover={isUnveiling ? undefined : { scale: 1.03, y: -1.5 }}
                whileTap={isUnveiling ? undefined : { scale: 0.94, y: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                className="relative overflow-hidden w-full @xl:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 @xl:py-3.5 rounded-full text-xs @xl:text-sm font-medium tracking-wider uppercase cursor-pointer shadow-md hover:shadow-lg transition-shadow"
                style={{
                  backgroundColor: design.accentColor,
                  color: '#FFFFFF',
                }}
              >
                {clickRippleKey > 0 && (
                  <motion.span
                    key={clickRippleKey}
                    initial={{ scale: 0, opacity: 0.55 }}
                    animate={{ scale: 3.2, opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-white/55 pointer-events-none"
                  />
                )}
                <span className="relative z-10">
                  {isUnveiling ? 'Unveiling Invitation…' : 'Open Invitation'}
                </span>
              </motion.button>

              {invitation.musicEnabled && (
                <p className="text-[10px] @xl:text-[11px] mt-3.5 @xl:mt-4" style={{ color: mutedText }}>
                  Includes gentle unveiling chime &amp; music ({resolvedSongTitle})
                </p>
              )}
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="invitation-body"
            initial={
              reducedMotion
                ? { opacity: 0 }
                : design.openingStyle === 'envelope-wax'
                  ? { opacity: 0, y: 28, scale: 0.98 }
                  : design.openingStyle === 'velvet-curtains'
                    ? { opacity: 0, scale: 1.04 }
                    : design.openingStyle === 'botanical-veil'
                      ? { opacity: 0, scale: 0.96, filter: 'blur(6px)' }
                      : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: reducedMotion ? 0.2 : 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="w-full relative @2xl:py-6 @2xl:px-4"
          >
            {/* Optional Celebratory Sparkles & Petals */}
            {sparklesOn && !reducedMotion && (
              <InvitationAmbientOverlay
                accentColor={design.accentColor}
                density="normal"
                fixedViewport={resolvedMode !== 'modal'}
              />
            )}

            {/* Persistent Floating Spinning Vinyl / CD Music Player + Sparkles Toggle */}
            <SpinningMusicPlayer
              musicEnabled={invitation.musicEnabled}
              musicPlaying={musicPlaying}
              onToggleMusic={handleToggleMusic}
              songTitle={resolvedSongTitle}
              sparklesOn={sparklesOn}
              onToggleSparkles={() => setSparklesOn((v) => !v)}
              accentColor={design.accentColor}
              darkSurface={darkSurface}
              inModalPreview={resolvedMode === 'modal'}
              reducedMotion={reducedMotion}
            />

            {/* ==================== UNIFIED CHUNGDOI CARD CANVAS (480px MOBILE / 900px DESKTOP) ==================== */}
            {template.id === 'mahal-pink' || template.sceneVariant === 'mahal-pink' ? (
              <MahalPinkTemplateView
                invitation={invitation}
                resolvedConfig={resolvedConfig}
                heroOpeningWords={heroOpeningWords}
                guestNameGreeting={guestNameGreeting}
                guestPersonalGreeting={guestPersonalGreeting}
                isPreviewMode={isPreviewMode}
                reducedMotion={reducedMotion}
                decorMotion={decorMotion}
                groomFirst={groomFirst}
                brideFirst={brideFirst}
                groomFull={invitation.groomName}
                brideFull={invitation.brideName}
                primaryBirthOrder={primaryBirthOrder}
                secondaryBirthOrder={secondaryBirthOrder}
                showBirthOrderBadges={showBirthOrderBadges}
                groomFamilyDisplay={groomFamilyDisplay}
                brideFamilyDisplay={brideFamilyDisplay}
                weddingDateParts={weddingDateParts}
                ceremonyDateParts={ceremonyDateParts}
                receptionDateParts={receptionDateParts}
                daysInWeddingMonth={daysInWeddingMonth}
                firstWeekdayMonStart={firstWeekdayMonStart}
                ceremonyEvent={ceremonyEvent}
                receptionEvent={receptionEvent}
                timelineItems={timelineItems}
                weddingCountdown={weddingCountdown}
                countdown={countdown}
                googleCalendarUrl={googleCalendarUrl}
                mapsEmbedUrl={mapsEmbedUrl}
                mapsSearchUrl={resolvedMapsUrl}
                galleryPhotos={resolvedGalleryPhotos}
                galleryLayout={resolvedGalleryLayout}
                dressCodeLabel={dressCodeLabel}
                dressSwatches={dressSwatches}
                wishName={wishName}
                setWishName={setWishName}
                wishMessage={wishMessage}
                setWishMessage={setWishMessage}
                wishSubmitting={wishSubmitting}
                wishError={wishError}
                wishSuccess={wishSuccess}
                onWishSubmit={handleWishSubmit}
                onSuggestWish={handleSuggestWish}
                combinedWishes={combinedWishes}
                formatWishDate={formatWishDate}
                rsvpSubmitted={rsvpSubmitted}
                rsvpName={rsvpName}
                setRsvpName={setRsvpName}
                rsvpAttendance={rsvpAttendance}
                setRsvpAttendance={setRsvpAttendance}
                rsvpCount={rsvpCount}
                setRsvpCount={setRsvpCount}
                effectiveMaxGuests={effectiveMaxGuests}
                rsvpError={rsvpError}
                rsvpSubmitting={rsvpSubmitting}
                onRsvpSubmit={handleRsvpSubmit}
                onOpenRsvp={() => setRsvpModalOpen(true)}
                copiedLink={copiedLink}
                onCopyLink={handleCopyShare}
                whatsappShareHref={whatsappShareHref}
                onOpenInstaStory={() => setInstaStoryOpen(true)}
              />
            ) : (
            <article
              className="relative w-full max-w-[480px] @2xl:max-w-[900px] mx-auto overflow-hidden @2xl:border @2xl:shadow-2xl"
              style={
                {
                  '--st-w': 'min(100vw, 480px)',
                  backgroundColor: design.backgroundColor,
                  borderColor: subtleBorder,
                } as React.CSSProperties
              }
            >
              {/* Full-Height Seamless Repeating Background Texture */}
              <CanvasTextureLayer
                texture={template.texture}
                darkSurface={darkSurface}
                accentColor={design.accentColor}
              />

              {/* ==================== SECTION 1: HERO / SAVE THE DATE ==================== */}
              <section className="relative z-10 w-full">
                {template.sceneVariant ? (
                  <ChungDoiArtwork
                    variant={template.sceneVariant}
                    brideFirst={primaryShortName}
                    groomFirst={secondaryShortName}
                    brideFull={primaryFullName}
                    groomFull={secondaryFullName}
                    dateLabel={formatLongDate(invitation.weddingDate)}
                    venueName={invitation.venueName}
                    couplePhoto={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                    headingFont={design.headingFont}
                    bodyFont={design.bodyFont}
                    accentColor={design.accentColor}
                    textColor={design.textColor}
                    backgroundColor={design.backgroundColor}
                    greeting={
                      resolvedConfig.openingWordsMode === 'custom' && resolvedConfig.openingWordsCustom.trim()
                        ? resolvedConfig.openingWordsCustom.trim()
                        : ''
                    }
                    guestNameGreeting={guestNameGreeting}
                    showHeroPhoto={resolvedConfig.showHeroPhoto}
                    heroPhotoFit={resolvedConfig.heroPhotoFit}
                    heroPhotoPosition={resolvedConfig.heroPhotoPosition}
                    mode="hero"
                  />
                ) : design.layoutVariant === 'full-bleed-cinematic' ? (
                  <div
                    className="relative w-full aspect-[441/683] @2xl:aspect-[441/500] max-h-[760px] flex items-center justify-center text-center px-6 py-14 overflow-hidden"
                    style={{
                      background:
                        resolvedConfig.showHeroPhoto === false
                          ? `radial-gradient(circle at 50% 35%, ${design.accentColor}66 0%, #1C1917 85%)`
                          : '#141210',
                    }}
                  >
                    {resolvedConfig.showHeroPhoto !== false && (
                      <img
                        src={invitation.couplePhoto || design.backgroundImage || template.sampleCouple.couplePhoto}
                        alt={`${invitation.brideName} and ${invitation.groomName}`}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full ${
                          resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain' : 'object-cover'
                        }`}
                        style={{
                          objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/42 to-black/32" />
                    <div className="relative z-10 max-w-xl mx-auto text-white">
                      <p className="text-[11px] @2xl:text-xs tracking-[0.28em] uppercase text-white/85 mb-3">
                        {heroOpeningWords}
                      </p>
                      <OrnamentHeader
                        style={design.ornamentStyle}
                        color="#F5E6C8"
                        size={isCompactMobile ? 'sm' : 'md'}
                        initials={initials}
                      />
                      {guestNameGreeting && (
                        <p className="text-xs @2xl:text-sm text-amber-100 mt-3 mb-1">
                          Warmly welcoming {guestNameGreeting}
                        </p>
                      )}
                      <h1
                        className="text-4xl @2xl:text-6xl leading-[1.08] mt-3 mb-4 break-words"
                        style={{ fontFamily: design.headingFont }}
                      >
                        {primaryShortName}
                        <span
                          className="block text-3xl @2xl:text-4xl italic my-1 text-amber-200"
                          style={{ fontFamily: "'Alex Brush', cursive" }}
                        >
                          &amp;
                        </span>
                        {secondaryShortName}
                      </h1>
                      <p className="text-xs @2xl:text-sm tracking-[0.2em] uppercase text-white/90 tabular-nums">
                        {formatLongDate(invitation.weddingDate)}
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Unified Proportional Hero Plate for Arch Royal, Mihrab, Botanical, Art Deco, Editorial Split, Postcard, Oval, Minimal, Calendar, Polaroid */
                  <div className="relative w-full min-h-[540px] @2xl:min-h-[680px] flex flex-col items-center justify-between text-center px-6 @2xl:px-14 py-12 @2xl:py-16 overflow-hidden">
                    <CornerFiligree style={design.ornamentStyle} color={design.accentColor} />
                    <MirroredSideOrnaments
                      color={design.accentColor}
                      parallaxY={decorMotion.y * 0.65}
                      variant={sideOrnamentVariant}
                    />

                    <div className="relative z-10">
                      <p
                        className="text-[10px] @2xl:text-xs tracking-[0.28em] uppercase mb-3"
                        style={{ color: design.accentColor }}
                      >
                        {heroOpeningWords}
                      </p>
                      <OrnamentHeader
                        style={design.ornamentStyle}
                        color={design.accentColor}
                        size={isCompactMobile ? 'sm' : 'md'}
                        initials={initials}
                      />
                      {guestNameGreeting && (
                        <p className="text-xs @2xl:text-sm font-medium mt-3" style={{ color: design.accentColor }}>
                          Dear {guestNameGreeting}
                        </p>
                      )}
                    </div>

                    {/* Signature Framed Couple Portrait */}
                    {resolvedConfig.showHeroPhoto !== false && (
                      <div className="relative z-10 my-7 @2xl:my-9 flex justify-center w-full">
                        {design.layoutVariant === 'arch-royal' || design.layoutVariant === 'islamic-mihrab' ? (
                          <div
                            className="w-56 @2xl:w-72 aspect-[3/4] overflow-hidden border-2 p-1.5 shadow-xl"
                            style={{
                              borderColor: design.accentColor,
                              borderTopLeftRadius: design.layoutVariant === 'islamic-mihrab' ? '55% 42%' : '999px',
                              borderTopRightRadius: design.layoutVariant === 'islamic-mihrab' ? '55% 42%' : '999px',
                            }}
                          >
                            <img
                              src={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                              alt={`${invitation.brideName} and ${invitation.groomName}`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full ${
                                resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain bg-stone-900/5' : 'object-cover'
                              }`}
                              style={{
                                borderTopLeftRadius: design.layoutVariant === 'islamic-mihrab' ? '52% 40%' : '999px',
                                borderTopRightRadius: design.layoutVariant === 'islamic-mihrab' ? '52% 40%' : '999px',
                                objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                              }}
                            />
                          </div>
                        ) : design.layoutVariant === 'oval-cameo' ? (
                          <div
                            className="w-52 @2xl:w-68 aspect-[3/4] rounded-full overflow-hidden border-2 p-1.5 shadow-xl"
                            style={{ borderColor: design.accentColor }}
                          >
                            <img
                              src={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                              alt={`${invitation.brideName} and ${invitation.groomName}`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full rounded-full ${
                                resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain bg-stone-900/5' : 'object-cover'
                              }`}
                              style={{
                                objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                              }}
                            />
                          </div>
                        ) : design.layoutVariant === 'art-deco-gatsby' ? (
                          <div
                            className="my-5 w-40 h-40 @2xl:w-52 @2xl:h-52 rotate-45 overflow-hidden border-2 p-1.5 shadow-xl"
                            style={{ borderColor: design.accentColor }}
                          >
                            <img
                              src={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                              alt={`${invitation.brideName} and ${invitation.groomName}`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full -rotate-45 scale-150 ${
                                resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain' : 'object-cover'
                              }`}
                              style={{
                                objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                              }}
                            />
                          </div>
                        ) : design.layoutVariant === 'polaroid-journal' || design.layoutVariant === 'postcard-stamp' ? (
                          <div className="bg-white p-2.5 pb-7 shadow-xl max-w-[260px] @2xl:max-w-[320px] w-full -rotate-1 border border-stone-200">
                            <div className="aspect-[3/4] overflow-hidden">
                              <img
                                src={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                                alt={`${invitation.brideName} and ${invitation.groomName}`}
                                referrerPolicy="no-referrer"
                                className={`w-full h-full ${
                                  resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain bg-stone-100' : 'object-cover'
                                }`}
                                style={{
                                  objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                                }}
                              />
                            </div>
                            <p
                              className="text-lg text-stone-800 mt-3"
                              style={{ fontFamily: design.headingFont }}
                            >
                              {brideFirst} &amp; {groomFirst}
                            </p>
                          </div>
                        ) : (
                          <div
                            className="w-60 @2xl:w-80 aspect-[3/4] overflow-hidden border-2 p-2 shadow-xl"
                            style={{ borderColor: `${design.accentColor}85`, backgroundColor: cardBg }}
                          >
                            <img
                              src={invitation.couplePhoto || template.sampleCouple.couplePhoto}
                              alt={`${invitation.brideName} and ${invitation.groomName}`}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full ${
                                resolvedConfig.heroPhotoFit === 'contain' ? 'object-contain bg-stone-900/5' : 'object-cover'
                              }`}
                              style={{
                                objectPosition: `${resolvedConfig.heroPhotoPosition?.x ?? 50}% ${resolvedConfig.heroPhotoPosition?.y ?? 35}%`,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="relative z-10">
                      <h1
                        className="text-4xl @2xl:text-6xl leading-[1.08] tracking-wide break-words"
                        style={{ fontFamily: design.headingFont, color: design.textColor }}
                      >
                        {primaryShortName}
                        <span
                          className="mx-3 text-3xl @2xl:text-5xl inline-block align-middle"
                          style={{ fontFamily: "'Alex Brush', cursive", color: design.accentColor }}
                        >
                          &amp;
                        </span>
                        {secondaryShortName}
                      </h1>
                      <p
                        className="text-xs @2xl:text-sm tracking-[0.2em] uppercase tabular-nums mt-3.5"
                        style={{ color: mutedText }}
                      >
                        {formatLongDate(invitation.weddingDate)}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* ==================== SECTION 2: CEREMONY INFO ==================== */}
              <motion.section
                {...revealMotionProps}
                className="relative z-10 pt-5 pb-12 @2xl:pt-7 @2xl:pb-16 px-6 @2xl:px-32 text-center"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="diagonal-tr-bl"
                  motion={decorMotion}
                  depth={0.95}
                  reducedMotion={reducedMotion}
                />

                <div className="relative z-10 max-w-[620px] mx-auto">
                  <ThemedSectionDivider
                    ornamentStyle={design.ornamentStyle}
                    color={design.accentColor}
                    initials={initials}
                  />

                  <h2
                    className="text-2xl @2xl:text-4xl tracking-[0.16em] uppercase mt-5 mb-7 @2xl:mb-9"
                    style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                  >
                    {resolvedConfig.ceremonyHeading?.trim() || 'Ceremony Info'}
                  </h2>

                  {/* 3-Column Structured Family Announcement Subgrid (Parents + Addresses) */}
                  {resolvedConfig.showFamily && (
                    <div className="max-w-xl mx-auto grid grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] gap-4 @2xl:gap-7 items-start mb-8 @2xl:mb-10">
                      {(isBrideFirstOrder
                        ? [
                            { label: "Bride's Family", data: brideFamilyDisplay },
                            { label: "Groom's Family", data: groomFamilyDisplay },
                          ]
                        : [
                            { label: "Groom's Family", data: groomFamilyDisplay },
                            { label: "Bride's Family", data: brideFamilyDisplay },
                          ]
                      ).map((fam, idx) => (
                        <React.Fragment key={fam.label}>
                          {idx === 1 && (
                            <div
                              aria-hidden="true"
                              className="w-px h-full min-h-[60px] mx-auto"
                              style={{ backgroundColor: subtleBorder }}
                            />
                          )}
                          <div className="text-center px-1 space-y-1">
                            <p
                              className="text-[10px] @2xl:text-xs tracking-[0.2em] uppercase mb-1.5 font-medium"
                              style={{ color: design.accentColor }}
                            >
                              {fam.label}
                            </p>
                            {fam.data.lines.map((line, lIdx) => (
                              <p
                                key={lIdx}
                                className="text-sm @2xl:text-base font-medium leading-snug break-words"
                                style={{ fontFamily: sectionHeadingFont, color: design.textColor }}
                              >
                                {line}
                              </p>
                            ))}
                            {fam.data.address && (
                              <p
                                className="text-[11px] @2xl:text-xs leading-relaxed pt-1 break-words"
                                style={{ color: mutedText }}
                              >
                                {fam.data.address}
                              </p>
                            )}
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  {/* Tracked Uppercase Announcement + Flourish */}
                  {resolvedConfig.showAnnouncement && (
                    <>
                      <p
                        className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase max-w-lg mx-auto leading-relaxed"
                        style={{ color: mutedText }}
                      >
                        We Joyfully Announce the Wedding of Our Children
                      </p>

                      {invitation.introduction && (
                        <p
                          className="text-xs @2xl:text-sm leading-relaxed max-w-xl mx-auto mt-3.5 italic"
                          style={{ color: mutedText }}
                        >
                          {invitation.introduction}
                        </p>
                      )}
                    </>
                  )}

                  {/* Stacked Full Couple Names with Optional Birth Order Labels */}
                  <div className="relative py-6 @2xl:py-8 my-3">
                    <div className="relative z-10">
                      {showBirthOrderBadges && primaryBirthOrder && (
                        <p
                          className="text-[10px] @2xl:text-xs tracking-[0.22em] uppercase mb-1"
                          style={{ color: design.accentColor }}
                        >
                          {primaryBirthOrder}
                        </p>
                      )}
                      <p
                        className="text-3xl @2xl:text-5xl leading-tight break-words"
                        style={{ fontFamily: design.headingFont, color: design.textColor }}
                      >
                        {primaryFullName}
                      </p>
                      <p
                        className="text-3xl @2xl:text-4xl my-1 leading-none"
                        style={{ fontFamily: "'Alex Brush', cursive", color: design.accentColor }}
                      >
                        &amp;
                      </p>
                      {showBirthOrderBadges && secondaryBirthOrder && (
                        <p
                          className="text-[10px] @2xl:text-xs tracking-[0.22em] uppercase mb-1"
                          style={{ color: design.accentColor }}
                        >
                          {secondaryBirthOrder}
                        </p>
                      )}
                      <p
                        className="text-3xl @2xl:text-5xl leading-tight break-words"
                        style={{ fontFamily: design.headingFont, color: design.textColor }}
                      >
                        {secondaryFullName}
                      </p>
                    </div>
                  </div>

                  {/* Ceremony Event Details + Editorial Date Lockup */}
                  <div
                    className="max-w-md mx-auto py-5 px-4 rounded-xl border"
                    style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                  >
                    <p
                      className="text-xs @2xl:text-sm tracking-[0.18em] uppercase font-medium"
                      style={{ color: design.accentColor }}
                    >
                      {ceremonyEvent?.title || 'Wedding Ceremony'}
                    </p>
                    <p className="text-xs @2xl:text-sm mt-1" style={{ color: mutedText }}>
                      {ceremonyEvent?.venueName || invitation.venueName}
                    </p>
                    <p
                      className="text-[11px] @2xl:text-xs tracking-[0.2em] uppercase mt-3 tabular-nums"
                      style={{ color: design.textColor }}
                    >
                      AT {formatTimeDisplay(ceremonyEvent?.time || '11:00 AM', resolvedConfig.timeFormat)} &nbsp;|&nbsp; {ceremonyDateParts.weekday}
                    </p>

                    <EditorialDateLockup
                      dayPadded={ceremonyDateParts.dayPadded}
                      monthUpper={ceremonyDateParts.monthUpper}
                      year={ceremonyDateParts.year}
                      headingFont={sectionHeadingFont}
                      accentColor={design.accentColor}
                      textColor={design.textColor}
                      subtleBorder={subtleBorder}
                    />
                  </div>

                  {/* Live Real-Time Wedding Ceremony Countdown (Toggleable via showWeddingCountdown) */}
                  {resolvedConfig.showWeddingCountdown && (
                    <div className="max-w-lg mx-auto mt-6">
                      <p
                        className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase mb-3"
                        style={{ color: mutedText }}
                      >
                        {weddingCountdown.past ? 'Celebrating Our Wedding' : 'Wedding Countdown'}
                      </p>
                      <div className="grid grid-cols-4 gap-2 @2xl:gap-4">
                        {[
                          { label: 'Days', val: weddingCountdown.days },
                          { label: 'Hours', val: weddingCountdown.hours },
                          { label: 'Min', val: weddingCountdown.minutes },
                          { label: 'Sec', val: weddingCountdown.seconds },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="py-3 px-1 @2xl:py-4 rounded-xl border"
                            style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                          >
                            <div
                              className="text-2xl @2xl:text-4xl font-semibold tabular-nums leading-none"
                              style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                            >
                              {String(item.val).padStart(2, '0')}
                            </div>
                            <div
                              className="text-[9px] @2xl:text-[11px] uppercase tracking-widest mt-1.5"
                              style={{ color: mutedText }}
                            >
                              {item.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.section>

              {/* ==================== SECTION 3: UPGRADED PHOTO GALLERY (3D COVERFLOW DEFAULT) ==================== */}
              {resolvedConfig.showGallery && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-11 @2xl:py-14 px-2 @2xl:px-24"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="right-mid"
                  motion={decorMotion}
                  depth={0.8}
                  reducedMotion={reducedMotion}
                />

                <div className="relative z-10">
                  <div className="mb-6">
                    <ThemedSectionDivider
                      ornamentStyle={design.ornamentStyle}
                      color={design.accentColor}
                      initials={initials}
                    />
                  </div>

                  <PhotoGallerySection
                    photos={resolvedGalleryPhotos}
                    layout={resolvedGalleryLayout}
                    headingFont={sectionHeadingFont}
                    accentColor={design.accentColor}
                    textColor={design.textColor}
                    mutedText={mutedText}
                    subtleBorder={subtleBorder}
                    darkSurface={darkSurface}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 4: RECEPTION INFO, COUNTDOWN & HEART-MARKED CALENDAR ==================== */}
              {resolvedConfig.showReception && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-12 @2xl:py-16 px-6 @2xl:px-32 text-center"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="left-mid"
                  motion={decorMotion}
                  depth={-0.9}
                  reducedMotion={reducedMotion}
                />

                <div className="relative z-10 max-w-[620px] mx-auto">
                <ThemedSectionDivider
                  ornamentStyle={design.ornamentStyle}
                  color={design.accentColor}
                  initials={initials}
                />

                <h2
                  className="text-2xl @2xl:text-4xl tracking-[0.16em] uppercase mt-5 mb-2"
                  style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                >
                  {resolvedConfig.receptionHeading?.trim() || 'Reception Info'}
                </h2>
                <p className="text-xs @2xl:text-sm mb-3" style={{ color: mutedText }}>
                  {resolvedConfig.partyType === 'engagement'
                    ? 'The engagement celebration will take place at:'
                    : resolvedConfig.partyType === 'celebration'
                      ? 'The celebration party will take place at:'
                      : 'The reception will take place at:'}
                </p>
                <p
                  className="text-[11px] @2xl:text-xs tracking-[0.2em] uppercase tabular-nums"
                  style={{ color: design.textColor }}
                >
                  AT {formatTimeDisplay(resolvedConfig.receptionTime || receptionEvent?.time || '07:00 PM', resolvedConfig.timeFormat)} &nbsp;|&nbsp; {receptionDateParts.weekday}
                </p>

                <EditorialDateLockup
                  dayPadded={receptionDateParts.dayPadded}
                  monthUpper={receptionDateParts.monthUpper}
                  year={receptionDateParts.year}
                  headingFont={sectionHeadingFont}
                  accentColor={design.accentColor}
                  textColor={design.textColor}
                  subtleBorder={subtleBorder}
                />

                {/* Live Real-Time Countdown */}
                {resolvedConfig.showCountdown && (
                <div className="max-w-lg mx-auto mt-5 mb-8">
                  <p
                    className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase mb-3.5"
                    style={{ color: mutedText }}
                  >
                    {countdown.past ? 'Celebrating Our Marriage' : 'Counting Down to Forever'}
                  </p>
                  <div className="grid grid-cols-4 gap-2 @2xl:gap-4">
                    {[
                      { label: 'Days', val: countdown.days },
                      { label: 'Hours', val: countdown.hours },
                      { label: 'Min', val: countdown.minutes },
                      { label: 'Sec', val: countdown.seconds },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="py-3 px-1 @2xl:py-4 rounded-xl border"
                        style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                      >
                        <div
                          className="text-2xl @2xl:text-4xl font-semibold tabular-nums leading-none"
                          style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                        >
                          {String(item.val).padStart(2, '0')}
                        </div>
                        <div
                          className="text-[9px] @2xl:text-[11px] uppercase tracking-widest mt-1.5"
                          style={{ color: mutedText }}
                        >
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {/* Two-Column Welcome & Reception Time Highlights */}
                {resolvedConfig.showWelcomeReceptionTimes && (
                <div className="max-w-md mx-auto grid grid-cols-2 gap-3 @2xl:gap-6 mb-8">
                  <div
                    className="py-3.5 px-3 rounded-xl border"
                    style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                  >
                    <p
                      className="text-[10px] tracking-[0.22em] uppercase mb-1"
                      style={{ color: design.accentColor }}
                    >
                      Welcome
                    </p>
                    <p className="text-sm @2xl:text-base font-medium tabular-nums">
                      {formatTimeDisplay(
                        resolvedConfig.welcomeTime || welcomeEvent?.time?.split('–')[0]?.trim() || '5:30 PM',
                        resolvedConfig.timeFormat
                      )}
                    </p>
                  </div>
                  <div
                    className="py-3.5 px-3 rounded-xl border"
                    style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                  >
                    <p
                      className="text-[10px] tracking-[0.22em] uppercase mb-1"
                      style={{ color: design.accentColor }}
                    >
                      Reception
                    </p>
                    <p className="text-sm @2xl:text-base font-medium tabular-nums">
                      {formatTimeDisplay(
                        resolvedConfig.receptionStartTime || receptionEvent?.time?.split('–')[0]?.trim() || '7:00 PM',
                        resolvedConfig.timeFormat
                      )}
                    </p>
                  </div>
                </div>
                )}

                {/* Framed Monthly Calendar (Mon–Sun) with Heart-Highlighted Wedding Date */}
                <div
                  className="relative max-w-sm mx-auto p-5 @2xl:p-7 rounded-2xl border shadow-sm"
                  style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                >
                  <CornerFiligree style={design.ornamentStyle} color={design.accentColor} />
                  <p
                    className="text-sm @2xl:text-base tracking-[0.2em] uppercase mb-4"
                    style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                  >
                    {weddingDateParts.monthLong} {weddingDateParts.year}
                  </p>
                  <div className="grid grid-cols-7 gap-y-2 text-[11px] @2xl:text-xs tabular-nums">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                      <span
                        key={d}
                        className="text-[10px] uppercase tracking-wider opacity-60 pb-1 font-medium"
                      >
                        {d}
                      </span>
                    ))}
                    {Array.from({ length: firstWeekdayMonStart }, (_, i) => (
                      <span key={`pad-${i}`} aria-hidden="true" />
                    ))}
                    {Array.from({ length: daysInWeddingMonth }, (_, i) => i + 1).map((day) => {
                      const isWeddingDay = day === weddingDateParts.dayNum;
                      return (
                        <div key={day} className="flex items-center justify-center h-8 @2xl:h-9">
                          {isWeddingDay ? (
                            <span
                              className="relative inline-flex items-center justify-center w-9 h-9"
                              aria-label={`Wedding date: ${weddingDateParts.monthLong} ${day}`}
                            >
                              <Heart
                                className="w-8 h-8 @2xl:w-9 @2xl:h-9 drop-shadow-sm"
                                style={{ color: design.accentColor, fill: design.accentColor }}
                              />
                              <span className="absolute inset-0 flex items-center justify-center text-[11px] @2xl:text-xs font-bold text-white -mt-0.5">
                                {day}
                              </span>
                            </span>
                          ) : (
                            <span className="opacity-85">{day}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Underlined Add to Calendar Link */}
                <div className="mt-5">
                  <a
                    href={googleCalendarUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs @2xl:text-sm font-medium underline underline-offset-4 transition-opacity hover:opacity-75"
                    style={{ color: design.accentColor }}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Add to Calendar
                  </a>
                </div>
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 5: RSVP CALL-TO-ACTION ==================== */}
              {resolvedConfig.showRsvp && (
              <motion.section
                id="rsvp"
                {...revealMotionProps}
                className="relative z-10 py-10 @2xl:py-12 px-6 @2xl:px-32 text-center"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="bottom-right"
                  motion={decorMotion}
                  depth={0.75}
                  reducedMotion={reducedMotion}
                />
                <div
                  className="relative z-10 max-w-lg mx-auto py-8 px-6 rounded-2xl border"
                  style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                >
                  <p
                    className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase mb-2"
                    style={{ color: mutedText }}
                  >
                    Kindly Reply
                  </p>
                  <h2
                    className="text-2xl @2xl:text-3xl mb-2.5"
                    style={{ fontFamily: design.headingFont, color: design.textColor }}
                  >
                    Will You Celebrate With Us?
                  </h2>
                  <p className="text-xs @2xl:text-sm mb-6 max-w-sm mx-auto" style={{ color: mutedText }}>
                    {rsvpSubmitted
                      ? `Thank you, ${rsvpName}! Your RSVP has been recorded.`
                      : 'Please confirm your attendance so we can prepare a warm welcome for you.'}
                  </p>

                  {resolvedConfig.rsvpDisplayMode === 'inline' && !rsvpSubmitted ? (
                    <form onSubmit={handleRsvpSubmit} className="space-y-3 text-left max-w-sm mx-auto">
                      <input
                        type="text"
                        required
                        value={rsvpName}
                        onChange={(e) => setRsvpName(e.target.value)}
                        placeholder="Your full name *"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                        style={{ borderColor: subtleBorder, color: design.textColor }}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRsvpAttendance('accepted')}
                          className="py-2 px-3 text-xs font-medium rounded-xl border cursor-pointer"
                          style={{
                            borderColor: rsvpAttendance === 'accepted' ? design.accentColor : subtleBorder,
                            backgroundColor: rsvpAttendance === 'accepted' ? design.accentColor : 'transparent',
                            color: rsvpAttendance === 'accepted' ? '#FFFFFF' : design.textColor,
                          }}
                        >
                          Joyfully Accepts
                        </button>
                        <button
                          type="button"
                          onClick={() => setRsvpAttendance('declined')}
                          className="py-2 px-3 text-xs font-medium rounded-xl border cursor-pointer"
                          style={{
                            borderColor: rsvpAttendance === 'declined' ? design.accentColor : subtleBorder,
                            backgroundColor: rsvpAttendance === 'declined' ? design.accentColor : 'transparent',
                            color: rsvpAttendance === 'declined' ? '#FFFFFF' : design.textColor,
                          }}
                        >
                          Regretfully Declines
                        </button>
                      </div>
                      {rsvpAttendance === 'accepted' && (
                        <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border" style={{ borderColor: subtleBorder }}>
                          <span className="text-xs" style={{ color: mutedText }}>
                            Number of guests (max {effectiveMaxGuests})
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={effectiveMaxGuests}
                            value={rsvpCount}
                            onChange={(e) =>
                              setRsvpCount(Math.max(1, Math.min(effectiveMaxGuests, Number(e.target.value) || 1)))
                            }
                            className="w-16 text-center py-1 text-sm rounded-lg border bg-transparent tabular-nums"
                            style={{ borderColor: subtleBorder, color: design.textColor }}
                          />
                        </div>
                      )}
                      {rsvpError && <p className="text-xs text-rose-400">{rsvpError}</p>}
                      <button
                        type="submit"
                        disabled={rsvpSubmitting}
                        className="w-full py-3 rounded-full text-xs font-semibold tracking-[0.16em] uppercase text-white cursor-pointer"
                        style={{ backgroundColor: design.accentColor }}
                      >
                        {rsvpSubmitting ? 'Sending...' : 'Confirm Attendance'}
                      </button>
                    </form>
                  ) : (
                    <motion.button
                      type="button"
                      onClick={() => setRsvpModalOpen(true)}
                      whileHover={reducedMotion ? undefined : { scale: 1.03 }}
                      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                      className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full text-xs @2xl:text-sm font-semibold tracking-[0.18em] uppercase text-white shadow-lg cursor-pointer transition-shadow hover:shadow-xl"
                      style={{ backgroundColor: design.accentColor }}
                    >
                      {rsvpSubmitted ? (
                        <>
                          <Check className="w-4 h-4" />
                          Update Attendance
                        </>
                      ) : (
                        'Confirm Attendance'
                      )}
                    </motion.button>
                  )}
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 6: WEDDING RECEPTION VENUE & MAP ==================== */}
              {resolvedConfig.showReception && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-12 @2xl:py-16 px-6 @2xl:px-32 text-center"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="top-left"
                  motion={decorMotion}
                  depth={0.85}
                  reducedMotion={reducedMotion}
                />
                <div className="relative z-10 max-w-[620px] mx-auto">
                <ThemedSectionDivider
                  ornamentStyle={design.ornamentStyle}
                  color={design.accentColor}
                  initials={initials}
                />

                <h2
                  className="text-2xl @2xl:text-4xl tracking-[0.14em] uppercase mt-5 mb-3"
                  style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                >
                  Wedding Reception Venue
                </h2>
                <p
                  className="text-lg @2xl:text-2xl mb-1.5"
                  style={{ fontFamily: sectionHeadingFont, color: design.textColor }}
                >
                  {invitation.venueName || 'Grand Heritage Ballroom'}
                </p>
                <p
                  className="text-xs @2xl:text-sm leading-relaxed max-w-md mx-auto mb-6"
                  style={{ color: mutedText }}
                >
                  {invitation.venueAddress || 'Venue address will be shared soon.'}
                </p>

                {/* Rounded 15px Embedded Google Map */}
                {resolvedConfig.showMap && (
                  <>
                    <div
                      className="max-w-2xl mx-auto rounded-[15px] overflow-hidden border shadow-md aspect-[338/267] @2xl:aspect-auto @2xl:h-[380px]"
                      style={{ borderColor: subtleBorder }}
                    >
                      <iframe
                        title="Wedding reception venue map"
                        src={mapsEmbedUrl}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="w-full h-full border-0"
                      />
                    </div>

                    <div className="mt-6">
                      <a
                        href={resolvedMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-xs @2xl:text-sm font-medium tracking-wider uppercase text-white shadow-md transition-transform hover:scale-[1.03]"
                        style={{ backgroundColor: design.accentColor }}
                      >
                        <Navigation className="w-4 h-4" />
                        Get Directions
                      </a>
                    </div>
                  </>
                )}
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 7: DRESS CODE ==================== */}
              {resolvedConfig.showDressCode && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-11 @2xl:py-14 px-6 @2xl:px-32 text-center"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="left-mid"
                  motion={decorMotion}
                  depth={-0.85}
                  reducedMotion={reducedMotion}
                />
                <div className="relative z-10 max-w-[620px] mx-auto">
                <ThemedSectionDivider
                  ornamentStyle={design.ornamentStyle}
                  color={design.accentColor}
                  initials={initials}
                />

                <h2
                  className="text-2xl @2xl:text-4xl tracking-[0.16em] uppercase mt-5 mb-2"
                  style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                >
                  {resolvedConfig.dressCodeHeading?.trim() || 'Dress Code'}
                </h2>
                <p className="text-xs @2xl:text-sm mb-6" style={{ color: mutedText }}>
                  {dressCodeLabel}
                </p>

                <div className="flex items-center justify-center gap-4 @2xl:gap-5 flex-wrap">
                  {dressSwatches.map((swatch, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1.5">
                      <span
                        title={swatch.label}
                        aria-label={swatch.label}
                        className="w-10 h-10 @2xl:w-12 @2xl:h-12 rounded-full shadow-md ring-1 ring-white/25 border"
                        style={{
                          backgroundColor: swatch.color,
                          borderColor: subtleBorder,
                        }}
                      />
                    </div>
                  ))}
                </div>
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 8: WEDDING DAY SCHEDULE (3-COLUMN VERTICAL TIMELINE) ==================== */}
              {resolvedConfig.showSchedule && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-12 @2xl:py-16 px-6 @2xl:px-32"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="bottom-right"
                  motion={decorMotion}
                  depth={0.95}
                  reducedMotion={reducedMotion}
                />
                <div className="relative z-10 max-w-[620px] mx-auto">
                <ThemedSectionDivider
                  ornamentStyle={design.ornamentStyle}
                  color={design.accentColor}
                  initials={initials}
                />

                <div className="text-center mt-5 mb-9 @2xl:mb-12">
                  <p
                    className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase mb-2"
                    style={{ color: mutedText }}
                  >
                    Celebration Timeline
                  </p>
                  <h2
                    className="text-2xl @2xl:text-4xl tracking-[0.14em] uppercase"
                    style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                  >
                    {resolvedConfig.scheduleHeading?.trim() || 'Wedding Day Schedule'}
                  </h2>
                </div>

                <div className="relative max-w-2xl mx-auto">
                  {timelineItems.map((ev, index) => {
                    const isLast = index === timelineItems.length - 1;
                    const shortEventDate = ev.date ? parseDateParts(ev.date) : null;
                    return (
                      <div
                        key={ev.id || index}
                        className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,1fr)] gap-3 @2xl:gap-6 items-start"
                      >
                        {/* Left Column: Right-Aligned Tabular Time + Alternating Milestone Icon */}
                        <div className="text-right pb-8 @2xl:pb-10 flex flex-col items-end">
                          <span
                            className="text-sm @2xl:text-base font-semibold tabular-nums"
                            style={{ color: design.accentColor }}
                          >
                            {formatTimeDisplay(ev.time || '11:00 AM', resolvedConfig.timeFormat)}
                          </span>
                          {shortEventDate && (
                            <span
                              className="text-[10px] @2xl:text-xs uppercase tracking-wider mt-0.5 tabular-nums"
                              style={{ color: mutedText }}
                            >
                              {shortEventDate.monthLong.slice(0, 3)} {shortEventDate.dayNum}
                            </span>
                          )}
                          {index % 2 === 0 && (
                            <div className="mt-2.5">
                              <ScheduleMilestoneIcon
                                index={index}
                                color={design.accentColor}
                                darkSurface={darkSurface}
                              />
                            </div>
                          )}
                        </div>

                        {/* Center Column: Continuous Vertical Hairline + Glowing Center Dot */}
                        <div className="relative flex flex-col items-center self-stretch">
                          <span
                            className="w-3 h-3 rounded-full mt-1.5 shrink-0 z-10"
                            style={{
                              backgroundColor: design.accentColor,
                              boxShadow: `0 0 12px ${design.accentColor}AA`,
                            }}
                          />
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="w-px flex-1 mt-1"
                              style={{ backgroundColor: subtleBorder }}
                            />
                          )}
                        </div>

                        {/* Right Column: Left-Aligned Event Title, Venue & Alternating Icon */}
                        <div className="text-left pb-8 @2xl:pb-10">
                          <h3
                            className="text-lg @2xl:text-2xl leading-snug"
                            style={{ fontFamily: sectionHeadingFont, color: design.textColor }}
                          >
                            {ev.title}
                          </h3>
                          {ev.venueName && (
                            <p className="text-xs @2xl:text-sm mt-1" style={{ color: mutedText }}>
                              {ev.venueName}
                            </p>
                          )}
                          {ev.dressCode && (
                            <p
                              className="text-[11px] mt-1 italic"
                              style={{ color: design.accentColor }}
                            >
                              Attire: {ev.dressCode}
                            </p>
                          )}
                          {ev.mapsUrl && (
                            <a
                              href={ev.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium underline underline-offset-2 mt-1.5"
                              style={{ color: design.accentColor }}
                            >
                              <Navigation className="w-3 h-3" />
                              Map
                            </a>
                          )}
                          {index % 2 === 1 && (
                            <div className="mt-2.5">
                              <ScheduleMilestoneIcon
                                index={index}
                                color={design.accentColor}
                                darkSurface={darkSurface}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 9: PUBLIC GUESTBOOK ==================== */}
              {resolvedConfig.showGuestbook && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-12 @2xl:py-16 px-6 @2xl:px-32"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="top-left"
                  motion={decorMotion}
                  depth={-0.8}
                  reducedMotion={reducedMotion}
                />

                <div className="relative z-10 max-w-xl mx-auto">
                <ThemedSectionDivider
                  ornamentStyle={design.ornamentStyle}
                  color={design.accentColor}
                  initials={initials}
                />
                  <div className="text-center mt-5 mb-7 @2xl:mb-9">
                    <p
                      className="text-[10px] @2xl:text-xs tracking-[0.24em] uppercase mb-2"
                      style={{ color: mutedText }}
                    >
                      Blessings &amp; Messages
                    </p>
                    <h2
                      className="text-2xl @2xl:text-4xl tracking-[0.14em] uppercase"
                      style={{ fontFamily: sectionHeadingFont, color: design.accentColor }}
                    >
                      Guestbook
                    </h2>
                  </div>

                  <form
                    onSubmit={handleWishSubmit}
                    className="p-5 @2xl:p-6 rounded-2xl border mb-7 space-y-3.5"
                    style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                  >
                    <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={wishName}
                        onChange={(e) => setWishName(e.target.value)}
                        placeholder="Your name *"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                        style={{ borderColor: subtleBorder, color: design.textColor }}
                      />
                      <input
                        type="text"
                        value={wishRelation}
                        onChange={(e) => setWishRelation(e.target.value)}
                        placeholder="Relationship (e.g. Friend, Family)"
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                        style={{ borderColor: subtleBorder, color: design.textColor }}
                      />
                    </div>

                    <div className="relative">
                      <textarea
                        required
                        rows={3}
                        value={wishMessage}
                        onChange={(e) => setWishMessage(e.target.value)}
                        placeholder={`Write a warm wedding blessing for ${brideFirst} & ${groomFirst}...`}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none resize-none"
                        style={{ borderColor: subtleBorder, color: design.textColor }}
                      />
                    </div>

                    {wishError && <p className="text-xs text-rose-400">{wishError}</p>}
                    {wishSuccess && (
                      <p className="text-xs font-medium" style={{ color: design.accentColor }}>
                        Your blessing has been added to the guestbook.
                      </p>
                    )}

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleSuggestWish}
                        title="Suggest a heartfelt wedding wish"
                        aria-label="Suggest a heartfelt wedding wish"
                        className="shrink-0 h-11 px-3.5 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer transition-opacity hover:opacity-80"
                        style={{
                          borderColor: subtleBorder,
                          color: design.accentColor,
                          backgroundColor: `${design.accentColor}12`,
                        }}
                      >
                        <Wand2 className="w-4 h-4" />
                        <span className="hidden @xl:inline">Suggest</span>
                      </button>
                      <button
                        type="submit"
                        disabled={wishSubmitting}
                        className="flex-1 h-11 inline-flex items-center justify-center gap-2 px-6 rounded-full text-xs @2xl:text-sm font-semibold tracking-[0.16em] uppercase text-white cursor-pointer transition-transform hover:scale-[1.01] disabled:opacity-60"
                        style={{ backgroundColor: design.accentColor }}
                      >
                        <Send className="w-3.5 h-3.5" />
                        {wishSubmitting ? 'Sending...' : 'Send Wishes'}
                      </button>
                    </div>
                  </form>

                  {/* Scrollable Framed Wish Cards */}
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 preview-scroll">
                    {combinedWishes.length === 0 ? (
                      <p className="text-center text-sm py-6" style={{ color: mutedText }}>
                        Be the first to leave a warm wish for {brideFirst} &amp; {groomFirst}.
                      </p>
                    ) : (
                      combinedWishes.map((w) => (
                        <div
                          key={w.id}
                          className="p-4 @2xl:p-5 rounded-xl border"
                          style={{ borderColor: subtleBorder, backgroundColor: cardBg }}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="text-sm font-medium min-w-0">
                              <span>{w.authorName}</span>
                              {w.relationship && (
                                <span className="font-normal ml-2 text-xs" style={{ color: mutedText }}>
                                  · {w.relationship}
                                </span>
                              )}
                            </div>
                            <span
                              className="text-[10px] tabular-nums shrink-0 opacity-70"
                              style={{ color: mutedText }}
                            >
                              {formatWishDate(w.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs @2xl:text-sm leading-relaxed" style={{ color: mutedText }}>
                            {w.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 10: ANIMATED INTERACTIVE GIFT BOX / ENVELOPE ==================== */}
              {resolvedConfig.showGiftBox && (
              <motion.section
                {...revealMotionProps}
                className="relative z-10 py-12 @2xl:py-16 px-6 @2xl:px-32"
              >
                <SafeZoneSectionDecor
                  pack={decorativePack}
                  color={design.accentColor}
                  ornamentStyle={design.ornamentStyle}
                  placement="diagonal-tl-br"
                  motion={decorMotion}
                  depth={0.85}
                  reducedMotion={reducedMotion}
                />

                <div className="relative z-10 max-w-[620px] mx-auto">
                  <div className="mb-6">
                    <ThemedSectionDivider
                      ornamentStyle={design.ornamentStyle}
                      color={design.accentColor}
                      initials={initials}
                    />
                  </div>

                  <InteractiveGiftBox
                    brideName={invitation.brideName}
                    groomName={invitation.groomName}
                    title={resolvedConfig.giftBoxTitle || 'Gift Box'}
                    mode={resolvedConfig.giftBoxMode || 'box'}
                    giftMethods={resolvedConfig.giftMethods}
                    headingFont={sectionHeadingFont}
                    accentColor={design.accentColor}
                    backgroundColor={design.backgroundColor}
                    textColor={design.textColor}
                    mutedText={mutedText}
                    subtleBorder={subtleBorder}
                    cardBg={cardBg}
                    darkSurface={darkSurface}
                    reducedMotion={reducedMotion}
                  />
                </div>
              </motion.section>
              )}

              {/* ==================== SECTION 11: THANK-YOU FOOTER & BOTTOM ARTWORK ==================== */}
              <footer className="relative z-10 pt-10 text-center">
                <div className="px-6 @2xl:px-24 max-w-xl mx-auto">
                  <OrnamentHeader
                    style={design.ornamentStyle}
                    color={design.accentColor}
                    size="sm"
                    initials={initials}
                  />
                  {resolvedConfig.showThankYou && (
                    <p
                      className="text-sm @2xl:text-base italic mt-4 mb-3 leading-relaxed"
                      style={{ color: mutedText }}
                    >
                      {resolvedConfig.thankYouMessage?.trim() ||
                        'Your presence would be the greatest gift we could receive!'}
                    </p>
                  )}
                  <h3
                    className="text-2xl @2xl:text-3xl mb-3"
                    style={{ fontFamily: design.headingFont, color: design.textColor }}
                  >
                    {primaryShortName}{' '}
                    <span style={{ fontFamily: "'Alex Brush', cursive", color: design.accentColor }}>
                      &amp;
                    </span>{' '}
                    {secondaryShortName}
                  </h3>

                  {(invitation.contactName || invitation.contactPhone || invitation.contactEmail) && (
                    <div
                      className="mt-3 flex flex-wrap items-center justify-center gap-3 @xl:gap-5 text-xs"
                      style={{ color: mutedText }}
                    >
                      {invitation.contactName && <span>{invitation.contactName}</span>}
                      {invitation.contactPhone && (
                        <a href={`tel:${invitation.contactPhone}`} className="inline-flex items-center gap-1.5 hover:underline">
                          <Phone className="w-3.5 h-3.5" />
                          {invitation.contactPhone}
                        </a>
                      )}
                      {invitation.contactEmail && (
                        <a href={`mailto:${invitation.contactEmail}`} className="inline-flex items-center gap-1.5 hover:underline">
                          <Mail className="w-3.5 h-3.5" />
                          {invitation.contactEmail}
                        </a>
                      )}
                    </div>
                  )}

                  <div className="mt-6 flex flex-col @xl:flex-row flex-wrap items-stretch @xl:items-center justify-center gap-2.5">
                    <a
                      href={whatsappShareHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-80"
                      style={{ borderColor: subtleBorder, color: design.textColor }}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => setInstaStoryOpen(true)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-85 cursor-pointer"
                      style={{
                        borderColor: subtleBorder,
                        color: design.textColor,
                        backgroundColor: darkSurface ? 'rgba(225, 48, 108, 0.14)' : 'rgba(193, 53, 132, 0.08)',
                      }}
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      Share on Instagram
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyShare}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-80 cursor-pointer"
                      style={{ borderColor: subtleBorder, color: design.textColor }}
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedLink ? 'Invitation Link Copied' : 'Copy Invitation Link'}
                    </button>
                  </div>

                  <p className="text-[11px] mt-7 opacity-75 inline-flex items-center justify-center gap-2">
                    <img
                      src="/assets/aistudio/lolo_brand_cd63631e.png"
                      alt="Apna Invite"
                      className="w-4 h-4 rounded-sm object-cover"
                    />
                    <span>Apna Invite · Har Khushi Ka Apna Invite.</span>
                  </p>
                </div>

                {/* Full-Width Bottom Themed Artwork Motif */}
                <FooterBottomMotif
                  templateId={template.id}
                  category={template.category}
                  sceneVariant={template.sceneVariant}
                  ornamentStyle={design.ornamentStyle}
                  darkSurface={darkSurface}
                  backgroundColor={design.backgroundColor}
                  accentColor={design.accentColor}
                  motion={decorMotion}
                  reducedMotion={reducedMotion}
                />
              </footer>
            </article>
            )}

            {/* ==================== RSVP MODAL (PRESERVES ALL GUEST MANAGEMENT & CUSTOM QUESTION FIELDS) ==================== */}
            <AnimatePresence>
              {rsvpModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={() => setRsvpModalOpen(false)}
                >
                  <motion.div
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border p-6 sm:p-8 shadow-2xl preview-scroll"
                    style={{
                      backgroundColor: design.backgroundColor,
                      color: design.textColor,
                      borderColor: subtleBorder,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setRsvpModalOpen(false)}
                      aria-label="Close RSVP dialog"
                      className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer hover:opacity-80"
                      style={{ borderColor: subtleBorder, color: design.textColor }}
                    >
                      <X className="w-4 h-4" />
                    </button>

                    <div className="text-center mb-6">
                      <p
                        className="text-[10px] tracking-[0.24em] uppercase mb-1.5"
                        style={{ color: design.accentColor }}
                      >
                        Kindly Reply
                      </p>
                      <h3 className="text-2xl sm:text-3xl" style={{ fontFamily: design.headingFont }}>
                        Confirm Attendance
                      </h3>
                    </div>

                    {rsvpSubmitted ? (
                      <div className="text-center py-6">
                        <div
                          className="w-12 h-12 mx-auto rounded-full flex items-center justify-center text-white mb-4"
                          style={{ backgroundColor: design.accentColor }}
                        >
                          <Check className="w-6 h-6" />
                        </div>
                        <h4 className="text-2xl mb-2" style={{ fontFamily: design.headingFont }}>
                          Thank you, {rsvpName}!
                        </h4>
                        <p className="text-sm mb-6" style={{ color: mutedText }}>
                          {rsvpAttendance === 'accepted'
                            ? `We have recorded your RSVP for ${rsvpCount} guest${rsvpCount > 1 ? 's' : ''}. We cannot wait to celebrate with you!`
                            : 'Thank you for letting us know. You will be warmly missed in our thoughts.'}
                        </p>
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => setRsvpSubmitted(false)}
                            className="text-xs font-medium underline cursor-pointer"
                            style={{ color: design.accentColor }}
                          >
                            Edit response
                          </button>
                          <button
                            type="button"
                            onClick={() => setRsvpModalOpen(false)}
                            className="px-5 py-2 rounded-full text-xs font-medium text-white cursor-pointer"
                            style={{ backgroundColor: design.accentColor }}
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleRsvpSubmit} className="space-y-4">
                        <div>
                          <label className="block text-xs font-medium mb-1.5">Full Name *</label>
                          <input
                            type="text"
                            required
                            value={rsvpName}
                            onChange={(e) => setRsvpName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                            style={{ borderColor: subtleBorder, color: design.textColor }}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium mb-1.5">Will you attend? *</label>
                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setRsvpAttendance('accepted')}
                              className="py-2.5 px-3 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer"
                              style={{
                                borderColor: rsvpAttendance === 'accepted' ? design.accentColor : subtleBorder,
                                backgroundColor: rsvpAttendance === 'accepted' ? design.accentColor : 'transparent',
                                color: rsvpAttendance === 'accepted' ? '#FFFFFF' : design.textColor,
                              }}
                            >
                              Joyfully Accepts
                            </button>
                            <button
                              type="button"
                              onClick={() => setRsvpAttendance('declined')}
                              className="py-2.5 px-3 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer"
                              style={{
                                borderColor: rsvpAttendance === 'declined' ? design.accentColor : subtleBorder,
                                backgroundColor: rsvpAttendance === 'declined' ? design.accentColor : 'transparent',
                                color: rsvpAttendance === 'declined' ? '#FFFFFF' : design.textColor,
                              }}
                            >
                              Regretfully Declines
                            </button>
                          </div>
                        </div>

                        {rsvpAttendance === 'accepted' && (
                          <>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-medium mb-1.5">
                                  Guests{guestMaxGuests ? ` (max ${effectiveMaxGuests})` : ''}
                                </label>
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
                                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent tabular-nums focus:outline-none"
                                  style={{ borderColor: subtleBorder, color: design.textColor }}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium mb-1.5">Phone (Optional)</label>
                                <input
                                  type="tel"
                                  value={rsvpPhone}
                                  onChange={(e) => setRsvpPhone(e.target.value)}
                                  placeholder="+1 555 000 0000"
                                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                                  style={{ borderColor: subtleBorder, color: design.textColor }}
                                />
                              </div>
                            </div>

                            {rsvpCount > 1 && (
                              <div>
                                <label className="block text-xs font-medium mb-1.5">
                                  Accompanying Guest Names (comma-separated)
                                </label>
                                <input
                                  type="text"
                                  value={rsvpAdditionalNames}
                                  onChange={(e) => setRsvpAdditionalNames(e.target.value)}
                                  placeholder="e.g. Rohan Sharma, Priya Sharma"
                                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                                  style={{ borderColor: subtleBorder, color: design.textColor }}
                                />
                              </div>
                            )}

                            {invitation.events.length > 0 && (
                              <div>
                                <label className="block text-xs font-medium mb-2">Events You Plan to Attend</label>
                                <div className="space-y-2">
                                  {invitation.events.map((ev) => {
                                    const checked = rsvpEvents.includes(ev.title);
                                    return (
                                      <label key={ev.id} className="flex items-center gap-2.5 text-xs sm:text-sm cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => toggleEventSelection(ev.title)}
                                          className="accent-current"
                                        />
                                        <span>{ev.title}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            <div>
                              <label className="block text-xs font-medium mb-1.5">Dietary Preferences or Notes</label>
                              <input
                                type="text"
                                value={rsvpDietary}
                                onChange={(e) => setRsvpDietary(e.target.value)}
                                placeholder="Vegetarian, vegan, allergies, or arrival notes"
                                className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                                style={{ borderColor: subtleBorder, color: design.textColor }}
                              />
                            </div>
                          </>
                        )}

                        {/* Assigned Custom RSVP Questions */}
                        {customQuestions.length > 0 && (
                          <div className="space-y-3.5 pt-3 border-t" style={{ borderColor: subtleBorder }}>
                            {customQuestions.map((q) => {
                              const val = rsvpCustomAnswers[q.id] || '';
                              return (
                                <div key={q.id}>
                                  <label className="block text-xs font-medium mb-1.5">
                                    {q.label}
                                    {q.required ? ' *' : ''}
                                  </label>
                                  {q.type === 'yes_no' ? (
                                    <div className="grid grid-cols-2 gap-2">
                                      {['Yes', 'No'].map((opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            setRsvpCustomAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                          }
                                          className="py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer"
                                          style={{
                                            borderColor: val === opt ? design.accentColor : subtleBorder,
                                            backgroundColor: val === opt ? design.accentColor : 'transparent',
                                            color: val === opt ? '#FFFFFF' : design.textColor,
                                          }}
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                    </div>
                                  ) : q.type === 'multiple_choice' ? (
                                    <div className="flex flex-wrap gap-2">
                                      {q.options.map((opt) => (
                                        <button
                                          key={opt}
                                          type="button"
                                          onClick={() =>
                                            setRsvpCustomAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                          }
                                          className="py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer"
                                          style={{
                                            borderColor: val === opt ? design.accentColor : subtleBorder,
                                            backgroundColor: val === opt ? design.accentColor : 'transparent',
                                            color: val === opt ? '#FFFFFF' : design.textColor,
                                          }}
                                        >
                                          {opt}
                                        </button>
                                      ))}
                                    </div>
                                  ) : (
                                    <input
                                      type="text"
                                      required={q.required}
                                      value={val}
                                      onChange={(e) =>
                                        setRsvpCustomAnswers((prev) => ({
                                          ...prev,
                                          [q.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Your answer..."
                                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none"
                                      style={{ borderColor: subtleBorder, color: design.textColor }}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div>
                          <label className="block text-xs font-medium mb-1.5">
                            Private Message for the Couple (Optional — not shown publicly)
                          </label>
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={rsvpPrivateMessage}
                            onChange={(e) => setRsvpPrivateMessage(e.target.value)}
                            placeholder="Share a private note with the bride & groom (use Guestbook for public blessings)"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border bg-transparent focus:outline-none resize-none"
                            style={{ borderColor: subtleBorder, color: design.textColor }}
                          />
                        </div>

                        {rsvpError && <p className="text-xs text-rose-400">{rsvpError}</p>}

                        <button
                          type="submit"
                          disabled={rsvpSubmitting}
                          className="w-full py-3.5 px-6 rounded-full text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase text-white transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-60"
                          style={{ backgroundColor: design.accentColor }}
                        >
                          {rsvpSubmitting ? 'Sending RSVP...' : 'Confirm Attendance'}
                        </button>
                      </form>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <InstagramStoryModal
        open={instaStoryOpen}
        onClose={() => setInstaStoryOpen(false)}
        invitation={invitation}
        editorConfig={resolvedConfig}
        shareUrl={shareUrl}
      />
    </div>
  );
}
