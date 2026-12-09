/**
 * Client-side custom wedding music upload, validation, base64 chunking (for Firestore persistence),
 * Blob URL reconstruction, and IndexedDB local draft caching.
 */

export const AUDIO_FILE_ACCEPT =
  'audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/aac,audio/mp4,audio/x-m4a,audio/ogg,audio/webm,.mp3,.wav,.aac,.m4a,.ogg';

export const MAX_CUSTOM_AUDIO_BYTES = 6 * 1024 * 1024; // 6 MB (~8MB base64 -> <= 37 chunks of 220KB)
export const AUDIO_CHUNK_SIZE = 220_000;

const SUPPORTED_AUDIO_EXTENSIONS = /\.(mp3|wav|aac|m4a|ogg|oga|webm)$/i;

export interface ProcessedCustomAudio {
  audioId: string;
  fileName: string;
  mimeType: string;
  size: number;
  duration: number;
  chunks: string[];
  objectUrl: string;
}

export function isSupportedAudioFile(file: File): boolean {
  if (file.type && file.type.startsWith('audio/')) return true;
  return SUPPORTED_AUDIO_EXTENSIONS.test(file.name || '');
}

function normalizeAudioMime(file: File): string {
  if (file.type && file.type.startsWith('audio/')) {
    return file.type.slice(0, 60);
  }
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.wav')) return 'audio/wav';
  if (name.endsWith('.aac')) return 'audio/aac';
  if (name.endsWith('.m4a')) return 'audio/mp4';
  if (name.endsWith('.ogg') || name.endsWith('.oga')) return 'audio/ogg';
  if (name.endsWith('.webm')) return 'audio/webm';
  return 'audio/mpeg';
}

export function formatAudioDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatAudioFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkStep = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkStep) {
    const sub = bytes.subarray(i, Math.min(i + chunkStep, bytes.length));
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function probeAudioDuration(objectUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;

    const done = (val: number) => {
      if (settled) return;
      settled = true;
      audio.src = '';
      resolve(Number.isFinite(val) && val > 0 ? Math.round(val) : 0);
    };

    const timer = window.setTimeout(() => done(0), 4000);
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      done(0);
    };
    audio.src = objectUrl;
  });
}

/**
 * Validates and processes a user-selected audio file into Firestore-safe base64 chunks
 * plus an immediate local Blob objectUrl for instant editor preview.
 */
export async function processCustomAudioFile(file: File): Promise<ProcessedCustomAudio> {
  if (!isSupportedAudioFile(file)) {
    throw new Error('Unsupported audio format. Please upload an MP3, WAV, AAC, M4A, or OGG file.');
  }
  if (file.size === 0) {
    throw new Error('The selected audio file appears to be empty.');
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    throw new Error('Audio file exceeds 6MB. Please choose a shorter or compressed MP3/AAC song (under 6MB).');
  }

  const mimeType = normalizeAudioMime(file);
  const buffer = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);

  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += AUDIO_CHUNK_SIZE) {
    chunks.push(base64.slice(offset, offset + AUDIO_CHUNK_SIZE));
  }

  if (chunks.length > 40) {
    throw new Error('Audio file is too large for cloud storage. Please use an MP3/AAC under 6MB.');
  }

  const blob = new Blob([buffer], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const duration = await probeAudioDuration(objectUrl);

  const cleanFileName = (file.name || 'Wedding Song')
    .replace(/\.[^/.]+$/, '')
    .replace(/[_]+/g, ' ')
    .trim()
    .slice(0, 110) || 'Custom Wedding Song';

  const audioId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    audioId,
    fileName: cleanFileName,
    mimeType,
    size: file.size,
    duration,
    chunks,
    objectUrl,
  };
}

/**
 * Reconstructs a playable Blob URL from ordered Firestore base64 chunks.
 */
export function chunksToAudioObjectUrl(chunks: string[], mimeType: string): string {
  const joined = chunks.join('');
  const bytes = base64ToUint8Array(joined);
  const safeBuffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([safeBuffer], { type: mimeType || 'audio/mpeg' });
  return URL.createObjectURL(blob);
}

// ==================== LIGHTWEIGHT INDEXEDDB DRAFT CACHE ====================
const IDB_NAME = 'apnainvite_audio_drafts_v1';
const IDB_STORE = 'audio_drafts';

interface StoredLocalAudioDraft {
  invitationId: string;
  audioId: string;
  fileName: string;
  mimeType: string;
  size: number;
  duration: number;
  chunks: string[];
  updatedAt: number;
}

function openAudioDraftDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'invitationId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalAudioDraft(
  invitationId: string,
  audio: Omit<ProcessedCustomAudio, 'objectUrl'>
): Promise<void> {
  const db = await openAudioDraftDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const payload: StoredLocalAudioDraft = {
        invitationId,
        audioId: audio.audioId,
        fileName: audio.fileName,
        mimeType: audio.mimeType,
        size: audio.size,
        duration: audio.duration,
        chunks: audio.chunks,
        updatedAt: Date.now(),
      };
      tx.objectStore(IDB_STORE).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadLocalAudioDraft(
  invitationId: string
): Promise<ProcessedCustomAudio | null> {
  const db = await openAudioDraftDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(invitationId);
      req.onsuccess = () => {
        const row = req.result as StoredLocalAudioDraft | undefined;
        if (!row || !Array.isArray(row.chunks) || row.chunks.length === 0) {
          resolve(null);
          return;
        }
        try {
          const objectUrl = chunksToAudioObjectUrl(row.chunks, row.mimeType);
          resolve({
            audioId: row.audioId,
            fileName: row.fileName,
            mimeType: row.mimeType,
            size: row.size,
            duration: row.duration,
            chunks: row.chunks,
            objectUrl,
          });
        } catch {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteLocalAudioDraft(invitationId: string): Promise<void> {
  const db = await openAudioDraftDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(invitationId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
