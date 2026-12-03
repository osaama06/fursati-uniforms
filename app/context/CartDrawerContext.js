'use client';

// app/context/CartDrawerContext.js
// ─────────────────────────────────────────────────────────────────────────────
// السلة الجانبية — نسخة واحدة للتطبيق، بنفس بنية QuickBuyContext بالضبط:
// portal واحد إلى body، قفل تمرير واحد (useScrollLock → body.modal-open يخفي
// زر الواتساب)، وإدخال تاريخ وهمي عشان زر الرجوع يغلقها لا يطلع من الصفحة.
//
// التسليم من نافذة الشراء السريع: openCart({ reuseHistory: true }) — النافذة
// تُغلق بـ closeForNavigation (تُبقي إدخالها) والسلة تتبنّى نفس الإدخال بدل
// ما تدفع ثانياً، فيبقى إدخال واحد على المكدّس والرجوع يغلق السلة.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import useScrollLock from '@/app/hooks/useScrollLock';

const CartDrawer = dynamic(() => import('@/app/_components/CartDrawer/CartDrawer'), {
  ssr: false,
});

// مدة الخروج — لازم تطابق transition في CartDrawer.css
const EXIT_MS = 220;

const CartDrawerContext = createContext(null);

export function CartDrawerProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);

  const exitTimer = useRef(null);
  const openRef = useRef(false);
  const historyPushed = useRef(false);

  useEffect(() => {
    setMounted(true);
    return () => { if (exitTimer.current) clearTimeout(exitTimer.current); };
  }, []);

  useScrollLock(open);

  // historyAction: 'back' يسحب الإدخال، 'consume' انسحب لحاله (popstate)
  const runClose = useCallback((historyAction) => {
    if (!openRef.current) return;
    openRef.current = false;

    if (historyPushed.current) {
      historyPushed.current = false;
      if (historyAction === 'back') window.history.back();
    }

    setClosing(true);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    exitTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
      exitTimer.current = null;
    }, reduced ? 0 : EXIT_MS);
  }, []);

  const closeCart = useCallback(() => runClose('back'), [runClose]);

  // إغلاق مصاحب لانتقال بـ Link — بلا history.back() عشان ما يتسابق مع ملاحة
  // الرابط ويرجّع المستخدم لصفحة فتح الدرج بدل الوجهة (/checkout مثلاً).
  const closeForNavigation = useCallback(() => runClose('keep'), [runClose]);

  // reuseHistory: تُفتح على إدخال موجود (تسليم من نافذة الشراء السريع)
  const openCart = useCallback(({ reuseHistory = false } = {}) => {
    if (exitTimer.current) {
      clearTimeout(exitTimer.current);
      exitTimer.current = null;
    }

    openRef.current = true;
    setClosing(false);
    setOpen(true);

    if (!historyPushed.current) {
      if (!reuseHistory) window.history.pushState({ cartDrawer: true }, '');
      historyPushed.current = true; // نتبنّى الإدخال الموجود عند التسليم
    }
  }, []);

  useEffect(() => {
    const onPopState = () => { if (openRef.current) runClose('consume'); };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [runClose]);

  return (
    <CartDrawerContext.Provider value={{ openCart, closeCart, closeForNavigation, isOpen: open }}>
      {children}
      {mounted && (open || closing)
        ? createPortal(
            <CartDrawer closing={closing} onClose={closeCart} />,
            document.body
          )
        : null}
    </CartDrawerContext.Provider>
  );
}

export const useCartDrawer = () => useContext(CartDrawerContext);
