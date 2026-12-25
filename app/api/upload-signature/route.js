// app/api/upload-signature/route.js
// ─────────────────────────────────────────────────────────────────────────────
// يوقّع رفعة واحدة لكلاوديناري. الملف نفسه يروح من المتصفح لكلاوديناري مباشرة
// فما تمر بايتات الصور عبر Vercel إطلاقاً.
//
// الأمان: المجلد والنوع والـ preset كلها داخل التوقيع — العميل ما يقدر
// يغيّرها، أي تلاعب يكسر التوقيع وكلاوديناري يرفض الرفعة.
//
// حد الحجم (5MB) يفرضه الـ upload preset في كلاوديناري نفسه — وهو المكان
// الوحيد اللي يقدر يفرضه فعلاً، لأن الـ Upload API ما يقبل حداً لكل رفعة.
// نتحقق منه هنا أيضاً بالحجم المعلن، وفي المتصفح بعد الضغط، لكن الحاجز
// الحقيقي هو الـ preset.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import {
  EMBROIDERY_UPLOAD_FOLDER,
  EMBROIDERY_IMAGE_TYPES,
  EMBROIDERY_IMAGE_MAX_BYTES,
} from '@/lib/embroidery';

export const dynamic = 'force-dynamic';

// الصيغ المسموحة في التوقيع — مشتقة من أنواع MIME عشان ما يتفرّقان
const ALLOWED_FORMATS = EMBROIDERY_IMAGE_TYPES.map((t) => t.replace('image/', '')).join(',');

// ─── الـ preset ──────────────────────────────────────────────────────────────
// اسم preset غلط يرفضه كلاوديناري بـ "Upload preset not found" فتنكسر كل
// الرفعات. نفحص وجوده مرة ونخزّن النتيجة: الموجود يُخزَّن للأبد، والمفقود
// خمس دقائق فقط عشان إنشاءه في اللوحة يُلتقط بلا إعادة نشر.
const MISSING_TTL_MS = 5 * 60 * 1000;
let presetCache = { name: null, ok: null, checkedAt: 0 };

async function resolvePreset({ cloudName, apiKey, apiSecret }) {
  const name = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!name) {
    console.warn('⚠️ CLOUDINARY_UPLOAD_PRESET غير مضبوط — الرفع بلا حد حجم مفروض من كلاوديناري');
    return null;
  }

  const fresh =
    presetCache.name === name &&
    (presetCache.ok === true || Date.now() - presetCache.checkedAt < MISSING_TTL_MS);
  if (fresh) return presetCache.ok ? name : null;

  try {
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/upload_presets/${encodeURIComponent(name)}`,
      { headers: { Authorization: `Basic ${auth}` }, cache: 'no-store' }
    );
    presetCache = { name, ok: res.ok, checkedAt: Date.now() };

    if (!res.ok) {
      console.error(
        `⚠️ الـ upload preset "${name}" غير موجود في حساب كلاوديناري — نرفع بدونه، ` +
          'وحد الـ5MB غير مفروض من كلاوديناري. أنشئه في Settings → Upload → Upload presets.'
      );
      return null;
    }
    return name;
  } catch (err) {
    // تعذّر الفحص (شبكة) — ما نكسر الرفع بسببه
    console.error('⚠️ تعذّر فحص الـ upload preset:', err.message);
    presetCache = { name, ok: false, checkedAt: Date.now() };
    return null;
  }
}

export async function POST(request) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    console.error('❌ متغيرات كلاوديناري ناقصة');
    return NextResponse.json({ error: 'خدمة رفع الصور غير متاحة حالياً' }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  const type = String(body?.type || '');
  const size = Number(body?.size);

  if (!EMBROIDERY_IMAGE_TYPES.includes(type)) {
    return NextResponse.json(
      { error: 'نوع الملف غير مدعوم. يرجى رفع صورة JPG أو PNG أو WEBP' },
      { status: 400 }
    );
  }

  // الحجم المعلن بعد الضغط في المتصفح
  if (!Number.isFinite(size) || size <= 0 || size > EMBROIDERY_IMAGE_MAX_BYTES) {
    return NextResponse.json(
      { error: 'حجم الصورة كبير جداً. الحد الأقصى 5MB' },
      { status: 400 }
    );
  }

  const timestamp = Math.round(Date.now() / 1000);

  // الـ preset هو حامل حد الـ 5MB — لكن غيابه أو خطأ في اسمه ما يكسر الرفع
  const uploadPreset = await resolvePreset({
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    apiSecret: CLOUDINARY_API_SECRET,
  });

  // هذي بالضبط هي البارامترات اللي لازم يرسلها المتصفح — أي زيادة أو نقص
  // أو تغيير يكسر التوقيع.
  //
  // نرسل folder صراحةً مع وجود الـ preset بقصد: لو كان الحساب على وضع
  // "dynamic folders" فمجلد الـ preset ما يظهر في الرابط، ويصير فحص
  // isOwnCloudinaryUrl في الطلب يرفض صوراً سليمة. البارامتر الصريح يغلب
  // إعداد الـ preset فيبقى شكل الرابط ثابتاً.
  const paramsToSign = {
    allowed_formats: ALLOWED_FORMATS,
    folder: EMBROIDERY_UPLOAD_FOLDER,
    timestamp,
    ...(uploadPreset ? { upload_preset: uploadPreset } : {}),
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, CLOUDINARY_API_SECRET);

  return NextResponse.json({
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    signature,
    ...paramsToSign,
  });
}
