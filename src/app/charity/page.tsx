import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import {
  ALL_JORDAN_GOVERNORATES,
  getGoogleMapsDirectionsUrl,
  formatJordanDateTime,
} from '@/lib/data/charity-data';
import { fetchPublicMosqueRefrigerators } from '@/lib/data/charity-db';
import { createPageMetadata, buildBreadcrumbSchema, buildCanonicalUrl } from '@/lib/seo';
import { MapPin, Navigation, HeartHandshake, Clock } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = createPageMetadata({
  title: 'شبكة ثلاجات الخير في مساجد الأردن - أماكن الوجبات المجانية',
  description:
    'دليل ثلاجات الخير في مساجد المملكة الأردنية الهاشمية المحدّثة مباشرة من أئمة المساجد في عمان وإربد والزرقاء وكافة المحافظات مع الاتجاهات عبر خرائط Google.',
  path: '/charity',
  keywords: [
    'ثلاجات الخير',
    'ثلاجات المساجد الأردن',
    'وجبات مجانية الأردن',
    'طعام مجاني عمان',
    'أماكن الصدقات في الأردن',
  ],
});

export default async function CharityPage() {
  const { refrigerators } = await fetchPublicMosqueRefrigerators();

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'ثلاجات الخير في المساجد', path: '/charity' },
  ]);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'دليل ثلاجات الخير في مساجد الأردن - منصة وفّر',
    url: buildCanonicalUrl('/charity'),
    numberOfItems: refrigerators.length,
    itemListElement: refrigerators.map((fridge, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Place',
        name: fridge.mosque_name,
        address: {
          '@type': 'PostalAddress',
          streetAddress: fridge.address,
          addressRegion: fridge.governorate,
          addressCountry: 'JO',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: fridge.lat,
          longitude: fridge.lng,
        },
      },
    })),
  };

  return (
    <PublicSiteChrome activePath="/charity">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbSchema, itemListSchema]) }}
      />

      <section className="bg-gradient-to-b from-slate-950 via-slate-900 to-emerald-950 text-white py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <nav className="text-xs text-slate-400 flex items-center gap-2" aria-label="مسار الصفحة">
            <Link href="/" className="hover:text-white transition">
              الرئيسية
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-bold">ثلاجات الخير في المساجد</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
            <HeartHandshake className="w-4 h-4" />
            <span>مبادرة حفظ النعمة وإطعام الطعام في الأردن</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black leading-tight">
            شبكة <span className="text-emerald-400">ثلاجات الخير</span> في مساجد الأردن
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            دليل موحد ومباشر لحالة توفر الطعام في ثلاجات المساجد كما يُحدّثها أئمة المساجد
            المشرفون، مع إمكانية فتح الاتجاهات مباشرة عبر خرائط Google.
          </p>

          <div className="pt-2">
            <Link
              href="/?tab=charity"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold shadow-md transition"
            >
              <Navigation className="w-4 h-4" />
              <span>فتح الخريطة التفاعلية وتحديد الأقرب لموقعي</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap gap-2">
          {ALL_JORDAN_GOVERNORATES.map((gov) => (
            <span
              key={gov}
              className="px-3 py-1 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
            >
              محافظة {gov}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {refrigerators.map((fridge) => {
            const isAvail = fridge.food_available;

            return (
              <article
                key={fridge.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-col justify-between space-y-4 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                      مسجد • {fridge.governorate}
                    </span>
                    <span className="text-[11px] text-slate-500">{fridge.area}</span>
                  </div>

                  <h2 className="font-black text-slate-900 text-base leading-snug">
                    {fridge.mosque_name}
                  </h2>

                  <p className="text-xs text-slate-600 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      {fridge.address} — {fridge.location_description}
                    </span>
                  </p>

                  <div
                    className={`p-3 rounded-2xl border text-xs space-y-1 ${
                      isAvail
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="font-bold">
                      {isAvail
                        ? fridge.meals_count !== null && fridge.meals_count > 0
                          ? `متوفر طعام (${fridge.meals_count} وجبة)`
                          : 'متوفر طعام'
                        : 'لا يوجد طعام حالياً'}
                    </div>
                    {fridge.food_types && (
                      <p className="text-[11px] opacity-95 leading-relaxed">
                        {fridge.food_types}
                      </p>
                    )}
                    {fridge.notes && (
                      <p className="text-[11px] opacity-85 leading-relaxed">{fridge.notes}</p>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>آخر تحديث: {formatJordanDateTime(fridge.last_updated_at)}</span>
                  </p>
                </div>

                <a
                  href={getGoogleMapsDirectionsUrl(fridge.lat, fridge.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>فتح المسار في خرائط Google</span>
                </a>
              </article>
            );
          })}
        </div>
      </section>
    </PublicSiteChrome>
  );
}
