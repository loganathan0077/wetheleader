export const MAX_PHOTO_SIZE_BYTES = 700 * 1024; // 700 KB
export const MAX_PHOTO_DIMENSION = 1600;

export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadBitmapWithOrientation(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement if imageOrientation option is unsupported
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image'));
      el.src = url;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export async function compressImage(
  file: File,
  onProgress?: (pct: number) => void
): Promise<File> {
  onProgress?.(10);
  const source = await loadBitmapWithOrientation(file);

  try {
    const { width, height } = source;
    const initialScale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));

    // If already within size and dimension limits, keep original without inflating
    if (file.size <= MAX_PHOTO_SIZE_BYTES && initialScale === 1) {
      onProgress?.(100);
      return file;
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    const preferWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
    const outputMime = preferWebp ? 'image/webp' : 'image/jpeg';
    const ext = preferWebp ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');

    const maxDims = [MAX_PHOTO_DIMENSION, 1200, 900];
    const qualities = [0.85, 0.72, 0.6, 0.48, 0.38];

    let bestBlob: Blob | null = null;

    for (let d = 0; d < maxDims.length; d++) {
      const scale = Math.min(1, maxDims[d] / Math.max(width, height));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      canvas.width = targetW;
      canvas.height = targetH;
      source.draw(ctx, targetW, targetH);

      for (let q = 0; q < qualities.length; q++) {
        const blob = await canvasToBlob(canvas, outputMime, qualities[q]);
        const step = d * qualities.length + q + 1;
        const total = maxDims.length * qualities.length;
        onProgress?.(20 + Math.round((step / total) * 75));

        if (!blob) continue;
        bestBlob = blob;
        if (blob.size <= MAX_PHOTO_SIZE_BYTES) {
          break;
        }
      }

      if (bestBlob && bestBlob.size <= MAX_PHOTO_SIZE_BYTES) {
        break;
      }
    }

    canvas.width = 0;
    canvas.height = 0;

    if (!bestBlob || bestBlob.size > MAX_PHOTO_SIZE_BYTES) {
      throw new Error(
        `Photo "${file.name}" could not be compressed below 700 KB. Please select a smaller image.`
      );
    }

    if (file.size <= MAX_PHOTO_SIZE_BYTES && file.size <= bestBlob.size) {
      onProgress?.(100);
      return file;
    }

    onProgress?.(100);
    return new File([bestBlob], `${baseName}.${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } finally {
    source.cleanup();
  }
}
