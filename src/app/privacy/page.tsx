import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicSiteChrome } from '@/components/seo/PublicSiteChrome';
import { createPageMetadata, buildBreadcrumbSchema } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'سياسة الخصوصية | منصة وفّر (Waffer Privacy Policy)',
  description:
    'سياسة الخصوصية وحماية بيانات المستخدمين في منصة وتطبيق وفّر الأردن (wevo.click).',
  path: '/privacy',
});

export default function PrivacyPage() {
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'الرئيسية', path: '/' },
    { name: 'سياسة الخصوصية', path: '/privacy' },
  ]);

  return (
    <PublicSiteChrome activePath="/privacy">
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
          <span className="text-emerald-700 font-bold">سياسة الخصوصية</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          سياسة الخصوصية وحماية البيانات
        </h1>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed shadow-xs">
          <p>
            تحترم منصة وفّر (Waffer Jordan) خصوصية جميع زوارها ومستخدميها على نطاق wevo.click، وتلتزم
            بحماية أي بيانات شخصية يتم جمعها لتشغيل خدمة حجز الوجبات وتنظيم العروض.
          </p>
          <h2 className="font-bold text-slate-900 text-base">1. البيانات المستخدمة</h2>
          <p>
            عند تسجيل الدخول عبر Google، نستخدم الاسم وعنوان البريد الإلكتروني والصورة الشخصية فقط
            لتعريف حسابك وحفظ تفضيلاتك. وعند إجراء حجز، يُستخدم الاسم ورقم الهاتف لتأكيد الاستلام لدى المتجر المعني.
          </p>
          <h2 className="font-bold text-slate-900 text-base">2. بيانات الموقع الجغرافي (GPS)</h2>
          <p>
            يُطلب إذن الموقع الجغرافي اختيارياً لفرز ثلاجات الخير والمتاجر الأقرب إليك فقط على جهازك دون بيع أو مشاركة موقعك مع أطراف ثالثة لأغراض إعلانية.
          </p>
          <h2 className="font-bold text-slate-900 text-base">3. سرية المستفيدين من الوجبات المجانية</h2>
          <p>
            تلتزم المنصة بالحفاظ على الخصوصية التامة وكرامة جميع المستفيدين من الوجبات المجانية وثلاجات الخير.
          </p>
        </div>
      </section>
    </PublicSiteChrome>
  );
}
