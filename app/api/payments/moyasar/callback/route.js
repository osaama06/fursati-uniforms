// app/api/payments/moyasar/callback/route.js
// ميسر يرجّع العميل هنا بعد الدفع: ?id=...&status=...&message=...&order_id=...
// ما نعتمد على status اللي في الرابط — نتحقق من ميسر مباشرة.
import { NextResponse } from 'next/server';
import { finalizeMoyasarPayment } from '@/lib/moyasar';
import woocommerceApi from '@/lib/woocommerce';
import { getOrderGuestToken } from '@/lib/guestOrderToken';

export const dynamic = 'force-dynamic';

/**
 * طلب الزائر ما له حساب يتابع منه، وميسر يرجّعه هنا بلا توكن التتبّع.
 * نجيب التوكن من meta الطلب ونلحقه بالتحويل، عشان رابط التتبّع يظهر
 * حتى لو أكمل الدفع على جهاز أو متصفح ثاني (ما فيه localStorage).
 * فشل هذي الخطوة ما يأثر على نتيجة الدفع.
 */
async function fetchGuestToken(orderId) {
  if (!/^\d+$/.test(String(orderId || ''))) return '';
  try {
    const { data: order } = await woocommerceApi.get(`orders/${orderId}`);
    return getOrderGuestToken(order);
  } catch (e) {
    console.error('Guest token lookup failed:', e.response?.data || e.message);
    return '';
  }
}

export async function GET(req) {
  const url = new URL(req.url);
  const paymentId = url.searchParams.get('id');
  const orderId = url.searchParams.get('order_id');
  const callbackMessage = url.searchParams.get('message');

  const redirectTo = new URL('/checkout/result', url.origin);

  if (!paymentId) {
    redirectTo.searchParams.set('status', 'failed');
    if (orderId) redirectTo.searchParams.set('order', orderId);
    return NextResponse.redirect(redirectTo, 303);
  }

  try {
    const r = await finalizeMoyasarPayment(paymentId, orderId);
    redirectTo.searchParams.set('status', r.result);
    if (r.orderId) redirectTo.searchParams.set('order', r.orderId);
    const message = r.message || (r.result === 'failed' ? callbackMessage : null);
    if (message) redirectTo.searchParams.set('message', String(message).slice(0, 200));

    // رابط تتبّع الزائر — بس لو الطلب فعلاً انعمل (الفلوس انسحبت أو قيد التأكيد)
    if (r.orderId && ['paid', 'review', 'confirming'].includes(r.result)) {
      const guestToken = await fetchGuestToken(r.orderId);
      if (guestToken) redirectTo.searchParams.set('t', guestToken);
    }
  } catch (error) {
    console.error('❌ Moyasar callback error:', error.response?.data || error.message);
    redirectTo.searchParams.set('status', 'error');
    if (orderId) redirectTo.searchParams.set('order', orderId);
  }

  return NextResponse.redirect(redirectTo, 303);
}