import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { createPageMetadata, buildBreadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'الأسئلة الشائعة حول منصة وتطبيق وفّر (Waffer FAQ)',
  description:
    'إجابات شاملة عن كيفية استخدام منصة وفّر، طريقة حجز فائض الطعام بأسعار مخفضة، الدفع عند الاستلام، وجبات المساجد المجانية، وتسجيل المطاعم والمخابز في الأردن.',
  path: '/faq',
});

const FAQ_ITEMS = [
  {
    q: 'ما هو تطبيق ومنصة وفّر (Waffer Jordan)؟',
    a: 'وفّر هي منصة أردنية متخصصة في الحد من هدر الطعام، تربط المخابز والمطاعم بالزبائن لشراء الفائض الغذائي الطازج الصالح للاستهلاك بخصومات كبيرة تصل إلى 70%، إلى جانب توفير دليل ثلاجات الخير في المساجد والوجبات المجانية.',
  },
  {
    q: 'كيف أقوم بحجز وجبة عبر منصة وفّر؟',
    a: 'افتح المنصة، اختر الوجبة أو السلة المناسبة في منطقتك، حدد الكمية وأدخل اسمك ورقم هاتفك لتأكيد الحجز. ستحصل على كود حجز معتمد تتوجه به إلى المتجر في موعد الاستلام المحدد.',
  },
  {
    q: 'هل الدفع إلكتروني أم نقداً عند الاستلام؟',
    a: 'الدفع في منصة وفّر يتم نقداً (كاش) عند استلام طلبك مباشرة من المطعم أو المخبز للتأكد من جودة طلبك بكل راحة وأمان.',
  },
  {
    q: 'هل الوجبات الفائضة آمنة وطازجة؟',
    a: 'نعم، كافة العروض المنشورة على وفّر هي أطعمة ومخبوزات طازجة أُعدّت في نفس اليوم ولكنها لم تُبع ضمن ساعات الذروة، ويتم الالتزام بأعلى معايير النظافة والسلامة الغذائية.',
  },
  {
    q: 'كيف يمكنني الاستفادة من الوجبات المجانية وثلاجات الخير في المساجد؟',
    a: 'يمكنك زيارة قسم ثلاجات الخير لمعرفة حالة الثلاجات في مساجد الأردن ومعرفة الثلاجات التي يتوفر بها طعام حالياً، ثم الضغط على زر فتح المسار في خرائط Google للانتقال مباشرة إلى المسجد.',
  },
  {
    q: 'كيف يمكن لصاحب مطعم أو مخبز الانضمام إلى منصة وفّر؟',
    a: 'اضغط على الدخول بحساب Google ثم اختر «صاحب متجر» لإضافة بيانات متجرك ونشر عروض الفائض اليومية خلال دقائق.',
  },
];

export default function FaqPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'الأسئلة الشائعة', path: '/faq' },
  ]);

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <PublicSiteChrome activePath="/faq">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbSchema, faqSchema]) }}
      />

      <section className="bg-slate-900 text-white py-10 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-4xl mx-auto space-y-3">
          <nav className="text-xs text-slate-400 flex items-center gap-2" aria-label="مسار الصفحة">
            <Link href="/" className="hover:text-white transition">
              الرئيسية
            </Link>
            <span>/</span>
            <span className="text-emerald-400 font-bold">الأسئلة الشائعة</span>
          </nav>

          <h1 className="text-2xl sm:text-4xl font-black">الأسئلة الشائعة حول وفّـر</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            كل ما تحتاج معرفته حول حجز الوجبات المخفضة، ثلاجات الخير، وتسجيل المتاجر في منصة وفّر الأردن.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-4">
        {FAQ_ITEMS.map((item) => (
          <article
            key={item.q}
            className="bg-white rounded-3xl border border-slate-200 p-6 space-y-2 shadow-xs"
          >
            <h2 className="text-base font-black text-slate-900">{item.q}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>
          </article>
        ))}
      </section>
    </PublicSiteChrome>
  );
}
