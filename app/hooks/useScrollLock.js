'use client';

// app/hooks/useScrollLock.js
// ─────────────────────────────────────────────────────────────────────────────
// قفل تمرير الخلفية بلا قفز.
//
// الخطأ القديم: الموضع كان يُخزَّن في body.style.top ويُقرأ منه عند الإغلاق،
// فأي cleanup يمسح الأنماط قبل القراءة يرجّع '' والصفحة تطير للأعلى. وكان
// الإرجاع داخل requestAnimationFrame فالقفزة تنرسم قبل ما نرجّع الموضع.
//
// هنا: الموضع في ref (ما يمسحه شي)، والاستعادة تزامنية داخل cleanup نفس الـ
// effect وقبل الـ paint لأنه useLayoutEffect.
// ─────────────────────────────────────────────────────────────────────────────

import { useLayoutEffect, useRef } from 'react';

export default function useScrollLock(locked) {
  const scrollYRef = useRef(0);

  useLayoutEffect(() => {
    if (!locked || typeof window === 'undefined') return undefined;

    const body = document.body;
    const scrollY = window.scrollY;
    scrollYRef.current = scrollY;

    // تعويض شريط التمرير عشان الصفحة ما تزحف لما يختفي
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;

    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      paddingRight: body.style.paddingRight,
      overscrollBehavior: body.style.overscrollBehavior,
    };

    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    if (scrollBarWidth > 0) body.style.paddingRight = `${scrollBarWidth}px`;
    // iOS: يمنع مطّاط الصفحة خلف النافذة
    body.style.overscrollBehavior = 'none';
    body.classList.add('modal-open');

    return () => {
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.paddingRight = previous.paddingRight;
      body.style.overscrollBehavior = previous.overscrollBehavior;
      body.classList.remove('modal-open');

      // تزامنياً وقبل الـ paint — بلا requestAnimationFrame
      window.scrollTo(0, scrollYRef.current);
    };
  }, [locked]);
}
