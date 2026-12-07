import { APP_CONFIG } from '../config.js';

/**
 * Validate file type and size
 * @param {File} file
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateFile(file) {
  if (!file) return { valid: false, message: 'לא נבחר קובץ' };
  if (!APP_CONFIG.allowedFileTypes.includes(file.type)) {
    return { valid: false, message: 'סוג קובץ לא נתמך. יש לבחור JPEG, PNG, WebP או PDF.' };
  }
  if (file.size > APP_CONFIG.maxFileSize) {
    return { valid: false, message: 'גודל הקובץ חורג מהמגבלה (מקסימום 10MB).' };
  }
  return { valid: true };
}

/**
 * Compress an image file using Canvas API
 * @param {File} file
 * @param {number} maxWidth
 * @param {number} quality
 * @returns {Promise<Blob>}
 */
export async function compressImage(file, maxWidth = 1400, quality = 0.82) {
  if (!file.type.startsWith('image/')) return file;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        },
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('שגיאה בטעינת התמונה'));
    };
    img.src = url;
  });
}

/**
 * Generate a small thumbnail Blob for an image
 * @param {Blob} blob
 * @param {number} maxSize
 * @returns {Promise<Blob|null>}
 */
export async function createThumbnail(blob, maxSize = 300) {
  if (!blob.type.startsWith('image/')) return null;
  return compressImage(blob, maxSize, 0.72);
}

/**
 * Convert Blob to Base64 data URL
 * @param {Blob} blob
 * @returns {Promise<string>}
 */
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Convert Base64 data URL back to Blob
 * @param {string} base64
 * @returns {Blob}
 */
export function base64ToBlob(base64) {
  const [header, data] = base64.split(',');
  const mime = header.match(/:(.*?);/)?.[1] || 'application/octet-stream';
  const binary = atob(data);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}
