import { GalleryLayout } from '../types/wedding';

const PREFIX = 'duet_gallery_layout_';

export function getStoredGalleryLayout(invitationId?: string): GalleryLayout {
  if (!invitationId || typeof window === 'undefined') return 'cards';
  try {
    const val = window.localStorage.getItem(`${PREFIX}${invitationId}`);
    if (val === 'cards' || val === 'grid' || val === 'masonry') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'cards';
}

export function setStoredGalleryLayout(invitationId: string | undefined, layout: GalleryLayout): void {
  if (!invitationId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${PREFIX}${invitationId}`, layout);
  } catch {
    // ignore storage errors
  }
}
