// app/(pages)/orders/track/[id]/page.js
// ─────────────────────────────────────────────────────────────────────────────
// تتبّع طلب الزائر برابط فيه توكن. كشف أدنى بقصد:
// رقم الطلب والحالة والتاريخ وأسماء المنتجات فقط.
// بلا عنوان ولا جوال ولا بريد ولا مبالغ ولا صور ولا نصوص تطريز.
// أي فشل (توكن غلط، طلب غير موجود، معرّف غير رقمي) يرجّع نفس الرد.
// ─────────────────────────────────────────────────────────────────────────────
import Link from 'next/link';
import { guestTokenMatches } from '@/lib/guestOrderToken';
import { getStatusInfo, getStage, STEPS } from '../../orderStatus';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'تتبّع الطلب | فرصتي',
  robots: { index: false, follow: false },
  // ما نسرّب التوكن في ترويسة Referer لأي طرف خارجي
  referrer: 'no-referrer',
};

async function getOrder(orderId) {
  if (!/^\d+$/.test(String(orderId))) return null;
  const auth = Buffer.from(
    `${process.env.WOO_CONSUMER_KEY}:${process.env.WOO_SECRET_KEY}`
  ).toString('base64');
  try {
    const res = await fetch(`${process.env.WOO_URL}/wp-json/wc/v3/orders/${orderId}`, {
      headers: { Authorization: `Basic ${auth}` },
      cache: 'no-store',
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

function NotFound() {
  return (
    <main dir="rtl" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
      <p style={{ marginBottom: '1rem' }}>الطلب غير موجود</p>
      <Link href="/" style={{ color: '#00c2cb', fontWeight: 'bold', textDecoration: 'none' }}>
        العودة للتسوق
      </Link>
    </main>
  );
}

export default async function TrackOrderPage({ params, searchParams }) {
  const { id } = await params;
  const { t } = await searchParams;

  const order = await getOrder(id);

  // نفس الرد للطلب غير الموجود وللتوكن الخاطئ — ما نكشف وجود الطلب
  if (!order || !guestTokenMatches(order, t)) return <NotFound />;

  const statusInfo = getStatusInfo(order.status);
  const stage = getStage(order.status);
  const names = (order.line_items || []).map((i) => i.name).filter(Boolean);

  return (
    <main dir="rtl" style={{ maxWidth: '760px', margin: '2rem auto', padding: '0 1rem', color: '#2d3748' }}>

      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.6rem' }}>
          تتبّع طلبك #{order.number || order.id}
        </h1>
        <p style={{ color: '#718096', fontSize: '0.9rem', margin: 0 }}>
          تاريخ الطلب: {new Date(order.date_created).toLocaleDateString('ar-SA')}
        </p>
      </header>

      {/* الحالة */}
      <div style={{
        background: statusInfo.bg, color: statusInfo.color,
        padding: '14px 20px', borderRadius: '14px',
        fontWeight: 'bold', textAlign: 'center', marginBottom: '2rem',
      }}>
        الحالة: {statusInfo.label}
      </div>

      {/* مراحل التتبّع */}
      {stage !== null && (
        <section style={{
          background: '#fff', padding: '2.5rem 1.5rem', borderRadius: '24px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '2rem', overflow: 'hidden',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative' }}>
            {STEPS.map((label, index) => {
              const isDone = index <= stage;
              const isCurrent = index === stage;
              const lineDone = index < stage;
              return (
                <div key={label} style={{ flex: 1, textAlign: 'center', position: 'relative', zIndex: 1 }}>
                  <div style={{
                    width: '35px', height: '35px', borderRadius: '50%', margin: '0 auto 10px',
                    background: isDone ? '#00c2cb' : '#f1f5f9', color: isDone ? '#fff' : '#cbd5e1',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold',
                    border: '4px solid #fff',
                    boxShadow: isCurrent ? '0 0 0 3px #b2f0f3' : '0 0 0 1px #e2e8f0',
                  }}>
                    {isDone ? '✓' : index + 1}
                  </div>
                  <span style={{
                    fontSize: '0.8rem', fontWeight: isCurrent ? '800' : '700',
                    color: isDone ? '#2d3748' : '#a0aec0',
                  }}>
                    {label}
                  </span>
                  {index < STEPS.length - 1 && (
                    <div style={{
                      position: 'absolute', top: '18px', left: '-50%', width: '100%', height: '2px',
                      background: lineDone ? '#00c2cb' : '#e2e8f0', zIndex: -1,
                    }} />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* أسماء المنتجات فقط — بلا كميات ولا أسعار ولا خصائص */}
      <section style={{ background: '#fff', padding: '1.5rem', borderRadius: '24px', border: '1px solid #f1f5f9' }}>
        <h2 style={{ margin: '0 0 1rem', fontSize: '1.05rem' }}>📦 منتجات طلبك</h2>
        <ul style={{ margin: 0, paddingInlineStart: '1.2rem', lineHeight: '2', color: '#4a5568' }}>
          {names.map((name, i) => (
            <li key={i} style={{ fontSize: '0.95rem' }}>{name}</li>
          ))}
        </ul>
      </section>

      <p style={{ textAlign: 'center', color: '#718096', fontSize: '0.85rem', marginTop: '1.5rem' }}>
        لأي استفسار عن طلبك تواصل معنا على واتساب.
      </p>

      <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
        <Link href="/" style={{ color: '#00c2cb', fontWeight: 'bold', textDecoration: 'none' }}>
          العودة للتسوق
        </Link>
      </div>
    </main>
  );
}
