import type { PropertyListing } from "@/lib/properties";
import type {
  AreaUnit,
  CommercialPropertyType,
  Furnishing,
  OwnershipType,
  PostedBy,
  PossessionStatus,
  PropertyAge,
  PropertyCategory,
  PropertyFacing,
  PropertyType,
  ResidentialPropertyType,
} from "@/lib/property-types";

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
