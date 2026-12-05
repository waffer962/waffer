import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "وفر | Waffer - منصة فائض الطعام وعروض التوفير في الأردن",
    template: "%s | وفر Waffer Jordan",
  },
  description:
    "منصة وتطبيق وفر (Waffer Jordan) المنصة الأردنية الرائدة للحد من هدر الطعام وتوفير نفقات الوجبات. اشترِ فائض الوجبات الطازجة من المخابز والمطاعم بنصف السعر أو تصفح ثلاجات الخير في مساجد الأردن.",
  keywords: [
    "وفر",
    "وفّر",
    "Waffer",
    "Waffer Jordan",
    "وفر الأردن",
    "Waffer App",
    "تطبيق وفر",
    "منصة وفر",
    "فائض الطعام الأردن",
    "توفير نفقات الطعام",
    "عروض مطاعم الأردن",
    "عروض مطاعم عمان",
    "وجبات مخفضة",
    "وجبات مجانية",
    "طعام رخيص عمان",
    "مخابز عمان",
    "ثلاجات الخير",
    "حفظ النعمة",
    "food waste jordan",
    "surplus food jordan",
    "wevo.click",
  ],
  authors: [{ name: "منصة وفّـر | Waffer Platform", url: SITE_URL }],
  creator: "فريق وفّـر - Waffer Jordan Team",
  publisher: "وفّـر | Waffer Jordan",
  applicationName: "وفر | Waffer",
  category: "Food & Drink, Sustainability, Shopping",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  appleWebApp: {
    capable: true,
    title: "وفّر | Waffer",
    statusBarStyle: "default",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "msapplication-TileColor": "#059669",
    "msapplication-TileImage": "/icons/icon-144.png?v=3",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "googlef637e3f155ba83d0",
  },
  openGraph: {
    type: "website",
    locale: "ar_JO",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    title: "وفر | Waffer - منصة فائض الطعام والتوفير في الأردن",
    description:
      "تطبيق وفر (Waffer Jordan) - اشترِ فائض الطعام الطازج من مخابز ومطاعم الأردن بنصف السعر أو تصفح ثلاجات الخير في المساجد. استلام مباشر ودفع عند الاستلام.",
    siteName: SITE_NAME,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "منصة وتطبيق وفر (Waffer Jordan) لحفظ النعمة وتوفير الطعام في الأردن",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "وفر | Waffer - المنصة الأولى لتوفير الطعام في الأردن",
    description:
      "وفر نفقاتك اليومية واشترِ فائض وجبات المخابز والمطاعم بنصف السعر مع تطبيق وفر (Waffer Jordan). استلام فوري ودفع كاش.",
    images: ["/og-image.png"],
    creator: "@waffer_jo",
  },
  manifest: "/manifest.json?v=3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Core Schema.org Structured Data for Google Knowledge Graph & Rich Results
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "وفر | Waffer",
        alternateName: ["وفر", "منصة وفر", "وفر الأردن", "Waffer", "Waffer Jordan", "Waffer App", "وفّر"],
        description:
          "المنصة الأردنية الأولى للحد من هدر الطعام وشراء الفائض الطازج بنصف السعر والوصول لثلاجات الخير في المساجد",
        inLanguage: "ar-JO",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Waffer | وفر",
        alternateName: ["منصة وفر", "Waffer Jordan"],
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/icons/icon-512.png?v=3`,
          width: 512,
          height: 512,
        },
        description:
          "منصة تكنولوجية أردنية تربط بين المخابز والمطاعم والزبائن للاستفادة من فائض الطعام اليومي وتوفير نفقات الوجبات، ودليل ثلاجات الخير في المساجد.",
        sameAs: ["https://github.com/waffer962/waffer"],
        areaServed: {
          "@type": "Country",
          name: "Jordan",
        },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Amman",
          addressCountry: "JO",
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${SITE_URL}/#app`,
        name: "Waffer App | تطبيق وفر",
        url: SITE_URL,
        applicationCategory: "ShoppingApplication",
        operatingSystem: "All (Web, Android, iOS)",
        browserRequirements: "Requires JavaScript",
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "JOD",
          lowPrice: "0.00",
          highPrice: "15.00",
          offerCount: "100",
        },
      },
    ],
  };

  return (
    <html lang="ar" dir="rtl" className="h-full antialiased font-sans">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 selection:bg-emerald-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
