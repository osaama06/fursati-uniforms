// utils/schema.js

// ========================================
// CONSTANTS
// ========================================
const SITE_URL = "https://www.fursatiuniforms.com";
const ORG_ID = `${SITE_URL}/#organization`;

// ✅ التصنيف المظلّة في ووكومرس (name: "menu") — جذر إداري، ما يصلح يظهر للمستخدم
// ولا لقوقل. نفس الحارس المستخدم في الـ breadcrumb المرئي في ProductContent.js
const ROOT_CATEGORY_IDS = [27, 59]; // "menu" و "public"
const ROOT_CATEGORY_SLUGS = ["products", "menu", "public"];

// ✅ رابط التصنيف — المسار app/(category)/[slug] هو route group،
// فالقوسان لا يظهران في الـ URL: الصحيح /slug وليس /category/slug
function categoryUrl(slug) {
  return `${SITE_URL}/${slug}`;
}

// يستبعد التصنيف الجذر ويرجّع الأعمق المتاح
function pickCategory(categories = []) {
  const real = categories.filter(
    (c) =>
      !ROOT_CATEGORY_IDS.includes(c?.id) &&
      !ROOT_CATEGORY_SLUGS.includes(c?.slug)
  );
  return real[real.length - 1] || null;
}

// دالة لتنظيف HTML tags
function stripHtml(html) {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
}

// ✅ دالة موحدة لتنسيق السعر — تضمن رقم صحيح دائماً بالريال السعودي
function formatPrice(price) {
  const parsed = parseFloat(price);
  return isNaN(parsed) ? 0 : parsed;
}

// ========================================
// سياسة الشحن — شحن مجاني للطلبات فوق 200 ر.س
// ========================================
const SHIPPING = {
  currency: "SAR",
  freeOver: 200,
  standardRate: 23, // الشحن للطلبات تحت 200 ر.س
  // 3 أيام كاملة من الطلب للباب — التجهيز صفر والنقل 3
  handlingDays: [0, 0],
  transitDays: [3, 3],
};

function deliveryTime() {
  return {
    "@type": "ShippingDeliveryTime",
    handlingTime: {
      "@type": "QuantitativeValue",
      minValue: SHIPPING.handlingDays[0],
      maxValue: SHIPPING.handlingDays[1],
      unitCode: "DAY",
    },
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: SHIPPING.transitDays[0],
      maxValue: SHIPPING.transitDays[1],
      unitCode: "DAY",
    },
  };
}

// ✅ شريحتان: مجانية فوق الحد، ومدفوعة تحته.
// الشريحة المدفوعة تُضاف فقط لو standardRate معروف — قيمة خاطئة أسوأ من حذفها.
export function generateShippingDetails() {
  const destination = {
    "@type": "DefinedRegion",
    addressCountry: "SA",
  };

  const tiers = [
    {
      "@type": "OfferShippingDetails",
      shippingDestination: destination,
      shippingRate: {
        "@type": "MonetaryAmount",
        value: 0,
        currency: SHIPPING.currency,
      },
      eligibleTransactionVolume: {
        "@type": "PriceSpecification",
        minPrice: SHIPPING.freeOver,
        priceCurrency: SHIPPING.currency,
      },
      deliveryTime: deliveryTime(),
    },
  ];

  if (SHIPPING.standardRate != null) {
    tiers.push({
      "@type": "OfferShippingDetails",
      shippingDestination: destination,
      shippingRate: {
        "@type": "MonetaryAmount",
        value: SHIPPING.standardRate,
        currency: SHIPPING.currency,
      },
      eligibleTransactionVolume: {
        "@type": "PriceSpecification",
        maxPrice: SHIPPING.freeOver,
        priceCurrency: SHIPPING.currency,
      },
      deliveryTime: deliveryTime(),
    });
  }

  return tiers;
}

// ========================================
// 1. Product Schema
// ========================================
export function generateProductSchema(product) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,

    // ✅ يدعم الحالتين: array من URLs أو array من objects
    image: Array.isArray(product.image)
      ? product.image
      : product.images?.map((img) => img.src) || [],

    description: stripHtml(
      product.short_description || product.description
    ),
    sku: product.sku || undefined,

    brand: {
      "@type": "Brand",
      "@id": ORG_ID,
      name: "فرصتي",
    },

    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: "SAR", // ✅ ريال سعودي دائماً
      price: formatPrice(product.price), // ✅ لا NaN
      priceValidUntil: new Date(
        new Date().setFullYear(new Date().getFullYear() + 1)
      )
        .toISOString()
        .split("T")[0],
      itemCondition: "https://schema.org/NewCondition",
      availability:
        product.stock_status === "instock"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",

      seller: {
        "@id": ORG_ID,
      },

      shippingDetails: generateShippingDetails(),
    },
  };

  // التقييمات
  if (product.average_rating && product.rating_count > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: parseFloat(product.average_rating),
      reviewCount: parseInt(product.rating_count),
      bestRating: "5",
      worstRating: "1",
    };
  }

  // الفئات
  if (product.categories?.length > 0) {
    schema.category = product.categories.map((c) => c.name).join(", ");
  }

  return schema;
}

// ========================================
// 2. Breadcrumb Schema
// ========================================
export function generateBreadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// ✅ المسار هنا يطابق الـ breadcrumb المرئي في ProductContent.js:
// الرئيسية ← التصنيفات ← المنتج (بدون مستوى /products، لأنه غير ظاهر للمستخدم —
// وقوقل يشترط تطابق السكيما مع المسار المرئي)
export function generateProductBreadcrumb(product, hierarchy = null) {
  const items = [{ name: "الرئيسية", url: SITE_URL }];

  // لو الصفحة مرّرت التسلسل الكامل نستخدمه، وإلا نختار الأعمق من تصنيفات المنتج
  const trail =
    hierarchy?.length > 0
      ? hierarchy
      : [pickCategory(product.categories)].filter(Boolean);

  trail.forEach((cat) => {
    items.push({ name: cat.name, url: categoryUrl(cat.slug) });
  });

  items.push({
    name: product.name,
    url: `${SITE_URL}/products/${product.slug}`,
  });

  return generateBreadcrumbSchema(items);
}

// ========================================
// 3. Category Schema
// ========================================
export function generateCategorySchema(category, products = []) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.name,
    description: stripHtml(category.description),
    url: `${SITE_URL}/${category.slug}`,
  };

  if (products.length > 0) {
    schema.mainEntity = {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: product.name,
          url: `${SITE_URL}/products/${product.slug}`,
          image: product.images?.[0]?.src,

          brand: {
            "@type": "Brand",
            "@id": ORG_ID,
            name: "فرصتي",
          },

          offers: {
            "@type": "Offer",
            price: formatPrice(product.price), // ✅ لا NaN
            priceCurrency: "SAR", // ✅ ريال سعودي دائماً
            availability:
              product.stock_status === "instock"
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
          },
        },
      })),
    };
  }

  return schema;
}

export function generateCategoryBreadcrumb(category) {
  return generateBreadcrumbSchema([
    { name: "الرئيسية", url: SITE_URL },
    { name: "المنتجات", url: `${SITE_URL}/products` },
    {
      name: category.name,
      url: `${SITE_URL}/${category.slug}`,
    },
  ]);
}

// ========================================
// 4. Organization Schema
// ========================================
export function generateOrganizationSchema(config = {}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: config.name || "فرصتي",
    alternateName: config.alternateName || "Fursati",
    url: config.url || SITE_URL,
    logo: config.logo || `${SITE_URL}/logo.png`,
    description:
      config.description ||
      "فرصتي متجر سعودي متخصص في الزي الموحد الطبي والمدرسي والمهني والتطريز",

    contactPoint: {
      "@type": "ContactPoint",
      telephone: config.phone || "+966-533-812-602",
      contactType: "Customer Service",
      areaServed: "SA",
      availableLanguage: ["Arabic", "English"],
    },

  };

  // ✅ sameAs يُضاف فقط لو فيه حسابات حقيقية — رابط خاطئ أسوأ من لا شيء،
  // لأن قوقل يحاول التحقق منه ويفقد الثقة في اسم البراند لو فشل.
  if (config.socialLinks?.length > 0) {
    schema.sameAs = config.socialLinks;
  }

  return schema;
}

// ========================================
// 5. Website Schema
// ========================================
export function generateWebsiteSchema(config = {}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: config.name || "فرصتي",
    alternateName: config.alternateName || "Fursati",
    url: config.url || SITE_URL,
    inLanguage: "ar-SA",

    publisher: {
      "@id": ORG_ID,
    },

    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

// ========================================
// Helpers
// ========================================
export function renderSchema(schema) {
  return {
    __html: JSON.stringify(schema),
  };
}

export function combineSchemas(...schemas) {
  return schemas.filter(Boolean);
}