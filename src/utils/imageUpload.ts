/**
 * Client-side wedding photo upload, validation, compression, and cropping utilities.
 * Supports JPG, JPEG, PNG, GIF, WebP, and HEIC/HEIF (when supported by browser decoder).
 */

export const IMAGE_FILE_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.gif,.webp,.heic,.heif';

const SUPPORTED_IMAGE_EXTENSIONS = /\.(jpe?g|png|gif|webp|heic|heif)$/i;

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return SUPPORTED_IMAGE_EXTENSIONS.test(file.name || '');
}

function isHeicFile(file: File): boolean {
  return (
    /image\/hei[cf]/i.test(file.type || '') || /\.(heic|heif)$/i.test(file.name || '')
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function encodeCanvasWithinLimit(
  canvas: HTMLCanvasElement,
  initialQuality = 0.8,
  maxChars = 215000
): string {
  let currentCanvas = canvas;
  let dataUrl = currentCanvas.toDataURL('image/jpeg', initialQuality);
  if (dataUrl.length <= maxChars) return dataUrl;

  dataUrl = currentCanvas.toDataURL('image/jpeg', Math.max(0.55, initialQuality - 0.16));
  if (dataUrl.length <= maxChars + 25000) return dataUrl;

  for (let attempt = 0; attempt < 4 && dataUrl.length > maxChars + 25000; attempt += 1) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(200, Math.round(currentCanvas.width * 0.74));
    scaled.height = Math.max(200, Math.round(currentCanvas.height * 0.74));
    const sCtx = scaled.getContext('2d');
    if (!sCtx) break;
    sCtx.fillStyle = '#FFFFFF';
    sCtx.fillRect(0, 0, scaled.width, scaled.height);
    sCtx.drawImage(currentCanvas, 0, 0, scaled.width, scaled.height);
    currentCanvas = scaled;
    dataUrl = currentCanvas.toDataURL('image/jpeg', Math.max(0.5, 0.68 - attempt * 0.06));
  }
  return dataUrl;
}

/**
 * Compresses an uploaded wedding photograph to a crisp data URI safely bounded
 * for Firestore persistence (under ~240KB). Preserves lightweight GIFs as-is.
 */
export async function compressWeddingPhoto(
  file: File,
  maxDimension = 960,
  quality = 0.78
): Promise<string> {
  if (!isSupportedImageFile(file)) {
    throw new Error('Please choose a valid image file (JPG, JPEG, PNG, GIF, WebP, or HEIC).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is larger than 15MB. Please select a smaller photograph.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  // Keep lightweight animated GIFs intact so motion is preserved
  if (file.type === 'image/gif' && rawDataUrl.length <= 240000) {
    return rawDataUrl;
  }

  // Try ImageBitmap first (better EXIF orientation handling and native HEIC on Safari/iOS)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      let { width, height } = bitmap;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        bitmap.close();
        throw new Error('Canvas context unavailable.');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      return encodeCanvasWithinLimit(canvas, quality, 210000);
    } catch {
      // Fall through to HTMLImageElement fallback
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => {
      if (isHeicFile(file)) {
        reject(
          new Error(
            'This browser cannot decode HEIC photos directly. Please convert to JPG/PNG/WebP or upload from Safari/iOS.'
          )
        );
      } else {
        reject(new Error('Could not decode the selected image. Please try JPG, PNG, GIF, or WebP.'));
      }
    };
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(encodeCanvasWithinLimit(canvas, quality, 210000));
    };
    img.src = rawDataUrl;
  });
}

export interface ImageCropSpec {
  /** Output aspect ratio width / height (e.g. 0.75 for 3:4 portrait, 1 for square, 1.333 for 4:3, null for original) */
  aspectRatio: number | null;
  /** Zoom level >= 1 */
  zoom: number;
  /** Horizontal focal center in percent (0..100, default 50) */
  centerX: number;
  /** Vertical focal center in percent (0..100, default 50) */
  centerY: number;
}

/**
 * Crops and repositions a wedding photograph into a crisp, Firestore-safe JPEG data URI.
 */
export function cropAndCompressImage(
  imageSrc: string,
  spec: ImageCropSpec,
  maxDimension = 1040,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onerror = () =>
      reject(
        new Error(
          'Could not crop this remote image due to browser security rules. Please upload the image from your device to crop it.'
        )
      );
    img.onload = () => {
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      if (!natW || !natH) {
        reject(new Error('Invalid image dimensions.'));
        return;
      }

      const targetRatio = spec.aspectRatio ?? natW / natH;
      const zoom = Math.max(1, Math.min(4, spec.zoom || 1));

      // Compute largest source rectangle matching targetRatio inside natural image
      let baseSrcW = natW;
      let baseSrcH = natH;
      if (natW / natH > targetRatio) {
        baseSrcW = natH * targetRatio;
        baseSrcH = natH;
      } else {
        baseSrcW = natW;
        baseSrcH = natW / targetRatio;
      }

      const cropW = baseSrcW / zoom;
      const cropH = baseSrcH / zoom;

      const cx = (Math.max(0, Math.min(100, spec.centerX)) / 100) * natW;
      const cy = (Math.max(0, Math.min(100, spec.centerY)) / 100) * natH;

      const sx = Math.max(0, Math.min(natW - cropW, cx - cropW / 2));
      const sy = Math.max(0, Math.min(natH - cropH, cy - cropH / 2));

      let outW = Math.round(cropW);
      let outH = Math.round(cropH);
      if (outW > maxDimension || outH > maxDimension) {
        if (outW >= outH) {
          outH = Math.round((outH * maxDimension) / outW);
          outW = maxDimension;
        } else {
          outW = Math.round((outW * maxDimension) / outH);
          outH = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(160, outW);
      canvas.height = Math.max(160, outH);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);

      try {
        resolve(encodeCanvasWithinLimit(canvas, quality, 215000));
      } catch {
        reject(
          new Error(
            'This remote image cannot be exported by the browser. Upload your own photo from your device to crop.'
          )
        );
      }
    };
    img.src = imageSrc;
  });
}
