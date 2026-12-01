// lib/normalizeSaPhone.js
// ─────────────────────────────────────────────────────────────────────────────
// تطبيع أرقام الجوال السعودية — الصيغة القانونية: 05XXXXXXXX
// تُستخدم من صفحة الدفع (client) ومن مسار إنشاء الطلب (server).
// دوال نقية بلا أي اعتماد على next/headers، فهي آمنة للاستيراد من أي مكان.
// ─────────────────────────────────────────────────────────────────────────────

export const SA_PHONE_REGEX = /^05[0-9]{8}$/;

// ٠١٢٣٤٥٦٧٨٩ (عربية-هندية) و ۰۱۲۳۴۵۶۷۸۹ (فارسية) → 0123456789
const toLatinDigits = (s) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
   .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));

/**
 * يحوّل أي صيغة سعودية مقبولة إلى 05XXXXXXXX.
 * يقبل: 05XXXXXXXX · 5XXXXXXXX · 966... · +966... · 00966...
 * ومعها الأرقام العربية-الهندية والمسافات والشرطات والأقواس.
 * يرجّع '' إذا ما قدر يطلّع صيغة سليمة.
 */
export function normalizeSaPhone(value) {
  let s = toLatinDigits(String(value ?? '').trim());

  // نحذف كل شي مو رقم أو + (مسافات، شرطات، أقواس، شرطة سفلية...)
  s = s.replace(/[^\d+]/g, '');

  // البادئات الدولية — بالترتيب من الأطول للأقصر
  if (s.startsWith('+966')) s = s.slice(4);
  else if (s.startsWith('00966')) s = s.slice(5);
  else if (s.startsWith('966')) s = s.slice(3);

  // أي + باقي ما له معنى هنا
  s = s.replace(/\+/g, '');

  // 5XXXXXXXX → 05XXXXXXXX
  if (/^5[0-9]{8}$/.test(s)) s = '0' + s;

  return SA_PHONE_REGEX.test(s) ? s : '';
}

/**
 * يتحقق إن القيمة (بعد التطبيع) رقم جوال سعودي سليم.
 */
export function isValidSaPhone(value) {
  return normalizeSaPhone(value) !== '';
}
