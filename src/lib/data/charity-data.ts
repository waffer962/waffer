import { PublicCharityRefrigerator } from '@/types/charity';

export const ALL_JORDAN_GOVERNORATES = [
  'عمان',
  'إربد',
  'الزرقاء',
  'البلقاء',
  'مادبا',
  'الكرك',
  'الطفيلة',
  'معان',
  'العقبة',
  'جرش',
  'عجلون',
  'المفرق',
] as const;

export type JordanGovernorate = (typeof ALL_JORDAN_GOVERNORATES)[number];

export const GOVERNORATE_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'عمان': { lat: 31.9539, lng: 35.9106 },
  'إربد': { lat: 32.5568, lng: 35.8469 },
  'الزرقاء': { lat: 32.0608, lng: 36.0942 },
  'البلقاء': { lat: 32.0392, lng: 35.7272 },
  'مادبا': { lat: 31.7167, lng: 35.7937 },
  'الكرك': { lat: 31.1853, lng: 35.7048 },
  'الطفيلة': { lat: 30.8375, lng: 35.6175 },
  'معان': { lat: 30.1927, lng: 35.7360 },
  'العقبة': { lat: 29.5321, lng: 35.0063 },
  'جرش': { lat: 32.2747, lng: 35.8961 },
  'عجلون': { lat: 32.3326, lng: 35.7517 },
  'المفرق': { lat: 32.3429, lng: 36.2081 },
};

/**
 * Initial example mosques matching our database seed (Al-Noor & Al-Farooq Mosques)
 * Used as fallback only if database tables have not been provisioned yet.
 */
export const INITIAL_EXAMPLE_REFRIGERATORS: PublicCharityRefrigerator[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    code: 'FRIDGE-ALNOOR-001',
    mosque_id: '00000000-0000-4000-8000-000000000001',
    mosque_name: 'مسجد النور',
    governorate: 'عمان',
    area: 'العبدلي',
    address: 'بجانب المدخل الرئيسي لمسجد النور، العبدلي، عمان',
    location_description: 'الساحة الخارجية بجوار المدخل الرئيسي لمسجد النور',
    lat: 31.9632,
    lng: 35.9102,
    refrigerator_name: 'ثلاجة خير مسجد النور',
    food_available: false,
    meals_count: null,
    food_types: null,
    notes: null,
    last_updated_at: '2026-12-05T12:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    code: 'FRIDGE-ALFAROOQ-002',
    mosque_id: '00000000-0000-4000-8000-000000000002',
    mosque_name: 'مسجد الفاروق عمر بن الخطاب',
    governorate: 'عمان',
    area: 'الجبيهة',
    address: 'شارع ياجوز، بجوار البوابة الشرقية لمسجد الفاروق، الجبيهة، عمان',
    location_description: 'المدخل الشرقي للساحة الخارجية لمسجد الفاروق',
    lat: 32.0225,
    lng: 35.8712,
    refrigerator_name: 'ثلاجة خير مسجد الفاروق',
    food_available: false,
    meals_count: null,
    food_types: null,
    notes: null,
    last_updated_at: '2026-12-05T12:00:00.000Z',
  },
];

export const INITIAL_AL_NOOR_REFRIGERATOR: PublicCharityRefrigerator =
  INITIAL_EXAMPLE_REFRIGERATORS[0];

/**
 * Haversine distance calculator (km) between user coordinates and a mosque.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

/**
 * Official Google Maps Directions URL.
 */
export function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/**
 * Format an ISO timestamp in Jordan local time (Asia/Amman).
 */
export function formatJordanDateTime(isoString?: string | null): string {
  if (!isoString) return 'غير محدد';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'غير محدد';
  try {
    return new Intl.DateTimeFormat('ar-JO', {
      timeZone: 'Asia/Amman',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('ar-JO');
  }
}
