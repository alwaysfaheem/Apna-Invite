import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampStr,
  GalleryPhoto,
  Guest,
  GuestWish,
  Invitation,
  MAX_GALLERY_PHOTOS,
  RsvpResponse,
  slugify,
} from '../types/wedding';
import { chunksToAudioObjectUrl } from '../utils/audioUpload';
import {
  InvitationEditorConfig,
  sanitizeEditorConfigForCloud,
} from '../utils/editorConfigStore';

function toSafeMediaAssetId(prefix: string, rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  return `${prefix}_${cleaned || Date.now().toString(36)}`;
}

function sanitizeInvitationPayload(
  inv: Invitation,
  ownerId: string,
  isNew: boolean,
  preparedGallery: Array<{ id: string; url: string; caption: string; mediaAssetId?: string }>
) {
  const cleanEvents = (inv.events || []).slice(0, 10).map((ev, idx) => ({
    id: clampStr(ev.id || `ev-${idx + 1}`, 40),
    title: clampStr(ev.title || 'Ceremony', 120),
    date: clampStr(ev.date || '', 40),
    time: clampStr(ev.time || '', 60),
    venueName: clampStr(ev.venueName || '', 160),
    address: clampStr(ev.address || '', 300),
    mapsUrl: clampStr(ev.mapsUrl || '', 500),
    dressCode: clampStr(ev.dressCode || '', 80),
  }));

  const cleanGallery = preparedGallery.slice(0, MAX_GALLERY_PHOTOS).map((g, idx) => {
    const item: Record<string, string> = {
      id: clampStr(g.id || `g-${idx + 1}`, 48),
      url: clampStr(g.url || '', 260000),
      caption: clampStr(g.caption || '', 160),
    };
    if (g.mediaAssetId) {
      item.mediaAssetId = clampStr(g.mediaAssetId, 100);
    }
    return item;
  });

  const cleanTemplateId =
    clampStr(inv.templateId || 'udaipur-heritage', 80)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '') || 'udaipur-heritage';

  const safeGalleryLayout =
    inv.design.galleryLayout === 'cards' ||
    inv.design.galleryLayout === 'grid' ||
    inv.design.galleryLayout === 'masonry'
      ? inv.design.galleryLayout
      : undefined;

  const base: Record<string, unknown> = {
    slug: slugify(inv.slug),
    status: inv.status === 'published' ? 'published' : 'draft',
    templateId: cleanTemplateId,
    brideName: clampStr((inv.brideName || '').trim() || 'Bride', 80),
    groomName: clampStr((inv.groomName || '').trim() || 'Groom', 80),
    couplePhoto: clampStr(inv.couplePhoto || '', 290000),
    brideFamily: clampStr(inv.brideFamily || '', 240),
    groomFamily: clampStr(inv.groomFamily || '', 240),
    introduction: clampStr(inv.introduction || '', 1500),
    engagementDate: clampStr(inv.engagementDate || '', 40),
    weddingDate: clampStr(inv.weddingDate || '', 40),
    receptionDate: clampStr(inv.receptionDate || '', 40),
    venueName: clampStr(inv.venueName || '', 160),
    venueAddress: clampStr(inv.venueAddress || '', 400),
    mapsUrl: clampStr(inv.mapsUrl || '', 500),
    contactName: clampStr(inv.contactName || '', 100),
    contactPhone: clampStr(inv.contactPhone || '', 40),
    contactEmail: clampStr(inv.contactEmail || '', 120),
    musicTrackId: clampStr(inv.musicTrackId || 'canon-harp', 60),
    musicEnabled: Boolean(inv.musicEnabled),
    events: cleanEvents,
    gallery: cleanGallery,
    design: {
      backgroundColor: clampStr(inv.design.backgroundColor || '#FAF9F7', 30),
      accentColor: clampStr(inv.design.accentColor || '#8B1E2D', 30),
      textColor: clampStr(inv.design.textColor || '#1C1917', 30),
      headingFont: clampStr(inv.design.headingFont || "'Cormorant Garamond', Georgia, serif", 80),
      bodyFont: clampStr(inv.design.bodyFont || "'Plus Jakarta Sans', sans-serif", 80),
      ornamentStyle: clampStr(inv.design.ornamentStyle || 'minimal-hairline', 60),
      layoutVariant: clampStr(inv.design.layoutVariant || 'arch-royal', 60),
      openingStyle: clampStr(inv.design.openingStyle || 'envelope-wax', 60),
      backgroundImage: clampStr(inv.design.backgroundImage || '', 290000),
      ...(safeGalleryLayout ? { galleryLayout: safeGalleryLayout } : {}),
    },
    updatedAt: serverTimestamp(),
  };

  if (inv.editorConfig && typeof inv.editorConfig === 'object') {
    base.editorConfig = sanitizeEditorConfigForCloud(
      inv.editorConfig as Partial<InvitationEditorConfig>
    );
  }

  if (isNew) {
    base.ownerId = ownerId;
    base.createdAt = serverTimestamp();
  }

  return base;
}

/**
 * Hydrates any gallery photos stored in `invitations/{id}/mediaAssets` back into data URIs.
 */
async function hydrateGalleryMediaAssets(inv: Invitation): Promise<Invitation> {
  const needsHydration = (inv.gallery || []).some(
    (g) => Boolean(g.mediaAssetId) && (!g.url || g.url.length === 0)
  );
  if (!needsHydration) return inv;

  try {
    const q = query(
      collection(db, 'invitations', inv.id, 'mediaAssets'),
      where('kind', '==', 'gallery_photo')
    );
    const snap = await getDocs(q);
    const assetMap = new Map<string, string>();
    snap.docs.forEach((d) => {
      const data = d.data() as { data?: string };
      if (typeof data.data === 'string' && data.data.length > 0) {
        assetMap.set(d.id, data.data);
      }
    });

    const hydratedGallery: GalleryPhoto[] = (inv.gallery || [])
      .map((g) => {
        if (g.mediaAssetId && assetMap.has(g.mediaAssetId)) {
          return { ...g, url: assetMap.get(g.mediaAssetId)! };
        }
        return g;
      })
      .filter((g) => Boolean(g.url));

    return { ...inv, gallery: hydratedGallery };
  } catch {
    return inv;
  }
}

/**
 * Persists uploaded gallery photo data URIs into `invitations/{id}/mediaAssets`
 * so even 20 uploaded photos stay safely under Firestore's 1MB single-document limit.
 */
async function syncGalleryMediaAssets(
  invitationId: string,
  ownerId: string,
  gallery: GalleryPhoto[]
): Promise<Array<{ id: string; url: string; caption: string; mediaAssetId?: string }>> {
  const activeAssetIds = new Set<string>();
  const assetsToWrite: Array<{
    assetId: string;
    photoId: string;
    dataUrl: string;
    caption: string;
  }> = [];

  const prepared = (gallery || []).slice(0, MAX_GALLERY_PHOTOS).map((g, idx) => {
    const photoId = clampStr(g.id || `g-${idx + 1}`, 48);
    if (g.url && g.url.startsWith('data:')) {
      const assetId = toSafeMediaAssetId('gp', photoId);
      activeAssetIds.add(assetId);
      assetsToWrite.push({
        assetId,
        photoId,
        dataUrl: clampStr(g.url, 260000),
        caption: clampStr(g.caption || '', 160),
      });
      return {
        id: photoId,
        url: '',
        caption: clampStr(g.caption || '', 160),
        mediaAssetId: assetId,
      };
    }
    return {
      id: photoId,
      url: clampStr(g.url || '', 260000),
      caption: clampStr(g.caption || '', 160),
    };
  });

  // Read existing gallery_photo assets once to avoid redundant writes & clean up deleted photos
  const existingAssetData = new Map<string, string>();
  const existingDocsById = new Map<string, ReturnType<typeof doc>>();
  let existingListLoaded = false;
  try {
    const existingSnap = await getDocs(
      query(
        collection(db, 'invitations', invitationId, 'mediaAssets'),
        where('kind', '==', 'gallery_photo')
      )
    );
    existingListLoaded = true;
    existingSnap.docs.forEach((d) => {
      const row = d.data() as { data?: string };
      existingAssetData.set(d.id, row.data || '');
      existingDocsById.set(d.id, d.ref);
    });
  } catch {
    existingListLoaded = false;
  }

  // Write only new or modified gallery_photo assets in small safe batches (max 3 per batch
  // so multi-doc security rule parent lookups always stay well under Firestore's batch cap)
  const changedAssets = assetsToWrite.filter(
    (item) => existingAssetData.get(item.assetId) !== item.dataUrl
  );
  for (let i = 0; i < changedAssets.length; i += 3) {
    const slice = changedAssets.slice(i, i + 3);
    const batch = writeBatch(db);
    for (const item of slice) {
      const ref = doc(db, 'invitations', invitationId, 'mediaAssets', item.assetId);
      let docExists = existingDocsById.has(item.assetId);
      if (!existingListLoaded) {
        try {
          const singleSnap = await getDoc(ref);
          docExists = singleSnap.exists();
        } catch {
          docExists = false;
        }
      }
      if (docExists) {
        batch.update(ref, {
          fileName: item.caption || 'gallery-photo.jpg',
          data: item.dataUrl,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          invitationId,
          ownerId,
          kind: 'gallery_photo',
          assetGroupId: item.photoId,
          chunkIndex: 0,
          totalChunks: 1,
          mimeType: 'image/jpeg',
          fileName: item.caption || 'gallery-photo.jpg',
          data: item.dataUrl,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  }

  // Clean up orphaned gallery_photo assets removed by the user (max 4 deletes per batch)
  const staleRefs = Array.from(existingDocsById.entries())
    .filter(([id]) => !activeAssetIds.has(id))
    .map(([, ref]) => ref);
  for (let i = 0; i < staleRefs.length; i += 4) {
    const batch = writeBatch(db);
    staleRefs.slice(i, i + 4).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  return prepared;
}

/**
 * Persists custom uploaded audio chunks (MP3/WAV/AAC/M4A/OGG) in `invitations/{id}/mediaAssets`.
 * Deletes any previous audio chunks belonging to replaced songs.
 */
export async function saveCustomAudioAssets(
  invitationId: string,
  ownerId: string,
  audio: {
    audioId: string;
    fileName: string;
    mimeType: string;
    chunks: string[];
  }
): Promise<void> {
  const path = `invitations/${invitationId}/mediaAssets`;
  try {
    const safeGroup = clampStr(audio.audioId, 64).replace(/[^a-zA-Z0-9_-]/g, '');
    const totalChunks = Math.min(40, audio.chunks.length);

    // Check existing audio chunks so we skip re-writing identical audio and delete replaced songs
    const existingSnap = await getDocs(
      query(
        collection(db, 'invitations', invitationId, 'mediaAssets'),
        where('kind', '==', 'audio_chunk')
      )
    );
    const alreadySavedIds = new Set<string>();
    const staleDocs = existingSnap.docs.filter((d) => {
      const row = d.data() as { assetGroupId?: string };
      if (row.assetGroupId === safeGroup) {
        alreadySavedIds.add(d.id);
        return false;
      }
      return true;
    });

    // Keep delete batches small (max 4 per batch) to stay safely under Firestore rule lookup caps
    for (let i = 0; i < staleDocs.length; i += 4) {
      const delBatch = writeBatch(db);
      staleDocs.slice(i, i + 4).forEach((d) => delBatch.delete(d.ref));
      await delBatch.commit();
    }

    // Write any missing chunks in batches of 3 (<= 780KB & <= 6 rule lookups per batch)
    const missingIndices: number[] = [];
    for (let idx = 0; idx < totalChunks; idx += 1) {
      const assetId = toSafeMediaAssetId('ac', `${safeGroup}_${idx}`);
      if (!alreadySavedIds.has(assetId)) {
        missingIndices.push(idx);
      }
    }

    for (let i = 0; i < missingIndices.length; i += 3) {
      const batch = writeBatch(db);
      const slice = missingIndices.slice(i, i + 3);
      for (const idx of slice) {
        const assetId = toSafeMediaAssetId('ac', `${safeGroup}_${idx}`);
        const ref = doc(db, 'invitations', invitationId, 'mediaAssets', assetId);
        batch.set(ref, {
          invitationId,
          ownerId,
          kind: 'audio_chunk',
          assetGroupId: safeGroup,
          chunkIndex: idx,
          totalChunks,
          mimeType: clampStr(audio.mimeType || 'audio/mpeg', 60),
          fileName: clampStr(audio.fileName || 'Custom Wedding Song', 160),
          data: clampStr(audio.chunks[idx] || '', 260000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Deletes all custom uploaded audio chunks for an invitation when the user removes custom audio.
 */
export async function deleteCustomAudioAssets(invitationId: string): Promise<void> {
  const path = `invitations/${invitationId}/mediaAssets`;
  try {
    const existingSnap = await getDocs(
      query(
        collection(db, 'invitations', invitationId, 'mediaAssets'),
        where('kind', '==', 'audio_chunk')
      )
    );
    for (let i = 0; i < existingSnap.docs.length; i += 4) {
      const batch = writeBatch(db);
      existingSnap.docs.slice(i, i + 4).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Loads ordered custom audio chunks from Firestore and reconstructs a playable Blob URL
 * for both the invitation editor (on reopen) and published guest invitations (without login).
 * Uses a single-field where() query so no composite Firestore index is required.
 */
export async function loadCustomAudioUrl(
  invitationId: string,
  audioId: string,
  fallbackMime = 'audio/mpeg'
): Promise<{ objectUrl: string; chunks: string[]; mimeType: string; fileName: string } | null> {
  if (!invitationId || !audioId) return null;
  try {
    const q = query(
      collection(db, 'invitations', invitationId, 'mediaAssets'),
      where('assetGroupId', '==', audioId)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const rows = snap.docs
      .map((d) => d.data() as {
        kind?: string;
        chunkIndex: number;
        totalChunks: number;
        mimeType: string;
        fileName: string;
        data: string;
      })
      .filter((r) => r.kind === 'audio_chunk')
      .sort((a, b) => (a.chunkIndex ?? 0) - (b.chunkIndex ?? 0));

    if (rows.length === 0) return null;
    const expectedTotal = rows[0]?.totalChunks || rows.length;
    if (rows.length < expectedTotal) return null;

    const chunks = rows.map((r) => r.data || '');
    const mimeType = rows[0]?.mimeType || fallbackMime;
    const fileName = rows[0]?.fileName || 'Custom Wedding Song';
    const objectUrl = chunksToAudioObjectUrl(chunks, mimeType);
    return { objectUrl, chunks, mimeType, fileName };
  } catch {
    return null;
  }
}

export async function checkSlugAvailability(
  rawSlug: string,
  currentInvitationId?: string
): Promise<{ available: boolean; normalizedSlug: string }> {
  const normalizedSlug = slugify(rawSlug);
  const slugPath = `slugs/${normalizedSlug}`;
  try {
    const snap = await getDoc(doc(db, 'slugs', normalizedSlug));
    if (!snap.exists()) {
      return { available: true, normalizedSlug };
    }
    const data = snap.data();
    return {
      available: Boolean(currentInvitationId && data.invitationId === currentInvitationId),
      normalizedSlug,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slugPath);
  }
}

export async function saveInvitation(
  inv: Invitation,
  ownerId: string,
  previousSlug?: string
): Promise<Invitation> {
  const cleanSlug = slugify(inv.slug);
  let activePath = `invitations/${inv.id}`;
  let activeOp: OperationType = OperationType.WRITE;
  try {
    activePath = `slugs/${cleanSlug}`;
    activeOp = OperationType.GET;
    const slugRef = doc(db, 'slugs', cleanSlug);
    const existingSlugSnap = await getDoc(slugRef);
    if (
      existingSlugSnap.exists() &&
      (existingSlugSnap.data().invitationId !== inv.id ||
        existingSlugSnap.data().ownerId !== ownerId)
    ) {
      throw new Error(
        `The URL "/invite/${cleanSlug}" is already taken. Please choose another unique URL.`
      );
    }

    activePath = `invitations/${inv.id}`;
    activeOp = OperationType.GET;
    const invRef = doc(db, 'invitations', inv.id);
    const existingInvSnap = await getDoc(invRef);
    const isNew = !existingInvSnap.exists();

    if (!isNew && existingInvSnap.data().ownerId !== ownerId) {
      throw new Error(
        'This invitation belongs to a different account. Please duplicate it or create a new invitation from your account.'
      );
    }

    const existingSlugIsOurs =
      existingSlugSnap.exists() &&
      existingSlugSnap.data().invitationId === inv.id &&
      existingSlugSnap.data().ownerId === ownerId;

    const writeSlugDoc = async () => {
      activePath = `slugs/${cleanSlug}`;
      if (existingSlugIsOurs) {
        activeOp = OperationType.UPDATE;
        await updateDoc(slugRef, {
          invitationId: inv.id,
          status: inv.status === 'published' ? 'published' : 'draft',
          updatedAt: serverTimestamp(),
        });
      } else {
        activeOp = OperationType.CREATE;
        await setDoc(slugRef, {
          slug: cleanSlug,
          invitationId: inv.id,
          ownerId,
          status: inv.status === 'published' ? 'published' : 'draft',
          updatedAt: serverTimestamp(),
        });
      }
    };

    const cleanupOldSlug = async () => {
      if (!previousSlug || previousSlug === cleanSlug) return;
      try {
        const oldSlugRef = doc(db, 'slugs', slugify(previousSlug));
        const oldSnap = await getDoc(oldSlugRef);
        if (
          oldSnap.exists() &&
          oldSnap.data().invitationId === inv.id &&
          oldSnap.data().ownerId === ownerId
        ) {
          await deleteDoc(oldSlugRef);
        }
      } catch {
        // Non-fatal if previous slug was already removed
      }
    };

    // For brand-new invitations, create the parent invitation document first (with empty data URLs for gallery)
    // so mediaAssets Master Gate (`exists(/invitations/{id})`) succeeds immediately.
    const hasUploadedGalleryData = (inv.gallery || []).some((g) => g.url?.startsWith('data:'));

    if (isNew && hasUploadedGalleryData) {
      const placeholderGallery = (inv.gallery || []).slice(0, MAX_GALLERY_PHOTOS).map((g, idx) => {
        const photoId = clampStr(g.id || `g-${idx + 1}`, 48);
        return g.url?.startsWith('data:')
          ? {
              id: photoId,
              url: '',
              caption: clampStr(g.caption || '', 160),
              mediaAssetId: toSafeMediaAssetId('gp', photoId),
            }
          : {
              id: photoId,
              url: clampStr(g.url || '', 260000),
              caption: clampStr(g.caption || '', 160),
            };
      });

      const initialPayload = sanitizeInvitationPayload(
        { ...inv, slug: cleanSlug },
        ownerId,
        true,
        placeholderGallery
      );

      activePath = `invitations/${inv.id}`;
      activeOp = OperationType.CREATE;
      await setDoc(invRef, initialPayload);

      await writeSlugDoc();

      // Now write the offloaded gallery photos into `mediaAssets`
      activePath = `invitations/${inv.id}/mediaAssets`;
      activeOp = OperationType.WRITE;
      await syncGalleryMediaAssets(inv.id, ownerId, inv.gallery || []);
      return { ...inv, ownerId, slug: cleanSlug };
    }

    // Existing doc (or new doc without data-URI gallery photos): sync mediaAssets cleanly
    activePath = `invitations/${inv.id}/mediaAssets`;
    activeOp = OperationType.WRITE;
    const preparedGallery = isNew
      ? (inv.gallery || []).slice(0, MAX_GALLERY_PHOTOS).map((g, idx) => ({
          id: clampStr(g.id || `g-${idx + 1}`, 48),
          url: clampStr(g.url || '', 260000),
          caption: clampStr(g.caption || '', 160),
        }))
      : await syncGalleryMediaAssets(inv.id, ownerId, inv.gallery || []);

    const payload = sanitizeInvitationPayload(
      { ...inv, slug: cleanSlug },
      ownerId,
      isNew,
      preparedGallery
    );

    activePath = `invitations/${inv.id}`;
    if (isNew) {
      activeOp = OperationType.CREATE;
      await setDoc(invRef, payload);
    } else {
      activeOp = OperationType.UPDATE;
      await updateDoc(invRef, payload);
    }

    await writeSlugDoc();
    await cleanupOldSlug();

    return { ...inv, ownerId, slug: cleanSlug };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('is already taken') ||
        error.message.includes('belongs to a different account'))
    ) {
      throw error;
    }
    handleFirestoreError(error, activeOp, activePath);
  }
}

export async function getInvitationById(invitationId: string): Promise<Invitation | null> {
  const path = `invitations/${invitationId}`;
  try {
    const snap = await getDoc(doc(db, 'invitations', invitationId));
    if (!snap.exists()) return null;
    const raw: Invitation = { id: snap.id, ...(snap.data() as Omit<Invitation, 'id'>) };
    return hydrateGalleryMediaAssets(raw);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getPublishedInvitationBySlug(rawSlug: string): Promise<Invitation | null> {
  const cleanSlug = slugify(rawSlug);
  const slugPath = `slugs/${cleanSlug}`;
  try {
    const slugSnap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!slugSnap.exists()) return null;
    const { invitationId, status } = slugSnap.data() as { invitationId: string; status: string };
    if (status !== 'published') return null;

    const invSnap = await getDoc(doc(db, 'invitations', invitationId));
    if (!invSnap.exists()) return null;
    const data = invSnap.data() as Omit<Invitation, 'id'>;
    if (data.status !== 'published') return null;
    const raw: Invitation = { id: invSnap.id, ...data };
    return hydrateGalleryMediaAssets(raw);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slugPath);
  }
}

export function subscribeUserInvitations(
  ownerId: string,
  callback: (invitations: Invitation[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'invitations';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const items: Invitation[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Invitation, 'id'>) }))
        .sort((a, b) => {
          const tA = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tB = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tB - tA;
        });
      callback(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function togglePublishInvitation(inv: Invitation, ownerId: string): Promise<'draft' | 'published'> {
  const nextStatus = inv.status === 'published' ? 'draft' : 'published';
  const invPath = `invitations/${inv.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'invitations', inv.id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'slugs', slugify(inv.slug)),
      {
        slug: slugify(inv.slug),
        invitationId: inv.id,
        ownerId,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await batch.commit();
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, invPath);
  }
}

export async function duplicateInvitation(inv: Invitation, ownerId: string): Promise<Invitation> {
  const newId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const newSlug = slugify(`${inv.slug}-copy-${Math.floor(100 + Math.random() * 899)}`);
  const copy: Invitation = {
    ...inv,
    id: newId,
    ownerId,
    slug: newSlug,
    status: 'draft',
  };
  return saveInvitation(copy, ownerId);
}

export async function deleteInvitation(inv: Invitation, ownerId: string): Promise<void> {
  const invPath = `invitations/${inv.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'invitations', inv.id));
    const slugRef = doc(db, 'slugs', slugify(inv.slug));
    const slugSnap = await getDoc(slugRef);
    if (slugSnap.exists() && slugSnap.data().ownerId === ownerId) {
      batch.delete(slugRef);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, invPath);
  }
}

// ==================== GUEST MANAGEMENT & SETTINGS ====================

export async function updateInvitationGuestSettings(
  invitationId: string,
  settings: {
    guestGroups?: string[];
    customQuestions?: import('../types/wedding').CustomRsvpQuestion[];
  }
): Promise<void> {
  const path = `invitations/${invitationId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (settings.guestGroups !== undefined) {
      payload.guestGroups = settings.guestGroups
        .map((g) => clampStr(g.trim(), 60))
        .filter(Boolean)
        .slice(0, 25);
    }
    if (settings.customQuestions !== undefined) {
      payload.customQuestions = settings.customQuestions.slice(0, 15).map((q, idx) => ({
        id: clampStr(q.id || `q_${Date.now()}_${idx}`, 48),
        label: clampStr(q.label.trim(), 200) || 'Custom Question',
        type: q.type === 'yes_no' || q.type === 'multiple_choice' || q.type === 'text' ? q.type : 'text',
        options: (q.options || [])
          .map((o) => clampStr(o.trim(), 80))
          .filter(Boolean)
          .slice(0, 10),
        required: Boolean(q.required),
      }));
    }
    await updateDoc(doc(db, 'invitations', invitationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function generateGuestToken(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function addGuestToInvitation(
  invitationId: string,
  ownerId: string,
  input: {
    name: string;
    email?: string;
    phone?: string;
    group?: string;
    guestCount?: number;
    maxGuests?: number;
    personalGreeting?: string;
    notes?: string;
    assignedQuestionIds?: string[];
    dietaryNotes?: string;
  }
): Promise<Guest> {
  const guestId = `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const inviteToken = generateGuestToken();
  const path = `invitations/${invitationId}/guests/${guestId}`;

  const safeMax = Math.max(1, Math.min(20, Number(input.maxGuests ?? input.guestCount) || 2));
  const safeCount = Math.max(1, Math.min(20, Number(input.guestCount ?? safeMax) || 1));
  const cleanGreeting = clampStr((input.personalGreeting || '').trim(), 300);
  const cleanNotes = clampStr((input.notes || '').trim(), 500);
  const cleanQIds = (input.assignedQuestionIds || [])
    .map((id) => clampStr(id, 48))
    .filter(Boolean)
    .slice(0, 15);

  const guestData = {
    invitationId,
    ownerId,
    name: clampStr(input.name.trim(), 120) || 'Honoured Guest',
    email: clampStr((input.email || '').trim(), 120),
    phone: clampStr((input.phone || '').trim(), 40),
    group: clampStr((input.group || "Bride's Family").trim(), 60),
    inviteToken,
    inviteStatus: 'not_sent' as const,
    rsvpStatus: 'pending' as const,
    guestCount: safeCount,
    maxGuests: safeMax,
    personalGreeting: cleanGreeting,
    notes: cleanNotes,
    assignedQuestionIds: cleanQIds,
    dietaryNotes: clampStr((input.dietaryNotes || '').trim(), 300),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'invitations', invitationId, 'guests', guestId), guestData);
    batch.set(doc(db, 'invitations', invitationId, 'guestPasses', inviteToken), {
      invitationId,
      ownerId,
      displayName: guestData.name,
      personalGreeting: cleanGreeting,
      maxGuests: safeMax,
      assignedQuestionIds: cleanQIds,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { id: guestId, ...guestData };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function importGuestsBatch(
  invitationId: string,
  ownerId: string,
  rows: Array<{
    name: string;
    email?: string;
    phone?: string;
    group?: string;
    guestCount?: number;
    maxGuests?: number;
    personalGreeting?: string;
    notes?: string;
    assignedQuestionIds?: string[];
  }>
): Promise<number> {
  const path = `invitations/${invitationId}/guests`;
  const validRows = rows.filter((r) => r.name && r.name.trim().length > 0).slice(0, 150);
  if (validRows.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (let i = 0; i < validRows.length; i++) {
      const r = validRows[i];
      const guestId = `g_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
      const inviteToken = generateGuestToken();
      const name = clampStr(r.name.trim(), 120);
      const safeMax = Math.max(1, Math.min(20, Number(r.maxGuests ?? r.guestCount) || 2));
      const safeCount = Math.max(1, Math.min(20, Number(r.guestCount ?? safeMax) || 1));
      const cleanGreeting = clampStr((r.personalGreeting || '').trim(), 300);
      const cleanNotes = clampStr((r.notes || '').trim(), 500);
      const cleanQIds = (r.assignedQuestionIds || [])
        .map((id) => clampStr(id, 48))
        .filter(Boolean)
        .slice(0, 15);

      batch.set(doc(db, 'invitations', invitationId, 'guests', guestId), {
        invitationId,
        ownerId,
        name,
        email: clampStr((r.email || '').trim(), 120),
        phone: clampStr((r.phone || '').trim(), 40),
        group: clampStr((r.group || 'Friends').trim(), 60),
        inviteToken,
        inviteStatus: 'not_sent',
        rsvpStatus: 'pending',
        guestCount: safeCount,
        maxGuests: safeMax,
        personalGreeting: cleanGreeting,
        notes: cleanNotes,
        assignedQuestionIds: cleanQIds,
        dietaryNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'invitations', invitationId, 'guestPasses', inviteToken), {
        invitationId,
        ownerId,
        displayName: name,
        personalGreeting: cleanGreeting,
        maxGuests: safeMax,
        assignedQuestionIds: cleanQIds,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return validRows.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateGuestRecord(
  invitationId: string,
  guestId: string,
  patch: Partial<
    Pick<
      Guest,
      | 'name'
      | 'email'
      | 'phone'
      | 'group'
      | 'inviteStatus'
      | 'rsvpStatus'
      | 'guestCount'
      | 'maxGuests'
      | 'personalGreeting'
      | 'notes'
      | 'assignedQuestionIds'
      | 'dietaryNotes'
    >
  >,
  inviteToken?: string
): Promise<void> {
  const path = `invitations/${invitationId}/guests/${guestId}`;
  try {
    const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const passPatch: Record<string, unknown> = {};

    if (patch.name !== undefined) {
      const cleanName = clampStr(patch.name.trim(), 120) || 'Honoured Guest';
      sanitized.name = cleanName;
      passPatch.displayName = cleanName;
    }
    if (patch.email !== undefined) sanitized.email = clampStr(patch.email.trim(), 120);
    if (patch.phone !== undefined) sanitized.phone = clampStr(patch.phone.trim(), 40);
    if (patch.group !== undefined) sanitized.group = clampStr(patch.group.trim(), 60);
    if (patch.inviteStatus !== undefined) sanitized.inviteStatus = patch.inviteStatus;
    if (patch.rsvpStatus !== undefined) sanitized.rsvpStatus = patch.rsvpStatus;
    if (patch.guestCount !== undefined) {
      sanitized.guestCount = Math.max(0, Math.min(20, Number(patch.guestCount) || 0));
    }
    if (patch.maxGuests !== undefined) {
      const safeMax = Math.max(1, Math.min(20, Number(patch.maxGuests) || 1));
      sanitized.maxGuests = safeMax;
      passPatch.maxGuests = safeMax;
    }
    if (patch.personalGreeting !== undefined) {
      const cleanGreeting = clampStr(patch.personalGreeting.trim(), 300);
      sanitized.personalGreeting = cleanGreeting;
      passPatch.personalGreeting = cleanGreeting;
    }
    if (patch.notes !== undefined) sanitized.notes = clampStr(patch.notes.trim(), 500);
    if (patch.assignedQuestionIds !== undefined) {
      const cleanIds = patch.assignedQuestionIds
        .map((id) => clampStr(id, 48))
        .filter(Boolean)
        .slice(0, 15);
      sanitized.assignedQuestionIds = cleanIds;
      passPatch.assignedQuestionIds = cleanIds;
    }
    if (patch.dietaryNotes !== undefined) sanitized.dietaryNotes = clampStr(patch.dietaryNotes.trim(), 300);

    const hasPassUpdates = Boolean(inviteToken && Object.keys(passPatch).length > 0);
    if (hasPassUpdates && inviteToken) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'invitations', invitationId, 'guests', guestId), sanitized);
      batch.update(doc(db, 'invitations', invitationId, 'guestPasses', inviteToken), {
        ...passPatch,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'invitations', invitationId, 'guests', guestId), sanitized);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkUpdateGuests(
  invitationId: string,
  targetGuests: Guest[],
  patch: Partial<Pick<Guest, 'group' | 'rsvpStatus' | 'inviteStatus' | 'assignedQuestionIds' | 'maxGuests'>>
): Promise<void> {
  if (targetGuests.length === 0) return;
  const path = `invitations/${invitationId}/guests`;
  try {
    const batch = writeBatch(db);
    const guestUpdate: Record<string, unknown> = { updatedAt: serverTimestamp() };
    const passUpdate: Record<string, unknown> = {};

    if (patch.group !== undefined) guestUpdate.group = clampStr(patch.group.trim(), 60);
    if (patch.rsvpStatus !== undefined) guestUpdate.rsvpStatus = patch.rsvpStatus;
    if (patch.inviteStatus !== undefined) guestUpdate.inviteStatus = patch.inviteStatus;
    if (patch.maxGuests !== undefined) {
      const safeMax = Math.max(1, Math.min(20, Number(patch.maxGuests) || 1));
      guestUpdate.maxGuests = safeMax;
      passUpdate.maxGuests = safeMax;
    }
    if (patch.assignedQuestionIds !== undefined) {
      const cleanIds = patch.assignedQuestionIds
        .map((id) => clampStr(id, 48))
        .filter(Boolean)
        .slice(0, 15);
      guestUpdate.assignedQuestionIds = cleanIds;
      passUpdate.assignedQuestionIds = cleanIds;
    }

    const syncPass = Object.keys(passUpdate).length > 0;
    for (const g of targetGuests.slice(0, 200)) {
      batch.update(doc(db, 'invitations', invitationId, 'guests', g.id), guestUpdate);
      if (syncPass && g.inviteToken) {
        batch.update(doc(db, 'invitations', invitationId, 'guestPasses', g.inviteToken), {
          ...passUpdate,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkDeleteGuests(invitationId: string, targetGuests: Guest[]): Promise<void> {
  if (targetGuests.length === 0) return;
  const path = `invitations/${invitationId}/guests`;
  try {
    const batch = writeBatch(db);
    for (const g of targetGuests.slice(0, 200)) {
      batch.delete(doc(db, 'invitations', invitationId, 'guests', g.id));
      if (g.inviteToken) {
        batch.delete(doc(db, 'invitations', invitationId, 'guestPasses', g.inviteToken));
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteGuestRecord(
  invitationId: string,
  guestId: string,
  inviteToken: string
): Promise<void> {
  const path = `invitations/${invitationId}/guests/${guestId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'invitations', invitationId, 'guests', guestId));
    if (inviteToken) {
      batch.delete(doc(db, 'invitations', invitationId, 'guestPasses', inviteToken));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeInvitationGuests(
  invitationId: string,
  ownerId: string,
  callback: (guests: Guest[]) => void,
  onError?: (err: Error) => void
) {
  const path = `invitations/${invitationId}/guests`;
  const q = query(collection(db, 'invitations', invitationId, 'guests'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Guest, 'id'>) }))
        .sort((a, b) => {
          const tA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tB - tA;
        });
      callback(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function resolveGuestPass(
  invitationId: string,
  token: string
): Promise<import('../types/wedding').GuestPassInfo | null> {
  if (!token || !/^[a-zA-Z0-9_-]{4,64}$/.test(token)) return null;
  try {
    const snap = await getDoc(doc(db, 'invitations', invitationId, 'guestPasses', token));
    if (!snap.exists()) return null;
    const data = snap.data() as {
      displayName?: string;
      personalGreeting?: string;
      maxGuests?: number;
      assignedQuestionIds?: string[];
    };
    if (!data.displayName) return null;
    return {
      displayName: data.displayName,
      personalGreeting: data.personalGreeting || '',
      maxGuests: typeof data.maxGuests === 'number' ? data.maxGuests : undefined,
      assignedQuestionIds: Array.isArray(data.assignedQuestionIds) ? data.assignedQuestionIds : undefined,
    };
  } catch {
    return null;
  }
}

export async function resolveGuestPassName(invitationId: string, token: string): Promise<string | null> {
  const info = await resolveGuestPass(invitationId, token);
  return info?.displayName || null;
}

// ==================== INVITATION VIEWS & OPENING HISTORY ====================

export async function recordInvitationView(
  invitationId: string,
  ownerId: string,
  opts?: { guestToken?: string; guestName?: string }
): Promise<void> {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const dateKey = `${yyyy}-${mm}-${dd}`;
  const viewId = `vw_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'invitations', invitationId, 'views', viewId), {
      invitationId,
      ownerId,
      guestToken: clampStr((opts?.guestToken || '').trim(), 64),
      guestName: clampStr((opts?.guestName || '').trim(), 120),
      dateKey,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking analytics log on public pages
  }
}

export function subscribeInvitationViews(
  invitationId: string,
  ownerId: string,
  callback: (views: import('../types/wedding').InvitationViewEvent[]) => void,
  onError?: (err: Error) => void
) {
  const path = `invitations/${invitationId}/views`;
  const q = query(collection(db, 'invitations', invitationId, 'views'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<import('../types/wedding').InvitationViewEvent, 'id'>),
        }))
        .sort((a, b) => {
          const tA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tB - tA;
        });
      callback(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

// ==================== PUBLIC RSVPS & WISHES ====================

export async function submitPublicRsvp(
  invitationId: string,
  ownerId: string,
  input: {
    guestName: string;
    guestToken?: string;
    attendance: 'accepted' | 'declined';
    guestCount: number;
    attendingEvents: string[];
    dietaryNotes?: string;
    phone?: string;
    additionalGuestNames?: string[];
    privateMessage?: string;
    customAnswers?: import('../types/wedding').CustomRsvpAnswer[];
  }
): Promise<void> {
  const rsvpId = `rsvp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `invitations/${invitationId}/rsvps/${rsvpId}`;

  const cleanAdditionalNames = (input.additionalGuestNames || [])
    .map((n) => clampStr(n.trim(), 100))
    .filter(Boolean)
    .slice(0, 15);

  const cleanCustomAnswers = (input.customAnswers || [])
    .slice(0, 15)
    .map((a) => ({
      questionId: clampStr(a.questionId, 48),
      questionLabel: clampStr(a.questionLabel, 200),
      answer: clampStr(a.answer.trim(), 300),
    }))
    .filter((a) => a.answer.length > 0);

  try {
    await setDoc(doc(db, 'invitations', invitationId, 'rsvps', rsvpId), {
      invitationId,
      ownerId,
      guestName: clampStr(input.guestName.trim(), 120) || 'Wedding Guest',
      guestToken: clampStr((input.guestToken || '').trim(), 64),
      attendance: input.attendance === 'declined' ? 'declined' : 'accepted',
      guestCount:
        input.attendance === 'declined'
          ? 0
          : Math.max(1, Math.min(20, Number(input.guestCount) || 1)),
      attendingEvents: (input.attendingEvents || []).slice(0, 10).map((e) => clampStr(e, 120)),
      dietaryNotes: clampStr((input.dietaryNotes || '').trim(), 300),
      phone: clampStr((input.phone || '').trim(), 40),
      additionalGuestNames: cleanAdditionalNames,
      privateMessage: clampStr((input.privateMessage || '').trim(), 500),
      customAnswers: cleanCustomAnswers,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeInvitationRsvps(
  invitationId: string,
  ownerId: string,
  callback: (rsvps: RsvpResponse[]) => void,
  onError?: (err: Error) => void
) {
  const path = `invitations/${invitationId}/rsvps`;
  const q = query(collection(db, 'invitations', invitationId, 'rsvps'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<RsvpResponse, 'id'>) }))
        .sort((a, b) => {
          const tA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tB - tA;
        });
      callback(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (e) {
        onError?.(e as Error);
      }
    }
  );
}

export async function deleteRsvpResponse(invitationId: string, rsvpId: string): Promise<void> {
  const path = `invitations/${invitationId}/rsvps/${rsvpId}`;
  try {
    await deleteDoc(doc(db, 'invitations', invitationId, 'rsvps', rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitPublicWish(
  invitationId: string,
  ownerId: string,
  input: {
    authorName: string;
    relationship?: string;
    message: string;
  }
): Promise<void> {
  const wishId = `wish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `invitations/${invitationId}/wishes/${wishId}`;
  try {
    await setDoc(doc(db, 'invitations', invitationId, 'wishes', wishId), {
      invitationId,
      ownerId,
      published: true,
      authorName: clampStr(input.authorName.trim(), 100) || 'Well-wisher',
      relationship: clampStr((input.relationship || '').trim(), 80),
      message: clampStr(input.message.trim(), 800),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicWishes(invitationId: string): Promise<GuestWish[]> {
  const path = `invitations/${invitationId}/wishes`;
  try {
    const q = query(collection(db, 'invitations', invitationId, 'wishes'), where('published', '==', true));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<GuestWish, 'id'>) }))
      .sort((a, b) => {
        const tA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tB - tA;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribePublicWishes(
  invitationId: string,
  callback: (wishes: GuestWish[]) => void
) {
  const path = `invitations/${invitationId}/wishes`;
  const q = query(collection(db, 'invitations', invitationId, 'wishes'), where('published', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<GuestWish, 'id'>) }))
        .sort((a, b) => {
          const tA = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const tB = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return tB - tA;
        });
      callback(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Keep public page resilient
      }
    }
  );
}

export async function deleteWish(invitationId: string, wishId: string): Promise<void> {
  const path = `invitations/${invitationId}/wishes/${wishId}`;
  try {
    await deleteDoc(doc(db, 'invitations', invitationId, 'wishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
