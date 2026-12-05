import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { createPageMetadata, buildBreadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'شروط الاستخدام والأحكام | منصة وفّر (Waffer Terms)',
  description:
    'الشروط والأحكام المنظمة لاستخدام منصة وفّر لحجز عروض فائض الطعام في الأردن.',
  path: '/terms',
});

export default function TermsPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'الشروط والأحكام', path: '/terms' },
  ]);

  return (
    <PublicSiteChrome activePath="/terms">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <nav className="text-xs text-slate-500 flex items-center gap-2">
          <Link href="/" className="hover:text-slate-900">
            الرئيسية
          </Link>
          <span>/</span>
          <span className="text-emerald-700 font-bold">الشروط والأحكام</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">شروط الاستخدام والأحكام</h1>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed shadow-xs">
          <p>
            باستخدامك لمنصة وفّر (Waffer Jordan)، فإنك توافق على الضوابط التالية لضمان تجربة منظمة وعادلة للجميع:
          </p>
          <h2 className="font-bold text-slate-900 text-base">1. التزامات الحجز والاستلام</h2>
          <p>
            يلتزم المستخدم بالحضور لاستلام الحجز خلال الفترة الزمنية الموضحة في تفاصيل العرض مع إبراز كود الحجز للمتجر، ويتم الدفع نقداً عند الاستلام.
          </p>
          <h2 className="font-bold text-slate-900 text-base">2. التزامات المتاجر الشريكة</h2>
          <p>
            يلتزم أصحاب المخابز والمطاعم الشريكة بأن تكون كافة الوجبات والعروض المنشورة طازجة، آمنة، وصالحة للاستهلاك البشري ومطابقة للوصف والسعر المعلن.
          </p>
        </div>
      </section>
    </PublicSiteChrome>
  );
}
