export type TemplateCategory =
  | 'Traditional Indian'
  | 'Royal Wedding'
  | 'Floral Wedding'
  | 'Minimalist'
  | 'Modern Wedding'
  | 'Elegant Wedding'
  | 'Luxury Wedding'
  | 'Pastel Wedding'
  | 'Hindu Wedding'
  | 'Muslim Wedding'
  | 'Christian Wedding'
  | 'Asian Wedding'
  | 'Destination Wedding'
  | 'Cultural Wedding'
  | 'Save the Date';

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Traditional Indian',
  'Royal Wedding',
  'Floral Wedding',
  'Minimalist',
  'Modern Wedding',
  'Elegant Wedding',
  'Luxury Wedding',
  'Pastel Wedding',
  'Hindu Wedding',
  'Muslim Wedding',
  'Christian Wedding',
  'Asian Wedding',
  'Destination Wedding',
  'Cultural Wedding',
  'Save the Date',
];

export type HeroLayoutVariant =
  | 'arch-royal'
  | 'editorial-split'
  | 'botanical-frame'
  | 'minimal-typographic'
  | 'full-bleed-cinematic'
  | 'oval-cameo'
  | 'islamic-mihrab'
  | 'asian-scroll'
  | 'postcard-stamp'
  | 'art-deco-gatsby'
  | 'polaroid-journal'
  | 'save-the-date-calendar';

export type OrnamentStyle =
  | 'indian-mandala'
  | 'royal-crest'
  | 'floral-vine'
  | 'islamic-star'
  | 'christian-botanical'
  | 'asian-clouds'
  | 'art-deco-fan'
  | 'minimal-hairline'
  | 'coastal-shell'
  | 'pastel-ribbon'
  | 'celtic-knot'
  | 'marigold-toran'
  | 'wax-monogram'
  | 'vintage-stamp';

export type OpeningStyle =
  | 'envelope-wax'
  | 'velvet-curtains'
  | 'botanical-veil'
  | 'editorial-gate';

export type SurfaceTexture =
  | 'none'
  | 'pattern-damask'
  | 'pattern-linen'
  | 'pattern-artdeco'
  | 'pattern-waves'
  | 'pattern-dots-gold'
  | 'pattern-geometric';

export interface WeddingEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  dressCode: string;
}

export const MAX_GALLERY_PHOTOS = 20;

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
  mediaAssetId?: string;
}

export type GalleryLayout = 'cards' | 'grid' | 'masonry';

export type HeroPhotoFit = 'cover' | 'contain';

export interface HeroPhotoPosition {
  x: number;
  y: number;
}

export interface MediaAssetRecord {
  id: string;
  invitationId: string;
  ownerId: string;
  kind: 'audio_chunk' | 'gallery_photo';
  assetGroupId: string;
  chunkIndex: number;
  totalChunks: number;
  mimeType: string;
  fileName: string;
  data: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvitationDesign {
  backgroundColor: string;
  accentColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  ornamentStyle: OrnamentStyle;
  layoutVariant: HeroLayoutVariant;
  openingStyle: OpeningStyle;
  backgroundImage: string;
  galleryLayout?: GalleryLayout;
}

export type TemplateBadge = 'New' | 'Hot';

export type ChungDoiSceneVariant =
  | 'crimson-mandapam'
  | 'burgundy-envelope'
  | 'udaipur-bougainvillea'
  | 'kalash-toran'
  | 'peacock-courtyard'
  | 'gold-wreath'
  | 'sage-watercolor'
  | 'cobalt-heritage'
  | 'ivory-calligraphy'
  | 'obsidian-satin'
  | 'velvet-crimson-filigree'
  | 'midnight-navy-filigree'
  | 'emerald-velvet-filigree'
  | 'baroque-portrait'
  | 'lavender-envelope'
  | 'porcelain-blue'
  | 'midnight-plum-peony'
  | 'song-hy-red'
  | 'cherry-blossom'
  | 'emerald-ribbon'
  | 'saraya-gold'
  | 'mahal-pink';

export interface TemplateDefinition {
  id: string;
  name: string;
  category: TemplateCategory;
  tagline: string;
  culturalGreeting: string;
  surfaceColor: string;
  texture: SurfaceTexture;
  isDark: boolean;
  badges?: TemplateBadge[];
  sceneVariant?: ChungDoiSceneVariant;
  design: InvitationDesign;
  sampleCouple: {
    brideName: string;
    groomName: string;
    brideFamily: string;
    groomFamily: string;
    weddingDate: string;
    venueName: string;
    venueAddress: string;
    introduction: string;
    couplePhoto: string;
  };
}

export const DEFAULT_GUEST_GROUPS: string[] = [
  "Bride's Family",
  "Groom's Family",
  'Friends',
  'Relatives',
  'Colleagues',
  'VIP Guests',
];

export type CustomQuestionType = 'yes_no' | 'multiple_choice' | 'text';

export interface CustomRsvpQuestion {
  id: string;
  label: string;
  type: CustomQuestionType;
  options: string[];
  required: boolean;
}

export interface CustomRsvpAnswer {
  questionId: string;
  questionLabel: string;
  answer: string;
}

export interface GuestPassInfo {
  displayName: string;
  personalGreeting?: string;
  maxGuests?: number;
  assignedQuestionIds?: string[];
}

export interface InvitationViewEvent {
  id: string;
  invitationId: string;
  ownerId: string;
  guestToken: string;
  guestName: string;
  dateKey: string;
  createdAt?: unknown;
}

export interface Invitation {
  id: string;
  ownerId: string;
  slug: string;
  status: 'draft' | 'published';
  templateId: string;
  brideName: string;
  groomName: string;
  couplePhoto: string;
  brideFamily: string;
  groomFamily: string;
  introduction: string;
  engagementDate: string;
  weddingDate: string;
  receptionDate: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  musicTrackId: string;
  musicEnabled: boolean;
  events: WeddingEvent[];
  gallery: GalleryPhoto[];
  design: InvitationDesign;
  editorConfig?: Record<string, unknown>;
  guestGroups?: string[];
  customQuestions?: CustomRsvpQuestion[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Guest {
  id: string;
  invitationId: string;
  ownerId: string;
  name: string;
  email: string;
  phone: string;
  group: string;
  inviteToken: string;
  inviteStatus: 'not_sent' | 'sent' | 'opened';
  rsvpStatus: 'pending' | 'accepted' | 'declined';
  guestCount: number;
  maxGuests?: number;
  personalGreeting?: string;
  notes?: string;
  assignedQuestionIds?: string[];
  dietaryNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RsvpResponse {
  id: string;
  invitationId: string;
  ownerId: string;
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
  createdAt?: unknown;
}

export interface GuestWish {
  id: string;
  invitationId: string;
  ownerId: string;
  published: boolean;
  authorName: string;
  relationship: string;
  message: string;
  createdAt?: unknown;
}

export interface MusicTrack {
  id: string;
  title: string;
  subtitle: string;
  mood: string;
  tempo: number;
}

export function slugify(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
  return cleaned.length >= 3 ? cleaned : `wedding-${cleaned || 'celebration'}`;
}

export function clampStr(val: string | undefined | null, max: number): string {
  return (val ?? '').toString().slice(0, max);
}

export const HEADING_FONTS = [
  { label: 'Cormorant Garamond', value: "'Cormorant Garamond', Georgia, serif" },
  { label: 'Playfair Display', value: "'Playfair Display', Georgia, serif" },
  { label: 'Cinzel', value: "'Cinzel', Georgia, serif" },
  { label: 'Bodoni Moda', value: "'Bodoni Moda', Georgia, serif" },
  { label: 'Fraunces', value: "'Fraunces', Georgia, serif" },
  { label: 'Marcellus', value: "'Marcellus', Georgia, serif" },
  { label: 'Prata', value: "'Prata', Georgia, serif" },
  { label: 'Yeseva One', value: "'Yeseva One', Georgia, serif" },
  { label: 'Great Vibes', value: "'Great Vibes', cursive" },
  { label: 'Alex Brush', value: "'Alex Brush', cursive" },
  { label: 'The Nautigal', value: "'The Nautigal', 'Great Vibes', cursive" },
  { label: 'Viaoda Libre', value: "'Viaoda Libre', 'Cinzel', Georgia, serif" },
];

export const BODY_FONTS = [
  { label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
  { label: 'DM Sans', value: "'DM Sans', sans-serif" },
  { label: 'Manrope', value: "'Manrope', sans-serif" },
  { label: 'Lora', value: "'Lora', Georgia, serif" },
  { label: 'Cormorant Garamond', value: "'Cormorant Garamond', Georgia, serif" },
  { label: 'Libre Baskerville', value: "'Libre Baskerville', Georgia, serif" },
  { label: 'EB Garamond', value: "'EB Garamond', Georgia, serif" },
];
