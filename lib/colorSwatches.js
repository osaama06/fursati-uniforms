// lib/colorSwatches.js
// ─────────────────────────────────────────────────────────────────────────────
// التعرّف على خاصية اللون وعيّنات الألوان.
//
// التعرّف بمطابقة تامة لاسم الخاصية أو الـ slug من COLOR_ATTRIBUTE_KEYS —
// لا includes، عشان خاصية مثل "color_note" ما تنفهم غلط كلون.
//
// التطبيع (همزات + مسافات + مرادفات) يصير وقت المطابقة فقط.
// ما نعدّل أي قيمة في ووكومرس.
// ─────────────────────────────────────────────────────────────────────────────

// pa_color و Color معرّفة في ووكومرس كخاصية عامة لكن ما فيه منتج يستخدمها اليوم.
// نحتفظ بها عشان الملف يصمد لو انربطت لاحقاً.
export const COLOR_ATTRIBUTE_KEYS = ['اللون', 'لون', 'Color', 'color', 'pa_color'];

/** تطبيع عام: همزات، ألف مقصورة، تاء مربوطة، مسافات، حالة الأحرف */
function normalizeKey(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

const COLOR_KEYS_NORMALIZED = COLOR_ATTRIBUTE_KEYS.map(normalizeKey);

/**
 * هل هذي خاصية لون؟ مطابقة تامة للاسم أو الـ slug.
 */
export function isColorAttribute(attr) {
  if (!attr) return false;
  const name = normalizeKey(attr.name);
  const slug = normalizeKey(attr.slug);
  return (
    (!!name && COLOR_KEYS_NORMALIZED.includes(name)) ||
    (!!slug && COLOR_KEYS_NORMALIZED.includes(slug))
  );
}

// مرادفات القيم — المفاتيح بصيغتها المطبّعة (بلا همزات) لأن normalizeColorName
// يطبّع أولاً ثم يبحث هنا. مثال: "أخضر فاتح" توصل كـ "اخضر فاتح".
const COLOR_ALIASES = {
  'ليكلي': 'ليلكي',            // خطأ مطبعي في منتج منشور
  'لايت جرين': 'لايت غرين',
  'اخضر فاتح': 'لايت غرين',
};

/**
 * الصيغة القانونية لاسم اللون (للمطابقة، مو للعرض).
 */
export function normalizeColorName(value) {
  const key = normalizeKey(value);
  return COLOR_ALIASES[key] || key;
}

// ─── الألوان ─────────────────────────────────────────────────────────────────
// المفاتيح مكتوبة بصيغتها المطبّعة (بلا همزات) عشان تطابق normalizeColorName.
// الترتيب بحسب عدد المنتجات اللي تستخدمها.
const COLOR_HEX = {
  'كحلي':        '#1B2A4A',
  'ازرق':        '#1D6FB8',
  'اسود':        '#1A1A1A',
  'رمادي':       '#9AA0A6',
  'بيج':         '#D8C3A5',
  'عودي':        '#A4756B',
  'برغندي':      '#6B1F2E',
  'ليلكي':       '#B57EDC',
  'رصاصي':       '#5A6066',
  'سماوي فاتح':  '#A8D8F0',
  'سماوي غامق':  '#4A90C2',
  'بترولي':      '#1F5C63',
  'نيفي':        '#22304F',
  'اخضر':        '#2E8B57',
  'زيتي':        '#6B6B23',
  'تفاحي':       '#8DB600',
  'موف':         '#8B5FA8',
  'ابيض':        '#FFFFFF',
  'تركواز':      '#40C9C9',
  'لايت غرين':   '#A8D5BA',
};

/**
 * كود اللون، أو null للقيم اللي ما نعرفها.
 * null = المستدعي يعرضها كزر نصّي عادي (سلوك آمن لأي لون جديد).
 */
export function getColorHex(value) {
  return COLOR_HEX[normalizeColorName(value)] || null;
}

/** كل الألوان المعروفة — للاختبارات والمراجعة */
export const KNOWN_COLORS = Object.freeze({ ...COLOR_HEX });
