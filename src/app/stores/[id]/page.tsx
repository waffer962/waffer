import { jod } from '@/lib/listing';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { INITIAL_STORES, INITIAL_OFFERS } from '@/lib/mock-data';
import { createPageMetadata, buildBreadcrumbSchema, buildCanonicalUrl } from '@/lib/seo';
import { MapPin, Clock, Phone, Navigation } from 'lucide-react';

interface StoreDetailProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return INITIAL_STORES.map((store) => ({ id: store.id }));
}

export async function generateMetadata({ params }: StoreDetailProps): Promise<Metadata> {
  const { id } = await params;
  const store = INITIAL_STORES.find((s) => s.id === id);

  if (!store) {
    return createPageMetadata({
      title: 'متجر شريك',
      description: 'تفاصيل المتجر الشريك في منصة وفّر الأردن.',
      path: `/stores/${id}`,
    });
  }

  return createPageMetadata({
    title: `${store.name} (${store.store_type}) - ${store.governorate}`,
    description: `احجز فائض الوجبات الطازجة من ${store.name} في ${store.governorate} (${store.area}) بأسعار مخفضة عبر منصة وفّر (Waffer Jordan). ${store.description}`,
    path: `/stores/${store.id}`,
    keywords: [store.name, store.governorate, store.area, store.store_type, 'عروض وفر'],
  });
}

export default async function StoreDetailPage({ params }: StoreDetailProps) {
  const { id } = await params;
  const store = INITIAL_STORES.find((s) => s.id === id);

  if (!store) {
    notFound();
  }

  const storeOffers = INITIAL_OFFERS.filter((o) => o.store_id === store.id);
  const schemaType = store.store_type === 'مخبز' ? 'Bakery' : 'Restaurant';

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'المتاجر الشريكة', path: '/stores' },
    { name: store.name, path: `/stores/${store.id}` },
  ]);

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: store.name,
    description: store.description,
    url: buildCanonicalUrl(`/stores/${store.id}`),
    telephone: store.phone,
    servesCuisine: store.store_type,
    priceRange: '$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: store.address,
      addressLocality: store.governorate,
      addressCountry: 'JO',
    },
    ...(store.lat && store.lng
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: store.lat,
            longitude: store.lng,
          },
        }
      : {}),
  };

  return (
    <PublicSiteChrome activePath="/stores">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbSchema, localBusinessSchema]),
        }}
      />

      <section className="bg-slate-900 text-white py-10 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-5xl mx-auto space-y-4">
          <nav className="text-xs text-slate-400 flex items-center gap-2" aria-label="مسار الصفحة">
            <Link href="/" className="hover:text-white transition">
              الرئيسية
            </Link>
            <span>/</span>
            <Link href="/stores" className="hover:text-white transition">
              المتاجر الشريكة
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-bold">{store.name}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {store.store_type} • {store.governorate}
              </span>
              <h1 className="text-2xl sm:text-4xl font-black">{store.name}</h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                {store.description}
              </p>
            </div>

            <a
              href={
                store.lat && store.lng
                  ? `https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${store.name} ${store.governorate}`
                    )}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition shrink-0"
            >
              <Navigation className="w-4 h-4" />
              <span>فتح الموقع في خرائط Google</span>
            </a>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Info Grid */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs shadow-xs">
          <div className="space-y-1">
            <span className="text-slate-500 flex items-center gap-1 font-bold">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>العنوان والمحافظة</span>
            </span>
            <p className="font-bold text-slate-900">
              {store.governorate} - {store.area}
            </p>
            <p className="text-slate-500">{store.address}</p>
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 flex items-center gap-1 font-bold">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>أوقات الدوام</span>
            </span>
            <p className="font-bold text-slate-900">{store.working_days}</p>
            <p className="text-slate-500">{store.working_hours}</p>
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 flex items-center gap-1 font-bold">
              <Phone className="w-4 h-4 text-emerald-600" />
              <span>رقم التواصل</span>
            </span>
            <p className="font-bold text-slate-900 dir-ltr text-right">{store.phone}</p>
            {store.phone_secondary && (
              <p className="text-slate-500 dir-ltr text-right">{store.phone_secondary}</p>
            )}
          </div>
        </div>

        {/* Active Offers for this Store */}
        <div className="space-y-4">
          <h2 className="text-xl font-black text-slate-900">
            عروض التوفير الحالية من {store.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {storeOffers.map((offer) => {
              const isFree = offer.is_free || offer.discounted_price === 0;
              return (
                <article
                  key={offer.id}
                  className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-col justify-between space-y-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <h3 className="font-black text-slate-900 text-base">{offer.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{offer.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="font-black text-emerald-700 text-base">
                      {isFree ? 'مجاناً (0.00 د.أ)' : `${jod(offer.discounted_price)} د.أ`}
                    </span>
                    <Link
                      href="/?screen=customer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                    >
                      حجز عبر التطبيق
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </PublicSiteChrome>
  );
}
