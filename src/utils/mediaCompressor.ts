/**
 * WE THE LEADERS - Complaint Portal Photo & Video Compression Utility
 *
 * Photo requirements:
 * - Max 5 photos per complaint
 * - Formats: JPG, JPEG, PNG, WEBP
 * - Max dimensions: 1600 x 1600 px (aspect ratio & EXIF orientation preserved)
 * - Target: 500 KB - 1 MB | Hard max: 1 MB (1,048,576 bytes)
 * - Do not inflate already-small photos
 *
 * Video requirements:
 * - Max 1 video per complaint
 * - Formats: MP4, MOV
 * - Max resolution: 720p (1280x720 / 720x1280)
 * - Target: 2 - 3 MB | Hard max: 3 MB (3,145,728 bytes)
 * - Actual transcoding (FFmpeg.wasm loaded dynamically on-demand, with MediaRecorder fallback)
 */

export const MAX_COMPLAINT_PHOTOS = 5;
export const MAX_COMPLAINT_VIDEOS = 1;
export const MAX_PHOTO_BYTES = 1 * 1024 * 1024; // 1 MB hard limit
export const TARGET_PHOTO_BYTES = 750 * 1024; // ~750 KB target (500 KB - 1 MB)
export const MAX_PHOTO_DIMENSION = 1600;

export const MAX_VIDEO_BYTES = 3 * 1024 * 1024; // 3 MB hard limit
export const TARGET_VIDEO_BYTES = 2.4 * 1024 * 1024; // ~2.4 MB target (2 - 3 MB)
export const MAX_VIDEO_WIDTH = 1280;
export const MAX_VIDEO_HEIGHT = 720;

export const ALLOWED_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4', 'video/quicktime'];

export interface CompressedMediaOutput {
  file: File;
  previewUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  kind: 'photo' | 'video';
  width?: number;
  height?: number;
}

export function formatBytesReadable(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function isComplaintPhotoFile(file: File): boolean {
  if (!file) return false;
  if (ALLOWED_PHOTO_MIME_TYPES.includes(file.type.toLowerCase())) return true;
  return /\.(jpe?g|png|webp)$/i.test(file.name);
}

export function isComplaintVideoFile(file: File): boolean {
  if (!file) return false;
  if (ALLOWED_VIDEO_MIME_TYPES.includes(file.type.toLowerCase())) return true;
  return /\.(mp4|mov)$/i.test(file.name);
}

function supportsWebPEncoding(): boolean {
  try {
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    return c.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function fitDimensions(
  width: number,
  height: number,
  maxDim: number
): { width: number; height: number } {
  if (!width || !height) return { width: maxDim, height: maxDim };
  if (width <= maxDim && height <= maxDim) return { width, height };
  const ratio = Math.min(maxDim / width, maxDim / height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

/**
 * Compresses a complaint photo sequentially and memory-safely to <= 1 MB (target 500 KB - 1 MB).
 */
export async function compressComplaintPhoto(
  file: File,
  onProgress?: (pct: number) => void
): Promise<CompressedMediaOutput> {
  if (!isComplaintPhotoFile(file)) {
    throw new Error('Unsupported photo format. Allowed: JPG, JPEG, PNG, WEBP.');
  }

  onProgress?.(10);

  // Decode image safely (preserving EXIF orientation)
  let sourceWidth = 0;
  let sourceHeight = 0;
  let bitmap: ImageBitmap | null = null;
  let imgEl: HTMLImageElement | null = null;
  let tempUrl: string | null = null;

  try {
    if (typeof window !== 'undefined' && 'createImageBitmap' in window) {
      try {
        bitmap = await (createImageBitmap as any)(file, {
          imageOrientation: 'from-image',
        });
      } catch {
        bitmap = await createImageBitmap(file).catch(() => null);
      }
    }

    if (bitmap) {
      sourceWidth = bitmap.width;
      sourceHeight = bitmap.height;
    } else {
      tempUrl = URL.createObjectURL(file);
      imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Unable to read image file.'));
        img.src = tempUrl!;
      });
      sourceWidth = imgEl.naturalWidth || imgEl.width;
      sourceHeight = imgEl.naturalHeight || imgEl.height;
    }

    onProgress?.(35);

    // If already within 1600x1600 AND <= 1 MB, do not unnecessarily re-encode or inflate
    if (
      file.size <= MAX_PHOTO_BYTES &&
      sourceWidth <= MAX_PHOTO_DIMENSION &&
      sourceHeight <= MAX_PHOTO_DIMENSION
    ) {
      const previewUrl = URL.createObjectURL(file);
      onProgress?.(100);
      return {
        file,
        previewUrl,
        originalSizeBytes: file.size,
        compressedSizeBytes: file.size,
        kind: 'photo',
        width: sourceWidth,
        height: sourceHeight,
      };
    }

    const outputMime: 'image/webp' | 'image/jpeg' = supportsWebPEncoding()
      ? 'image/webp'
      : 'image/jpeg';
    const ext = outputMime === 'image/webp' ? 'webp' : 'jpg';

    const tryCompress = async (maxDim: number): Promise<{ blob: Blob; w: number; h: number }> => {
      const { width, height } = fitDimensions(sourceWidth, sourceHeight, maxDim);
      let canvas: HTMLCanvasElement | null = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported in this browser.');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (bitmap) {
        ctx.drawImage(bitmap, 0, 0, width, height);
      } else if (imgEl) {
        ctx.drawImage(imgEl, 0, 0, width, height);
      }

      const toBlob = (q: number) =>
        new Promise<Blob>((resolve, reject) => {
          canvas!.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Photo encoding failed.'))),
            outputMime,
            q
          );
        });

      const qualities = [0.85, 0.74, 0.62, 0.5];
      let bestBlob = await toBlob(qualities[0]);
      for (let i = 1; i < qualities.length; i++) {
        if (bestBlob.size <= TARGET_PHOTO_BYTES) break;
        if (bestBlob.size <= MAX_PHOTO_BYTES && i >= 2) break;
        bestBlob = await toBlob(qualities[i]);
      }

      canvas.width = 0;
      canvas.height = 0;
      canvas = null;
      return { blob: bestBlob, w: width, h: height };
    };

    onProgress?.(60);
    let result = await tryCompress(MAX_PHOTO_DIMENSION);

    // Step down dimensions if still above 1 MB hard cap
    if (result.blob.size > MAX_PHOTO_BYTES) {
      result = await tryCompress(1280);
    }
    if (result.blob.size > MAX_PHOTO_BYTES) {
      result = await tryCompress(1024);
    }

    onProgress?.(90);

    // Never inflate an already-small original
    if (file.size <= MAX_PHOTO_BYTES && result.blob.size >= file.size) {
      const previewUrl = URL.createObjectURL(file);
      onProgress?.(100);
      return {
        file,
        previewUrl,
        originalSizeBytes: file.size,
        compressedSizeBytes: file.size,
        kind: 'photo',
        width: sourceWidth,
        height: sourceHeight,
      };
    }

    if (result.blob.size > MAX_PHOTO_BYTES) {
      throw new Error(
        `Photo "${file.name}" could not be compressed below 1 MB (${formatBytesReadable(result.blob.size)}). Please choose a smaller photo.`
      );
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    const compressedFile = new File([result.blob], `${baseName}.${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
    const previewUrl = URL.createObjectURL(compressedFile);
    onProgress?.(100);

    return {
      file: compressedFile,
      previewUrl,
      originalSizeBytes: file.size,
      compressedSizeBytes: compressedFile.size,
      kind: 'photo',
      width: result.w,
      height: result.h,
    };
  } finally {
    if (bitmap) bitmap.close();
    if (imgEl) imgEl.src = '';
    if (tempUrl) URL.revokeObjectURL(tempUrl);
  }
}

async function probeVideoMetadata(
  file: File
): Promise<{ duration: number; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      video.onloadedmetadata = () => {
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
        const width = video.videoWidth || 1280;
        const height = video.videoHeight || 720;
        video.src = '';
        resolve({ duration, width, height });
      };
      video.onerror = () => {
        video.src = '';
        reject(new Error('Unsupported or unreadable video file.'));
      };
      video.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Dynamically loads FFmpeg.wasm (single-threaded core) only when a video is selected
 * and transcodes to <= 720p MP4 targeting 2-3 MB (hard cap 3 MB).
 */
async function transcodeWithFFmpeg(
  file: File,
  durationSec: number,
  onProgress?: (pct: number) => void
): Promise<File> {
  // @ts-ignore - optional runtime dependency
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  // @ts-ignore - optional runtime dependency
  const { fetchFile, toBlobURL } = await import('@ffmpeg/util');

  const ffmpeg = new FFmpeg();
  ffmpeg.on('progress', ({ progress }: { progress: number }) => {
    const pct = Math.min(95, Math.max(10, Math.round(progress * 85) + 10));
    onProgress?.(pct);
  });

  const coreBase = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
  await ffmpeg.load({
    coreURL: await toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm'),
  });

  const inputExt = file.name.toLowerCase().endsWith('.mov') ? 'mov' : 'mp4';
  const inputName = `input.${inputExt}`;
  const outputName = 'output.mp4';

  await ffmpeg.writeFile(inputName, await fetchFile(file));

  // Target total bits for ~2.3 MB, reserving 64 kbps for audio
  const safeDuration = Math.max(2, durationSec);
  const totalBits = 2.25 * 1024 * 1024 * 8;
  const audioBps = 64000;
  const videoKbps = Math.max(180, Math.min(1800, Math.floor((totalBits / safeDuration - audioBps) / 1000)));

  await ffmpeg.exec([
    '-i',
    inputName,
    '-vf',
    "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(720,ih))'",
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-b:v',
    `${videoKbps}k`,
    '-maxrate',
    `${Math.round(videoKbps * 1.25)}k`,
    '-bufsize',
    `${videoKbps * 2}k`,
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-movflags',
    '+faststart',
    '-y',
    outputName,
  ]);

  const data = (await ffmpeg.readFile(outputName)) as Uint8Array;
  try {
    await ffmpeg.deleteFile(inputName);
    await ffmpeg.deleteFile(outputName);
    ffmpeg.terminate();
  } catch {
    // Ignore cleanup errors
  }

  const baseName = file.name.replace(/\.[^.]+$/, '');
  const buffer = new Uint8Array(data).buffer;
  return new File([buffer], `${baseName}_compressed.mp4`, {
    type: 'video/mp4',
    lastModified: Date.now(),
  });
}

/**
 * Browser-native fallback transcoder using Canvas (max 720p) + MediaRecorder
 * when FFmpeg.wasm cannot be fetched (e.g. offline/restricted network).
 */
async function transcodeWithMediaRecorder(
  file: File,
  meta: { duration: number; width: number; height: number },
  onProgress?: (pct: number) => void
): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video compression is not supported on this browser.');
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';

  const ratio = Math.min(1, MAX_VIDEO_WIDTH / meta.width, MAX_VIDEO_HEIGHT / meta.height);
  const outW = Math.max(2, Math.floor((meta.width * ratio) / 2) * 2);
  const outH = Math.max(2, Math.floor((meta.height * ratio) / 2) * 2);

  const safeDuration = Math.max(2, meta.duration);
  const targetBps = Math.max(
    200_000,
    Math.min(1_500_000, Math.floor((TARGET_VIDEO_BYTES * 8) / safeDuration) - 64_000)
  );

  const url = URL.createObjectURL(file);
  let canvas: HTMLCanvasElement | null = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    URL.revokeObjectURL(url);
    throw new Error('Canvas not supported.');
  }

  const video = document.createElement('video');
  video.src = url;
  video.playsInline = true;
  video.muted = true;

  try {
    await new Promise<void>((resolve, reject) => {
      video.oncanplay = () => resolve();
      video.onerror = () => reject(new Error('Failed to decode video.'));
    });

    const stream = canvas.captureStream(24);
    const recorder = new MediaRecorder(stream, {
      mimeType: chosenMime,
      videoBitsPerSecond: targetBps,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: chosenMime.split(';')[0] }));
    });

    recorder.start(250);
    await video.play();

    await new Promise<void>((resolve) => {
      const drawFrame = () => {
        if (video.ended || video.paused) {
          resolve();
          return;
        }
        ctx.drawImage(video, 0, 0, outW, outH);
        if (meta.duration > 0) {
          onProgress?.(Math.min(95, Math.max(10, Math.round((video.currentTime / meta.duration) * 85) + 10)));
        }
        requestAnimationFrame(drawFrame);
      };
      video.onended = () => resolve();
      drawFrame();
    });

    recorder.stop();
    const blob = await donePromise;
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}_compressed.${ext}`, {
      type: blob.type || `video/${ext}`,
      lastModified: Date.now(),
    });
  } finally {
    video.pause();
    video.src = '';
    URL.revokeObjectURL(url);
    canvas.width = 0;
    canvas.height = 0;
    canvas = null;
  }
}

/**
 * Compresses a complaint video to <= 720p and <= 3 MB (target 2-3 MB).
 */
export async function compressComplaintVideo(
  file: File,
  onProgress?: (pct: number) => void
): Promise<CompressedMediaOutput> {
  if (!isComplaintVideoFile(file)) {
    throw new Error('Unsupported video format. Allowed: MP4, MOV.');
  }

  onProgress?.(5);
  const meta = await probeVideoMetadata(file);
  const isAlreadyMp4 =
    file.type.toLowerCase() === 'video/mp4' || file.name.toLowerCase().endsWith('.mp4');
  const isWithin720p =
    Math.max(meta.width, meta.height) <= MAX_VIDEO_WIDTH &&
    Math.min(meta.width, meta.height) <= MAX_VIDEO_HEIGHT;

  // If already a small <= 2.5 MB 720p MP4, avoid unnecessary re-encoding/inflation
  if (isAlreadyMp4 && isWithin720p && file.size <= 2.5 * 1024 * 1024) {
    const previewUrl = URL.createObjectURL(file);
    onProgress?.(100);
    return {
      file,
      previewUrl,
      originalSizeBytes: file.size,
      compressedSizeBytes: file.size,
      kind: 'video',
      width: meta.width,
      height: meta.height,
    };
  }

  let compressedFile: File;
  try {
    compressedFile = await transcodeWithFFmpeg(file, meta.duration, onProgress);
  } catch {
    compressedFile = await transcodeWithMediaRecorder(file, meta, onProgress);
  }

  if (compressedFile.size > MAX_VIDEO_BYTES) {
    throw new Error(
      `Video "${file.name}" compressed to ${formatBytesReadable(compressedFile.size)}, which still exceeds the 3 MB limit. Please trim or select a shorter video.`
    );
  }

  const previewUrl = URL.createObjectURL(compressedFile);
  onProgress?.(100);

  return {
    file: compressedFile,
    previewUrl,
    originalSizeBytes: file.size,
    compressedSizeBytes: compressedFile.size,
    kind: 'video',
    width: Math.min(meta.width, MAX_VIDEO_WIDTH),
    height: Math.min(meta.height, MAX_VIDEO_HEIGHT),
  };
}
