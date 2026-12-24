import type { PropertyListing } from "@/lib/properties";
import type {
  AreaUnit,
  CommercialPropertyType,
  Furnishing,
  LeadType,
  ListingStatus,
  OwnershipType,
  PostedBy,
  ModerationStatus,
  PreferredVisitSlot,
  PossessionStatus,
  PropertyAge,
  PropertyCategory,
  PropertyFacing,
  PropertyReportReason,
  PropertyReportStatus,
  PropertyType,
  ResidentialPropertyType,
} from "@/lib/property-types";

export const LEAD_TYPE_LABELS: Record<LeadType, string> = {
  inquiry: "Inquiry",
  site_visit: "Site visit",
};

export const PREFERRED_VISIT_SLOT_LABELS: Record<PreferredVisitSlot, string> = {
  morning: "Morning (9 AM–12 PM)",
  afternoon: "Afternoon (12–4 PM)",
  evening: "Evening (4–7 PM)",
};

export const PROPERTY_REPORT_REASON_LABELS: Record<
  PropertyReportReason,
  string
> = {
  incorrect_information: "Incorrect information",
  duplicate_listing: "Duplicate listing",
  unavailable_property: "Unavailable property",
  suspicious_or_fraudulent: "Suspicious or fraudulent",
  inappropriate_content: "Inappropriate content",
  other: "Other",
};

export const PROPERTY_REPORT_STATUS_LABELS: Record<
  PropertyReportStatus,
  string
> = {
  open: "Open",
  in_review: "In review",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

export const PROPERTY_CATEGORY_LABELS: Record<PropertyCategory, string> = {
  residential: "Residential",
  commercial: "Commercial",
};

export const RESIDENTIAL_PROPERTY_TYPE_LABELS: Record<
  ResidentialPropertyType,
  string
> = {
  apartment: "Apartment",
  independent_house: "Independent house",
  villa: "Villa",
  builder_floor: "Builder floor",
  plot: "Plot",
  studio: "Studio",
  farmhouse: "Farmhouse",
};

export const COMMERCIAL_PROPERTY_TYPE_LABELS: Record<
  CommercialPropertyType,
  string
> = {
  office: "Office",
  shop: "Shop",
  showroom: "Showroom",
  warehouse: "Warehouse",
  commercial_land: "Commercial land",
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  ...RESIDENTIAL_PROPERTY_TYPE_LABELS,
  ...COMMERCIAL_PROPERTY_TYPE_LABELS,
};

export const AREA_UNIT_LABELS: Record<AreaUnit, string> = {
  sqft: "sq.ft",
  sqyd: "sq.yd",
  sqm: "sq.m",
  acre: "acre",
  guntha: "guntha",
};

export const FURNISHING_LABELS: Record<Furnishing, string> = {
  unfurnished: "Unfurnished",
  semi_furnished: "Semi-furnished",
  fully_furnished: "Fully furnished",
};

export const FACING_LABELS: Record<PropertyFacing, string> = {
  north: "North",
  south: "South",
  east: "East",
  west: "West",
  north_east: "North-east",
  north_west: "North-west",
  south_east: "South-east",
  south_west: "South-west",
};

export const PROPERTY_AGE_LABELS: Record<PropertyAge, string> = {
  under_construction: "Under construction",
  "0_1_years": "0–1 years",
  "1_5_years": "1–5 years",
  "5_10_years": "5–10 years",
  "10_plus_years": "10+ years",
};

export const POSSESSION_STATUS_LABELS: Record<PossessionStatus, string> = {
  ready_to_move: "Ready to Move",
  under_construction: "Under Construction",
};

export const OWNERSHIP_TYPE_LABELS: Record<OwnershipType, string> = {
  freehold: "Freehold",
  leasehold: "Leasehold",
  co_op_society: "Co-operative society",
  power_of_attorney: "Power of attorney",
};

export const POSTED_BY_LABELS: Record<PostedBy, string> = {
  owner: "Owner",
  broker: "Broker",
  builder: "Builder",
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  draft: "Draft",
  active: "Active",
  paused: "Paused",
  sold: "Sold",
  rented: "Rented",
};

export const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  pending: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
};

export const LISTING_STATUS_BADGE_CLASSES: Record<ListingStatus, string> = {
  draft: "border-slate-200 bg-slate-50 text-slate-700",
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  paused: "border-amber-200 bg-amber-50 text-amber-800",
  sold: "border-blue-200 bg-blue-50 text-blue-800",
  rented: "border-violet-200 bg-violet-50 text-violet-800",
};

export const MODERATION_STATUS_BADGE_CLASSES: Record<
  ModerationStatus,
  string
> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-red-200 bg-red-50 text-red-800",
};

export const VERIFIED_BADGE_CLASS =
  "border-[#cfe4d2] bg-[#eff8ef] text-[#315d4c]";

const SQFT_PER_AREA_UNIT: Record<AreaUnit, number> = {
  sqft: 1,
  sqyd: 9,
  sqm: 10.7639,
  acre: 43560,
  guntha: 1089,
};

export function calculatePricePerSqft(
  property: Pick<
    PropertyListing,
    | "transaction"
    | "priceValue"
    | "area"
    | "areaUnit"
    | "carpetArea"
    | "builtUpArea"
    | "plotArea"
  >,
): number | null {
  if (
    property.transaction === "Rent" ||
    !Number.isFinite(property.priceValue) ||
    property.priceValue <= 0
  ) {
    return null;
  }

  const area =
    property.carpetArea ??
    property.builtUpArea ??
    property.plotArea ??
    property.area;
  if (!Number.isFinite(area) || area <= 0) {
    return null;
  }

  const areaUnit = property.areaUnit ?? "sqft";
  return property.priceValue / (area * SQFT_PER_AREA_UNIT[areaUnit]);
}

export function formatPricePerSqft(
  property: Parameters<typeof calculatePricePerSqft>[0],
): string | null {
  const value = calculatePricePerSqft(property);
  return value === null
    ? null
    : `₹${Math.round(value).toLocaleString("en-IN")} / sq.ft`;
}

export function formatArea(
  area: number,
  areaUnit: AreaUnit | null,
): string {
  return `${area.toLocaleString("en-IN")} ${AREA_UNIT_LABELS[areaUnit ?? "sqft"]}`;
}
