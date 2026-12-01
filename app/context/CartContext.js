'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { trackAddToCart } from '@/lib/analytics';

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
  ].join('|');

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);

  // تحميل السلة من localStorage عند بداية التطبيق
  useEffect(() => {
    const storedCart = localStorage.getItem('cart');
    if (storedCart) {
      setCartItems(JSON.parse(storedCart));
    }
  }, []);

  // حفظ السلة عند أي تغيير
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cartItems));
  }, [cartItems]);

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

  // تفريغ السلة
  const clearCart = () => {
    setCartItems([]);
    localStorage.removeItem('cart');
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
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);



