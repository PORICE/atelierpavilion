export interface ImageUploadOptions {
  maxSize: number;
  mimeType: 'image/png' | 'image/jpeg';
  quality?: number;
}

function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = dataUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function readAndResizeImageFile(
  file: File,
  options: ImageUploadOptions
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select an image file (PNG, JPG, WebP, or SVG).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImageFromDataUrl(rawDataUrl);

  const srcWidth = img.naturalWidth || img.width || options.maxSize;
  const srcHeight = img.naturalHeight || img.height || options.maxSize;
  const scale = Math.min(1, options.maxSize / Math.max(srcWidth, srcHeight));

  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  if (options.mimeType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL(options.mimeType, options.quality ?? 0.88);
}

export function readAndResizeLogoFile(file: File): Promise<string> {
  return readAndResizeImageFile(file, {
    maxSize: 320,
    mimeType: 'image/png',
  });
}

export function readAndResizeProductImageFile(file: File): Promise<string> {
  return readAndResizeImageFile(file, {
    maxSize: 960,
    mimeType: 'image/jpeg',
    quality: 0.85,
  });
}
