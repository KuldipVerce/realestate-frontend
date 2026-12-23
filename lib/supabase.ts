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

export type LeadStatus = "unverified" | "verified" | "false_lead";

type LeadRow = {
  id: string;
  entry_no: number;
  property_id: string | null;
  property_title: string;
  full_name: string;
  phone: string;
  email: string;
  message: string;
  status: LeadStatus;
  admin_notes: string | null;
  verified_at: string | null;
  verified_by: string | null;
  created_at: string;
  updated_at: string;
};

type LeadInsert = Pick<
  LeadRow,
  "property_id" | "property_title" | "full_name" | "phone" | "email" | "message"
> &
  Partial<
    Pick<
      LeadRow,
      | "id"
      | "entry_no"
      | "status"
      | "admin_notes"
      | "verified_at"
      | "verified_by"
      | "created_at"
      | "updated_at"
    >
  >;

type UserRoleRow = {
  user_id: string;
  role: string;
  created_at: string;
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
      leads: {
        Row: LeadRow;
        Insert: LeadInsert;
        Update: Partial<Omit<LeadRow, "id" | "entry_no" | "created_at">>;
        Relationships: [];
      };
      user_roles: {
        Row: UserRoleRow;
        Insert: Pick<UserRoleRow, "user_id" | "role"> &
          Partial<Pick<UserRoleRow, "created_at">>;
        Update: Partial<Pick<UserRoleRow, "role">>;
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
