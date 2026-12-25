'use client';

// app/_components/CartDrawer/CartDrawer.js
// ─────────────────────────────────────────────────────────────────────────────
// محتوى السلة الجانبية. يستخدم دوال السلة الحالية المبنية على cartLineKey،
// فتعديل الكمية والحذف يصيبان السطر الصحيح حتى مع نفس المنتج بمقاسين.
//
// الكوبون والملاحظة يُحفظان في CartContext (نفس آلية السلة) فيظهران هنا
// وفي /cart والدفع. الإغلاق (X، الخلفية، Escape، زر الرجوع) في CartDrawerContext.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart, cartLineKey } from '@/app/context/CartContext';
import { useCartDrawer } from '@/app/context/CartDrawerContext';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';
import { calcCouponDiscount } from '@/lib/coupon';
import EmbroideryCartLine from '@/app/_components/Embroidery/EmbroideryCartLine';
import '@/styles/components/CartDrawer.css';

const CURRENCY = 'ر.س';

export default function CartDrawer({ closing, onClose }) {
  const {
    cartItems, removeFromCart, increaseQuantity, decreaseQuantity,
    appliedCoupon, applyCoupon, removeCoupon, orderNote, setOrderNote,
  } = useCart();
  const { closeCart, closeForNavigation } = useCartDrawer();
  const closedRef = useRef(false);

  // أي لوحة مفتوحة: 'coupon' | 'note' | null
  const [panel, setPanel] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [noteDraft, setNoteDraft] = useState(orderNote || '');

  const requestClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }, [onClose]);

  // الانتقال لصفحة (السلة/الدفع/المنتج) يغلق الدرج — closeForNavigation لا
  // يستدعي history.back() عشان ما يتسابق مع ملاحة الرابط ويُلغيها.
  const closeForLink = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    closeForNavigation();
  }, [closeForNavigation]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      // Escape يغلق اللوحة أولاً إن كانت مفتوحة، وإلا يغلق السلة
      if (panel) setPanel(null);
      else requestClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [requestClose, panel]);

  const onOverlayClick = useCallback((e) => {
    if (e.target === e.currentTarget) requestClose();
  }, [requestClose]);

  const count = cartItems.reduce((n, item) => n + item.quantity, 0);
  const subtotal = cartItems.reduce((t, item) => t + item.price * item.quantity, 0);
  const savings = cartItems.reduce(
    (t, item) =>
      item.regularPrice != null && item.regularPrice > item.price
        ? t + (item.regularPrice - item.price) * item.quantity
        : t,
    0
  );
  const couponDiscount = calcCouponDiscount(appliedCoupon, subtotal);
  const total = Math.max(0, subtotal - couponDiscount);

  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
  const freeShipping = remaining <= 0;
  const progressPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const empty = cartItems.length === 0;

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
      if (min > 0 && subtotal < min) {
        setCouponError(`الحد الأدنى للطلب ${min} ر.س`);
        return;
      }
      applyCoupon(data);
      setCouponInput('');
      setPanel(null);
    } catch {
      setCouponError('خطأ في الاتصال');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSaveNote = () => {
    setOrderNote(noteDraft);
    setPanel(null);
  };

  return (
    <div
      className={`cd-overlay ${closing ? 'closing' : ''}`}
      onClick={onOverlayClick}
      role="presentation"
    >
      <aside
        className={`cd-drawer ${closing ? 'closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="سلة التسوق"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="cd-header">
          <h2 className="cd-title">
            سلتك <span className="cd-count">{count}</span>
          </h2>
          <div className="cd-header-actions">
            <button type="button" className="cd-continue" onClick={requestClose}>
              كمّل التسوق
            </button>
            <button type="button" className="cd-close" onClick={requestClose} aria-label="إغلاق السلة">
              <span aria-hidden="true">×</span>
            </button>
          </div>
        </header>

        {!empty && (
          <div className="cd-ship">
            <p className="cd-ship-text">
              {freeShipping ? (
                <>شحنك مجاني 🎉</>
              ) : (
                <>باقي <strong>{remaining.toFixed(2)}</strong> {CURRENCY} للشحن المجاني</>
              )}
            </p>
            <div className="cd-ship-bar" aria-hidden="true">
              <span className={`cd-ship-fill ${freeShipping ? 'full' : ''}`} style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        {empty ? (
          <div className="cd-empty">
            <div className="cd-empty-icon" aria-hidden="true">🛒</div>
            <p className="cd-empty-text">سلتك فارغة</p>
            <Link href="/" className="cd-empty-btn" onClick={closeForLink}>
              تصفّح المنتجات
            </Link>
          </div>
        ) : (
          <>
            <div className="cd-items">
              {cartItems.map((item) => {
                const lineKey = cartLineKey(item);
                const slug = decodeURIComponent(item.slug || '');
                const href = `/products/${slug}`;
                const image = item.images?.[0]?.src || item.image || '/placeholder.jpg';
                const attrs = item.selectedAttributes || {};
                const custom = item.customFields || {};
                const hasOld = item.regularPrice != null && item.regularPrice > item.price;

                return (
                  <div key={lineKey} className="cd-item">
                    <Link href={href} className="cd-item-thumb" onClick={closeForLink}>
                      <Image src={image} alt={item.name} width={72} height={88} unoptimized />
                    </Link>

                    <div className="cd-item-body">
                      <div className="cd-item-head">
                        <Link href={href} className="cd-item-name" onClick={closeForLink}>
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          className="cd-item-remove"
                          onClick={() => removeFromCart(lineKey)}
                        >
                          حذف
                        </button>
                      </div>

                      <div className="cd-item-price">
                        {hasOld && (
                          <span className="cd-price-old">{item.regularPrice.toFixed(2)} {CURRENCY}</span>
                        )}
                        <span className="cd-price-now">{item.price.toFixed(2)} {CURRENCY}</span>
                      </div>

                      {(Object.keys(attrs).length > 0 || Object.keys(custom).length > 0) && (
                        <ul className="cd-item-opts">
                          {Object.entries(attrs).map(([key, value]) => (
                            <li key={key}><span className="cd-opt-k">{key}:</span> {value}</li>
                          ))}
                          {Object.entries(custom).map(([key, field]) => {
                            const label = field?.label || key;
                            const value = field?.value ?? field;
                            return value ? (
                              <li key={key}><span className="cd-opt-k">{label}:</span> {value}</li>
                            ) : null;
                          })}
                        </ul>
                      )}

                      <EmbroideryCartLine embroidery={item.embroidery} />

                      <div className="cd-qty" role="group" aria-label="الكمية">
                        <button
                          type="button"
                          className="cd-qty-btn"
                          onClick={() => decreaseQuantity(lineKey)}
                          aria-label="إنقاص"
                          disabled={item.quantity <= 1}
                        >−</button>
                        <span className="cd-qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="cd-qty-btn"
                          onClick={() => increaseQuantity(lineKey)}
                          aria-label="زيادة"
                        >+</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* زرّا الخيار — فوق التذييل */}
            <div className="cd-options">
              <button
                type="button"
                className={`cd-option ${panel === 'coupon' ? 'active' : ''}`}
                onClick={() => setPanel(panel === 'coupon' ? null : 'coupon')}
              >
                كود الخصم
                {appliedCoupon && <span className="cd-option-badge">1</span>}
              </button>
              <button
                type="button"
                className={`cd-option ${panel === 'note' ? 'active' : ''}`}
                onClick={() => { setNoteDraft(orderNote || ''); setPanel(panel === 'note' ? null : 'note'); }}
              >
                ملاحظة على الطلب
                {orderNote ? <span className="cd-option-badge">1</span> : null}
              </button>
            </div>

            {/* لوحة منزلقة فوق التذييل */}
            {panel === 'coupon' && (
              <div className="cd-panel" role="dialog" aria-label="كود الخصم">
                <div className="cd-panel-head">
                  <span>كود الخصم</span>
                  <button type="button" className="cd-panel-close" onClick={() => setPanel(null)} aria-label="إغلاق">×</button>
                </div>
                {appliedCoupon ? (
                  <div className="cd-coupon-applied">
                    <span className="cd-coupon-code">
                      ✅ {appliedCoupon.code} —{' '}
                      {appliedCoupon.discount_type === 'percent'
                        ? `خصم ${appliedCoupon.amount}%`
                        : `خصم ${appliedCoupon.amount} ${CURRENCY}`}
                    </span>
                    <button type="button" className="cd-coupon-remove" onClick={removeCoupon}>إزالة</button>
                  </div>
                ) : (
                  <>
                    <div className="cd-coupon-row">
                      <input
                        type="text"
                        className="cd-coupon-input"
                        placeholder="أدخل كود الخصم"
                        value={couponInput}
                        onChange={(e) => { setCouponInput(e.target.value); setCouponError(''); }}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleApplyCoupon())}
                      />
                      <button type="button" className="cd-coupon-apply" onClick={handleApplyCoupon} disabled={couponLoading}>
                        {couponLoading ? '...' : 'تطبيق'}
                      </button>
                    </div>
                    {couponError && <p className="cd-panel-error">⚠️ {couponError}</p>}
                  </>
                )}
              </div>
            )}

            {panel === 'note' && (
              <div className="cd-panel" role="dialog" aria-label="ملاحظة على الطلب">
                <div className="cd-panel-head">
                  <span>ملاحظة على الطلب</span>
                  <button type="button" className="cd-panel-close" onClick={() => setPanel(null)} aria-label="إغلاق">×</button>
                </div>
                <textarea
                  className="cd-note-input"
                  rows={3}
                  maxLength={500}
                  placeholder="تعليمات خاصة بالطلب"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
                <div className="cd-note-foot">
                  <span className="cd-note-count">{noteDraft.length}/500</span>
                  <button type="button" className="cd-note-save" onClick={handleSaveNote}>حفظ</button>
                </div>
              </div>
            )}

            <footer className="cd-footer">
              {couponDiscount > 0 && (
                <div className="cd-total-row cd-discount-row">
                  <span>الخصم ({appliedCoupon.code})</span>
                  <span>− {couponDiscount.toFixed(2)} {CURRENCY}</span>
                </div>
              )}
              <div className="cd-total-row">
                <span className="cd-total-label">المجموع</span>
                <span className="cd-total-val">{total.toFixed(2)} {CURRENCY}</span>
              </div>
              {savings > 0 && (
                <p className="cd-saved">وفّرت {savings.toFixed(2)} {CURRENCY}</p>
              )}
              <div className="cd-actions">
                <Link href="/checkout" className="cd-checkout" onClick={closeForLink}>
                  إتمام الطلب
                </Link>
                <Link href="/cart" className="cd-viewcart" onClick={closeForLink}>
                  عرض السلة
                </Link>
              </div>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
