'use client';

// app/hooks/useScrollLock.js
// قفل تمرير الخلفية بلا قفز.
//
// نحفظ موضع التمرير وأنماط الصفحة عند فتح أول نافذة. إذا تداخلت نافذة
// الشراء السريع مع السلة الجانبية، تشتركان في القفل نفسه. آخر نافذة تُغلق
// تعيد الأنماط والموضع تزامنيًا قبل الرسم، أيًا كان ترتيب الإغلاق.

import { useLayoutEffect } from 'react';

let activeLocks = 0;
let restoreBody = null;

function lockBody() {
  const body = document.body;
  const scrollY = window.scrollY;
  const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
  const hadModalOpen = body.classList.contains('modal-open');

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

  // تعويض شريط التمرير عشان الصفحة ما تزحف لما يختفي
  if (scrollBarWidth > 0) body.style.paddingRight = `${scrollBarWidth}px`;

  // iOS: يمنع مطّاط الصفحة خلف النافذة
  body.style.overscrollBehavior = 'none';
  body.classList.add('modal-open');

  return () => {
    Object.assign(body.style, previous);
    if (!hadModalOpen) body.classList.remove('modal-open');

    // استعادة الموضع تزامنيًا قبل الرسم
    window.scrollTo(0, scrollY);
  };
}

export default function useScrollLock(locked) {
  useLayoutEffect(() => {
    if (!locked || typeof window === 'undefined') return undefined;

    if (activeLocks === 0) restoreBody = lockBody();
    activeLocks += 1;

    return () => {
      activeLocks -= 1;

      if (activeLocks === 0) {
        restoreBody();
        restoreBody = null;
      }
    };
  }, [locked]);
}