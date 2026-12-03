'use client';

// app/context/QuickBuyContext.js
// ─────────────────────────────────────────────────────────────────────────────
// نافذة شراء سريع واحدة للتطبيق كله.
//
// قبل: كل كرت منتج كان يحمل نافذتين وeffect قفل تمرير خاص فيه — الرئيسية فيها
// 24 كرت = 24 منافس على document.body.style، ومن هنا جا جلتش الاسكرول.
// الحين: حالة واحدة هنا، وportal واحد إلى body، وقفل تمرير واحد.
//
// إدخال التاريخ (عشان زر الرجوع يغلق النافذة) يتدار هنا في مسار الفتح/الإغلاق
// لا في effect داخل النافذة: الـ effect كان يستدعي history.back() في الـ cleanup،
// وتكرار React للـ effects في التطوير كان يخليها تغلق نفسها لحظة الفتح.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import useScrollLock from '@/app/hooks/useScrollLock';

// ما يدخل bundle الصفحة الأولى — ينجلب أول ما يضغط العميل «شراء سريع»
const QuickBuyModal = dynamic(() => import('@/app/_components/QuickBuy/QuickBuyModal'), {
  ssr: false,
});

// مدة خروج النافذة — لازم تطابق transition في QuickBuy.css
const EXIT_MS = 220;

const QuickBuyContext = createContext(null);

export function QuickBuyProvider({ children }) {
  const [product, setProduct] = useState(null);
  const [closing, setClosing] = useState(false);
  const [mounted, setMounted] = useState(false);

  const exitTimer = useRef(null);
  const openRef = useRef(false);        // مفتوحة الآن؟ (للـ popstate)
  const historyPushed = useRef(false);  // إدخالنا الوهمي ما زال على المكدّس؟

  useEffect(() => {
    setMounted(true);
    return () => { if (exitTimer.current) clearTimeout(exitTimer.current); };
  }, []);

  // القفل مربوط بوجود المنتج — فينفتح القفل بعد ما تخلص حركة الخروج
  useScrollLock(Boolean(product));

  // historyAction:
  //   'back'    إغلاق عادي — نسحب إدخالنا من المكدّس
  //   'consume' الرجوع صار أصلاً (popstate) — الإدخال انسحب لحاله
  //   'keep'    إغلاق مصاحب لانتقال — الانتقال يستبدل إدخالنا (Link replace)،
  //             فاستدعاء back() هنا كان يلغي الانتقال قبل ما يصير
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
      setProduct(null);
      setClosing(false);
      exitTimer.current = null;
    }, reduced ? 0 : EXIT_MS);
  }, []);

  // إغلاق عادي — يُمرَّر كـ onClick أحياناً فنتجاهل أي وسيط يوصل
  const closeQuickBuy = useCallback(() => runClose('back'), [runClose]);

  // إغلاق مصاحب لانتقال لصفحة المنتج
  const closeForNavigation = useCallback(() => runClose('keep'), [runClose]);

  const openQuickBuy = useCallback((nextProduct) => {
    if (!nextProduct) return;

    if (exitTimer.current) {
      clearTimeout(exitTimer.current);
      exitTimer.current = null;
    }

    openRef.current = true;
    setClosing(false);
    setProduct(nextProduct);

    // زر الرجوع في الجوال يغلق النافذة بدل ما يطلع من الصفحة
    if (!historyPushed.current) {
      window.history.pushState({ quickBuy: true }, '');
      historyPushed.current = true;
    }
  }, []);

  useEffect(() => {
    const onPopState = () => { if (openRef.current) runClose('consume'); };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [runClose]);

  return (
    <QuickBuyContext.Provider
      value={{ openQuickBuy, closeQuickBuy, closeForNavigation, isOpen: Boolean(product) }}
    >
      {children}
      {mounted && product
        ? createPortal(
            <QuickBuyModal
              key={product.id}
              product={product}
              closing={closing}
              onClose={closeQuickBuy}
            />,
            document.body
          )
        : null}
    </QuickBuyContext.Provider>
  );
}

export const useQuickBuy = () => useContext(QuickBuyContext);
