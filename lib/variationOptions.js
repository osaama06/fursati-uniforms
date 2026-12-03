// lib/variationOptions.js
// ─────────────────────────────────────────────────────────────────────────────
// منطق خصائص الـ variations — مصدر واحد تستخدمه صفحة المنتج ونافذة الشراء
// السريع. المنطق منقول حرفياً من ProductContent عشان مفاتيح selectedAttributes
// تطلع متطابقة من المسارين (السلة تميّز السطر بها).
//
// ملاحظة: التوفّر يُحسب من stock_status لا من purchasable — أغلب الـ variations
// هنا بلا سعر مستقل فووكومرس يحطها purchasable=false مع إنها تُباع فعلاً بسعر
// المنتج الأساسي (نفس ما يسويه api/create-order).
// ─────────────────────────────────────────────────────────────────────────────

import { isColorAttribute, getColorHex } from './colorSwatches';

/** تطبيع للمقارنة فقط: مسافات + حالة أحرف + شرطات */
export const normalizeText = (value = '') =>
  String(value).trim().toLowerCase().replace(/\s+/g, '').replace(/[-_]/g, '');

/** مفتاح الخاصية — الـ slug إن وُجد وإلا الاسم */
export const buildAttrKey = (attr = {}) => {
  const slug = String(attr?.slug || '').trim();
  const name = String(attr?.name || '').trim();
  return slug || name;
};

/** هل خاصية المنتج وخاصية الـ variation نفسها؟ */
export const attributeKeysMatch = (productAttr = {}, variationAttr = {}) => {
  const pSlug = String(productAttr?.slug || '').trim().toLowerCase();
  const pName = String(productAttr?.name || '').trim().toLowerCase();
  const vName = String(variationAttr?.name || '').trim().toLowerCase();
  const vSlug = String(variationAttr?.slug || '').trim().toLowerCase();
  if (!vName && !vSlug) return false;
  if (pSlug && vSlug && pSlug === vSlug) return true;
  if (pSlug && vName && pSlug === vName) return true;
  if (pName && vName && pName === vName) return true;
  if (pName && vSlug && pName === vSlug) return true;
  const pSlugStripped = pSlug.replace(/^pa_/, '');
  const vNameStripped = vName.replace(/^pa_/, '');
  const vSlugStripped = vSlug.replace(/^pa_/, '');
  if (pSlugStripped && vNameStripped && pSlugStripped === vNameStripped) return true;
  if (pSlugStripped && vSlugStripped && pSlugStripped === vSlugStripped) return true;
  return false;
};

/** قيم فريدة بالتطبيع، مع الاحتفاظ بأول صيغة مكتوبة */
export const uniqueValues = (values = []) => {
  const map = new Map();
  values.forEach((value) => {
    const clean = String(value || '').trim();
    const normalized = normalizeText(clean);
    if (clean && normalized && !map.has(normalized)) map.set(normalized, clean);
  });
  return Array.from(map.values());
};

/**
 * خصائص الـ variations مع خياراتها — من المنتج ومن الـ variations معاً.
 * @returns {Array<{key, name, options, isColor, _productAttr}>}
 */
export function buildVariationAttributes(product, variations = []) {
  return (product?.attributes || [])
    .filter((attr) => attr?.variation)
    .map((attr) => {
      const key = buildAttrKey(attr);
      const fromProduct = Array.isArray(attr.options) ? attr.options : [];
      const fromVariations = (variations || []).flatMap((v) =>
        (v.attributes || [])
          .filter((va) => attributeKeysMatch(attr, va))
          .map((va) => String(va.option || '').trim())
          .filter(Boolean)
      );

      return {
        key,
        name: String(attr.name || attr.slug || key).trim(),
        options: uniqueValues([...fromProduct, ...fromVariations]),
        isColor: isColorAttribute(attr),
        _productAttr: attr,
      };
    })
    .filter((item) => item.options.length > 0);
}

/**
 * الـ variation المطابق للاختيارات الحالية، أو null لو فيه خاصية غير مختارة
 * أو ما فيه تركيبة مطابقة. variation بلا option لخاصية = "أي قيمة".
 */
export function findSelectedVariation(variationAttributes, variations = [], selectedAttributes = {}) {
  if (!variationAttributes?.length) return null;
  const hasMissingSelection = variationAttributes.some(
    (attrDef) => !selectedAttributes[attrDef.key]
  );
  if (hasMissingSelection) return null;
  return (
    (variations || []).find((variation) =>
      variationAttributes.every((attrDef) => {
        const variationAttr = (variation.attributes || []).find((va) =>
          attributeKeysMatch(attrDef._productAttr, va)
        );
        if (!variationAttr || !variationAttr.option) return true;
        return (
          normalizeText(variationAttr.option) ===
          normalizeText(selectedAttributes[attrDef.key])
        );
      })
    ) || null
  );
}

/**
 * كل الـ variations اللي قيمتها لهذي الخاصية = option.
 *
 * variation بلا قيمة لهذي الخاصية = "أي قيمة" (نفس ما يسويه
 * findSelectedVariation و api/create-order): منتج فيه variation واحد بلا
 * خصائص يُباع بكل المقاسات. strictMatch يرجّع السلوك القديم لصفحة المنتج.
 */
function variationsWithOption(variations, attrDef, option, strictMatch) {
  return (variations || []).filter((variation) => {
    const va = (variation.attributes || []).find((x) =>
      attributeKeysMatch(attrDef._productAttr, x)
    );
    if (!va?.option) return !strictMatch;
    return normalizeText(va.option) === normalizeText(option);
  });
}

/** هل الـ variation يطابق قيمة خاصية أخرى مختارة؟ (بلا option = "أي قيمة") */
function variationMatchesAttr(variation, attrDef, value) {
  const va = (variation.attributes || []).find((x) =>
    attributeKeysMatch(attrDef._productAttr, x)
  );
  if (!va?.option) return true;
  return normalizeText(va.option) === normalizeText(value);
}

const inStock = (v) => v?.stock_status !== 'outofstock';

/**
 * خريطة التوفّر لكل خاصية ولكل قيمة.
 *
 *   available   : متوفر مع الاختيارات الحالية للخصائص الأخرى
 *   existsAtAll : متوفر في أي تركيبة أصلاً (false = يُعطَّل تماماً)
 *   blockedBy   : مفاتيح الخصائص المختارة اللي تمنعه (لإلغاء التعارض عند الضغط)
 *   hex/imageSrc: للألوان
 *
 * بلا بيانات variations (فشل جلب مثلاً) ما نشطّب شي.
 *
 * strictMatch: variation بلا قيمة لخاصية ما يُحسب لها (سلوك صفحة المنتج القديم).
 *
 * @returns {Map<string, Map<string, {hex, imageSrc, available, existsAtAll, blockedBy}>>}
 */
export function buildAvailability({
  variationAttributes = [],
  variations = [],
  selectedAttributes = {},
  strictMatch = false,
}) {
  const hasVariationData = (variations || []).length > 0;
  const out = new Map();

  for (const attrDef of variationAttributes) {
    const otherAttrs = variationAttributes.filter((a) => a.key !== attrDef.key);
    const map = new Map();

    for (const option of attrDef.options) {
      const candidates = variationsWithOption(variations, attrDef, option, strictMatch);

      // يطابق كل الاختيارات الحالية للخصائص الأخرى
      const matches = candidates.filter((variation) =>
        otherAttrs.every((other) => {
          const chosen = selectedAttributes[other.key];
          if (!chosen) return true; // ما اختار بعد — ما نستبعد
          return variationMatchesAttr(variation, other, chosen);
        })
      );

      const usable = matches.find(inStock);
      const usableAnywhere = candidates.find(inStock);

      // أي اختيار حالي يمنع هذي القيمة؟ نشيله لو ضغط المستخدم على المشطوب
      const blockedBy = usable
        ? []
        : otherAttrs
            .filter((other) => {
              const chosen = selectedAttributes[other.key];
              if (!chosen) return false;
              return !candidates.some(
                (v) => variationMatchesAttr(v, other, chosen) && inStock(v)
              );
            })
            .map((other) => other.key);

      map.set(option, {
        hex: attrDef.isColor ? getColorHex(option) : null,
        imageSrc: (usable || matches[0])?.image?.src || null,
        available: hasVariationData ? Boolean(usable) : true,
        existsAtAll: hasVariationData ? Boolean(usableAnywhere) : true,
        blockedBy,
      });
    }

    out.set(attrDef.key, map);
  }

  return out;
}
