/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // ⭐ Image Optimization - محسّن
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'fursatiuniforms.store',
        pathname: '/wp-content/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'fursatiuniforms.com',
        pathname: '/wp-content/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'i0.wp.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'secure.gravatar.com',
        pathname: '/**',
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ['image/webp', 'image/avif'], // ⭐ تحسين: دعم WebP و AVIF
    minimumCacheTTL: 31536000, // ⭐ Cache لمدة سنة
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // ⭐ Performance Optimizations
  compress: true, // Gzip compression
  poweredByHeader: false, // إخفاء X-Powered-By header

  // ⭐ Experimental Features للأداء
  experimental: {
    optimizeCss: true, // تحسين CSS
    optimizePackageImports: ['react-icons', 'react-hot-toast'], // تحسين imports
  },

  // ⭐ Headers للـ Caching والأداء
  async headers() {
    if (process.env.NODE_ENV !== 'production') return [];

    return [
      // Cache للصور
      {
        source: '/:all*(svg|jpg|jpeg|png|webp|avif|gif|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Cache لـ static assets
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // DNS Prefetch
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ];
  },

  // Redirects - من الكود القديم
  async redirects() {
    return [
      {
        source: '/old-product/:slug',
        destination: '/products/:slug',
        permanent: true,
      },
      // ─── روابط منتجات تغيّرت slugs حقها بعد ما انفهرست في جوجل ───
      // ووردبريس يضيف لاحقة -2 لما ينحذف منتج ويُعاد إنشاؤه والـ slug الأصلي محجوز،
      // فالرابط القديم يظل مفهرس ويودّي لصفحة "المنتج غير موجود"
      {
        source: '/products/%D8%B3%D9%83%D8%B1%D8%A8-%D8%A7%D9%84%D8%B5%D8%AD%D8%A9-%D8%A7%D9%84%D9%82%D8%A7%D8%A8%D8%B6%D8%A9-%D8%B3%D8%AA%D8%B1%D8%AA%D8%B4-%D8%A8%D8%AC%D9%8A%D9%88%D8%A8-%D9%85%D8%AA%D8%B9%D8%AF%D8%AF%D8%A9',
        destination: '/products/%D8%B3%D9%83%D8%B1%D8%A8-%D8%A7%D9%84%D8%B5%D8%AD%D8%A9-%D8%A7%D9%84%D9%82%D8%A7%D8%A8%D8%B6%D8%A9-%D8%B3%D8%AA%D8%B1%D8%AA%D8%B4-%D8%A8%D8%AC%D9%8A%D9%88%D8%A8-%D9%85%D8%AA%D8%B9%D8%AF%D8%AF%D8%A9-2',
        statusCode: 301,
      },
    ];
  },

  // Rewrites - من الكود القديم
  async rewrites() {
    return [
      {
        source: '/api/product/:path*',
        destination: '/api/products/:path*',
      },
    ];
  },

  // ⭐ Webpack Configuration للتحسين
  webpack: (config, { dev, isServer }) => {
    // تحسين Bundle Size في Production فقط
    if (!dev && !isServer) {
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          default: false,
          vendors: false,
          // Framework chunk (React)
          framework: {
            chunks: 'all',
            name: 'framework',
            test: /(?<!node_modules.*)[\\/]node_modules[\\/](react|react-dom|scheduler|prop-types|use-subscription)[\\/]/,
            priority: 40,
            enforce: true,
          },
          // Commons chunk للكود المشترك
          commons: {
            name: 'commons',
            minChunks: 2,
            priority: 20,
          },
          // Separate chunk للمكتبات الكبيرة
          lib: {
            test(module) {
              return (
                module.size() > 160000 &&
                /node_modules[/\\]/.test(module.identifier())
              );
            },
            name(module) {
              const packageNameMatch = module.context.match(
                /[\\/]node_modules[\\/](.*?)([\\/]|$)/
              );
              const packageName = packageNameMatch
                ? packageNameMatch[1]
                : '';
              return `lib.${packageName.replace('@', '')}`;
            },
            priority: 30,
            minChunks: 1,
            reuseExistingChunk: true,
          },
        },
      };
    }

    return config;
  },
};

export default nextConfig