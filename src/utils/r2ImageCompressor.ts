export interface CompressedR2Image {
  file: File;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  reductionPercent: number;
}

const MAX_BYTES = 500 * 1024; // 500 KB
const MAX_DIMENSION = 1920;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for compression.'));
    el.src = url;
  });

  return {
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(url),
  };
}

export async function compressImageForR2(file: File): Promise<CompressedR2Image> {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type.toLowerCase())) {
    throw new Error('Only JPG, JPEG, PNG, and WEBP images are supported.');
  }

  const source = await loadImageSource(file);
  try {
    let targetW = source.width;
    let targetH = source.height;

    if (targetW > MAX_DIMENSION || targetH > MAX_DIMENSION) {
      const ratio = Math.min(MAX_DIMENSION / targetW, MAX_DIMENSION / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is not available.');
    }

    let bestBlob: Blob | null = null;
    let mimeType = 'image/webp';
    let ext = 'webp';

    // Test WebP support on first pass, fallback to JPEG if unsupported
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.drawImage(
      (() => {
        const tmp = document.createElement('canvas');
        tmp.width = targetW;
        tmp.height = targetH;
        const tctx = tmp.getContext('2d');
        if (tctx) source.draw(tctx, targetW, targetH);
        return tmp;
      })(),
      0,
      0
    );

    const probeWebp = await canvasToBlob(canvas, 'image/webp', 0.85);
    if (!probeWebp || probeWebp.type !== 'image/webp') {
      mimeType = 'image/jpeg';
      ext = 'jpg';
    }

    let quality = 0.85;
    for (let attempt = 0; attempt < 8; attempt++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      source.draw(ctx, targetW, targetH);

      const blob = await canvasToBlob(canvas, mimeType, quality);
      if (blob) {
        bestBlob = blob;
        if (blob.size <= MAX_BYTES) {
          break;
        }
      }

      if (quality > 0.5) {
        quality = Math.max(0.45, quality - 0.12);
      } else {
        targetW = Math.max(320, Math.round(targetW * 0.82));
        targetH = Math.max(320, Math.round(targetH * 0.82));
      }
    }

    if (!bestBlob) {
      throw new Error('Image compression failed.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    const compressedFile = new File([bestBlob], `${baseName}.${ext}`, {
      type: mimeType,
      lastModified: Date.now(),
    });

    const previewUrl = URL.createObjectURL(compressedFile);
    const reductionPercent =
      file.size > 0
        ? Math.max(0, Number((((file.size - compressedFile.size) / file.size) * 100).toFixed(1)))
        : 0;

    return {
      file: compressedFile,
      previewUrl,
      originalSize: file.size,
      compressedSize: compressedFile.size,
      reductionPercent,
    };
  } finally {
    source.cleanup();
  }
}
