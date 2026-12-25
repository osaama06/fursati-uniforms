'use client';

// سطر التطريز في السلة الجانبية و/cart وصفحة الدفع — عرض واحد للثلاثة.
import { embroiderySummary } from '@/lib/embroidery';
import '@/styles/components/Embroidery.css';

export default function EmbroideryCartLine({ embroidery }) {
  const summary = embroiderySummary(embroidery);
  if (!summary) return null;

  return (
    <div className="embCartLine">
      {summary.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={summary.imageUrl} alt="شعار التطريز" className="embCartThumb" />
      )}
      <span>
        تطريز: {summary.type}
        {summary.details ? ` · ${summary.details}` : ''} (+{summary.price} ر.س)
      </span>
    </div>
  );
}
