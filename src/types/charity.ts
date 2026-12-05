export interface MosqueRecord {
  id: string;
  slug: string;
  name: string;
  governorate: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  is_active: boolean;
  created_at?: string;
}

export interface PublicCharityRefrigerator {
  id: string;
  code: string;
  mosque_id: string;
  mosque_name: string;
  governorate: string;
  area: string;
  address: string;
  location_description: string;
  lat: number;
  lng: number;
  refrigerator_name: string;
  food_available: boolean;
  meals_count: number | null;
  food_types: string | null;
  notes: string | null;
  last_updated_at: string;
}

export interface ImamAssignmentSummary {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  mosque_id: string;
  refrigerator_id: string;
  is_active: boolean;
  created_at: string;
}

export interface AdminCharityRefrigerator extends PublicCharityRefrigerator {
  imam_assignment: ImamAssignmentSummary | null;
}

export interface ImamPortalPayload {
  imam: {
    user_id: string;
    full_name: string;
    email: string;
  };
  mosque: MosqueRecord;
  refrigerator: {
    id: string;
    code: string;
    name: string;
    location_description: string;
    food_available: boolean;
    meals_count: number | null;
    food_types: string | null;
    notes: string | null;
    last_updated_at: string;
  };
}
