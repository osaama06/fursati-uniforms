import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import { CartDrawerProvider } from "./context/CartDrawerContext";
import { QuickBuyProvider } from "./context/QuickBuyContext";
import { Toaster } from "react-hot-toast";
import { Geist, Geist_Mono, Tajawal, IBM_Plex_Sans_Arabic } from "next/font/google";
import AnnouncementBar from "@/components/AnnouncementBar";
import Header from "./_components/header/page";
import Footer from "./_components/footer/page";
import WhatsAppButton from "./_components/WhatsAppButton";
import Script from "next/script";
import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800"],
  variable: "--font-tajawal",
  display: "swap",
  preload: true,
});

// خط معاينة شعار التجمعات الصحية فقط — لا يُستخدم في أي مكان آخر.
// نسبة عرض اللاتيني إلى العربي فيه 1.26 مقابل 1.09 في Tajawal، وهي الأقرب
// لخط الهوية (Janna LT، تجاري) فيطلع تفاوت السطرين طبيعياً بلا تباعد مفتعل.
// preload: false لأنه لا يظهر إلا بعد فتح نافذة التطريز.
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["500", "600"],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const SITE_URL = "https://www.fursatiuniforms.com";

// =============================
// WooCommerce Auth
// =============================
const getAuthHeader = () => {
  return Buffer.from(
    `${process.env.WOO_CONSUMER_KEY}:${process.env.WOO_SECRET_KEY}`
  ).toString("base64");
};

// =============================
// Build Categories Tree
// =============================
function buildCategoryTree(items, parentId) {
  return items
    .filter((item) => Number(item.parent) === Number(parentId))
    .map((item) => ({
      ...item,
      children: buildCategoryTree(items, item.id),
    }));
}

// =============================
// Fetch Header Categories
// =============================
async function getHeaderCategories() {
  try {
    const res = await fetch(
      "https://fursatiuniforms.store/wp-json/wc/v3/products/categories?per_page=100&hide_empty=false",
      {
        headers: {
          Authorization: `Basic ${getAuthHeader()}`,
        },

        // التصنيفات تتخزن لمدة ساعة
        next: {
          revalidate: 3600,
        },
      }
    );

    if (!res.ok) {
      console.error(
        "Failed to fetch header categories:",
        res.status
      );

      return [];
    }

    const data = await res.json();

    // نفس المنطق القديم عندك:
    // نبدأ من التصنيف الأب ID = 27
    return buildCategoryTree(data, 27);
  } catch (error) {
    console.error(
      "Error fetching header categories:",
      error
    );

    return [];
  }
}

export const metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "فرصتي | تسوق جميع منتجات الزي الموحد",
    template: "%s | فرصتي",
  },

  description:
    "متجر فرصتي للزي الموحد الطبي والمدرسي والعملي في السعودية. جودة عالية وتصاميم عملية بأسعار مناسبة.",

  openGraph: {
    title: "فرصتي | تسوق جميع منتجات الزي الموحد",
    description:
      "متجر فرصتي للزي الموحد الطبي والمدرسي والعملي في السعودية.",
    siteName: "فرصتي",
    locale: "ar_SA",
    type: "website",
    images: [
      {
        url: "/og-image.webp",
        width: 1200,
        height: 630,
        alt: "متجر فرصتي للزي الموحد",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "فرصتي | تسوق جميع منتجات الزي الموحد",
    description:
      "متجر فرصتي للزي الموحد الطبي والمدرسي والعملي في السعودية.",
    images: ["/og-image.webp"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.ico",
  },

  verification: {
    google: "XiAUcrB6eUQFXmKOgwCJZ5OOKOzaZyRcNpoNyoHH4h4",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: "#ffffff",
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: "#251f35",
    },
  ],
};

// =============================
// Root Layout
// =============================
export default async function RootLayout({
  children,
}) {
  // التصنيفات تنجلب على السيرفر
  // قبل إرسال الصفحة للمتصفح
  const categories =
    await getHeaderCategories();

  return (
    <html
      lang="ar-SA"
      dir="rtl"
      className={`${tajawal.variable} ${geistSans.variable} ${geistMono.variable} ${plexArabic.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://fursatiuniforms.store"
          crossOrigin="anonymous"
        />

        <link
          rel="dns-prefetch"
          href="https://fursatiuniforms.store"
        />

        <link
          rel="preconnect"
          href="https://www.googletagmanager.com"
        />

        <meta
          name="format-detection"
          content="telephone=no"
        />
      </head>

      <body className={tajawal.className}>
        <CartProvider>
          <WishlistProvider>
            <CartDrawerProvider>
            <QuickBuyProvider>
              <AnnouncementBar />

              <Header
                categories={categories}
              />

              <main>{children}</main>

              <Footer />

              <WhatsAppButton />

              <Toaster position="top-center" />
            </QuickBuyProvider>
            </CartDrawerProvider>
          </WishlistProvider>
        </CartProvider>

        <Script
          id="ga-interaction-loader"
          strategy="afterInteractive"
        >
          {`
            (function () {
              // نجهّز gtag فوراً عشان أي حدث قبل تحميل السكربت ينحفظ في الطابور وما يضيع
              window.dataLayer = window.dataLayer || [];
              window.gtag = function () { dataLayer.push(arguments); };
              gtag('js', new Date());
              gtag('config', 'G-90YRR71JZ7', { send_page_view: true });
              gtag('config', 'AW-18586259629');

              let loaded = false;

              function loadGA() {
                if (loaded) return;
                loaded = true;

                const script = document.createElement('script');
                script.src = 'https://www.googletagmanager.com/gtag/js?id=G-90YRR71JZ7';
                script.async = true;
                document.head.appendChild(script);

                window.removeEventListener('scroll', loadGA);
                window.removeEventListener('click', loadGA);
                window.removeEventListener('touchstart', loadGA);
              }

              window.__loadGA = loadGA;

              // الزائر جاي من إعلان؟ نحمّل فوراً — الانتظار يضيّع الـ gclid لأن
              // التنقّل داخل الموقع يغيّر الرابط قبل ما يلحق gtag.js يقرأه،
              // وبدون كوكي _gcl_aw جوجل أدز ما ينسب أي تحويل للنقرة
              if (/[?&](gclid|gbraid|wbraid|dclid)=/.test(location.search)) loadGA();

              window.addEventListener('scroll', loadGA, { once: true });
              window.addEventListener('click', loadGA, { once: true });
              window.addEventListener('touchstart', loadGA, { once: true });

              // اللي يدخل ويطلع بدون ما يلمس شي كان ما ينحسب أبداً.
              // نحمّل بعد ما تخلص الصفحة تحميلها كاملة ويكون المتصفح فاضي — ما يزاحم تحميل الصفحة
              function loadWhenIdle() {
                const idle = window.requestIdleCallback || function (cb) { return setTimeout(cb, 1500); };
                idle(loadGA, { timeout: 5000 });
              }
              if (document.readyState === 'complete') loadWhenIdle();
              else window.addEventListener('load', loadWhenIdle, { once: true });
            })();
          `}
        </Script>

        {process.env.NEXT_PUBLIC_SNAP_PIXEL_ID && (
          <Script
            id="snap-pixel"
            strategy="afterInteractive"
          >
            {`
              (function(e,t,n){
                if(e.snaptr)return;
                var a=e.snaptr=function(){
                  a.handleRequest ? a.handleRequest.apply(a,arguments) : a.queue.push(arguments)
                };
                a.queue=[];
                var s='script';
                var r=t.createElement(s);
                r.async=!0;
                r.src=n;
                var u=t.getElementsByTagName(s)[0];
                u.parentNode.insertBefore(r,u);
              })(window,document,'https://sc-static.net/scevent.min.js');

              snaptr('init', '${process.env.NEXT_PUBLIC_SNAP_PIXEL_ID}');
              snaptr('track', 'PAGE_VIEW');
            `}
          </Script>
        )}

        {process.env.NEXT_PUBLIC_FB_PIXEL_ID && (
          <Script
            id="facebook-pixel"
            strategy="afterInteractive"
          >
            {`
              !function(f,b,e,v,n,t,s)
              {
                if(f.fbq)return;

                n=f.fbq=function(){
                  n.callMethod
                    ? n.callMethod.apply(n,arguments)
                    : n.queue.push(arguments)
                };

                if(!f._fbq)f._fbq=n;

                n.push=n;
                n.loaded=!0;
                n.version='2.0';
                n.queue=[];

                t=b.createElement(e);
                t.async=!0;
                t.src=v;

                s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s);

              }(
                window,
                document,
                'script',
                'https://connect.facebook.net/en_US/fbevents.js'
              );

              fbq(
                'init',
                '${process.env.NEXT_PUBLIC_FB_PIXEL_ID}'
              );

              fbq('track', 'PageView');
            `}
          </Script>
        )}
      </body>
    </html>
  );
}