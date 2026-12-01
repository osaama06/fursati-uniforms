// lib/guestOrderToken.js
// ─────────────────────────────────────────────────────────────────────────────
// توكن تتبّع طلب الزائر — مصدر واحد لمفتاح الـ meta وللمقارنة.
// يستخدمه api/create-order (إنشاء) وصفحة orders/track/[id] (تحقق).
// سيرفر فقط — يعتمد على crypto.
// ─────────────────────────────────────────────────────────────────────────────
import { randomBytes, timingSafeEqual } from 'crypto';

// الشرطة السفلية تخلي الـ meta مخفية في لوحة ووكومرس،
// و WooCommerce يرجّعها عبر REST عادي (متحقق منه).
export const GUEST_TOKEN_META_KEY = '_guest_track_token';

const TOKEN_RE = /^[0-9a-f]{64}$/; // 32 بايت hex

export function createGuestTrackToken() {
  return randomBytes(32).toString('hex');
}

/**
 * يستخرج التوكن من meta الطلب. يرجّع '' إذا ما فيه.
 */
export function getOrderGuestToken(order) {
  const entry = (order?.meta_data || []).find((m) => m.key === GUEST_TOKEN_META_KEY);
  return entry?.value ? String(entry.value) : '';
}

/**
 * مقارنة آمنة زمنياً بين توكن الطلب والتوكن اللي جاء من الرابط.
 * ترجّع false إذا أحدهما ناقص أو الصيغة غلط أو الطول مختلف.
 */
export function guestTokenMatches(order, provided) {
  const expected = getOrderGuestToken(order);
  const got = String(provided ?? '');

  // لازم الصيغة تكون صحيحة قبل أي مقارنة — وتضمن تساوي الطول
  if (!TOKEN_RE.test(expected) || !TOKEN_RE.test(got)) return false;

  return timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}
