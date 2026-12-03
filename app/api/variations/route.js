import { NextResponse } from 'next/server';

// app/api/variations/route.js
// ─────────────────────────────────────────────────────────────────────────────
// variations منتج واحد — تجلبها نافذة الشراء السريع عند الفتح.
// نرجّع الحقول اللي تحتاجها النافذة فقط (نفس تقليم api/cross-sells).
// فشل الجلب يرجّع [] عشان النافذة تشتغل بلا شطب بدل ما تنكسر.
// ─────────────────────────────────────────────────────────────────────────────

const WOO_BASE = `${process.env.WOO_URL}/wp-json/wc/v3`;

function authHeaders() {
  const auth = Buffer.from(
    `${process.env.WOO_CONSUMER_KEY}:${process.env.WOO_SECRET_KEY}`
  ).toString('base64');
  return {
    'Authorization': `Basic ${auth}`,
    'Content-Type': 'application/json',
  };
}

function trimVariation(v) {
  return {
    id: v.id,
    price: v.price,
    regular_price: v.regular_price,
    sale_price: v.sale_price,
    stock_status: v.stock_status,
    purchasable: v.purchasable,
    image: v.image ? { src: v.image.src, alt: v.image.alt } : null,
    attributes: (v.attributes || []).map((a) => ({
      id: a.id,
      name: a.name,
      slug: a.slug,
      option: a.option,
    })),
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = (searchParams.get('productId') || '').trim();

    if (!/^\d+$/.test(productId)) {
      return NextResponse.json([], { status: 400 });
    }

    const res = await fetch(
      `${WOO_BASE}/products/${productId}/variations?per_page=100&status=publish`,
      {
        headers: authHeaders(),
        // نفس ISR صفحة المنتج عشان النافذة والصفحة يتفقون على المخزون
        next: { revalidate: 3600 },
      }
    );

    if (!res.ok) {
      console.error(`WooCommerce variations error: ${res.status}`);
      return NextResponse.json([]);
    }

    const data = await res.json();
    return NextResponse.json(Array.isArray(data) ? data.map(trimVariation) : []);
  } catch (error) {
    console.error('Error fetching variations:', error);
    return NextResponse.json([]);
  }
}
