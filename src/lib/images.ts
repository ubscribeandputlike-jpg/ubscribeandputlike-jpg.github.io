import { MAX_FILE_SIZE_BYTES } from './constants';

const SUPPORTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif'];
const PASSTHROUGH_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 9.5 * 1024 * 1024;

export interface PreparedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

export function isSupportedImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_EXTENSIONS.includes(ext);
}

export function extensionForFile(file: File): string {
  const byMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/heic': 'heic',
    'image/heif': 'heif',
  };
  if (byMime[file.type]) return byMime[file.type];

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (SUPPORTED_EXTENSIONS.includes(ext)) return ext === 'jpeg' ? 'jpg' : ext;
  return 'jpg';
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Не удалось прочитать фото. Поддерживаются JPEG, PNG, WebP и GIF; HEIC с iPhone попробуйте экспортировать как JPEG.',
        ),
      );
    };
    image.src = objectUrl;
  });
}

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Не удалось обработать фото. Попробуйте другое изображение.'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/**
 * Готовит фото к загрузке: проверяет размер/формат, уменьшает большие снимки
 * до 1600px по длинной стороне и перекодирует в JPEG. GIF отправляется как есть.
 */
export async function preparePhoto(file: File): Promise<File> {
  if (!isSupportedImageFile(file)) {
    throw new Error(`Файл «${file.name}» не является изображением`);
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Фото «${file.name}» больше 15 МБ. Выберите файл поменьше.`);
  }

  if (file.type === 'image/gif' || extensionForFile(file) === 'gif') {
    if (file.size > 8 * 1024 * 1024) {
      throw new Error('GIF больше 8 МБ не поддерживается. Выберите файл поменьше.');
    }
    return file;
  }

  // Небольшие JPEG/PNG/WebP загружаем без потери качества и лишнего перекодирования.
  if (PASSTHROUGH_TYPES.includes(file.type) && file.size <= 2 * 1024 * 1024) {
    return file;
  }

  const image = await loadImageElement(file);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) {
    throw new Error('Не удалось определить размер фото');
  }

  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Браузер не поддерживает обработку изображений');

  // Тёмная подложка на случай прозрачности PNG.
  ctx.fillStyle = '#0d0718';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

  let quality = 0.84;
  let blob = await canvasToJpeg(canvas, quality);
  while (blob.size > TARGET_MAX_BYTES && quality > 0.5) {
    quality -= 0.1;
    blob = await canvasToJpeg(canvas, quality);
  }
  if (blob.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Не удалось ужать фото «${file.name}» до 10 МБ`);
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
