'use client';

// app/context/CartDrawerContext.js
// السلة الجانبية: portal واحد للتطبيق، وقفل تمرير أثناء فتحها.
// عند التسليم من الشراء السريع تتبنّى السلة إدخال التاريخ الحالي.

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

  const runClose = useCallback((historyAction) => {
    if (!openRef.current) return;
    openRef.current = false;

    if (historyPushed.current) {
      historyPushed.current = false;
      if (historyAction === 'back') window.history.back();
    }

    // عند الضغط على رابط، نغلق الدرج ونطلب فك قفل التمرير فورًا.
    if (historyAction === 'keep') {
      setOpen(false);
      setClosing(false);
      return;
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

  // الرابط يتولى الانتقال للوجهة.
  const closeForNavigation = useCallback(() => runClose('keep'), [runClose]);

  // reuseHistory: تُفتح على إدخال موجود عند التسليم من الشراء السريع.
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
      historyPushed.current = true;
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
