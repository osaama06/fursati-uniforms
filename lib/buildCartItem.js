// lib/buildCartItem.js
// ─────────────────────────────────────────────────────────────────────────────
// بناء عنصر السلة — مصدر واحد تستخدمه صفحة المنتج ونافذة الشراء السريع،
// عشان ما يتباعدان. المنطق منقول حرفياً من ProductContent.
//
// ملاحظة: الأسعار هنا للعرض وللسلة فقط. السعر الفعلي للطلب يحسبه
// api/create-order من ووكومرس ويتجاهل أي سعر جاي من المتصفح.
// ─────────────────────────────────────────────────────────────────────────────

import { EMBROIDERY_PRICE, normalizeEmbroidery } from './embroidery';

/**
 * السعر الإضافي من الحقول المخصصة (radio + checkbox فقط).
 */
export function calcExtraPrice(customFields = [], customFieldValues = {}) {
  return customFields.reduce((total, field) => {
    const options = Array.isArray(field.field_options) ? field.field_options : [];

    if (field.field_type === 'radio') {
      const selected = customFieldValues[field.field_key];
      if (!selected) return total;
      const match = options.find((opt) => opt.label === selected);
      return total + (Number(match?.price) || 0);
    }

    if (field.field_type === 'checkbox') {
      const selected = customFieldValues[field.field_key];
      if (!Array.isArray(selected) || selected.length === 0) return total;
      const addedPrice = selected.reduce((sum, label) => {
        const match = options.find((opt) => opt.label === label);
        return sum + (Number(match?.price) || 0);
      }, 0);
      return total + addedPrice;
    }

    return total;
  }, 0);
}

/**
 * أول حقل إلزامي ناقص، أو null لو كلها مكتملة.
 * يرجّع الحقل نفسه عشان المستدعي يصيغ رسالته.
 */
export function findMissingRequiredField(customFields = [], customFieldValues = {}) {
  for (const field of customFields) {
    if (!field.field_required) continue;
    const val = customFieldValues[field.field_key];
    const isEmpty =
      field.field_type === 'image'
        ? !val?.url
        : field.field_type === 'checkbox'
        ? !Array.isArray(val) || val.length === 0
        : field.field_type === 'measurements'
        ? !val ||
          typeof val !== 'object' ||
          (field.field_inputs || []).some((inp) => !String(val[inp.key] || '').trim())
        : !String(val || '').trim();
    if (isEmpty) return field;
  }
  return null;
}

/**
 * تحويل قيم الحقول المخصصة لشكل { field_key: { label, value, price? } }.
 */
export function buildCustomFieldsWithLabels(customFields = [], customFieldValues = {}) {
  const out = {};

  customFields.forEach((field) => {
    const value = customFieldValues[field.field_key];
    const options = Array.isArray(field.field_options) ? field.field_options : [];

    if (field.field_type === 'image') {
      if (value?.url) {
        out[field.field_key] = { label: field.field_label, value: value.url };
      }
      return;
    }

    if (field.field_type === 'checkbox') {
      if (!Array.isArray(value) || value.length === 0) return;
      const totalPrice = value.reduce((sum, label) => {
        const match = options.find((opt) => opt.label === label);
        return sum + (Number(match?.price) || 0);
      }, 0);
      out[field.field_key] = {
        label: field.field_label,
        value: value.join(' / '),
        price: totalPrice,
      };
      return;
    }

    if (field.field_type === 'measurements') {
      if (value && typeof value === 'object') {
        const formatted = (field.field_inputs || [])
          .map((inp) => `${inp.label}: ${value[inp.key] || 0} ${inp.unit || ''}`)
          .join(' | ');
        out[field.field_key] = { label: field.field_label, value: formatted };
      }
      return;
    }

    if (value !== undefined && String(value).trim() !== '') {
      const entry = { label: field.field_label, value: String(value) };
      if (field.field_type === 'radio') {
        const match = options.find((opt) => (opt.label || opt) === value);
        entry.price = Number(match?.price) || 0;
      }
      out[field.field_key] = entry;
    }
  });

  return out;
}

/**
 * عنصر السلة الكامل. نفس الشكل اللي تبنيه صفحة المنتج بالضبط.
 *
 * @param {object}  product
 * @param {object?} selectedVariation
 * @param {object}  selectedAttributes
 * @param {array}   customFields
 * @param {object}  customFieldValues
 * @param {object?} embroidery اختيارات التطريز — سعرها ثابت من lib/embroidery
 */
export function buildCartItem({
  product,
  selectedVariation = null,
  selectedAttributes = {},
  customFields = [],
  customFieldValues = {},
  embroidery = null,
}) {
  const customFieldsWithLabels = buildCustomFieldsWithLabels(customFields, customFieldValues);

  // التطريز مسار منفصل عن الحقول المخصصة — سعره للقطعة، والسيرفر يعيد حسابه
  const emb = normalizeEmbroidery(embroidery);
  const hasEmbroidery = !!emb?.type;

  const extraPrice =
    calcExtraPrice(customFields, customFieldValues) + (hasEmbroidery ? EMBROIDERY_PRICE : 0);
  const cartImage = selectedVariation?.image?.src || product.images?.[0]?.src;

  // نفس سلسلة التراجع المستخدمة للسعر — عشان المشطوب يقارن قيمة مقابل قيمة
  const priceBase = parseFloat(selectedVariation?.price || product.sale_price || product.price || 0);
  const regularBase = parseFloat(selectedVariation?.regular_price || product.regular_price || 0);

  const item = {
    id: selectedVariation?.id || product.id,
    productId: product.id,
    variationId: selectedVariation?.id || null,
    name: product.name,
    price: (priceBase + extraPrice).toFixed(2),
    image: cartImage,
    slug: product.slug,
    selectedAttributes,
    customFields: customFieldsWithLabels,
  };

  // حقل اختياري: عنصر بلا تطريز يبقى مطابقاً تماماً لعنصر ما قبل هذي الإضافة،
  // فالسلال المحفوظة عند العملاء ما تتأثر ومفتاح سطرها ما يتغيّر.
  if (hasEmbroidery) item.embroidery = emb;

  // السعر قبل الخصم — فقط عند وجود خصم فعلي. الإضافات تُجمع على الاثنين
  // بالتساوي (ما تُخصم)، فنضيف extraPrice هنا أيضاً.
  // حقل اختياري: عنصر بلا خصم يبقى مطابقاً لعنصر ما قبل هذي الإضافة.
  if (regularBase > priceBase) {
    item.regularPrice = (regularBase + extraPrice).toFixed(2);
  }

  return item;
}
