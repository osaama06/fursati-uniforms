// lib/coupon.js
// ─────────────────────────────────────────────────────────────────────────────
// حساب خصم الكوبون للعرض — مصدر واحد تستخدمه السلة الجانبية و/cart والدفع.
// المنطق منقول حرفياً من CheckoutClient عشان ما تتباعد الأرقام المعروضة.
//
// ملاحظة: هذا للعرض فقط. المبلغ الفعلي يحسبه WooCommerce عبر coupon_lines.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * خصم الكوبون على مجموع فرعي معيّن.
 * percent → نسبة، fixed_cart → مبلغ ثابت (بحد المجموع). غيرهما → 0.
 */
export function calcCouponDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  if (coupon.discount_type === 'percent') {
    return (subtotal * coupon.amount) / 100;
  }
  if (coupon.discount_type === 'fixed_cart') {
    return Math.min(coupon.amount, subtotal);
  }
  return 0;
}

/**
 * هل الكوبون المحفوظ ما زال صالحاً لهذا المجموع الفرعي؟
 * يرجّع { ok } أو { ok:false, reason } برسالة جاهزة للعرض.
 * (نفحص الحد الأدنى محلياً؛ الانتهاء/حد الاستخدام يرجّعهما إعادة التحقق من السيرفر.)
 */
export function checkCouponAgainstSubtotal(coupon, subtotal) {
  if (!coupon) return { ok: true };
  const min = parseFloat(coupon.minimum_amount || 0);
  if (min > 0 && subtotal < min) {
    return { ok: false, reason: `الحد الأدنى للطلب ${min} ر.س — أُزيل الكوبون` };
  }
  return { ok: true };
}
