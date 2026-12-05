import type { Metadata } from 'next';
import { HomeAppClient } from '@/components/HomeAppClient';
import { createPageMetadata } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'وفر | Waffer - منصة فائض الطعام وعروض التوفير في الأردن',
  description:
    'منصة وتطبيق وفر (Waffer Jordan) المنصة الأردنية للحد من هدر الطعام وتوفير نفقات الوجبات. اشترِ فائض الوجبات الطازجة من المخابز والمطاعم بنصف السعر أو اكتشف ثلاجات الخير في مساجد الأردن.',
  path: '/',
  keywords: [
    'عروض مطاعم الأردن',
    'عروض مطاعم عمان',
    'مخابز عمان',
    'وجبات مجانية',
    'حفظ النعمة',
    'food waste jordan',
    'surplus food jordan',
    'wevo.click',
  ],
  ogTitle: 'وفر | Waffer - منصة فائض الطعام والتوفير في الأردن',
});

export default function HomePage() {
  return <HomeAppClient />;
}
