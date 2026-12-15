export const MAX_PHOTO_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB
export const MAX_VIDEO_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_PHOTO_DIMENSION = 1600;
export const MAX_VIDEO_HEIGHT = 720;

export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/quicktime'];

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
    const scale = Math.min(1, MAX_PHOTO_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    // If already within size and dimension limits, keep original without inflating
    if (file.size <= MAX_PHOTO_SIZE_BYTES && scale === 1) {
      onProgress?.(100);
      return file;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.drawImage = ctx.drawImage.bind(ctx);
    source.draw(ctx, targetW, targetH);
    onProgress?.(45);

    const preferWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
    const outputMime = preferWebp ? 'image/webp' : 'image/jpeg';
    const ext = preferWebp ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');

    let bestBlob: Blob | null = null;
    const qualities = [0.85, 0.75, 0.65, 0.55, 0.45];

    for (let i = 0; i < qualities.length; i++) {
      const blob = await canvasToBlob(canvas, outputMime, qualities[i]);
      onProgress?.(55 + Math.round(((i + 1) / qualities.length) * 40));
      if (!blob) continue;
      bestBlob = blob;
      if (blob.size <= MAX_PHOTO_SIZE_BYTES) {
        break;
      }
    }

    // Release canvas memory
    canvas.width = 0;
    canvas.height = 0;

    if (!bestBlob || bestBlob.size > MAX_PHOTO_SIZE_BYTES) {
      throw new Error(
        `Photo "${file.name}" could not be compressed below 1 MB. Please select a smaller image.`
      );
    }

    // If original was already smaller than compressed output and <= 1 MB, keep original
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

export async function compressVideo(
  file: File,
  onProgress?: (pct: number) => void
): Promise<File> {
  onProgress?.(5);

  if (file.size <= MAX_VIDEO_SIZE_BYTES) {
    onProgress?.(100);
    return file;
  }

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video compression is not supported in this browser. Please upload a video under 3 MB.');
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Unable to decode this video format in your browser.'));
    });

    const duration = video.duration;
    if (!duration || !Number.isFinite(duration) || duration <= 0) {
      throw new Error('Could not determine video duration.');
    }

    const srcW = video.videoWidth || 1280;
    const srcH = video.videoHeight || 720;
    const scale = srcH > MAX_VIDEO_HEIGHT ? MAX_VIDEO_HEIGHT / srcH : 1;
    const targetW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
    const targetH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    const canvasStream = canvas.captureStream(24);
    const videoWithCapture = video as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    };

    try {
      const mediaStream = videoWithCapture.captureStream?.() || videoWithCapture.mozCaptureStream?.();
      mediaStream?.getAudioTracks().forEach((track) => canvasStream.addTrack(track));
    } catch {
      // Audio capture optional if browser restricts it
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    // Target ~2.2 MB total to stay safely under 3 MB hard limit
    const targetBitsPerSecond = Math.max(
      180_000,
      Math.min(1_500_000, Math.floor((2.2 * 8 * 1024 * 1024) / duration))
    );

    const recorder = new MediaRecorder(canvasStream, {
      ...(supportedMime ? { mimeType: supportedMime } : {}),
      videoBitsPerSecond: targetBitsPerSecond,
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
      };
      recorder.onerror = () => reject(new Error('Video transcoding failed.'));
    });

    recorder.start(250);
    await video.play();

    let rafId = 0;
    const drawFrame = () => {
      if (video.ended || video.paused) return;
      ctx.drawImage(video, 0, 0, targetW, targetH);
      const pct = Math.min(95, Math.max(10, Math.round((video.currentTime / duration) * 90) + 5));
      onProgress?.(pct);
      rafId = requestAnimationFrame(drawFrame);
    };
    rafId = requestAnimationFrame(drawFrame);

    await new Promise<void>((resolve) => {
      video.onended = () => resolve();
    });
    cancelAnimationFrame(rafId);

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    const compressedBlob = await stopped;
    canvasStream.getTracks().forEach((t) => t.stop());
    canvas.width = 0;
    canvas.height = 0;

    if (compressedBlob.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error(
        `Video "${file.name}" compressed to ${formatFileSize(compressedBlob.size)}, which still exceeds the 3 MB limit. Please select a shorter or smaller video.`
      );
    }

    const outMime = compressedBlob.type || 'video/webm';
    const ext = outMime.includes('mp4') ? 'mp4' : 'webm';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    onProgress?.(100);

    return new File([compressedBlob], `${baseName}.${ext}`, {
      type: outMime,
      lastModified: Date.now(),
    });
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
