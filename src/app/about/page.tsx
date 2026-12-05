import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { createPageMetadata, buildBreadcrumbSchema } from '@/lib/seo';
import { ALL_JORDAN_GOVERNORATES } from '@/lib/data/charity-data';

export const metadata: Metadata = createPageMetadata({
  title: 'عن منصة وفّر | Waffer Jordan للحد من هدر الطعام',
  description:
    'تعرف على رسالة ورؤية منصة وفّر (Waffer Jordan) في تقليل الهدر الغذائي في الأردن ومساعدة العائلات على توفير نفقات الطعام والوصول لثلاجات الخير في المساجد.',
  path: '/about',
});

export default function AboutPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'عن منصة وفّر', path: '/about' },
  ]);

  return (
    <PublicSiteChrome activePath="/about">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <section className="bg-slate-900 text-white py-10 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-4xl mx-auto space-y-3">
          <nav className="text-xs text-slate-400 flex items-center gap-2" aria-label="مسار الصفحة">
            <Link href="/" className="hover:text-white transition">
              الرئيسية
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-bold">عن منصة وفّر</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-black">عن منصة وفّـر (Waffer Jordan)</h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            منصة رقمية أردنية رائدة تهدف إلى حفظ النعمة، تقليل هدر الطعام، ودعم المجتمع المحلي من خلال
            ربط المخابز والمطاعم والزبائن ودعم مبادرات الإطعام الخيرية.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 text-sm text-slate-700 leading-relaxed">
        <article className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3 shadow-xs">
          <h2 className="text-lg font-black text-slate-900">رؤيتنا وهدفنا في الأردن</h2>
          <p>
            يومياً يتم التخلص من كميات كبيرة من المخبوزات والأطعمة الطازجة الصالحة للاستهلاك في نهاية ساعات العمل.
            جاءت <strong>منصة وفّر (Waffer)</strong> لتكون حلقة وصل ذكية بين المتاجر والمستهلكين:
            المتجر يسترد جزءاً من التكلفة ويقلل الهدر، والمستخدم يحصل على وجبة طازجة بنصف السعر أو أكثر،
            مع توفير قسم مخصص للوجبات المجانية ودليل ثلاجات الخير في المساجد.
          </p>
        </article>

        <article className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3 shadow-xs">
          <h2 className="text-lg font-black text-slate-900">كيف تعمل منصة وفّر؟</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>تنشر المخابز والمطاعم المشاركة عروض الفائض اليومية مع الكمية المتاحة ووقت الاستلام.</li>
            <li>يتصفح الزبائن العروض في محافظتهم ويحجزون الوجبة المطلوبة للحصول على كود حجز فوري.</li>
            <li>يتوجه المستفيد مباشرة إلى المتجر خلال وقت الاستلام المحدد ويدفع نقداً عند الاستلام.</li>
            <li>يمكن أيضاً معرفة أقرب ثلاجة خير متوفرة داخل مساجد الأردن والتوجه إليها عبر خرائط Google.</li>
          </ol>
        </article>

        <article className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3 shadow-xs">
          <h2 className="text-lg font-black text-slate-900">التغطية الجغرافية</h2>
          <p>تغطي منصة وفّر جميع محافظات المملكة الأردنية الهاشمية الـ 12:</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {ALL_JORDAN_GOVERNORATES.map((gov) => (
              <span
                key={gov}
                className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold"
              >
                {gov}
              </span>
            ))}
          </div>
        </article>
      </section>
    </PublicSiteChrome>
  );
}
