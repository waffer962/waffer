import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/offers',
          '/charity',
          '/stores',
          '/about',
          '/faq',
          '/privacy',
          '/terms',
          '/sitemap.xml',
          '/manifest.json',
          '/favicon.ico',
          '/icons/',
          '/og-image.png',
          '/logo.png',
          '/googlef637e3f155ba83d0.html',
        ],
        disallow: [
          '/api/',
          '/auth/',
          '/imam',
          '/admin',
          '/staff',
          '/dashboard',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/offers',
          '/charity',
          '/stores',
          '/about',
          '/faq',
          '/privacy',
          '/terms',
          '/_next/static/',
          '/icons/',
          '/og-image.png',
          '/logo.png',
          '/favicon.ico',
        ],
        disallow: ['/api/', '/auth/', '/imam'],
      },
      {
        userAgent: 'Googlebot-Image',
        allow: [
          '/og-image.png',
          '/logo.png',
          '/logo-real.png',
          '/favicon.ico',
          '/icons/',
          '/apple-touch-icon.png',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
