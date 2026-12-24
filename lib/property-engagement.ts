import { mapProperty, type PropertyListing } from "@/lib/properties";
import { supabase, type Database } from "@/lib/supabase";
import type {
  PropertyReportReason,
  PropertyReportStatus,
} from "@/lib/property-types";

type SavedPropertyRow =
  Database["public"]["Tables"]["saved_properties"]["Row"];
type PropertyReportRow =
  Database["public"]["Tables"]["property_reports"]["Row"];

export type SavedPropertyReference = Pick<
  SavedPropertyRow,
  "property_id" | "created_at"
>;

export type PropertyReportWithProperty = PropertyReportRow & {
  property: Pick<PropertyListing, "id" | "title" | "city" | "location"> | null;
};

const savedPropertiesRequests = new Map<
  string,
  Promise<SavedPropertyReference[]>
>();
const savedPropertiesByUser = new Map<string, SavedPropertyReference[]>();

function setSavedPropertyCache(
  userId: string,
  references: SavedPropertyReference[],
): void {
  savedPropertiesByUser.set(userId, references);
  savedPropertiesRequests.set(userId, Promise.resolve(references));
}

export function getSavedPropertyReferences(
  userId: string,
): Promise<SavedPropertyReference[]> {
  const cachedRequest = savedPropertiesRequests.get(userId);
  if (cachedRequest) {
    return cachedRequest;
  }

  const request = (async () => {
    const { data, error } = await supabase
      .from("saved_properties")
      .select("property_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      savedPropertiesRequests.delete(userId);
      savedPropertiesByUser.delete(userId);
      throw new Error(`Unable to load saved properties: ${error.message}`);
    }
    savedPropertiesByUser.set(userId, data);
    return data;
  })();

  savedPropertiesRequests.set(userId, request);
  return request;
}

function cacheSavedPropertyReferences(
  userId: string,
  references: SavedPropertyReference[],
): void {
  setSavedPropertyCache(userId, references);
}

export async function insertSavedProperty(
  userId: string,
  propertyId: string,
): Promise<void> {
  const { error } = await supabase.from("saved_properties").insert({
    user_id: userId,
    property_id: propertyId,
  });

  if (error) {
    throw new Error(`Unable to save this property: ${error.message}`);
  }
}

export async function deleteSavedProperty(
  userId: string,
  propertyId: string,
): Promise<void> {
  const { error } = await supabase
    .from("saved_properties")
    .delete()
    .eq("user_id", userId)
    .eq("property_id", propertyId);

  if (error) {
    throw new Error(`Unable to remove this saved property: ${error.message}`);
  }
}

export function updateSavedPropertyReferenceCache(
  userId: string,
  references: SavedPropertyReference[],
): void {
  cacheSavedPropertyReferences(userId, references);
}

export function rollbackSavedPropertyReference(
  userId: string,
  propertyId: string,
  wasSaved: boolean,
  previousReference?: SavedPropertyReference,
): SavedPropertyReference[] {
  const currentReferences = savedPropertiesByUser.get(userId) ?? [];
  const withoutProperty = currentReferences.filter(
    (reference) => reference.property_id !== propertyId,
  );
  const rolledBackReferences = wasSaved && previousReference
    ? [...withoutProperty, previousReference].sort(
        (left, right) =>
          new Date(right.created_at).getTime() -
          new Date(left.created_at).getTime(),
      )
    : withoutProperty;
  setSavedPropertyCache(userId, rolledBackReferences);
  return rolledBackReferences;
}

export async function getPublicSavedProperties(
  propertyIds: string[],
): Promise<PropertyListing[]> {
  if (propertyIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .in("id", propertyIds)
    .eq("listing_status", "active")
    .eq("moderation_status", "approved");

  if (error) {
    throw new Error(`Unable to load saved listings: ${error.message}`);
  }

  return data.map(mapProperty);
}

export async function getSimilarPublicProperties(
  current: PropertyListing,
): Promise<PropertyListing[]> {
  const propertyCategory = current.propertyCategory;
  if (!propertyCategory) {
    return [];
  }

  const queryBase = () =>
    supabase
      .from("properties")
      .select("*")
      .neq("id", current.id)
      .eq("listing_status", "active")
      .eq("moderation_status", "approved")
      .eq("transaction", current.transaction)
      .eq("property_category", propertyCategory);

  const { data: sameCityRows, error: sameCityError } = await queryBase()
    .eq("city", current.city)
    .order("created_at", { ascending: false })
    .limit(8);

  if (sameCityError) {
    throw new Error(`Unable to load similar properties: ${sameCityError.message}`);
  }

  const sameCity = sameCityRows.map(mapProperty);
  let otherCity: PropertyListing[] = [];

  if (sameCity.length < 4) {
    const { data, error } = await queryBase()
      .neq("city", current.city)
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) {
      throw new Error(`Unable to load similar properties: ${error.message}`);
    }
    otherCity = data.map(mapProperty);
  }

  return [...sameCity, ...otherCity]
    .sort((left, right) => {
      const cityRank =
        Number(right.city === current.city) - Number(left.city === current.city);
      if (cityRank !== 0) {
        return cityRank;
      }
      const typeRank =
        Number(right.propertyType === current.propertyType) -
        Number(left.propertyType === current.propertyType);
      if (typeRank !== 0) {
        return typeRank;
      }
      const bedroomDistance =
        Math.abs(left.bedrooms - current.bedrooms) -
        Math.abs(right.bedrooms - current.bedrooms);
      return (
        bedroomDistance ||
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      );
    })
    .slice(0, 4);
}

export async function submitPropertyReport(report: {
  property_id: string;
  reason: PropertyReportReason;
  details: string | null;
  reporter_contact: string | null;
}): Promise<void> {
  const { error } = await supabase.from("property_reports").insert(report);

  if (error) {
    if (error.code === "23505") {
      throw new Error("You have already reported this listing.");
    }
    throw new Error(`Unable to submit this report: ${error.message}`);
  }
}

export async function getPropertyReports(): Promise<
  PropertyReportWithProperty[]
> {
  const { data, error } = await supabase
    .from("property_reports")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load property reports: ${error.message}`);
  }

  const propertyIds = [
    ...new Set(
      data
        .map((report) => report.property_id)
        .filter((id): id is string => id !== null),
    ),
  ];
  const propertiesById = new Map<
    string,
    PropertyReportWithProperty["property"]
  >();

  if (propertyIds.length > 0) {
    const { data: properties, error: propertiesError } = await supabase
      .from("properties")
      .select("id, title, city, location")
      .in("id", propertyIds);

    if (propertiesError) {
      throw new Error(
        `Unable to load reported property details: ${propertiesError.message}`,
      );
    }

    for (const property of properties) {
      propertiesById.set(property.id, property);
    }
  }

  return data.map((report) => ({
    ...report,
    property: report.property_id
      ? propertiesById.get(report.property_id) ?? null
      : null,
  }));
}

export async function updatePropertyReport(
  reportId: string,
  changes: {
    status?: PropertyReportStatus;
    admin_notes?: string | null;
  },
): Promise<PropertyReportRow> {
  const { data, error } = await supabase
    .from("property_reports")
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("id", reportId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Unable to update property report: ${error.message}`);
  }

  return data;
}

export async function deletePropertyReport(reportId: string): Promise<void> {
  const { error } = await supabase
    .from("property_reports")
    .delete()
    .eq("id", reportId);

  if (error) {
    throw new Error(`Unable to delete property report: ${error.message}`);
  }
}
