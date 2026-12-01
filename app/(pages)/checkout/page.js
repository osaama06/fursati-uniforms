export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
import { getCurrentUser } from '@/lib/server-auth';
import CheckoutClient from './CheckoutClient';

export default async function CheckoutPage() {
  // ما نحوّل لتسجيل الدخول — الزائر يشتري بعد. نمرّر أقل شي يحتاجه العميل،
  // والهوية الحقيقية تنقرأ من التوكن في api/create-order على أي حال.
  const user = await getCurrentUser();

  return (
    <CheckoutClient
      user={user ? { name: user.displayName || user.name || '' } : null}
    />
  );
}
