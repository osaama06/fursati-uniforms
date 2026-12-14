"use client";

import { useState, useEffect } from "react";
import { HiX } from "react-icons/hi";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import "@/styles/components/AnnouncementBar.css";

const DEFAULT_MESSAGES = [
  `🚚 شحن مجاني على الطلبات فوق ${FREE_SHIPPING_THRESHOLD} ريال`,
];

const ROTATE_INTERVAL_MS = 4000;
const FADE_DURATION_MS = 300;
const DISMISS_KEY = "announcementBarDismissed";

export default function AnnouncementBar({
  messages = DEFAULT_MESSAGES,
}) {
  const [visible, setVisible] = useState(true);
  const [index, setIndex] = useState(0);
  const [fading, setFading] = useState(false);

  // نقرأ sessionStorage هنا فقط (داخل useEffect) — القراءة وقت الرندر
  // تختلف بين السيرفر والمتصفح وتسبب hydration mismatch
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === "1") {
        setVisible(false);
      }
    } catch {
      /* التخزين غير متاح (خصوصية متصفح، إلخ) — نتجاهل ونعرض الشريط */
    }
  }, []);

  useEffect(() => {
    if (!visible || messages.length <= 1) return;

    let fadeTimeout;

    const interval = setInterval(() => {
      setFading(true);

      fadeTimeout = setTimeout(() => {
        setIndex((prev) => (prev + 1) % messages.length);
        setFading(false);
      }, FADE_DURATION_MS);
    }, ROTATE_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      clearTimeout(fadeTimeout);
    };
  }, [visible, messages.length]);

  const handleClose = () => {
    setVisible(false);

    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* التخزين غير متاح — نتجاهل */
    }
  };

  if (!visible) return null;

  return (
    <div className="announcement-bar" dir="rtl">
      <div className="announcement-bar__inner">
        <span
          className={`announcement-bar__message ${
            fading ? "fading" : ""
          }`}
        >
          {messages[index]}
        </span>

        <button
          type="button"
          className="announcement-bar__close"
          onClick={handleClose}
          aria-label="إغلاق الإعلان"
        >
          <HiX size={18} />
        </button>
      </div>
    </div>
  );
}
