import { GalleryPhoto, MusicTrack } from '../types/wedding';

export const WEDDING_PHOTOS = {
  heroVilla: '/src/assets/images/wedding_hero_editorial_1795888292468.jpg',
  coupleRoyal: '/src/assets/images/couple_portrait_royal_1795888292293.jpg',
  coupleGarden: '/src/assets/images/couple_portrait_garden_1795888302642.jpg',
  venueTwilight: '/src/assets/images/wedding_venue_palace_1795888293539.jpg',
  stationeryFlatlay: '/src/assets/images/wedding_floral_details_1795888295883.jpg',
  coupleDestination: '/src/assets/images/couple_portrait_destination_1795888296151.jpg',
} as const;

export const DESIGNER_ARTWORK = {
  crimsonMandapam: '/src/assets/images/tpl_crimson_mandapam_1795894356148.jpg',
  udaipurPalace: '/src/assets/images/tpl_udaipur_palace_1795894359082.jpg',
  kalashToran: '/src/assets/images/tpl_kalash_toran_1795894360166.jpg',
  mughalPeacock: '/src/assets/images/tpl_mughal_peacock_1795894362624.jpg',
  sarayaGoldHero: '/src/assets/images/saraya_gold_plate_1796029843651.jpg',
  mahalPinkHero: '/src/assets/images/mahal_pink_plate_1796029845164.jpg',
} as const;

export const DECORATIVE_PACKS = {
  mughalHeritage: '/assets/decor/decor_mughal_heritage.png',
  palacePavilion: '/assets/decor/decor_palace_pavilion.png',
  indianMarigold: '/assets/decor/decor_indian_marigold.png',
  botanicalFloral: '/assets/decor/decor_botanical_floral.png',
  porcelainBlue: '/assets/decor/decor_porcelain_blue.png',
  lavenderWisteria: '/assets/decor/decor_lavender_wisteria.png',
  crimsonRose: '/assets/decor/decor_crimson_rose.png',
  baroqueGold: '/assets/decor/decor_baroque_gold.png',
  artDecoGatsby: '/assets/decor/decor_artdeco_gatsby.png',
  minimalOlive: '/assets/decor/decor_minimal_olive.png',
  asianBlossom: '/assets/decor/decor_asian_blossom.png',
  coastalCitrus: '/assets/decor/decor_coastal_citrus.png',
} as const;

export const DECORATIVE_FOOTERS = {
  mughalHeritage: '/assets/decor/decor_mughal_heritage_footer.png',
  palacePavilion: '/assets/decor/decor_palace_pavilion_footer.png',
  indianMarigold: '/assets/decor/decor_indian_marigold_footer.png',
  botanicalFloral: '/assets/decor/decor_botanical_floral_footer.png',
  porcelainBlue: '/assets/decor/decor_porcelain_blue_footer.png',
  lavenderWisteria: '/assets/decor/decor_lavender_wisteria_footer.png',
  crimsonRose: '/assets/decor/decor_crimson_rose_footer.png',
  baroqueGold: '/assets/decor/decor_baroque_gold_footer.png',
  artDecoGatsby: '/assets/decor/decor_artdeco_gatsby_footer.png',
  minimalOlive: '/assets/decor/decor_minimal_olive_footer.png',
  asianBlossom: '/assets/decor/decor_asian_blossom_footer.png',
  coastalCitrus: '/assets/decor/decor_coastal_citrus_footer.png',
} as const;

export const MAHAL_PINK_ASSETS = {
  archFrame: '/assets/decor/mahal_arch_frame.png',
  heroPalace: '/assets/decor/mahal_hero_palace.png',
  topFloral: '/assets/decor/mahal_top_floral.png',
  peacockSpray: '/assets/decor/mahal_peacock_spray.png',
  footerScene: '/assets/decor/mahal_footer_scene.png',
  sidePavilion: '/assets/decor/decor_palace_pavilion.png',
  sideFloral: '/assets/decor/decor_botanical_floral.png',
} as const;


export const CURATED_PHOTO_CHOICES = [
  { label: 'Royal Heritage Portrait', url: WEDDING_PHOTOS.coupleRoyal },
  { label: 'Botanical Conservatory Couple', url: WEDDING_PHOTOS.coupleGarden },
  { label: 'Coastal Sunset Portrait', url: WEDDING_PHOTOS.coupleDestination },
  { label: 'Villa Courtyard Ceremony', url: WEDDING_PHOTOS.heroVilla },
  { label: 'Twilight Reception Banquet', url: WEDDING_PHOTOS.venueTwilight },
  { label: 'Cotton Stationery & Rings', url: WEDDING_PHOTOS.stationeryFlatlay },
];

export const DEFAULT_GALLERY_PHOTOS: GalleryPhoto[] = [
  { id: 'g-1', url: WEDDING_PHOTOS.coupleRoyal, caption: 'Under the palace archway at golden hour' },
  { id: 'g-2', url: WEDDING_PHOTOS.heroVilla, caption: 'Our ceremony courtyard' },
  { id: 'g-3', url: WEDDING_PHOTOS.venueTwilight, caption: 'Candlelit dinner under the stars' },
  { id: 'g-4', url: WEDDING_PHOTOS.stationeryFlatlay, caption: 'The rings and keepsake vows' },
  { id: 'g-5', url: WEDDING_PHOTOS.coupleGarden, caption: 'A quiet stroll through the conservatory' },
  { id: 'g-6', url: WEDDING_PHOTOS.coupleDestination, caption: 'Sunset over the coast' },
];

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'canon-harp',
    title: 'Canon in D — Soft Harp & Piano',
    subtitle: 'Classic Processional',
    mood: 'Timeless & Romantic',
    tempo: 68,
  },
  {
    id: 'clair-felt',
    title: 'Moonlight Nocturne — Felt Piano',
    subtitle: 'Intimate Chamber Solo',
    mood: 'Calm & Dreamy',
    tempo: 60,
  },
  {
    id: 'royal-raga',
    title: 'Mangal Dhun — Warm Sitar & Tanpura',
    subtitle: 'Traditional Auspicious Melody',
    mood: 'Heritage & Festive',
    tempo: 74,
  },
  {
    id: 'garden-strings',
    title: 'Conservatory Waltz — Cello & Violin',
    subtitle: 'Garden String Duo',
    mood: 'Airy & Elegant',
    tempo: 76,
  },
  {
    id: 'acoustic-vows',
    title: 'Golden Hour — Fingerpicked Guitar',
    subtitle: 'Warm Acoustic Prelude',
    mood: 'Modern & Intimate',
    tempo: 72,
  },
  {
    id: 'starlight-celesta',
    title: 'Starlight Lullaby — Music Box & Strings',
    subtitle: 'Gentle Evening Chime',
    mood: 'Delicate & Ethereal',
    tempo: 64,
  },
];
