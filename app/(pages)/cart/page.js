'use client';

import { useState } from 'react';
import { useCart, cartLineKey } from '../../context/CartContext';
import { calcCouponDiscount } from '@/lib/coupon';
import EmbroideryCartLine from '@/app/_components/Embroidery/EmbroideryCartLine';
import Image from 'next/image';
import Link from 'next/link';
import ReusableButton from '../../_button/page';
import styles from '@/styles/pages/cart.module.css';

const CURRENCY = 'ر.س';

const Cart = () => {
  const {
    cartItems, removeFromCart, increaseQuantity, decreaseQuantity,
    appliedCoupon, applyCoupon, removeCoupon, orderNote, setOrderNote,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const couponDiscount = calcCouponDiscount(appliedCoupon, subtotal);
  const total = Math.max(0, subtotal - couponDiscount);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) { setCouponError('أدخل كود الكوبون'); return; }
    setCouponLoading(true);
    setCouponError('');
    try {
      const res = await fetch('/api/validate-coupon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) { setCouponError(data.error || 'الكوبون غير صالح'); return; }
      const min = parseFloat(data.minimum_amount || 0);
      if (min > 0 && subtotal < min) { setCouponError(`الحد الأدنى للطلب ${min} ${CURRENCY}`); return; }
      applyCoupon(data);
      setCouponInput('');
    } catch {
      setCouponError('خطأ في الاتصال');
    } finally {
      setCouponLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div dir="rtl" style={{ textAlign: 'center', padding: '5rem 1rem' }}>
        <div style={{ fontSize: '4rem' }}>🛒</div>
        <h2>السلة فارغة حالياً</h2>
        <Link href="/" style={{ color: '#00c2cb' }}>ابدأ التسوق الآن</Link>
      </div>
    );
  }

  return (
    <main dir="rtl" className={styles.cartContainer}>
      <h1 className={styles.pageTitle}>🛒 سلة التسوق ({cartItems.length})</h1>

      <div className={styles.cartGrid}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {cartItems.map((item) => {
            const finalSlug = decodeURIComponent(
              item.slug || (item.name ? item.name.toLowerCase().replace(/\s+/g, '-') : item.id)
            );
            const productLink  = `/products/${finalSlug}`;
            const productImage = item.images?.[0]?.src || item.image || '/placeholder.jpg';
            // نفس المنتج بمقاسين = سطرين، فالمفتاح لازم يميّزهم
            const lineKey = cartLineKey(item);
            const attrs = item.selectedAttributes || {};
            const custom = item.customFields || {};
            const hasOld = item.regularPrice != null && item.regularPrice > item.price;

            return (
              <div key={lineKey} className={styles.orderCard}>
                <div className={styles.imageContainer}>
                  <Link href={productLink}>
                    <Image
                      src={productImage}
                      alt={item.name}
                      fill
                      style={{ objectFit: 'cover' }}
                      unoptimized={true}
                    />
                  </Link>
                </div>

                <div className={styles.productInfo}>
                  <div>
                    <div className={styles.infoTop}>
                      <span className={styles.category}>
                        {item.categories && item.categories.length > 0
                          ? item.categories.map((cat) => cat.name).join(', ')
                          : 'منتج'}
                      </span>
                      <button onClick={() => removeFromCart(lineKey)} className={styles.removeBtn}>✕</button>
                    </div>

                    <Link href={productLink} className={styles.productLink}>
                      <h3 style={{ margin: '5px 0', fontSize: '1rem' }}>{item.name}</h3>
                    </Link>

                    {(Object.keys(attrs).length > 0 || Object.keys(custom).length > 0) && (
                      <div style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.7, margin: '2px 0 6px' }}>
                        {Object.entries(attrs).map(([key, value]) => (
                          <span key={key} style={{ marginLeft: '10px' }}>{key}: {value}</span>
                        ))}
                        {Object.entries(custom).map(([key, field]) => {
                          const label = field?.label || key;
                          const value = field?.value ?? field;
                          return value ? (
                            <span key={key} style={{ marginLeft: '10px' }}>{label}: {value}</span>
                          ) : null;
                        })}
                      </div>
                    )}

                    <EmbroideryCartLine embroidery={item.embroidery} />

                    <div className={styles.priceText}>
                      {hasOld && (
                        <span style={{ textDecoration: 'line-through', color: '#9aa0a6', fontSize: '0.85rem', marginLeft: '8px' }}>
                          {item.regularPrice} {CURRENCY}
                        </span>
                      )}
                      {item.price} {item.currency || CURRENCY}
                    </div>
                  </div>

                  <div className={styles.quantityControls}>
                    <div className={styles.qtyBox}>
                      <button onClick={() => decreaseQuantity(lineKey)} className={styles.qtyBtn}>-</button>
                      <span style={{ width: '30px', textAlign: 'center', fontWeight: 'bold' }}>{item.quantity}</span>
                      <button onClick={() => increaseQuantity(lineKey)} className={styles.qtyBtn}>+</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.summaryCard}>
          <h3>ملخص الطلب</h3>

          {/* كود الخصم */}
          <div style={{ margin: '12px 0' }}>
            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', borderRadius: '8px', background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#065f46' }}>
                  ✅ {appliedCoupon.code} — {appliedCoupon.discount_type === 'percent' ? `خصم ${appliedCoupon.amount}%` : `خصم ${appliedCoupon.amount} ${CURRENCY}`}
                </span>
                <button onClick={removeCoupon} style={{ border: 0, background: 'none', color: '#dc2626', fontSize: '0.82rem', textDecoration: 'underline', cursor: 'pointer' }}>إزالة</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="كود الخصم"
                    value={couponInput}
                    onChange={(e) => { setCouponInput(e.target.value); setCouponError(''); }}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleApplyCoupon())}
                    style={{ flex: '1 1 auto', minWidth: 0, padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.95rem' }}
                  />
                  <button onClick={handleApplyCoupon} disabled={couponLoading} style={{ padding: '0 18px', border: 0, borderRadius: '8px', background: '#1b365d', color: '#fff', fontWeight: 600, cursor: couponLoading ? 'not-allowed' : 'pointer', opacity: couponLoading ? 0.7 : 1 }}>
                    {couponLoading ? '...' : 'تطبيق'}
                  </button>
                </div>
                {couponError && <p style={{ color: '#dc2626', fontSize: '0.82rem', marginTop: '6px' }}>⚠️ {couponError}</p>}
              </>
            )}
          </div>

          {/* ملاحظة على الطلب */}
          <div style={{ margin: '12px 0' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 600, display: 'block', marginBottom: '6px' }}>ملاحظة على الطلب</label>
            <textarea
              rows={3}
              maxLength={500}
              placeholder="تعليمات خاصة بالطلب"
              value={orderNote}
              onChange={(e) => setOrderNote(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.95rem', resize: 'vertical', boxSizing: 'border-box' }}
            />
            <div style={{ textAlign: 'left', fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>{(orderNote || '').length}/500</div>
          </div>

          <div className={styles.summaryRow}>
            <span>المجموع الفرعي</span>
            <span>{subtotal.toFixed(2)} {cartItems[0]?.currency || CURRENCY}</span>
          </div>
          {couponDiscount > 0 && (
            <div className={styles.summaryRow}>
              <span>الخصم ({appliedCoupon.code})</span>
              <span style={{ color: '#0ca678', fontWeight: 'bold' }}>− {couponDiscount.toFixed(2)} {CURRENCY}</span>
            </div>
          )}
          <div className={styles.totalDivider}>
            <span style={{ fontWeight: 'bold' }}>الإجمالي الكلي</span>
            <span style={{ fontWeight: '900', fontSize: '1.5rem', color: '#00c2cb' }}>
              {total.toFixed(2)} {cartItems[0]?.currency || CURRENCY}
            </span>
          </div>
          <ReusableButton goToCheckout style={{ width: '100%', backgroundColor: '#1b365d', color: '#fff' }}>
            تابع إلى الدفع
          </ReusableButton>
        </div>
      </div>
    </main>
  );
};

export default Cart;
