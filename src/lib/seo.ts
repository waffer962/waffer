import type { Metadata } from 'next';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://wevo.click';
export const SITE_NAME = 'وفر | Waffer';
export const SITE_NAME_EN = 'Waffer Jordan';
export const DEFAULT_OG_IMAGE = '/og-image.png';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildCanonicalUrl(path: string = '/'): string {
  if (!path || path === '/') return SITE_URL;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

interface PageSeoOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogTitle?: string;
  ogDescription?: string;
}

export function createPageMetadata({
  title,
  description,
  path,
  keywords = [],
  ogTitle,
  ogDescription,
}: PageSeoOptions): Metadata {
  const canonicalUrl = buildCanonicalUrl(path);
  const fullOgTitle = ogTitle || `${title} | وفّر Waffer Jordan`;
  const fullOgDesc = ogDescription || description;

  return {
    title,
    description,
    keywords: [
      'وفر',
      'وفّر',
      'Waffer',
      'Waffer Jordan',
      'وفر الأردن',
      'تطبيق وفر',
      'منصة وفر',
      'فائض الطعام الأردن',
      'ثلاجات الخير',
      'وجبات مخفضة عمان',
      ...keywords,
    ],
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: 'website',
      locale: 'ar_JO',
      alternateLocale: ['en_US'],
      url: canonicalUrl,
      title: fullOgTitle,
      description: fullOgDesc,
      siteName: SITE_NAME,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `${SITE_NAME} - ${title}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullOgTitle,
      description: fullOgDesc,
      images: [DEFAULT_OG_IMAGE],
      creator: '@waffer_jo',
    },
  };
}
