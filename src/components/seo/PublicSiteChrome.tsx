import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SITE_NAME } from '@/lib/seo';

interface PublicSiteChromeProps {
  activePath?: '/' | '/offers' | '/charity' | '/stores' | '/about' | '/faq' | '/privacy' | '/terms';
  children: React.ReactNode;
}

const NAV_LINKS = [
  { href: '/offers', label: 'العروض اليومية' },
  { href: '/charity', label: 'ثلاجات الخير' },
  { href: '/stores', label: 'المتاجر الشريكة' },
  { href: '/about', label: 'عن وفّر' },
  { href: '/faq', label: 'الأسئلة الشائعة' },
] as const;

export const PublicSiteChrome: React.FC<PublicSiteChromeProps> = ({
  activePath,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Top Sticky Brand Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 shrink-0"
            aria-label="العودة إلى الرئيسية - منصة وفّر"
          >
            <Image
              src="/icons/icon-96.png"
              alt="شعار منصة وفّر Waffer"
              width={40}
              height={40}
              className="w-10 h-10 rounded-xl border border-emerald-100 bg-white object-contain p-0.5"
              priority
            />
            <div className="flex flex-col text-right">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 text-lg leading-none">وفّـر</span>
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md">
                  WAFFER
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium hidden sm:block">
                توفير فائض الطعام في الأردن
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="التنقل الرئيسي">
            {NAV_LINKS.map((item) => {
              const isActive = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/?screen=customer"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs shrink-0"
          >
            دخول التطبيق التفاعلي
          </Link>
        </div>

        {/* Mobile Secondary Scrollable Nav */}
        <nav
          className="md:hidden flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar"
          aria-label="روابط المنصة السريعة"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap border transition ${
                  isActive
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Main Page Content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Rich Crawl-Friendly Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <Image
                src="/icons/icon-96.png"
                alt={SITE_NAME}
                width={38}
                height={38}
                className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain"
              />
              <div>
                <span className="font-black text-white text-base block">منصة وتطبيق وفّـر | Waffer Jordan</span>
                <span className="text-[11px] text-emerald-400">حفظ النعمة وتوفير نفقات الطعام في الأردن</span>
              </div>
            </div>
            <p className="text-slate-400 leading-relaxed max-w-md">
              منصة أردنية تربط المخابز والمطاعم والزبائن لبيع فائض الوجبات اليومية الطازجة بخصومات تصل إلى 70%
              والاستلام المباشر والدفع عند الاستلام، بالإضافة إلى دليل ثلاجات الخير في مساجد المملكة.
            </p>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-bold text-white text-sm">أقسام المنصة</h2>
            <ul className="space-y-2">
              <li>
                <Link href="/offers" className="hover:text-emerald-400 transition">
                  عروض التوفير اليومية والوجبات المجانية
                </Link>
              </li>
              <li>
                <Link href="/charity" className="hover:text-emerald-400 transition">
                  شبكة ثلاجات الخير في مساجد الأردن
                </Link>
              </li>
              <li>
                <Link href="/stores" className="hover:text-emerald-400 transition">
                  دليل المخابز والمطاعم الشريكة
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-emerald-400 transition">
                  عن منصة وفّر (Waffer)
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-bold text-white text-sm">الدعم والمعلومات</h2>
            <ul className="space-y-2">
              <li>
                <Link href="/faq" className="hover:text-emerald-400 transition">
                  الأسئلة الشائعة (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-emerald-400 transition">
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-emerald-400 transition">
                  شروط الاستخدام
                </Link>
              </li>
              <li>
                <Link href="/?screen=customer" className="text-emerald-400 font-bold hover:underline">
                  تصفح الحجوزات المباشرة
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800/80 py-4 px-4 text-center text-[11px] text-slate-500">
          جميع الحقوق محفوظة &copy; {new Date().getFullYear()} منصة وفّـر | Waffer Jordan (wevo.click) - المملكة الأردنية الهاشمية
        </div>
      </footer>
    </div>
  );
};
