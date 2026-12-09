import { GalleryLayout, HeroPhotoFit, HeroPhotoPosition, Invitation } from '../types/wedding';
import { getStoredGalleryLayout, setStoredGalleryLayout } from './galleryPreference';

export interface StructuredFamily {
  parentTitle: string;
  fatherName: string;
  motherName: string;
  address: string;
}

export interface GiftMethodItem {
  id: string;
  recipientRole: 'groom' | 'bride' | 'couple';
  label: string;
  accountName: string;
  bankOrUpi: string;
  accountNumber: string;
  note: string;
}

export interface InvitationEditorConfig {
  // 1. Basic Information
  openingWordsMode: 'default' | 'custom';
  openingWordsCustom: string;
  groomShortName: string;
  brideShortName: string;
  groomBirthOrder: string;
  brideBirthOrder: string;
  displayOrder: 'groom-first' | 'bride-first';

  // 1b. Hero Photo
  showHeroPhoto: boolean;
  heroPhotoFit: HeroPhotoFit;
  heroPhotoPosition: HeroPhotoPosition;

  // 2. Family Information
  showFamily: boolean;
  groomFamilyStructured: StructuredFamily;
  brideFamilyStructured: StructuredFamily;

  // 3. Announcement
  showAnnouncement: boolean;

  // 4. Ceremony
  ceremonyHeading: string;
  showWeddingCountdown: boolean;

  // 5. Photo Gallery
  showGallery: boolean;
  galleryLayout: GalleryLayout;

  // 6. Wedding Reception
  showReception: boolean;
  partyType: 'wedding' | 'celebration' | 'engagement';
  receptionHeading: string;
  receptionTime: string;
  timeFormat: '24h' | '12h';
  showWelcomeReceptionTimes: boolean;
  welcomeTime: string;
  receptionStartTime: string;
  showCountdown: boolean;
  showMap: boolean;

  // 7. RSVP
  showRsvp: boolean;
  rsvpDisplayMode: 'button' | 'inline';
  rsvpGuestLimitMode: 'unlimited' | 'limited';
  rsvpMaxGuests: number;

  // 8. Dress Code
  showDressCode: boolean;
  dressCodeHeading: string;
  dressCodeSubtitle: string;
  dressCodeColors: string[];

  // 9. Wedding Day Schedule
  showSchedule: boolean;
  scheduleHeading: string;

  // 10. Guestbook
  showGuestbook: boolean;

  // 11. Gift Box
  showGiftBox: boolean;
  giftBoxTitle: string;
  giftBoxMode: 'box' | 'envelope';
  giftMethods: GiftMethodItem[];

  // 12. Thank You Note
  showThankYou: boolean;
  thankYouMessage: string;

  // 13. Background Music (Local Upload, YouTube Link, Built-in & Best-Part Timeline)
  musicSource: 'builtin' | 'custom' | 'youtube';
  customAudioId: string;
  customAudioName: string;
  customAudioMime: string;
  customAudioSize: number;
  customAudioDuration: number;
  customAudioChunkCount: number;
  youtubeUrl: string;
  youtubeVideoId: string;
  youtubeTitle: string;
  youtubeThumbnail: string;
  youtubeDuration: number;
  musicClipStart: number;
  musicClipEnd: number;
  musicVolume: number;
  musicLoop: boolean;

  // 14. Envelope
  envelopeGreeting: string;

  // 15. Social Share Preview
  ogPreviewMode: 'envelope' | 'photo';
}

const STORAGE_PREFIX = 'apnainvite_editor_cfg_v1_';

export function parseFamilyString(raw: string): StructuredFamily {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { parentTitle: 'Mr. & Mrs.', fatherName: '', motherName: '', address: '' };
  }

  let parentTitle = 'Mr. & Mrs.';
  let body = trimmed;

  const addressMatch = body.match(/\(([^)]+)\)\s*$/);
  let address = '';
  if (addressMatch) {
    address = addressMatch[1].trim();
    body = body.slice(0, addressMatch.index).trim();
  }

  body = body.replace(/^(Son|Daughter|Child)\s+of\s+/i, '').trim();

  const titleMatch = body.match(
    /^(Mr\.\s*&\s*Mrs\.|Smt\.\s*&\s*Shri|Dr\.\s*&\s*Mrs\.|Mr\.|Mrs\.|Smt\.|Shri)\s*/i
  );
  if (titleMatch) {
    parentTitle = titleMatch[1].trim();
    body = body.slice(titleMatch[0].length).trim();
  }

  const parts = body
    .split(/\s*(?:&|and)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return {
      parentTitle,
      fatherName: parts[0],
      motherName: parts.slice(1).join(' & '),
      address,
    };
  }

  return {
    parentTitle,
    fatherName: body,
    motherName: '',
    address,
  };
}

export function formatFamilyString(family: StructuredFamily): string {
  const title = family.parentTitle.trim();
  const father = family.fatherName.trim();
  const mother = family.motherName.trim();
  const address = family.address.trim();

  const names = [father, mother].filter(Boolean).join(' & ');
  const main = [title, names].filter(Boolean).join(' ').trim();
  if (!main && !address) return '';
  if (main && address) return `${main} (${address})`.slice(0, 240);
  return (main || address).slice(0, 240);
}

export function formatTimeDisplay(raw: string, format: '24h' | '12h'): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';

  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = parseInt(match24[1], 10);
    const m = match24[2];
    if (Number.isNaN(h) || h < 0 || h > 23) return trimmed;
    if (format === '24h') {
      return `${String(h).padStart(2, '0')}:${m}`;
    }
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${period}`;
  }

  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = match12[2];
    const period = match12[3].toUpperCase();
    if (format === '12h') {
      return `${h}:${m} ${period}`;
    }
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }

  return trimmed;
}

export function normalizeTo24HourInput(raw: string): string {
  const trimmed = (raw || '').trim();
  const firstSegment = trimmed.split(/[–-]/)[0]?.trim() || '';
  const m24 = firstSegment.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    return `${String(Math.min(23, parseInt(m24[1], 10))).padStart(2, '0')}:${m24[2]}`;
  }
  const m12 = firstSegment.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const period = m12[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m12[2]}`;
  }
  return '';
}

export function computeCountdownToDateTime(
  dateStr: string | undefined,
  timeStr: string | undefined,
  fallbackTime = '11:00'
): { days: number; hours: number; minutes: number; seconds: number; past: boolean } {
  const safeDate = (dateStr || '').trim() || '2027-02-14';
  const normalized24 = normalizeTo24HourInput(timeStr || '') || fallbackTime;
  const target = new Date(`${safeDate}T${normalized24}:00`).getTime();
  const diff = target - Date.now();
  if (Number.isNaN(target) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, past: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    past: false,
  };
}

export function createDefaultEditorConfig(invitation: Invitation): InvitationEditorConfig {
  const groomFirst = (invitation.groomName || '').trim().split(/\s+/)[0] || 'Groom';
  const brideFirst = (invitation.brideName || '').trim().split(/\s+/)[0] || 'Bride';

  const receptionEv =
    invitation.events.find((e) => /walima|reception|banquet|dinner/i.test(e.title)) ||
    invitation.events[invitation.events.length - 1];
  const welcomeEv =
    invitation.events.find((e) => /welcome|arrival/i.test(e.title)) || invitation.events[0];

  return {
    openingWordsMode: 'default',
    openingWordsCustom: 'SAVE THE DATE',
    groomShortName: groomFirst,
    brideShortName: brideFirst,
    groomBirthOrder: 'Groom',
    brideBirthOrder: 'Bride',
    displayOrder: 'groom-first',

    showHeroPhoto: true,
    heroPhotoFit: 'cover',
    heroPhotoPosition: { x: 50, y: 35 },

    showFamily: true,
    groomFamilyStructured: parseFamilyString(invitation.groomFamily),
    brideFamilyStructured: parseFamilyString(invitation.brideFamily),

    showAnnouncement: true,

    ceremonyHeading: 'Ceremony Info',
    showWeddingCountdown: true,

    showGallery: true,
    galleryLayout: invitation.design.galleryLayout || getStoredGalleryLayout(invitation.id),

    showReception: true,
    partyType: 'wedding',
    receptionHeading: 'Reception Info',
    receptionTime: normalizeTo24HourInput(receptionEv?.time || '') || '19:00',
    timeFormat: '12h',
    showWelcomeReceptionTimes: true,
    welcomeTime: normalizeTo24HourInput(welcomeEv?.time || '') || '17:30',
    receptionStartTime: normalizeTo24HourInput(receptionEv?.time || '') || '19:00',
    showCountdown: true,
    showMap: true,

    showRsvp: true,
    rsvpDisplayMode: 'button',
    rsvpGuestLimitMode: 'unlimited',
    rsvpMaxGuests: 4,

    showDressCode: true,
    dressCodeHeading: 'Dress Code',
    dressCodeSubtitle: receptionEv?.dressCode || 'Festive Formal Attire',
    dressCodeColors: [invitation.design.accentColor || '#8C3D4B', '#D8B67A', '#E8DFD5', '#2F2622'],

    showSchedule: true,
    scheduleHeading: 'Wedding Day Schedule',

    showGuestbook: true,

    showGiftBox: true,
    giftBoxTitle: 'Gift Box',
    giftBoxMode: 'box',
    giftMethods: [],

    showThankYou: true,
    thankYouMessage: 'Your presence would be the greatest gift we could receive!',

    musicSource: 'builtin',
    customAudioId: '',
    customAudioName: '',
    customAudioMime: '',
    customAudioSize: 0,
    customAudioDuration: 0,
    customAudioChunkCount: 0,
    youtubeUrl: '',
    youtubeVideoId: '',
    youtubeTitle: '',
    youtubeThumbnail: '',
    youtubeDuration: 0,
    musicClipStart: 0,
    musicClipEnd: 0,
    musicVolume: 0.75,
    musicLoop: true,

    envelopeGreeting: 'Cordially Invites',

    ogPreviewMode: 'envelope',
  };
}

function mergePartialConfig(
  defaults: InvitationEditorConfig,
  partial: Partial<InvitationEditorConfig> | undefined
): InvitationEditorConfig {
  if (!partial) return defaults;
  return {
    ...defaults,
    ...partial,
    heroPhotoPosition: {
      x:
        typeof partial.heroPhotoPosition?.x === 'number'
          ? Math.max(0, Math.min(100, partial.heroPhotoPosition.x))
          : defaults.heroPhotoPosition.x,
      y:
        typeof partial.heroPhotoPosition?.y === 'number'
          ? Math.max(0, Math.min(100, partial.heroPhotoPosition.y))
          : defaults.heroPhotoPosition.y,
    },
    groomFamilyStructured: {
      ...defaults.groomFamilyStructured,
      ...(partial.groomFamilyStructured || {}),
    },
    brideFamilyStructured: {
      ...defaults.brideFamilyStructured,
      ...(partial.brideFamilyStructured || {}),
    },
    dressCodeColors: Array.isArray(partial.dressCodeColors)
      ? partial.dressCodeColors
      : defaults.dressCodeColors,
    giftMethods: Array.isArray(partial.giftMethods) ? partial.giftMethods : defaults.giftMethods,
    musicVolume:
      typeof partial.musicVolume === 'number'
        ? Math.max(0, Math.min(1, partial.musicVolume))
        : defaults.musicVolume,
    musicLoop:
      typeof partial.musicLoop === 'boolean' ? partial.musicLoop : defaults.musicLoop,
    musicClipStart:
      typeof partial.musicClipStart === 'number' && Number.isFinite(partial.musicClipStart)
        ? Math.max(0, Math.min(36000, partial.musicClipStart))
        : defaults.musicClipStart,
    musicClipEnd:
      typeof partial.musicClipEnd === 'number' && Number.isFinite(partial.musicClipEnd)
        ? Math.max(0, Math.min(36000, partial.musicClipEnd))
        : defaults.musicClipEnd,
    youtubeDuration:
      typeof partial.youtubeDuration === 'number' && Number.isFinite(partial.youtubeDuration)
        ? Math.max(0, Math.min(36000, partial.youtubeDuration))
        : defaults.youtubeDuration,
  };
}

export function getEditorConfig(invitation: Invitation): InvitationEditorConfig {
  const defaults = createDefaultEditorConfig(invitation);

  // Cloud-persisted config on the Firestore document takes priority so public /invite/:slug
  // and reopened invitations match the saved preview across all devices.
  if (invitation.editorConfig && typeof invitation.editorConfig === 'object') {
    return mergePartialConfig(
      defaults,
      invitation.editorConfig as Partial<InvitationEditorConfig>
    );
  }

  if (typeof window === 'undefined' || !invitation.id) return defaults;

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${invitation.id}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<InvitationEditorConfig>;
    return mergePartialConfig(defaults, parsed);
  } catch {
    return defaults;
  }
}

export function saveEditorConfig(invitationId: string, config: InvitationEditorConfig): void {
  if (typeof window === 'undefined' || !invitationId) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${invitationId}`, JSON.stringify(config));
    setStoredGalleryLayout(invitationId, config.galleryLayout);
  } catch {
    // Ignore storage quota restrictions
  }
}

function safeStr(v: unknown, max: number): string {
  return String(v ?? '').slice(0, max);
}

function safeFinite(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Produces a strictly bounded, Firestore-safe copy of InvitationEditorConfig
 * for cloud persistence inside `invitations/{invitationId}.editorConfig`.
 */
export function sanitizeEditorConfigForCloud(
  config: Partial<InvitationEditorConfig>
): Record<string, unknown> {
  return {
    openingWordsMode: config.openingWordsMode === 'custom' ? 'custom' : 'default',
    openingWordsCustom: safeStr(config.openingWordsCustom, 80),
    groomShortName: safeStr(config.groomShortName, 50),
    brideShortName: safeStr(config.brideShortName, 50),
    groomBirthOrder: safeStr(config.groomBirthOrder, 50),
    brideBirthOrder: safeStr(config.brideBirthOrder, 50),
    displayOrder: config.displayOrder === 'bride-first' ? 'bride-first' : 'groom-first',

    showHeroPhoto: Boolean(config.showHeroPhoto ?? true),
    heroPhotoFit: config.heroPhotoFit === 'contain' ? 'contain' : 'cover',
    heroPhotoPosition: {
      x: safeFinite(config.heroPhotoPosition?.x, 0, 100, 50),
      y: safeFinite(config.heroPhotoPosition?.y, 0, 100, 35),
    },

    showFamily: Boolean(config.showFamily ?? true),
    groomFamilyStructured: {
      parentTitle: safeStr(config.groomFamilyStructured?.parentTitle, 40),
      fatherName: safeStr(config.groomFamilyStructured?.fatherName, 80),
      motherName: safeStr(config.groomFamilyStructured?.motherName, 80),
      address: safeStr(config.groomFamilyStructured?.address, 180),
    },
    brideFamilyStructured: {
      parentTitle: safeStr(config.brideFamilyStructured?.parentTitle, 40),
      fatherName: safeStr(config.brideFamilyStructured?.fatherName, 80),
      motherName: safeStr(config.brideFamilyStructured?.motherName, 80),
      address: safeStr(config.brideFamilyStructured?.address, 180),
    },

    showAnnouncement: Boolean(config.showAnnouncement ?? true),

    ceremonyHeading: safeStr(config.ceremonyHeading, 80),
    showWeddingCountdown: Boolean(config.showWeddingCountdown ?? true),

    showGallery: Boolean(config.showGallery ?? true),
    galleryLayout:
      config.galleryLayout === 'grid' ||
      config.galleryLayout === 'masonry' ||
      config.galleryLayout === 'cards'
        ? config.galleryLayout
        : 'grid',

    showReception: Boolean(config.showReception ?? true),
    partyType:
      config.partyType === 'celebration' || config.partyType === 'engagement'
        ? config.partyType
        : 'wedding',
    receptionHeading: safeStr(config.receptionHeading, 80),
    receptionTime: safeStr(config.receptionTime, 20),
    timeFormat: config.timeFormat === '24h' ? '24h' : '12h',
    showWelcomeReceptionTimes: Boolean(config.showWelcomeReceptionTimes ?? true),
    welcomeTime: safeStr(config.welcomeTime, 20),
    receptionStartTime: safeStr(config.receptionStartTime, 20),
    showCountdown: Boolean(config.showCountdown ?? true),
    showMap: Boolean(config.showMap ?? true),

    showRsvp: Boolean(config.showRsvp ?? true),
    rsvpDisplayMode: config.rsvpDisplayMode === 'inline' ? 'inline' : 'button',
    rsvpGuestLimitMode: config.rsvpGuestLimitMode === 'limited' ? 'limited' : 'unlimited',
    rsvpMaxGuests: Math.round(safeFinite(config.rsvpMaxGuests, 1, 20, 4)),

    showDressCode: Boolean(config.showDressCode ?? true),
    dressCodeHeading: safeStr(config.dressCodeHeading, 80),
    dressCodeSubtitle: safeStr(config.dressCodeSubtitle, 160),
    dressCodeColors: (Array.isArray(config.dressCodeColors) ? config.dressCodeColors : [])
      .slice(0, 8)
      .map((c) => safeStr(c, 24)),

    showSchedule: Boolean(config.showSchedule ?? true),
    scheduleHeading: safeStr(config.scheduleHeading, 80),

    showGuestbook: Boolean(config.showGuestbook ?? true),

    showGiftBox: Boolean(config.showGiftBox ?? true),
    giftBoxTitle: safeStr(config.giftBoxTitle, 80),
    giftBoxMode: config.giftBoxMode === 'envelope' ? 'envelope' : 'box',
    giftMethods: (Array.isArray(config.giftMethods) ? config.giftMethods : [])
      .slice(0, 8)
      .map((m) => ({
        id: safeStr(m?.id, 48),
        recipientRole:
          m?.recipientRole === 'groom' || m?.recipientRole === 'bride'
            ? m.recipientRole
            : 'couple',
        label: safeStr(m?.label, 60),
        accountName: safeStr(m?.accountName, 100),
        bankOrUpi: safeStr(m?.bankOrUpi, 100),
        accountNumber: safeStr(m?.accountNumber, 80),
        note: safeStr(m?.note, 160),
      })),

    showThankYou: Boolean(config.showThankYou ?? true),
    thankYouMessage: safeStr(config.thankYouMessage, 400),

    musicSource:
      config.musicSource === 'custom'
        ? 'custom'
        : config.musicSource === 'youtube'
          ? 'youtube'
          : 'builtin',
    customAudioId: safeStr(config.customAudioId, 64),
    customAudioName: safeStr(config.customAudioName, 180),
    customAudioMime: safeStr(config.customAudioMime, 60),
    customAudioSize: Math.round(safeFinite(config.customAudioSize, 0, 10 * 1024 * 1024, 0)),
    customAudioDuration: safeFinite(config.customAudioDuration, 0, 36000, 0),
    customAudioChunkCount: Math.round(safeFinite(config.customAudioChunkCount, 0, 40, 0)),
    youtubeUrl: safeStr(config.youtubeUrl, 450),
    youtubeVideoId: safeStr(config.youtubeVideoId, 32),
    youtubeTitle: safeStr(config.youtubeTitle, 200),
    youtubeThumbnail: safeStr(config.youtubeThumbnail, 450),
    youtubeDuration: safeFinite(config.youtubeDuration, 0, 36000, 0),
    musicClipStart: safeFinite(config.musicClipStart, 0, 36000, 0),
    musicClipEnd: safeFinite(config.musicClipEnd, 0, 36000, 0),
    musicVolume: safeFinite(config.musicVolume, 0, 1, 0.75),
    musicLoop: Boolean(config.musicLoop ?? true),

    envelopeGreeting: safeStr(config.envelopeGreeting, 80),
    ogPreviewMode: config.ogPreviewMode === 'photo' ? 'photo' : 'envelope',
  };
}
