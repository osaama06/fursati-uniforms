'use client';

// app/_components/ColorSwatches.js
// ─────────────────────────────────────────────────────────────────────────────
// دوائر الألوان — مشتركة بين صفحة المنتج ونافذة الشراء السريع.
//
// التنسيق يُستورد هنا لا في الصفحة: كان في styles/pages/ProductPage.css اللي
// ما يُحمَّل إلا في صفحة المنتج، فالمكوّن كان يطلع في النافذة بلا تنسيق
// (دوائر بلا شكل + اسم اللون ظاهر كنص). استيراده مع المكوّن يخليه ينتقل معه.
//
// اللون اللي ما نعرف كوده يرجع زر نصّي (.colorSwatch) — سلوك آمن لأي لون جديد.
// ─────────────────────────────────────────────────────────────────────────────

import { getColorHex } from '@/lib/colorSwatches';
import '@/styles/components/ColorSwatches.css';

/**
 * @param {object}  attr        خاصية اللون { key, name, options }
 * @param {string}  selectedValue
 * @param {Map}     meta        option → { hex, available, existsAtAll, blockedBy }
 * @param {Function} onSelect   (option, metaEntry) => void
 * @param {boolean} allowDeselectUnavailable
 *   false (صفحة المنتج): غير المتوفر معطّل.
 *   true  (النافذة): غير المتوفر مع الاختيارات الحالية مشطوب لكنه قابل للضغط،
 *   وغير المتوفر في أي تركيبة معطّل.
 */
export default function ColorSwatches({
  attr,
  selectedValue,
  meta,
  onSelect,
  allowDeselectUnavailable = false,
}) {
  if (!attr?.options?.length) return null;

  return (
    <div className="colorCircles">
      {attr.options.map((option) => {
        const isSelected = selectedValue === option;
        const entry = meta?.get(option);
        const hex = entry?.hex ?? getColorHex(option);
        const available = entry ? entry.available : true;
        const existsAtAll = entry ? entry.existsAtAll !== false : true;

        // مشطوب لكن قابل للضغط مقابل معطّل تماماً
        const clickable = available || (allowDeselectUnavailable && existsAtAll);
        const title = available ? option : `${option} — غير متوفر`;

        const handleClick = () => {
          if (!clickable) return;
          onSelect(option, entry);
        };

        // لون ما نعرف كوده → حبة نصّية كما هي (fallback)
        if (!hex) {
          return (
            <button
              key={option}
              type="button"
              disabled={!clickable}
              onClick={handleClick}
              className={`colorSwatch ${isSelected ? 'selected' : ''} ${available ? '' : 'unavailable'}`}
              title={title}
            >
              {option}
            </button>
          );
        }

        return (
          <button
            key={option}
            type="button"
            disabled={!clickable}
            onClick={handleClick}
            className={`colorCircle ${isSelected ? 'selected' : ''} ${available ? '' : 'unavailable'}`}
            title={title}
            aria-label={title}
            aria-pressed={isSelected}
          >
            <span className="colorCircleFill" style={{ backgroundColor: hex }} aria-hidden="true" />
            <span className="colorCircleName" aria-hidden="true">{option}</span>
          </button>
        );
      })}
    </div>
  );
}
