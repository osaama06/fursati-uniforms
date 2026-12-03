'use client';

// app/_components/QuickBuy/QuickBuyModal.js
// ─────────────────────────────────────────────────────────────────────────────
// نافذة الشراء السريع — نسخة واحدة في التطبيق كله (QuickBuyContext).
// الجوال: bottom sheet بارتفاع المحتوى. الكمبيوتر: نافذة وسط الشاشة.
//
// عنصر السلة يُبنى بـ buildCartItem حصراً عشان ما يتباعد عن صفحة المنتج،
// والحدث add_to_cart يرسله CartContext كما هو.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/app/context/CartContext';
import { useQuickBuy } from '@/app/context/QuickBuyContext';
import { useCartDrawer } from '@/app/context/CartDrawerContext';
import { buildCartItem, calcExtraPrice, findMissingRequiredField } from '@/lib/buildCartItem';
import {
  buildVariationAttributes,
  findSelectedVariation,
  buildAvailability,
} from '@/lib/variationOptions';
import ColorSwatches from '@/app/_components/ColorSwatches';
import OptionRow from './OptionRow';
import '@/styles/components/QuickBuy.css';

// أنواع الحقول اللي تنعرض كصفوف اختيار
const OPTION_FIELD_TYPES = ['buttons', 'radio', 'select', 'checkbox'];

// كاش على مستوى الموديول — إعادة فتح نفس المنتج ما تجلب مرة ثانية
const variationsCache = new Map();

const THUMB_SIZE = 96;

export default function QuickBuyModal({ product, closing, onClose }) {
  const { addToCart } = useCart();
  const { closeForNavigation } = useQuickBuy();
  const { openCart } = useCartDrawer();
  const router = useRouter();

  const [variations, setVariations] = useState(() => variationsCache.get(product?.id) || []);
  const [loadingVariations, setLoadingVariations] = useState(
    () => product?.type === 'variable' && !variationsCache.has(product?.id)
  );
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [customFieldValues, setCustomFieldValues] = useState({});
  const [dragY, setDragY] = useState(0);

  const dragRef = useRef(null);
  const closedRef = useRef(false);

  // ─── الإغلاق ────────────────────────────────────────────────────────────────
  // نلفّه بحارس عشان ما ينستدعى مرتين (سحب + popstate مثلاً)
  const requestClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }, [onClose]);

  // ─── جلب الـ variations عند الفتح ──────────────────────────────────────────
  useEffect(() => {
    if (product?.type !== 'variable') return undefined;

    const cached = variationsCache.get(product.id);
    if (cached) {
      setVariations(cached);
      setLoadingVariations(false);
      return undefined;
    }

    let cancelled = false;
    setLoadingVariations(true);

    fetch(`/api/variations?productId=${product.id}`)
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        variationsCache.set(product.id, list);
        if (!cancelled) setVariations(list);
      })
      .catch(() => {
        if (!cancelled) setVariations([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingVariations(false);
      });

    return () => { cancelled = true; };
  }, [product?.id, product?.type]);

  // ─── Escape ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e) => { if (e.key === 'Escape') requestClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  // زر الرجوع في الجوال يتدار في QuickBuyContext — إدخال التاريخ يُدفع عند
  // الفتح ويُسحب عند الإغلاق هناك، لا في effect هنا.

  // ─── بيانات المنتج ─────────────────────────────────────────────────────────
  const customFields = useMemo(() => {
    const metaValue = product?.meta_data?.find(
      (item) => item.key === 'custom_product_fields_json'
    )?.value;
    if (!metaValue || typeof metaValue !== 'string' || metaValue.trim() === '') return [];
    try {
      const parsed = JSON.parse(metaValue);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [product?.meta_data]);

  const variationAttributes = useMemo(
    () => buildVariationAttributes(product, variations),
    [product, variations]
  );

  const availability = useMemo(
    () => buildAvailability({ variationAttributes, variations, selectedAttributes }),
    [variationAttributes, variations, selectedAttributes]
  );

  const selectedVariation = useMemo(
    () => findSelectedVariation(variationAttributes, variations, selectedAttributes),
    [variationAttributes, variations, selectedAttributes]
  );

  // حقول الاختيار مقابل الحقول الغنية (نص/صورة/مقاسات)
  const optionFields = useMemo(
    () => customFields.filter((f) => OPTION_FIELD_TYPES.includes(f.field_type)),
    [customFields]
  );
  const richFields = useMemo(
    () => customFields.filter((f) => !OPTION_FIELD_TYPES.includes(f.field_type)),
    [customFields]
  );
  const requiredRichFields = richFields.filter((f) => f.field_required);
  const hasOptionalRichFields = richFields.length > requiredRichFields.length;

  // ─── السعر ─────────────────────────────────────────────────────────────────
  const extraPrice = useMemo(
    () => calcExtraPrice(customFields, customFieldValues),
    [customFields, customFieldValues]
  );

  // نفس تعبير buildCartItem بالحرف — المعروض = المخزَّن
  const basePrice = parseFloat(
    selectedVariation?.price || product?.sale_price || product?.price || 0
  );
  const displayPrice = (basePrice + extraPrice).toFixed(2);
  const originalPrice = product?.sale_price ? product?.regular_price : null;

  // ─── الصورة المصغّرة — تتغير مع اللون ──────────────────────────────────────
  const colorAttr = variationAttributes.find((a) => a.isColor);
  const colorImageSrc = colorAttr
    ? availability.get(colorAttr.key)?.get(selectedAttributes[colorAttr.key])?.imageSrc
    : null;
  const thumbSrc =
    colorImageSrc || selectedVariation?.image?.src || product?.images?.[0]?.src || '/placeholder.jpg';

  // صور الألوان — نحمّلها مسبقاً بنفس الـ width/sizes عشان الضغط يجي من الكاش
  const preloadSrcs = useMemo(() => {
    if (!colorAttr) return [];
    const meta = availability.get(colorAttr.key);
    if (!meta) return [];
    return [...new Set([...meta.values()].map((m) => m.imageSrc).filter(Boolean))];
  }, [colorAttr, availability]);

  // ─── الاختيار ──────────────────────────────────────────────────────────────
  const handleAttributeSelect = useCallback((attrKey, option, entry) => {
    setSelectedAttributes((prev) => {
      const next = { ...prev };
      // المشطوب: نلغي الاختيارات المتعارضة معه بدل ما نمنع الضغط
      (entry?.blockedBy || []).forEach((key) => { delete next[key]; });
      next[attrKey] = option;
      return next;
    });
  }, []);

  const handleCustomSelect = useCallback((fieldKey, value, multi) => {
    setCustomFieldValues((prev) => {
      if (!multi) return { ...prev, [fieldKey]: value };
      const current = Array.isArray(prev[fieldKey]) ? prev[fieldKey] : [];
      return {
        ...prev,
        [fieldKey]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      };
    });
  }, []);

  // ─── حالة الزر ─────────────────────────────────────────────────────────────
  const goToProduct = requiredRichFields.length > 0;
  const missingAttribute = variationAttributes.find((attr) => !selectedAttributes[attr.key]);
  const missingField = goToProduct ? null : findMissingRequiredField(customFields, customFieldValues);

  let ctaLabel = 'أضف إلى السلة';
  let ctaDisabled = false;

  if (goToProduct) {
    ctaLabel = 'أكمل على صفحة المنتج';
  } else if (loadingVariations) {
    ctaLabel = 'جارٍ التحميل…';
    ctaDisabled = true;
  } else if (missingAttribute) {
    ctaLabel = `اختر ${missingAttribute.name}`;
    ctaDisabled = true;
  } else if (missingField) {
    ctaLabel = `اختر ${missingField.field_label}`;
    ctaDisabled = true;
  } else if (variationAttributes.length > 0 && !selectedVariation) {
    ctaLabel = 'هذه التركيبة غير متوفرة';
    ctaDisabled = true;
  }

  const productHref = `/products/${product?.slug || ''}`;

  // الانتقال لصفحة المنتج يستبدل إدخال التاريخ الوهمي بدل ما يضيف فوقه،
  // فالرجوع من صفحة المنتج يوصل لقائمة المنتجات مباشرة.
  const handleNavigate = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    closeForNavigation();
  }, [closeForNavigation]);

  const handleCta = useCallback(() => {
    if (goToProduct) {
      handleNavigate();
      router.replace(productHref);
      return;
    }
    if (ctaDisabled) return;

    addToCart(
      buildCartItem({
        product,
        selectedVariation,
        selectedAttributes,
        customFields,
        customFieldValues,
      })
    );

    // تُغلق النافذة وتنفتح السلة بدل الـ toast. النافذة تُغلق بـ keep (تُبقي
    // إدخال التاريخ) والسلة تتبنّاه، فيبقى إدخال واحد والرجوع يغلق السلة.
    if (!closedRef.current) {
      closedRef.current = true;
      closeForNavigation();
    }
    openCart({ reuseHistory: true });
  }, [
    goToProduct, ctaDisabled, addToCart, product, selectedVariation, selectedAttributes,
    customFields, customFieldValues, closeForNavigation, openCart, handleNavigate, router, productHref,
  ]);

  // ─── السحب للأسفل (الجوال) ─────────────────────────────────────────────────
  const onPointerDown = useCallback((e) => {
    if (typeof window !== 'undefined' && window.innerWidth > 768) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = { startY: e.clientY, startTime: Date.now(), active: true };
  }, []);

  const onPointerMove = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag?.active) return;
    const dy = e.clientY - drag.startY;
    if (dy > 0) setDragY(dy);
  }, []);

  const onPointerUp = useCallback((e) => {
    const drag = dragRef.current;
    if (!drag?.active) return;
    dragRef.current = null;

    const dy = e.clientY - drag.startY;
    const velocity = dy / Math.max(1, Date.now() - drag.startTime);

    if (dy > 80 || velocity > 0.5) {
      requestClose();
    } else {
      setDragY(0);
    }
  }, [requestClose]);

  const onOverlayClick = useCallback((e) => {
    if (e.target === e.currentTarget) requestClose();
  }, [requestClose]);

  // ─── صفوف الخيارات ─────────────────────────────────────────────────────────
  const buildAttributeOptions = (attr) => {
    const meta = availability.get(attr.key);
    return attr.options.map((option) => {
      const entry = meta?.get(option);
      let state = 'ok';
      if (entry && entry.available === false) {
        state = entry.existsAtAll === false ? 'disabled' : 'struck';
      }
      return { value: option, label: option, state, entry };
    });
  };

  const buildFieldOptions = (field) => {
    const options = Array.isArray(field.field_options) ? field.field_options : [];
    return options.map((opt) => {
      const label = typeof opt === 'object' ? (opt.label ?? '') : opt;
      const price = typeof opt === 'object' ? Number(opt.price) || 0 : 0;
      // الحقول المخصصة بلا شطب — state دائماً 'ok'
      return {
        value: label,
        label,
        suffix: price > 0 ? ` +${price}` : '',
        state: 'ok',
      };
    });
  };

  const sheetStyle =
    !closing && dragY > 0
      ? { transform: `translateY(${dragY}px)`, transition: 'none' }
      : undefined;

  return (
    <div
      className={`qb-overlay ${closing ? 'closing' : ''}`}
      onClick={onOverlayClick}
      role="presentation"
    >
      <div
        className={`qb-sheet ${closing ? 'closing' : ''}`}
        style={sheetStyle}
        role="dialog"
        aria-modal="true"
        aria-label={`شراء سريع — ${product?.name || ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="qb-close"
          onClick={requestClose}
          aria-label="إغلاق النافذة"
        >
          <span aria-hidden="true">×</span>
        </button>

        <div
          className="qb-grab"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span className="qb-grab-bar" aria-hidden="true" />
        </div>

        <div className="qb-body">
          <div className="qb-header">
            <div className="qb-thumb">
              <Image
                src={thumbSrc}
                alt={product?.name ? `صورة ${product.name}` : 'صورة المنتج'}
                width={THUMB_SIZE}
                height={THUMB_SIZE}
                sizes={`${THUMB_SIZE}px`}
                quality={85}
                loading="eager"
              />
            </div>

            <div className="qb-header-info">
              <h2 className="qb-name">{product?.name}</h2>
              <div className="qb-price">
                {originalPrice && (
                  <span className="qb-price-old">
                    {originalPrice}
                    <Image src="/sar.webp" alt="" width={20} height={20} className="sarsymbol-img" aria-hidden="true" />
                  </span>
                )}
                <span className="qb-price-now">
                  {displayPrice}
                  <Image src="/sar.webp" alt="" width={20} height={20} className="sarsymbol-img" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>

          {loadingVariations ? (
            <div className="qb-skeleton" aria-live="polite" aria-busy="true">
              <span className="qb-skeleton-title" />
              <span className="qb-skeleton-row" />
              <span className="qb-skeleton-title" />
              <span className="qb-skeleton-row" />
            </div>
          ) : (
            <>
              {variationAttributes.map((attr) =>
                attr.isColor ? (
                  <div className="qb-row" key={attr.key}>
                    <h3 className="qb-row-title">
                      {attr.name}
                      {selectedAttributes[attr.key] ? (
                        <>: <span className="qb-row-value">{selectedAttributes[attr.key]}</span></>
                      ) : null}
                    </h3>
                    <ColorSwatches
                      attr={attr}
                      selectedValue={selectedAttributes[attr.key]}
                      meta={availability.get(attr.key)}
                      onSelect={(option, entry) => handleAttributeSelect(attr.key, option, entry)}
                      allowDeselectUnavailable
                    />
                  </div>
                ) : (
                  <OptionRow
                    key={attr.key}
                    title={attr.name}
                    options={buildAttributeOptions(attr)}
                    selectedValue={selectedAttributes[attr.key]}
                    onSelect={(option, opt) => handleAttributeSelect(attr.key, option, opt.entry)}
                  />
                )
              )}

              {optionFields.map((field) => {
                const multi = field.field_type === 'checkbox';
                return (
                  <OptionRow
                    key={field.field_key}
                    title={`${field.field_label}${field.field_required ? ' *' : ''}`}
                    options={buildFieldOptions(field)}
                    selectedValue={customFieldValues[field.field_key]}
                    multi={multi}
                    onSelect={(value) => handleCustomSelect(field.field_key, value, multi)}
                  />
                );
              })}

              {goToProduct && (
                <p className="qb-note">
                  هذا المنتج يحتاج {requiredRichFields.map((f) => f.field_label).join(' و ')} — أكمل من صفحة المنتج.
                </p>
              )}

              {!goToProduct && hasOptionalRichFields && (
                <Link href={productHref} replace className="qb-rich-link" onClick={handleNavigate}>
                  أضف تطريز أو تفصيل من صفحة المنتج
                </Link>
              )}
            </>
          )}
        </div>

        <div className="qb-footer">
          <button
            type="button"
            className="qb-cta"
            onClick={handleCta}
            disabled={ctaDisabled}
          >
            {ctaLabel}
          </button>

          <Link href={productHref} replace className="qb-details-link" onClick={handleNavigate}>
            عرض كامل التفاصيل
          </Link>
        </div>

        {/* تحميل مسبق لصور الألوان — نفس width/sizes عشان يطابق رابط المحسّن */}
        {preloadSrcs.length > 0 && (
          <div className="qb-preload" aria-hidden="true">
            {preloadSrcs.map((src) => (
              <Image
                key={src}
                src={src}
                alt=""
                width={THUMB_SIZE}
                height={THUMB_SIZE}
                sizes={`${THUMB_SIZE}px`}
                quality={85}
                loading="eager"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
