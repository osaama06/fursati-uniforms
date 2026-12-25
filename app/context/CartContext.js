'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { trackAddToCart } from '@/lib/analytics';
import { getStored, setStored, removeStored } from '@/lib/safeStorage';

const CartContext = createContext();

/**
 * مفتاح السطر في السلة — نفس المنتج بخيارات مختلفة = سطرين مستقلين.
 * الإضافة تميّز بـ id + selectedAttributes + customFields، فلازم الحذف
 * وتعديل الكمية يميّزون بنفس الشي، وإلا تعديل مقاس يأثر على مقاس ثاني.
 *
 * محسوبة لا مخزّنة: السلال الموجودة الحين في localStorage عند العملاء
 * ما فيها أي حقل جديد، والحساب من الحقول القائمة يشتغل عليها بلا ترحيل.
 */
export const cartLineKey = (item) =>
  [
    item?.id,
    JSON.stringify(item?.selectedAttributes || {}),
    JSON.stringify(item?.customFields || {}),
    // التطريز يُضاف للمفتاح فقط إن وُجد — عنصر بلا تطريز يحتفظ بمفتاحه القديم
    // حرفياً، فالسلال المحفوظة عند العملاء ما تنكسر ولا تنقسم سطورها.
    ...(item?.embroidery ? [JSON.stringify(item.embroidery)] : []),
  ].join('|');

// مفاتيح localStorage — منفصلة عن 'cart' عشان السلال القديمة تشتغل بلا ترحيل
const COUPON_KEY = 'cart_coupon';
const NOTE_KEY = 'cart_note';

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  // الكوبون المطبّق والملاحظة — يُحفظان بنفس آلية السلة ويظهران في السلة
  // الجانبية و/cart والدفع.
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [orderNote, setOrderNoteState] = useState('');
  const [hydrated, setHydrated] = useState(false);

  // تحميل السلة والكوبون والملاحظة من localStorage عند بداية التطبيق
  useEffect(() => {
    try {
      const storedCart = getStored('cart');
      if (storedCart) setCartItems(JSON.parse(storedCart));

      const storedCoupon = getStored(COUPON_KEY);
      if (storedCoupon) setAppliedCoupon(JSON.parse(storedCoupon));

      const storedNote = getStored(NOTE_KEY);
      if (storedNote) setOrderNoteState(storedNote);
    } catch {
      /* تجاهل أي تلف في التخزين */
    }
    setHydrated(true);
  }, []);

  // حفظ السلة عند أي تغيير — بعد الترطيب فقط حتى لا نكتب فوق المخزّن بالفراغ الأولي
  useEffect(() => {
    if (!hydrated) return;
    setStored('cart', JSON.stringify(cartItems));
  }, [cartItems, hydrated]);

  // حفظ الكوبون والملاحظة — بعد الترطيب فقط عشان ما نكتب فوق المخزّن بالفراغ الأولي
  useEffect(() => {
    if (!hydrated) return;
    if (appliedCoupon) setStored(COUPON_KEY, JSON.stringify(appliedCoupon));
    else removeStored(COUPON_KEY);
  }, [appliedCoupon, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (orderNote) setStored(NOTE_KEY, orderNote);
    else removeStored(NOTE_KEY);
  }, [orderNote, hydrated]);

  // setters للكوبون والملاحظة
  const applyCoupon = (coupon) => setAppliedCoupon(coupon);
  const removeCoupon = () => setAppliedCoupon(null);
  const setOrderNote = (note) => setOrderNoteState(String(note || '').slice(0, 500));

  // إضافة منتج للسلة
  // المنتج يصل من ProductContent بهذا الشكل:
  // {
  //   id, productId, variationId, name, price, image, slug,
  //   selectedAttributes: { size: "XL", length: "34 انش" },
  //   customFields: { field_key: "value" }
  // }
  const addToCart = (product) => {
    const cartProduct = {
      id: product.id,
      productId: product.productId || product.id,
      variationId: product.variationId || null,
      name: product.name,
      price: Number(product.price),
      // السعر قبل الخصم للعرض المشطوب — فقط إن جا من buildCartItem (خصم فعلي)
      ...(product.regularPrice != null ? { regularPrice: Number(product.regularPrice) } : {}),
      quantity: 1,
      currency: product.currency || 'ر.س',
      image: product.images?.[0]?.src || product.image || '/placeholder.jpg',
      slug: product.slug,
      permalink: product.permalink
        ? product.permalink.replace(process.env.NEXT_PUBLIC_WP_URL, '')
        : `/products/${product.slug}`,
      // نحفظ الـ attributes والـ custom fields كما هي
      selectedAttributes: product.selectedAttributes || {},
      customFields: product.customFields || {},
      // التطريز — حقل اختياري، ما نضيفه إلا إن وُجد (شوف cartLineKey فوق)
      ...(product.embroidery ? { embroidery: product.embroidery } : {}),
    };

    setCartItems((prev) => {
      // نفس المنتج بنفس الخيارات تماماً → نزيد كميته بدل ما نضيف سطر جديد
      const key = cartLineKey(cartProduct);
      const exists = prev.some((item) => cartLineKey(item) === key);

      if (exists) {
        return prev.map((item) =>
          cartLineKey(item) === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }

      return [...prev, cartProduct];
    });

    // برا الـ setState عشان ما ينرسل مرتين في وضع التطوير
    trackAddToCart(cartProduct);
  };

  // إزالة سطر — بمفتاح السطر لا بالـ id، عشان ما نحذف بقية المقاسات
  // (الحفظ في localStorage يصير تلقائياً في الـ useEffect فوق)
  const removeFromCart = (lineKey) => {
    setCartItems((prev) => prev.filter((item) => cartLineKey(item) !== lineKey));
  };

  // زيادة الكمية
  const increaseQuantity = (lineKey) => {
    setCartItems((prev) =>
      prev.map((item) =>
        cartLineKey(item) === lineKey ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  // تقليل الكمية
  const decreaseQuantity = (lineKey) => {
    setCartItems((prev) =>
      prev.map((item) =>
        cartLineKey(item) === lineKey && item.quantity > 1
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
    );
  };

  // تفريغ السلة — ومعها الكوبون والملاحظة (بعد الطلب الناجح)
  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
    setOrderNoteState('');
    removeStored('cart');
    removeStored(COUPON_KEY);
    removeStored(NOTE_KEY);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        orderNote,
        setOrderNote,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);



