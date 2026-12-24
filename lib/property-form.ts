import { calculatePricePerSqft } from "@/lib/property-meta";
import type { NewPropertyListing, PropertyListing } from "@/lib/properties";
import {
  AREA_UNITS,
  COMMERCIAL_BUILDING_PROPERTY_TYPES,
  COMMERCIAL_PROPERTY_TYPES,
  FURNISHING_OPTIONS,
  OWNERSHIP_TYPES,
  POSSESSION_STATUSES,
  POSTED_BY_OPTIONS,
  PROPERTY_AGES,
  PROPERTY_FACINGS,
  RESIDENTIAL_PROPERTY_TYPES,
} from "@/lib/property-types";
import type {
  PropertyCategory,
  PropertyTransaction,
} from "@/lib/property-types";

export type PropertyFormDetails = Pick<
  NewPropertyListing,
  | "transaction"
  | "bedrooms"
  | "area"
  | "price"
  | "priceValue"
  | "priceLabel"
  | "propertyCategory"
  | "propertyType"
  | "societyName"
  | "pincode"
  | "bathrooms"
  | "balconies"
  | "carpetArea"
  | "builtUpArea"
  | "plotArea"
  | "areaUnit"
  | "furnishing"
  | "facing"
  | "floorNumber"
  | "totalFloors"
  | "propertyAge"
  | "possessionStatus"
  | "possessionDate"
  | "availableFrom"
  | "ownershipType"
  | "coveredParking"
  | "openParking"
  | "priceNegotiable"
  | "securityDeposit"
  | "maintenanceCharges"
  | "postedBy"
  | "reraId"
>;

export type PropertyFormResult =
  | { data: PropertyFormDetails }
  | { error: string };

function getValue(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function getOptionalNumber(
  formData: FormData,
  name: string,
  label: string,
  min = 0,
): number | null | string {
  const value = getValue(formData, name);
  if (!value) {
    return null;
  }

  const number = Number(value);
  if (!Number.isFinite(number) || number < min) {
    const requirement =
      min === 0 ? "0 or greater" : `at least ${min}`;
    return `${label} must be ${requirement}.`;
  }
  return number;
}

function getEnumValue<T extends string>(
  value: string,
  values: readonly T[],
): T | null {
  return values.includes(value as T) ? (value as T) : null;
}

function formatPrice(
  price: number,
  transaction: PropertyTransaction,
): string {
  if (transaction === "Rent") {
    return `₹${price.toLocaleString("en-IN")} / mo`;
  }
  if (price >= 10000000) {
    return `₹${(price / 10000000).toFixed(2)} Cr`;
  }
  if (price >= 100000) {
    return `₹${(price / 100000).toFixed(1)} L`;
  }
  return `₹${price.toLocaleString("en-IN")}`;
}

function formatPriceLabel(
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
): string {
  if (property.transaction === "Rent") {
    return "Monthly rent";
  }

  const pricePerSqft = calculatePricePerSqft(property);
  return pricePerSqft === null
    ? "Price details available on request"
    : `₹${Math.round(pricePerSqft).toLocaleString("en-IN")} / sq.ft`;
}

export function getPropertyFormDetails(
  formData: FormData,
): PropertyFormResult {
  const transactionValue = getValue(formData, "transaction");
  if (transactionValue !== "Buy" && transactionValue !== "Rent") {
    return { error: "Select Buy or Rent for this property." };
  }
  const transaction: PropertyTransaction = transactionValue;

  const categoryValue = getValue(formData, "property_category");
  if (categoryValue !== "residential" && categoryValue !== "commercial") {
    return { error: "Select a property category." };
  }
  const propertyCategory: PropertyCategory = categoryValue;
  const propertyTypeValue = getValue(formData, "property_type");
  const validTypes =
    propertyCategory === "residential"
      ? RESIDENTIAL_PROPERTY_TYPES
      : COMMERCIAL_PROPERTY_TYPES;
  const propertyType = getEnumValue(propertyTypeValue, validTypes);
  if (!propertyType) {
    return { error: "Select a property type for this category." };
  }

  const priceValue = Number(getValue(formData, "price"));
  if (
    !Number.isSafeInteger(priceValue) ||
    priceValue <= 0 ||
    priceValue > 9999999999999
  ) {
    return { error: "Enter a valid price greater than 0." };
  }

  const optionalNumberFields = [
    ["bathrooms", "Bathrooms"],
    ["balconies", "Balconies"],
    ["carpet_area", "Carpet area", 0.01],
    ["built_up_area", "Built-up area", 0.01],
    ["plot_area", "Plot area", 0.01],
    ["area", "Other area", 0.01],
    ["floor_number", "Floor number", -3],
    ["total_floors", "Total floors", 1],
    ["covered_parking", "Covered parking"],
    ["open_parking", "Open parking"],
    ["security_deposit", "Security deposit"],
    ["maintenance_charges", "Maintenance charges"],
  ] as const;
  const numbers = new Map<string, number | null>();
  for (const [name, label, min] of optionalNumberFields) {
    const result = getOptionalNumber(formData, name, label, min);
    if (typeof result === "string") {
      return { error: result };
    }
    numbers.set(name, result);
  }

  for (const [name, label, max] of [
    ["bathrooms", "Bathrooms", 30],
    ["balconies", "Balconies", 20],
    ["floor_number", "Floor number", 150],
    ["total_floors", "Total floors", 150],
    ["covered_parking", "Covered parking", 50],
    ["open_parking", "Open parking", 50],
  ] as const) {
    const value = numbers.get(name);
    if (value !== null && value !== undefined) {
      if (!Number.isInteger(value)) {
        return { error: `${label} must be a whole number.` };
      }
      if (value > max) {
        return { error: `${label} cannot be greater than ${max}.` };
      }
    }
  }

  const carpetArea = numbers.get("carpet_area") ?? null;
  const builtUpArea = numbers.get("built_up_area") ?? null;
  const plotArea = numbers.get("plot_area") ?? null;
  const manualArea = numbers.get("area") ?? null;
  const primaryArea =
    carpetArea ?? builtUpArea ?? plotArea ?? manualArea;
  if (primaryArea === null) {
    return {
      error:
        "Enter at least one area: carpet, built-up, plot, or other area.",
    };
  }
  if (primaryArea > 2147483647) {
    return { error: "Area must be within the supported size limit." };
  }

  const areaUnit = getEnumValue(getValue(formData, "area_unit"), AREA_UNITS);
  if (!areaUnit) {
    return { error: "Select an area unit." };
  }

  const isLand =
    propertyType === "plot" || propertyType === "commercial_land";
  const isCommercialBuilding =
    propertyCategory === "commercial" &&
    COMMERCIAL_BUILDING_PROPERTY_TYPES.includes(
      propertyType as (typeof COMMERCIAL_BUILDING_PROPERTY_TYPES)[number],
    );
  const bedrooms = isLand || isCommercialBuilding
    ? 0
    : Number(getValue(formData, "bedrooms"));
  if (
    !Number.isInteger(bedrooms) ||
    (!isLand && !isCommercialBuilding && (bedrooms < 1 || bedrooms > 4))
  ) {
    return { error: "Select a valid number of bedrooms." };
  }

  const pincodeValue = getValue(formData, "pincode");
  if (pincodeValue && !/^[1-9]\d{5}$/.test(pincodeValue)) {
    return { error: "Pincode must be 6 digits and start with 1–9." };
  }

  const floorNumber = numbers.get("floor_number") ?? null;
  const totalFloors = numbers.get("total_floors") ?? null;
  if (
    floorNumber !== null &&
    (totalFloors === null || floorNumber > totalFloors)
  ) {
    return {
      error: "Total floors must be at least the selected floor number.",
    };
  }

  const possessionStatusValue = getValue(formData, "possession_status");
  const possessionStatus = getEnumValue(
    possessionStatusValue,
    POSSESSION_STATUSES,
  );
  if (possessionStatusValue && !possessionStatus) {
    return { error: "Select a valid possession status." };
  }

  const furnishingValue = getValue(formData, "furnishing");
  const facingValue = getValue(formData, "facing");
  const propertyAgeValue = getValue(formData, "property_age");
  const ownershipTypeValue = getValue(formData, "ownership_type");
  const postedByValue = getValue(formData, "posted_by");
  const furnishing = getEnumValue(furnishingValue, FURNISHING_OPTIONS);
  const facing = getEnumValue(facingValue, PROPERTY_FACINGS);
  const propertyAge = getEnumValue(propertyAgeValue, PROPERTY_AGES);
  const ownershipType = getEnumValue(ownershipTypeValue, OWNERSHIP_TYPES);
  const postedBy = getEnumValue(postedByValue, POSTED_BY_OPTIONS);
  if (furnishingValue && !furnishing) {
    return { error: "Select a valid furnishing status." };
  }
  if (facingValue && !facing) {
    return { error: "Select a valid facing direction." };
  }
  if (propertyAgeValue && !propertyAge) {
    return { error: "Select a valid property age." };
  }
  if (ownershipTypeValue && !ownershipType) {
    return { error: "Select a valid ownership type." };
  }
  if (!postedBy) {
    return { error: "Select who posted this property." };
  }

  const possessionDateValue = getValue(formData, "possession_date");
  const availableFromValue = getValue(formData, "available_from");
  const isValidDate = (value: string) => {
    if (!value) {
      return true;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  };
  if (!isValidDate(possessionDateValue) || !isValidDate(availableFromValue)) {
    return { error: "Enter valid property dates." };
  }

  const societyName = getValue(formData, "society_name") || null;
  const reraId = getValue(formData, "rera_id") || null;
  if (societyName && societyName.length > 120) {
    return { error: "Society / building name must be 120 characters or fewer." };
  }
  if (reraId && reraId.length > 100) {
    return { error: "RERA ID must be 100 characters or fewer." };
  }

  const priceNegotiable = formData.get("price_negotiable") === "on";
  const normalizedArea = Math.max(1, Math.round(primaryArea));
  const propertyForPriceLabel = {
    transaction,
    priceValue,
    area: normalizedArea,
    areaUnit,
    carpetArea,
    builtUpArea,
    plotArea,
  };

  return {
    data: {
      transaction,
      bedrooms,
      area: normalizedArea,
      price: formatPrice(priceValue, transaction),
      priceValue,
      priceLabel: formatPriceLabel(propertyForPriceLabel),
      propertyCategory,
      propertyType,
      societyName,
      pincode: pincodeValue || null,
      bathrooms: isLand ? null : numbers.get("bathrooms") ?? null,
      balconies:
        isLand || isCommercialBuilding
          ? null
          : numbers.get("balconies") ?? null,
      carpetArea,
      builtUpArea,
      plotArea,
      areaUnit,
      furnishing: isLand ? null : furnishing,
      facing,
      floorNumber: isLand ? null : floorNumber,
      totalFloors: isLand ? null : totalFloors,
      propertyAge,
      possessionStatus,
      possessionDate:
        possessionStatus === "under_construction" && possessionDateValue
          ? possessionDateValue
          : null,
      availableFrom:
        transaction === "Rent" && availableFromValue
          ? availableFromValue
          : null,
      ownershipType,
      coveredParking: numbers.get("covered_parking") ?? null,
      openParking: numbers.get("open_parking") ?? null,
      priceNegotiable,
      securityDeposit:
        transaction === "Rent"
          ? numbers.get("security_deposit") ?? null
          : null,
      maintenanceCharges:
        transaction === "Rent"
          ? numbers.get("maintenance_charges") ?? null
          : null,
      postedBy,
      reraId,
    },
  };
}
