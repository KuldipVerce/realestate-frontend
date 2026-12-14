import { createClient } from "@supabase/supabase-js";

type PropertyRow = {
  id: string;
  user_id: string | null;
  title: string;
  city: string;
  location: string;
  transaction: "Buy" | "Rent";
  bedrooms: number;
  area: number;
  price: string;
  price_value: number;
  price_label: string;
  description: string;
  amenities: string[];
  gallery: string[];
  tag: string;
  image: string;
  image_alt: string;
  created_at: string;
};

type PropertyInsert = Omit<PropertyRow, "id" | "created_at" | "user_id"> & {
  id?: string;
  user_id: string;
  created_at?: string;
};

export type Database = {
  public: {
    Tables: {
      properties: {
        Row: PropertyRow;
        Insert: PropertyInsert;
        Update: Partial<PropertyInsert>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
  );
}

export const supabase = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
);
