import listings from "@/data/property-listings.json";

export type PropertyTransaction = "Buy" | "Rent";

export type PropertyListing = {
  id: string;
  title: string;
  city: string;
  location: string;
  transaction: PropertyTransaction;
  bedrooms: number;
  area: number;
  price: string;
  priceValue: number;
  priceLabel: string;
  description: string;
  amenities: string[];
  gallery: string[];
  tag: string;
  image: string;
  imageAlt: string;
};

export const PROPERTY_STORAGE_KEY = "nestory.user-properties";
export const PROPERTY_LISTINGS_UPDATED_EVENT = "nestory:property-listings-updated";
export const DEFAULT_PROPERTY_IMAGE =
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85";

function isPropertyListing(value: unknown): value is PropertyListing {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const property = value as Record<string, unknown>;

  return (
    typeof property.id === "string" &&
    typeof property.title === "string" &&
    typeof property.city === "string" &&
    typeof property.location === "string" &&
    (property.transaction === "Buy" || property.transaction === "Rent") &&
    typeof property.bedrooms === "number" &&
    Number.isInteger(property.bedrooms) &&
    property.bedrooms >= 1 &&
    property.bedrooms <= 4 &&
    typeof property.area === "number" &&
    Number.isFinite(property.area) &&
    property.area > 0 &&
    typeof property.price === "string" &&
    typeof property.priceValue === "number" &&
    Number.isFinite(property.priceValue) &&
    property.priceValue > 0 &&
    typeof property.priceLabel === "string" &&
    typeof property.description === "string" &&
    Array.isArray(property.amenities) &&
    property.amenities.every((amenity) => typeof amenity === "string") &&
    Array.isArray(property.gallery) &&
    property.gallery.length > 0 &&
    property.gallery.every((image) => typeof image === "string") &&
    typeof property.tag === "string" &&
    typeof property.image === "string" &&
    typeof property.imageAlt === "string"
  );
}

if (!listings.every(isPropertyListing)) {
  throw new Error("The dummy property data contains an invalid listing.");
}

export const dummyProperties: PropertyListing[] = listings;

export function readSavedProperties(): PropertyListing[] {
  const savedProperties = window.localStorage.getItem(PROPERTY_STORAGE_KEY);

  if (savedProperties === null) {
    return [];
  }

  const parsedProperties: unknown = JSON.parse(savedProperties);

  if (
    !Array.isArray(parsedProperties) ||
    !parsedProperties.every(isPropertyListing)
  ) {
    throw new Error("Saved property data is invalid. Please clear it and try again.");
  }

  return parsedProperties;
}

export function saveProperty(property: PropertyListing): void {
  const savedProperties = readSavedProperties();
  const nextProperties = [
    property,
    ...savedProperties.filter((savedProperty) => savedProperty.id !== property.id),
  ];

  window.localStorage.setItem(
    PROPERTY_STORAGE_KEY,
    JSON.stringify(nextProperties),
  );
}
