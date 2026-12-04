// lib/safeStorage.js
// ─────────────────────────────────────────────────────────────────────────────
// وصول آمن لـ localStorage. بعض المتصفحات/الأوضاع (تصفّح خفي، حظر الكوكيز،
// داخل iframe) ترمي SecurityError عند مجرد قراءة window.localStorage. نلفّ
// كل عملية بـ try/catch حتى ما تنهار الصفحة (كان الخطأ: «Access is denied»).
// ─────────────────────────────────────────────────────────────────────────────

export function getStored(key) {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setStored(key, value) {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, value);
  } catch {
    /* تخزين غير متاح — نتجاهل */
  }
}

export function removeStored(key) {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(key);
  } catch {
    /* تخزين غير متاح — نتجاهل */
  }
}
