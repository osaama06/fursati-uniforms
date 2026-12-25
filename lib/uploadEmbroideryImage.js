// lib/uploadEmbroideryImage.js
// ─────────────────────────────────────────────────────────────────────────────
// رفع صورة التطريز: ضغط في المتصفح ثم رفع مباشر لكلاوديناري بتوقيع من السيرفر.
// البايتات ما تمر عبر Vercel — /api/upload-signature يرجّع التوقيع فقط.
//
// ترتيب مقصود: الضغط أولاً ثم فحص الحد (5MB). صور الجوال عادة تتجاوز 5MB
// قبل الضغط وتنزل تحته بعده، ففحص الأصل كان بيرفض صوراً سليمة.
// ─────────────────────────────────────────────────────────────────────────────
'use client';

import { EMBROIDERY_IMAGE_TYPES, EMBROIDERY_IMAGE_MAX_BYTES } from './embroidery';

const MAX_DIMENSION = 2000;
const JPEG_QUALITY = 0.85;
// محاولات متدرّجة لو ظلّت الصورة فوق الحد بعد الضغط الأول
const RETRY_STEPS = [
  { quality: 0.7, scale: 1 },
  { quality: 0.6, scale: 0.75 },
  { quality: 0.5, scale: 0.5 },
];

export class UploadError extends Error {}

const isHeic = (file) => {
  const type = (file?.type || '').toLowerCase();
  const name = (file?.name || '').toLowerCase();
  return type.includes('heic') || type.includes('heif') || /\.(heic|heif)$/.test(name);
};

/** فك ترميز الصورة. يرمي UploadError برسالة عربية لو المتصفح ما يقدر. */
async function decodeImage(file) {
  try {
    return await createImageBitmap(file);
  } catch {
    if (isHeic(file)) {
      throw new UploadError(
        'صور الآيفون بصيغة HEIC غير مدعومة في هذا المتصفح. من إعدادات الجوال: الكاميرا ← الصيغ ← «الأكثر توافقاً»، أو حوّل الصورة إلى JPG ثم ارفعها.'
      );
    }
    throw new UploadError('تعذّر قراءة الصورة. جرّب صورة أخرى بصيغة JPG أو PNG.');
  }
}

/** هل في الصورة شفافية؟ نفحص عيّنة من البكسلات لا كلها. */
function hasTransparency(canvas, ctx) {
  const { width, height } = canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  // كل بكسل 4 بايت — نقفز عشان ما نمشي على صورة 2000×2000 بالكامل
  const step = 4 * Math.max(1, Math.floor((width * height) / 100000));
  for (let i = 3; i < data.length; i += step) {
    if (data[i] < 255) return true;
  }
  return false;
}

function drawToCanvas(bitmap, scale) {
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, width, height);
  return { canvas, ctx };
}

const toBlob = (canvas, type, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new UploadError('تعذّر معالجة الصورة'))),
      type,
      quality
    );
  });

/**
 * ضغط/تصغير الصورة. يرجّع { blob, type }.
 * PNG بشفافية ما يُعاد ترميزه لـ JPEG — نخسر الشفافية والشعارات تحتاجها.
 */
async function compressImage(file) {
  const bitmap = await decodeImage(file);
  const baseScale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));

  const { canvas, ctx } = drawToCanvas(bitmap, baseScale);
  const keepPng = file.type === 'image/png' && hasTransparency(canvas, ctx);

  // PNG شفاف بحجمه الأصلي ودون الحد — نرفعه كما هو بلا أي إعادة ترميز
  if (keepPng && baseScale === 1 && file.size <= EMBROIDERY_IMAGE_MAX_BYTES) {
    bitmap.close?.();
    return { blob: file, type: file.type };
  }

  const outType = keepPng ? 'image/png' : 'image/jpeg';
  let blob = await toBlob(canvas, outType, keepPng ? undefined : JPEG_QUALITY);

  // ظلّت فوق الحد — نكرر بجودة/مقاس أقل. PNG الشفاف ما ينفع معه خفض الجودة
  // فنخفّض المقاس فقط.
  for (const step of RETRY_STEPS) {
    if (blob.size <= EMBROIDERY_IMAGE_MAX_BYTES) break;
    const retry = drawToCanvas(bitmap, baseScale * step.scale);
    blob = await toBlob(retry.canvas, outType, keepPng ? undefined : step.quality);
  }

  bitmap.close?.();

  if (blob.size > EMBROIDERY_IMAGE_MAX_BYTES) {
    throw new UploadError('حجم الصورة كبير جداً حتى بعد الضغط. جرّب صورة أصغر.');
  }

  return { blob, type: outType };
}

function uploadToCloudinary({ blob, type, signature, onProgress }) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    // نفس البارامترات الموقّعة بالضبط — أي اختلاف يكسر التوقيع
    form.append('file', blob);
    form.append('api_key', signature.apiKey);
    form.append('timestamp', String(signature.timestamp));
    form.append('folder', signature.folder);
    form.append('allowed_formats', signature.allowed_formats);
    if (signature.upload_preset) form.append('upload_preset', signature.upload_preset);
    form.append('signature', signature.signature);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* نتعامل معه كفشل تحت */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
        resolve({ url: data.secure_url, publicId: data.public_id, type });
      } else {
        console.error('Cloudinary upload failed:', xhr.status, data?.error?.message);
        reject(new UploadError('فشل رفع الصورة. تأكد من اتصالك وحاول مرة ثانية.'));
      }
    };

    xhr.onerror = () => reject(new UploadError('فشل رفع الصورة. تأكد من اتصالك وحاول مرة ثانية.'));
    xhr.onabort = () => reject(new UploadError('أُلغي رفع الصورة'));

    xhr.send(form);
  });
}

/**
 * المسار الكامل: تحقق → ضغط → توقيع → رفع.
 *
 * @param {File} file
 * @param {(percent: number) => void} [onProgress]
 * @returns {Promise<{ url: string, publicId: string }>}
 * @throws {UploadError} برسالة عربية جاهزة للعرض
 */
export async function uploadEmbroideryImage(file, onProgress) {
  if (!file) throw new UploadError('لم يتم اختيار ملف');

  // HEIC ما هو في القائمة المسموحة، لكن نحاول تحويله قبل ما نرفضه
  if (!EMBROIDERY_IMAGE_TYPES.includes(file.type) && !isHeic(file)) {
    throw new UploadError('نوع الملف غير مدعوم. يرجى رفع صورة JPG أو PNG أو WEBP');
  }

  onProgress?.(0);
  const { blob, type } = await compressImage(file);

  const res = await fetch('/api/upload-signature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, size: blob.size }),
  });
  const signature = await res.json().catch(() => ({}));
  if (!res.ok) throw new UploadError(signature?.error || 'تعذّر تجهيز الرفع، حاول مرة ثانية');

  return uploadToCloudinary({ blob, type, signature, onProgress });
}
