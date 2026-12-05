import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { INITIAL_STORES } from '@/lib/mock-data';
import { createPageMetadata, buildBreadcrumbSchema, buildCanonicalUrl } from '@/lib/seo';
import { MapPin, Clock, Phone, ChevronLeft } from 'lucide-react';

export const metadata: Metadata = createPageMetadata({
  title: 'المتاجر والمخابز والمطاعم الشريكة في منصة وفّر',
  description:
    'استعرض دليل المخابز والمطاعم ومحلات الحلويات الشريكة في منصة وفّر (Waffer Jordan) في عمان وإربد والزرقاء وكافة محافظات الأردن.',
  path: '/stores',
  keywords: ['مخابز عمان', 'مطاعم عمان', 'مطاعم إربد', 'مخابز الزرقاء', 'شركاء وفر'],
});

export default function StoresPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'المتاجر الشريكة', path: '/stores' },
  ]);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'المخابز والمطاعم الشريكة في منصة وفّر الأردن',
    url: buildCanonicalUrl('/stores'),
    numberOfItems: INITIAL_STORES.length,
    itemListElement: INITIAL_STORES.map((store, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: buildCanonicalUrl(`/stores/${store.id}`),
      name: store.name,
    })),
  };

  return (
    <PublicSiteChrome activePath="/stores">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbSchema, itemListSchema]) }}
      />

      <section className="bg-slate-900 text-white py-10 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-7xl mx-auto space-y-3">
          <nav className="text-xs text-slate-400 flex items-center gap-2" aria-label="مسار الصفحة">
            <Link href="/" className="hover:text-white transition">
              الرئيسية
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-bold">المتاجر الشريكة</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-black leading-tight">
            المخابز والمطاعم الشريكة في <span className="text-emerald-400">وفّـر</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            شركاؤنا المعتمدون في الحد من الهدر الغذائي وتقديم وجبات ومخبوزات طازجة بأسعار التوفير في الأردن.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {INITIAL_STORES.map((store) => (
            <article
              key={store.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-slate-100 relative">
                  <Image
                    src={store.cover_image || store.logo_url || '/icons/icon-512.png'}
                    alt={store.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-bold bg-white/95 text-slate-900 shadow-xs">
                    {store.store_type}
                  </span>
                </div>

                <div className="p-5 space-y-2.5">
                  <h2 className="text-lg font-black text-slate-900">{store.name}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{store.description}</p>

                  <div className="space-y-1.5 pt-2 text-xs text-slate-500 border-t border-slate-100">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {store.governorate} - {store.area}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{store.working_hours}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span dir="ltr">{store.phone}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/stores/${store.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                >
                  <span>عرض صفحة المتجر والعروض</span>
                  <ChevronLeft className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </PublicSiteChrome>
  );
}
