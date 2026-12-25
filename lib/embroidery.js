// lib/embroidery.js
// ─────────────────────────────────────────────────────────────────────────────
// تعريف التطريز كامل — مصدر واحد تستخدمه الواجهة و api/create-order.
// ما فيه 'use client' بقصد: الملف يعمل على الطرفين، وبلا أي استيراد من السيرفر.
//
// التفعيل لكل منتج يجي من حقل ACF (True/False) اسمه embroidery_enabled.
// السعر والنوعان والتجمعات هنا فقط — لا في ووكومرس ولا في المتصفح.
//
// ملاحظة أمنية: priceEmbroidery ما تاخذ أي سعر من العميل. العميل يرسل
// اختياراته نصاً، والسعر يجي من EMBROIDERY_PRICE تحت.
// ─────────────────────────────────────────────────────────────────────────────

/** سعر التطريز للقطعة الواحدة (يُضرب في الكمية عند بناء السطر). */
export const EMBROIDERY_PRICE = 20;

export const EMBROIDERY_TYPE_CLUSTER = 'شعار الصحة القابضة';
export const EMBROIDERY_TYPE_CUSTOM = 'تطريز آخر';

export const EMBROIDERY_TYPES = [EMBROIDERY_TYPE_CLUSTER, EMBROIDERY_TYPE_CUSTOM];

/** مفتاح الميتا في ووكومرس لتفعيل التطريز على المنتج (حقل ACF). */
export const EMBROIDERY_ENABLED_META_KEY = 'embroidery_enabled';

/** مجلد كلاوديناري المخصص لصور التطريز — مثبّت في التوقيع من السيرفر. */
export const EMBROIDERY_UPLOAD_FOLDER = 'furssati-orders/embroidery';

/** قيود الرفع — نفس القيم المستخدمة في توقيع كلاوديناري وفي الواجهة. */
export const EMBROIDERY_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const EMBROIDERY_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * مفاتيح الميتا في الطلب. القيم عربية لأنها تظهر لإدارة المتجر كما هي،
 * والمفاتيح الإنجليزية هي اللي يستخدمها الكود داخلياً.
 */
export const EMBROIDERY_META_KEYS = {
  type: 'نوع التطريز',
  cluster: 'التجمع الصحي',
  image: 'صورة التطريز',
  text: 'نص التطريز',
  notes: 'ملاحظات التطريز',
};

/**
 * التجمعات الصحية. `ar` هو الاسم المحفوظ في الطلب وفي السلة — لا تغيّره،
 * و`en` للعرض في معاينة الشعار فقط (السطر الإنجليزي تحت العربي).
 */
export const HEALTH_CLUSTERS = [
  { ar: 'تجمع الرياض الصحي الأول', en: 'Riyadh First Health Cluster' },
  { ar: 'تجمع الرياض الصحي الثاني', en: 'Riyadh Second Health Cluster' },
  { ar: 'تجمع الرياض الصحي الثالث', en: 'Riyadh Third Health Cluster' },
  { ar: 'تجمع القصيم الصحي', en: 'Qassim Health Cluster' },
  { ar: 'تجمع مكة المكرمة الصحي', en: 'Makkah Health Cluster' },
  { ar: 'تجمع جدة الصحي الأول', en: 'Jeddah First Health Cluster' },
  { ar: 'تجمع جدة الصحي الثاني', en: 'Jeddah Second Health Cluster' },
  { ar: 'تجمع الطائف الصحي', en: 'Taif Health Cluster' },
  { ar: 'تجمع المدينة المنورة الصحي', en: 'Madinah Health Cluster' },
  { ar: 'تجمع الشرقية الصحي', en: 'Eastern Health Cluster' },
  { ar: 'تجمع الأحساء الصحي', en: 'Al-Ahsa Health Cluster' },
  { ar: 'تجمع حفر الباطن الصحي', en: 'Hafr Al-Batin Health Cluster' },
  { ar: 'تجمع حائل الصحي', en: 'Hail Health Cluster' },
  { ar: 'تجمع الجوف الصحي', en: 'Al-Jouf Health Cluster' },
  { ar: 'تجمع الحدود الشمالية الصحي', en: 'Northern Borders Health Cluster' },
  { ar: 'تجمع تبوك الصحي', en: 'Tabuk Health Cluster' },
  { ar: 'تجمع عسير الصحي', en: 'Aseer Health Cluster' },
  { ar: 'تجمع جازان الصحي', en: 'Jazan Health Cluster' },
  { ar: 'تجمع نجران الصحي', en: 'Najran Health Cluster' },
  { ar: 'تجمع الباحة الصحي', en: 'Al-Baha Health Cluster' },
];

/** الأسماء العربية فقط — للتحقق ولأي مقارنة بقيمة محفوظة. */
export const HEALTH_CLUSTER_NAMES = HEALTH_CLUSTERS.map((c) => c.ar);

/** الاسم الإنجليزي المقابل، أو '' لو ما لقيناه. */
export const clusterEnglishName = (arabicName) =>
  HEALTH_CLUSTERS.find((c) => c.ar === arabicName)?.en || '';

/** مسار علامة الصحة القابضة (العلامة فقط، بلا كتابة وبلا خلفية). */
export const HEALTH_HOLDING_MARK = '/health-holding-mark.png';

/** اسم الشركة تحت اسم التجمع في معاينة الشعار. */
export const HEALTH_HOLDING_NAME = 'شركة الصحة القابضة';

// ─── أدوات ───────────────────────────────────────────────────────────────────

const str = (v) => (v === undefined || v === null ? '' : String(v).trim());

/**
 * قيمة ACF True/False تجي من REST نصاً ("1" / "0")، وقد تجي boolean أو رقماً
 * حسب الإعداد. والمنتج اللي ما انحفظ بعد إضافة الحقل ما عنده المفتاح أصلاً.
 * الغياب = مطفي.
 */
function isTruthyFlag(value) {
  if (value === true || value === 1) return true;
  const v = str(value).toLowerCase();
  return v === '1' || v === 'true' || v === 'yes' || v === 'on';
}

/**
 * هل التطريز مفعّل على هذا المنتج؟
 *
 * مهم: يُستدعى دائماً على **المنتج الأب**، لا على الـ variation — حقل ACF
 * محفوظ على المنتج، والـ variation ما ترث ميتا الأب في REST.
 */
export function isEmbroideryEnabled(product) {
  const meta = product?.meta_data;
  if (!Array.isArray(meta)) return false;
  const entry = meta.find((m) => m?.key === EMBROIDERY_ENABLED_META_KEY);
  return entry ? isTruthyFlag(entry.value) : false;
}

/**
 * هل الرابط صورة من حساب كلاوديناري ومجلد التطريز حقنا؟
 * يُستخدم في السيرفر قبل حفظ الطلب — العميل يقدر يرسل أي نص مكان الرابط.
 *
 * @param {string} url
 * @param {string} cloudName اسم الحساب (process.env.CLOUDINARY_CLOUD_NAME)
 */
export function isOwnCloudinaryUrl(url, cloudName) {
  const cloud = str(cloudName);
  if (!cloud) return false;

  let parsed;
  try {
    parsed = new URL(str(url));
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.hostname !== 'res.cloudinary.com') return false;

  // /<cloud>/image/upload/<...>/<folder>/<file>
  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments[0] !== cloud) return false;
  if (segments[1] !== 'image' || segments[2] !== 'upload') return false;

  // بعد upload يجي رقم النسخة (v123) اختيارياً ثم المجلد. أي شي ثاني بينهما
  // (تحويلات مثل t_x/) نرفضه — روابطنا تجي من secure_url بهذا الشكل بالضبط.
  const rest = segments.slice(3).join('/').replace(/^v\d+\//, '');
  return rest.startsWith(`${EMBROIDERY_UPLOAD_FOLDER}/`) && rest.length > EMBROIDERY_UPLOAD_FOLDER.length + 1;
}

// ─── التحقق ──────────────────────────────────────────────────────────────────

/**
 * تطبيع ما يرسله العميل لشكل ثابت. ما يتحقق من شي — فقط ينظّف.
 */
export function normalizeEmbroidery(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    type: str(raw.type),
    cluster: str(raw.cluster),
    imageUrl: str(raw.imageUrl),
    text: str(raw.text),
    notes: str(raw.notes),
  };
}

/**
 * التحقق المشترك. الواجهة تستخدمه لقفل زر التأكيد، والسيرفر يستخدمه للرفض.
 * يرجّع { valid, error } — الرسالة عربية جاهزة للعرض للعميل.
 *
 * @param {object|null} raw اختيارات التطريز من العميل
 * @param {object} [options]
 * @param {string} [options.cloudName] لو مرّرته، يُتحقق من رابط الصورة أيضاً
 *   (السيرفر فقط — الواجهة ما عندها اسم الحساب).
 */
export function validateEmbroidery(raw, options = {}) {
  const value = normalizeEmbroidery(raw);
  if (!value) return { valid: false, error: 'بيانات التطريز غير صالحة' };

  if (!EMBROIDERY_TYPES.includes(value.type)) {
    return { valid: false, error: 'نوع التطريز غير معروف — اختر نوعاً من القائمة' };
  }

  if (value.type === EMBROIDERY_TYPE_CLUSTER) {
    if (!value.cluster) {
      return { valid: false, error: 'اختر التجمع الصحي' };
    }
    if (!HEALTH_CLUSTER_NAMES.includes(value.cluster)) {
      return { valid: false, error: 'التجمع الصحي المختار غير موجود في القائمة' };
    }
  }

  if (value.type === EMBROIDERY_TYPE_CUSTOM && !value.imageUrl && !value.text) {
    return { valid: false, error: 'أضف صورة الشعار أو اكتب نص التطريز' };
  }

  // الرابط — السيرفر فقط. الواجهة ما تمرّر cloudName فتتخطى هذا التحقق.
  if (value.imageUrl && options.cloudName) {
    if (!isOwnCloudinaryUrl(value.imageUrl, options.cloudName)) {
      return { valid: false, error: 'صورة التطريز غير صالحة — ارفع الصورة من جديد' };
    }
  }

  return { valid: true, error: null, value };
}

// ─── التسعير والميتا ─────────────────────────────────────────────────────────

/**
 * سعر التطريز وميتا الطلب.
 *
 * السعر **للقطعة الواحدة** — المستدعي يضربه في الكمية (نفس ما تسوي
 * priceCustomFields في create-order، فالسطر يحسب unitPrice ثم × quantity).
 *
 * يرجّع { extra: 0, meta: [] } لو ما فيه تطريز — فالمستدعي ما يحتاج شرط.
 * يرمي Error لو التطريز غير صالح؛ المستدعي يحوّلها لخطأ طلب.
 *
 * @param {object|null} raw
 * @param {object} [options] نفس خيارات validateEmbroidery
 * @returns {{ extra: number, meta: Array<{key: string, value: string}> }}
 */
export function priceEmbroidery(raw, options = {}) {
  const value = normalizeEmbroidery(raw);
  if (!value || !value.type) return { extra: 0, meta: [] };

  const { valid, error } = validateEmbroidery(value, options);
  if (!valid) throw new Error(error);

  const K = EMBROIDERY_META_KEYS;
  const meta = [{ key: K.type, value: `${value.type} (+${EMBROIDERY_PRICE} ر.س)` }];

  if (value.type === EMBROIDERY_TYPE_CLUSTER) {
    meta.push({ key: K.cluster, value: value.cluster });
  }
  // الصورة والنص واردان مع النوعين — العميل قد يرفع شعاراً مع اختيار التجمع
  if (value.imageUrl) meta.push({ key: K.image, value: value.imageUrl.slice(0, 500) });
  if (value.text) meta.push({ key: K.text, value: value.text.slice(0, 200) });
  if (value.notes) meta.push({ key: K.notes, value: value.notes.slice(0, 500) });

  return { extra: EMBROIDERY_PRICE, meta };
}

/**
 * سطر واحد يلخّص التطريز — للسلة والـ checkout وكرت الملخّص في صفحة المنتج.
 * يرجّع null لو ما فيه تطريز.
 */
export function embroiderySummary(raw) {
  const value = normalizeEmbroidery(raw);
  if (!value || !value.type) return null;

  const parts = [];
  if (value.type === EMBROIDERY_TYPE_CLUSTER && value.cluster) parts.push(value.cluster);
  if (value.text) parts.push(`«${value.text}»`);
  if (!parts.length && value.imageUrl) parts.push('شعار مرفوع');

  return {
    type: value.type,
    details: parts.join(' · '),
    imageUrl: value.imageUrl || null,
    notes: value.notes || null,
    price: EMBROIDERY_PRICE,
  };
}
