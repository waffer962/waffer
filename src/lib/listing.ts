// V1.1 keys are shared by both approved catalogues. Existing records keep their labels.
export const merchants = {
  "مطعم": "restaurants",
  "وجبات سريعة": "fast-food restaurants",
  "مخبز": "bakeries",
  "حلويات": "dessert shops",
  "سوبرماركت": "supermarkets",
  "بقالة": "grocery stores",
  "خضار وفواكه": "fruit and vegetable shops",
  "فندق": "hotels",
  "مقهى": "cafes",
  "مطبخ إنتاجي": "production kitchens",
  "تموين ومناسبات": "catering and event food providers",
  "ألبان وأجبان": "dairy and cheese shops",
  "لحوم ودواجن وأسماك": "meat, poultry, and seafood shops"
} as const;
export const categories = {
  "وجبات جاهزة": "ready meals",
  "وجبات سريعة": "fast food",
  "مخبوزات": "bakery products",
  "حلويات شرقية": "Middle Eastern desserts",
  "حلويات غربية": "Western desserts",
  "خضروات": "vegetables",
  "فواكه": "fruits",
  "ألبان وأجبان": "dairy and cheese",
  "لحوم": "meat",
  "دواجن": "poultry",
  "أسماك": "seafood",
  "مشروبات": "beverages",
  "سلطات ومقبلات": "salads and appetizers",
  "ساندويشات": "sandwiches",
  "معلبات": "canned foods",
  "أغذية معبأة": "packaged foods and snacks",
  "أغذية مجمدة": "frozen foods",
  "وجبات إفطار": "breakfast meals",
  "وجبات عائلية": "family meals",
  "صناديق أو وجبات متنوعة": "mixed bundles",
  "أخرى": "other"
} as const;

export function jod(n: number) {
  const fils = Math.round(n * 1000);
  return (fils / 1000).toFixed(fils % 10 ? 3 : 2);
}

export function orderTotal(unitPrice: number, quantity: number) {
  return (Math.round(unitPrice * 1000) * quantity) / 1000;
}

// API prices in quotes and saved floors use fils. Form values use JOD.
export type Terms = {
  produced: string; pickup: string; minutes: number;
  enabled: boolean; floor?: number; quote?: string; choice?: 'accepted' | 'rejected' | 'manual';
};
export type Pricing = {
  version: number; enabled: boolean; floor?: number; donated?: number; closed?: boolean;
  notice?: { notification_id: string; remaining: number; routes: { route_id: string; kind: string; latest_start: number }[] };
};
export type Quote = {
  id: string; recommended_unit_price: number | null; expected_confirmed_units: number | null;
  reasons: string[]; limitations: string[]; reliability: string;
};

// The website supplies these actions only when listing services are connected.
export type ListingTools = {
  recommend: (draft: {
    store_id: string; title: string; description: string; quantity: number;
    original_price: number; category: string; pickup_end: string;
    terms: Pick<Terms, 'produced' | 'pickup' | 'minutes'>;
  }) => Promise<Quote>;
  publish: (offer: Omit<import('@/types').Offer, 'id' | 'created_at'>, terms: Terms) => Promise<void>;
  update: (action: 'settings' | 'accept' | 'reject', details: {
    id: string; version: number; enabled: boolean; floor: string; notice?: string; route?: string;
  }) => Promise<void>;
};
