export type PropertyTransaction = "Buy" | "Rent";
export type ListingStatus = "draft" | "active" | "paused" | "sold" | "rented";
export type ModerationStatus = "pending" | "approved" | "rejected";
export const LEAD_TYPES = ["inquiry", "site_visit"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];
export const PREFERRED_VISIT_SLOTS = [
  "morning",
  "afternoon",
  "evening",
] as const;
export type PreferredVisitSlot = (typeof PREFERRED_VISIT_SLOTS)[number];
export const PROPERTY_REPORT_REASONS = [
  "incorrect_information",
  "duplicate_listing",
  "unavailable_property",
  "suspicious_or_fraudulent",
  "inappropriate_content",
  "other",
] as const;
export type PropertyReportReason = (typeof PROPERTY_REPORT_REASONS)[number];
export const PROPERTY_REPORT_STATUSES = [
  "open",
  "in_review",
  "resolved",
  "dismissed",
] as const;
export type PropertyReportStatus = (typeof PROPERTY_REPORT_STATUSES)[number];
export const PROPERTY_CATEGORIES = ["residential", "commercial"] as const;
export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number];
export const RESIDENTIAL_PROPERTY_TYPES = [
  "apartment",
  "independent_house",
  "villa",
  "builder_floor",
  "plot",
  "studio",
  "farmhouse",
] as const;
export type ResidentialPropertyType =
  (typeof RESIDENTIAL_PROPERTY_TYPES)[number];
export const COMMERCIAL_PROPERTY_TYPES = [
  "office",
  "shop",
  "showroom",
  "warehouse",
  "commercial_land",
] as const;
export type CommercialPropertyType =
  (typeof COMMERCIAL_PROPERTY_TYPES)[number];
export type PropertyType = ResidentialPropertyType | CommercialPropertyType;
export const COMMERCIAL_BUILDING_PROPERTY_TYPES = [
  "office",
  "shop",
  "showroom",
  "warehouse",
] as const satisfies readonly CommercialPropertyType[];
export const AREA_UNITS = ["sqft", "sqyd", "sqm", "acre", "guntha"] as const;
export type AreaUnit = (typeof AREA_UNITS)[number];
export const FURNISHING_OPTIONS = [
  "unfurnished",
  "semi_furnished",
  "fully_furnished",
] as const;
export type Furnishing = (typeof FURNISHING_OPTIONS)[number];
export const PROPERTY_FACINGS = [
  "north",
  "south",
  "east",
  "west",
  "north_east",
  "north_west",
  "south_east",
  "south_west",
] as const;
export type PropertyFacing = (typeof PROPERTY_FACINGS)[number];
export const PROPERTY_AGES = [
  "under_construction",
  "0_1_years",
  "1_5_years",
  "5_10_years",
  "10_plus_years",
] as const;
export type PropertyAge = (typeof PROPERTY_AGES)[number];
export const POSSESSION_STATUSES = [
  "ready_to_move",
  "under_construction",
] as const;
export type PossessionStatus = (typeof POSSESSION_STATUSES)[number];
export const OWNERSHIP_TYPES = [
  "freehold",
  "leasehold",
  "co_op_society",
  "power_of_attorney",
] as const;
export type OwnershipType = (typeof OWNERSHIP_TYPES)[number];
export const POSTED_BY_OPTIONS = ["owner", "broker", "builder"] as const;
export type PostedBy = (typeof POSTED_BY_OPTIONS)[number];
