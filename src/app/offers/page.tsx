import { jod } from '@/lib/listing';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { INITIAL_OFFERS } from '@/lib/mock-data';
import { createPageMetadata, buildBreadcrumbSchema, buildCanonicalUrl } from '@/lib/seo';
import { MapPin, Clock, Navigation, Tag } from 'lucide-react';

export const metadata: Metadata = createPageMetadata({
  title: 'عروض فائض الطعام اليومية والوجبات المخفضة في الأردن',
  description:
    'تصفح أحدث عروض فائض الطعام الطازج من مخابز ومطاعم الأردن بخصومات تصل إلى 70% ووجبات مجانية مع إمكانية الحجز الفوري والدفع عند الاستلام عبر منصة وفّر (Waffer).',
  path: '/offers',
  keywords: ['عروض الطعام الأردن', 'وجبات مخفضة عمان', 'سلال التوفير', 'مخابز الأردن', 'وجبات مجانية'],
});

export default function OffersPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'العروض اليومية', path: '/offers' },
  ]);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'عروض فائض الطعام اليومية - منصة وفّر الأردن',
    url: buildCanonicalUrl('/offers'),
    numberOfItems: INITIAL_OFFERS.length,
    itemListElement: INITIAL_OFFERS.map((offer, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Offer',
        name: offer.title,
        description: offer.description,
        priceCurrency: 'JOD',
        price: jod(offer.discounted_price),
        availability:
          offer.quantity_available > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        url: buildCanonicalUrl('/?screen=customer'),
        seller: {
          '@type': 'Organization',
          name: offer.store_name || 'متجر شريك في وفّر',
        },
      },
    })),
  };

  return (
    <PublicSiteChrome activePath="/offers">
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
            <span className="text-emerald-400 font-bold">العروض اليومية</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-black leading-tight">
            عروض فائض الطعام اليومية في <span className="text-emerald-400">وفّـر</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            اكتشف الوجبات الطازجة والمخبوزات الفائضة من أفضل المطاعم والمخابز في الأردن بأسعار مخفضة
            بالإضافة إلى الوجبات المجانية، مع استلام مباشر والدفع عند الاستلام.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {INITIAL_OFFERS.map((offer) => {
            const isFree = offer.is_free || offer.discounted_price === 0;
            const discountPct =
              offer.original_price > 0
                ? Math.round(((offer.original_price - offer.discounted_price) / offer.original_price) * 100)
                : 0;

            return (
              <article
                key={offer.id}
                className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 bg-slate-100">
                    <Image
                      src={offer.image_url}
                      alt={offer.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover"
                    />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-600 text-white shadow-sm">
                      {isFree ? 'وجبة مجانية' : `وفر ${discountPct}%`}
                    </span>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <Link
                        href={`/stores/${offer.store_id}`}
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        {offer.store_name}
                      </Link>
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <span>{offer.category}</span>
                      </span>
                    </div>

                    <h2 className="font-black text-slate-900 text-base leading-snug">
                      {offer.title}
                    </h2>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {offer.description}
                    </p>

                    <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{offer.store_location}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {offer.pickup_start} - {offer.pickup_end}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    {isFree ? (
                      <span className="text-base font-black text-emerald-700">مجاناً (0.00 د.أ)</span>
                    ) : (
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-black text-emerald-700">
                          {jod(offer.discounted_price)} د.أ
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          {jod(offer.original_price)} د.أ
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${offer.store_name || ''} ${offer.store_location || 'الأردن'}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-700 transition"
                      aria-label={`موقع ${offer.store_name} على خرائط Google`}
                    >
                      <Navigation className="w-4 h-4 text-emerald-600" />
                    </a>
                    <Link
                      href="/?screen=customer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                    >
                      احجز الآن
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </PublicSiteChrome>
  );
}
