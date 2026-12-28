export const MAX_UPLOAD_MB = 20;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

const COMPRESS_THRESHOLD_BYTES = 2 * 1024 * 1024; // Auto-compress photos larger than 2 MB
const MAX_IMAGE_DIMENSION = 2000; // Sharp enough for full-page A4 print while staying lightweight

/**
 * Automatically resizes and compresses large camera photos (e.g. 5–15 MB iPhone photos)
 * on the client before uploading so uploads are fast on mobile networks and never bloat PDFs.
 * Falls back safely to the original file if anything fails or if the file is not a large photo.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (typeof window === 'undefined') return file;
  if (!file.type.startsWith('image/')) return file;
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  if (file.size <= COMPRESS_THRESHOLD_BYTES) return file;

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Failed to decode image'));
        image.src = objectUrl;
      });

      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h) return file;

      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(w, h));
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, outputMime, outputMime === 'image/jpeg' ? 0.85 : undefined)
      );

      if (!blob || blob.size >= file.size) return file;

      const baseName = file.name.replace(/\.[^.]+$/, '') || `photo-${Date.now()}`;
      const ext = outputMime === 'image/png' ? '.png' : '.jpg';
      return new File([blob], `${baseName}${ext}`, {
        type: outputMime,
        lastModified: Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
