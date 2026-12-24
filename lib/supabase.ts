import { createClient } from "@supabase/supabase-js";
import type {
  AreaUnit,
  Furnishing,
  ListingStatus,
  ModerationStatus,
  OwnershipType,
  PostedBy,
  PossessionStatus,
  PropertyAge,
  PropertyCategory,
  PropertyFacing,
  PropertyType,
} from "@/lib/property-types";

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
  property_category: PropertyCategory | null;
  property_type: PropertyType | null;
  society_name: string | null;
  pincode: string | null;
  bathrooms: number | null;
  balconies: number | null;
  carpet_area: number | null;
  built_up_area: number | null;
  plot_area: number | null;
  area_unit: AreaUnit | null;
  furnishing: Furnishing | null;
  facing: PropertyFacing | null;
  floor_number: number | null;
  total_floors: number | null;
  property_age: PropertyAge | null;
  possession_status: PossessionStatus | null;
  possession_date: string | null;
  available_from: string | null;
  ownership_type: OwnershipType | null;
  covered_parking: number | null;
  open_parking: number | null;
  price_negotiable: boolean | null;
  security_deposit: number | null;
  maintenance_charges: number | null;
  posted_by: PostedBy | null;
  rera_id: string | null;
  listing_status: ListingStatus;
  moderation_status: ModerationStatus;
  is_verified: boolean;
  moderation_notes: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  updated_at: string;
};

type OptionalPropertyColumn =
  | "property_category"
  | "property_type"
  | "tag"
  | "society_name"
  | "pincode"
  | "bathrooms"
  | "balconies"
  | "carpet_area"
  | "built_up_area"
  | "plot_area"
  | "area_unit"
  | "furnishing"
  | "facing"
  | "floor_number"
  | "total_floors"
  | "property_age"
  | "possession_status"
  | "possession_date"
  | "available_from"
  | "ownership_type"
  | "covered_parking"
  | "open_parking"
  | "price_negotiable"
  | "security_deposit"
  | "maintenance_charges"
  | "posted_by"
  | "rera_id"
  | "listing_status"
  | "moderation_status"
  | "is_verified"
  | "moderation_notes"
  | "reviewed_at"
  | "reviewed_by"
  | "updated_at";

type PropertyInsert = Omit<
  PropertyRow,
  "id" | "created_at" | "user_id" | OptionalPropertyColumn
> & {
  id?: string;
  user_id: string;
  created_at?: string;
} & Partial<Pick<PropertyRow, OptionalPropertyColumn>>;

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
    Functions: {
      get_my_property_leads: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          entry_no: number;
          property_id: string;
          property_title: string | null;
          property_city: string;
          property_location: string;
          property_transaction: string;
          full_name: string;
          phone: string;
          email: string | null;
          message: string | null;
          verified_at: string | null;
          created_at: string;
        }[];
      };
    };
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
