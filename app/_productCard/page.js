'use client';
import Image from "next/image";
import { useState, useCallback, useMemo, memo } from "react";
import { IoBagAddOutline } from "react-icons/io5";
import toast from "react-hot-toast";
import Link from "next/link";
import { useCart } from '../context/CartContext';
import { useQuickBuy } from '../context/QuickBuyContext';
import { useRouter } from 'next/navigation';
import { buildCartItem } from '@/lib/buildCartItem';
import '@/styles/components/ProductCard.css';

const DynamicProductCard = memo(function DynamicProductCard({ product }) {
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();
  const { openQuickBuy } = useQuickBuy();
  const router = useRouter();

  // ─── هل فيه شي يُختار؟ ────────────────────────────────────────────────────
  const variationAttributes = (product?.attributes || [])
    .filter((attr) => attr?.variation && Array.isArray(attr.options) && attr.options.length > 0);

  const hasAttributes = variationAttributes.length > 0;

  // ─── Custom fields من meta_data ───────────────────────────────────────────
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

  const hasCustomFields = customFields.length > 0;

  const calculateDiscount = useCallback(() => {
    if (product?.regular_price && product?.sale_price) {
      const regular = parseFloat(product.regular_price);
      const sale    = parseFloat(product.sale_price);
      return Math.round(((regular - sale) / regular) * 100);
    }
    return 0;
  }, [product?.regular_price, product?.sale_price]);

  const discount      = calculateDiscount();
  const finalPrice    = parseFloat(product?.sale_price || product?.price || product?.regular_price || 0).toFixed(2);
  const originalPrice = product?.regular_price;
  const averageRating = product?.average_rating || 0;
  const totalReviews  = product?.rating_count   || 0;
  const productSlug   = decodeURIComponent(product?.slug || '');

  // ─── Handlers ─────────────────────────────────────────────────────────────
  // فيه خيارات → نافذة الشراء السريع. بلا خيارات → إضافة فورية.
  const handleQuickAdd = useCallback((e) => {
    if (e) { e.stopPropagation(); e.preventDefault(); }

    if (hasAttributes || hasCustomFields) {
      openQuickBuy(product);
      return;
    }

    addToCart(buildCartItem({ product }));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);

    toast.success(
      (t) => (
        <span className="qb-toast">
          تمت الإضافة
          <Link href="/cart" className="qb-toast-link" onClick={() => toast.dismiss(t.id)}>
            عرض السلة
          </Link>
        </span>
      ),
      { duration: 4000 }
    );
  }, [hasAttributes, hasCustomFields, openQuickBuy, addToCart, product]);

  const handleCardClick = useCallback(() => {
    router.push(`/products/${productSlug}`);
  }, [router, productSlug]);

  if (!product) return <div className="no-product">لا توجد بيانات للمنتج</div>;

  const productImageAlt = product?.name ? `صورة ${product.name}` : 'صورة المنتج';
  const productImageSrc = product?.images?.[0]?.src || "/placeholder.jpg";

  return (
    <article
      className="dynamic-product-card clickable-card"
      onClick={handleCardClick}
      role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(); } }}
      aria-label={`عرض تفاصيل ${product.name}`}
    >
      {discount > 0 && (
        <div className="discount-badge" aria-label={`خصم ${discount} بالمئة`}>-{discount}%</div>
      )}

      <div className="image-container">
        <div className="image-wrapper">
          <Image src={productImageSrc} alt={productImageAlt}
            width={400} height={400} className="product-image"
            loading="lazy" sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 260px" quality={85} />
        </div>
      </div>

      <div className="card-content">
        <div className="rating-section">
          <div className="rating-info">
            <div className="stars" aria-label={`التقييم ${averageRating} من 5 نجوم`}>
              <span aria-hidden="true">★</span>
              <span className="rating-value">{averageRating}</span>
              <span className="review-count">({totalReviews})</span>
            </div>
          </div>
          <button className={`adding ${added ? 'added' : ''}`} onClick={handleQuickAdd} type="button"
            title="إضافة سريعة للسلة" aria-label={`إضافة ${product.name} إلى السلة بسرعة`}>
            <IoBagAddOutline aria-hidden="true" />
          </button>
        </div>

        <h3 className="product-name">{product.name}</h3>

        <div className="price-section">
          <div className="price-container">
            <div className="current-price">
              <span className="currency" aria-label="ريال سعودي">
                {finalPrice}{' '}
                <Image src="/sar.webp" alt="" width={20} height={20} className="sarsymbol-img" loading="lazy" aria-hidden="true" />
              </span>
            </div>
            {originalPrice && product.sale_price && (
              <div className="original-price" aria-label={`السعر الأصلي ${originalPrice} ريال`}>
                {originalPrice} &#xFDFC;
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});

DynamicProductCard.displayName = 'DynamicProductCard';
export default DynamicProductCard;
