import { supabase, type Database } from "@/lib/supabase";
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
	PropertyTransaction,
	PropertyType,
} from "@/lib/property-types";

export type { PropertyTransaction } from "@/lib/property-types";

export type PropertyListing = {
	id: string;
	createdAt: string;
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
	propertyCategory: PropertyCategory | null;
	propertyType: PropertyType | null;
	societyName: string | null;
	pincode: string | null;
	bathrooms: number | null;
	balconies: number | null;
	carpetArea: number | null;
	builtUpArea: number | null;
	plotArea: number | null;
	areaUnit: AreaUnit | null;
	furnishing: Furnishing | null;
	facing: PropertyFacing | null;
	floorNumber: number | null;
	totalFloors: number | null;
	propertyAge: PropertyAge | null;
	possessionStatus: PossessionStatus | null;
	possessionDate: string | null;
	availableFrom: string | null;
	ownershipType: OwnershipType | null;
	coveredParking: number | null;
	openParking: number | null;
	priceNegotiable: boolean | null;
	securityDeposit: number | null;
	maintenanceCharges: number | null;
	postedBy: PostedBy | null;
	reraId: string | null;
	listingStatus: ListingStatus;
	moderationStatus: ModerationStatus;
	isVerified: boolean;
	moderationNotes: string | null;
	reviewedAt: string | null;
	reviewedBy: string | null;
	updatedAt: string;
};

export type NewPropertyListing = Omit<
	PropertyListing,
	| "id"
	| "createdAt"
	| "tag"
	| "listingStatus"
	| "moderationStatus"
	| "isVerified"
	| "moderationNotes"
	| "reviewedAt"
	| "reviewedBy"
	| "updatedAt"
>;

export const DEFAULT_PROPERTY_IMAGE =
	"https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85";
export const PROPERTY_IMAGE_BUCKET = "property-images";
export const MAX_PROPERTY_IMAGE_SIZE = 10 * 1024 * 1024;

type PropertyRow = Database["public"]["Tables"]["properties"]["Row"];

const imageExtensions: Record<string, string> = {
	"image/avif": "avif",
	"image/gif": "gif",
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
};

export function mapProperty(row: PropertyRow): PropertyListing {
	const image = row.image;
	const gallery = row.gallery?.filter(Boolean) ?? [];

	return {
		id: row.id,
		createdAt: row.created_at,
		title: row.title,
		city: row.city,
		location: row.location,
		transaction: row.transaction,
		bedrooms: row.bedrooms,
		area: row.area,
		price: row.price,
		priceValue: row.price_value,
		priceLabel: row.price_label,
		description: row.description,
		amenities: row.amenities,
		gallery: gallery.length > 0 ? gallery : image ? [image] : [],
		tag: row.tag,
		image: row.image,
		imageAlt: row.image_alt,
		propertyCategory: row.property_category,
		propertyType: row.property_type,
		societyName: row.society_name,
		pincode: row.pincode,
		bathrooms: row.bathrooms,
		balconies: row.balconies,
		carpetArea: row.carpet_area,
		builtUpArea: row.built_up_area,
		plotArea: row.plot_area,
		areaUnit: row.area_unit,
		furnishing: row.furnishing,
		facing: row.facing,
		floorNumber: row.floor_number,
		totalFloors: row.total_floors,
		propertyAge: row.property_age,
		possessionStatus: row.possession_status,
		possessionDate: row.possession_date,
		availableFrom: row.available_from,
		ownershipType: row.ownership_type,
		coveredParking: row.covered_parking,
		openParking: row.open_parking,
		priceNegotiable: row.price_negotiable,
		securityDeposit: row.security_deposit,
		maintenanceCharges: row.maintenance_charges,
		postedBy: row.posted_by,
		reraId: row.rera_id,
		listingStatus: row.listing_status,
		moderationStatus: row.moderation_status,
		isVerified: row.is_verified,
		moderationNotes: row.moderation_notes,
		reviewedAt: row.reviewed_at,
		reviewedBy: row.reviewed_by,
		updatedAt: row.updated_at,
	};
}

function getPropertyWriteData(property: NewPropertyListing) {
	const gallery =
		property.gallery.filter(Boolean).length > 0
			? property.gallery.filter(Boolean)
			: [property.image];
	const image = gallery[0] ?? property.image;

	return {
		title: property.title,
		city: property.city,
		location: property.location,
		transaction: property.transaction,
		bedrooms: property.bedrooms,
		area: property.area,
		price: property.price,
		price_value: property.priceValue,
		price_label: property.priceLabel,
		description: property.description,
		amenities: property.amenities,
		gallery,
		image,
		image_alt: property.imageAlt,
		property_category: property.propertyCategory,
		property_type: property.propertyType,
		society_name: property.societyName,
		pincode: property.pincode,
		bathrooms: property.bathrooms,
		balconies: property.balconies,
		carpet_area: property.carpetArea,
		built_up_area: property.builtUpArea,
		plot_area: property.plotArea,
		area_unit: property.areaUnit,
		furnishing: property.furnishing,
		facing: property.facing,
		floor_number: property.floorNumber,
		total_floors: property.totalFloors,
		property_age: property.propertyAge,
		possession_status: property.possessionStatus,
		possession_date: property.possessionDate,
		available_from: property.availableFrom,
		ownership_type: property.ownershipType,
		covered_parking: property.coveredParking,
		open_parking: property.openParking,
		price_negotiable: property.priceNegotiable,
		security_deposit: property.securityDeposit,
		maintenance_charges: property.maintenanceCharges,
		posted_by: property.postedBy,
		rera_id: property.reraId,
	};
}

export async function getProperties(): Promise<PropertyListing[]> {
	const { data, error } = await supabase
		.from("properties")
		.select("*")
		.order("created_at", { ascending: false });

	if (error) {
		throw new Error(`Unable to load properties: ${error.message}`);
	}

	return data.map(mapProperty);
}

export async function getPropertiesForModeration(): Promise<PropertyListing[]> {
	const { data, error } = await supabase
		.from("properties")
		.select("*")
		.order("created_at", { ascending: false });

	if (error) {
		throw new Error(
			`Unable to load properties for moderation: ${error.message}`,
		);
	}

	return data.map(mapProperty);
}

export async function getMyProperties(
	userId: string,
): Promise<PropertyListing[]> {
	const { data, error } = await supabase
	  .from("properties")
	  .select("*")
	  .eq("user_id", userId)
	  .order("created_at", { ascending: false });

	if (error) {
	  throw new Error(`Unable to load your properties: ${error.message}`);
	}

	return data.map(mapProperty);
}

export async function getPropertyById(
	id: string,
): Promise<PropertyListing | null> {
	if (
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			id,
		)
	) {
		return null;
	}

	const { data, error } = await supabase
		.from("properties")
		.select("*")
		.eq("id", id)
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to load property: ${error.message}`);
	}

	return data ? mapProperty(data) : null;
}

export async function getOwnedPropertyById(
	id: string,
	userId: string,
): Promise<PropertyListing | null> {
	if (
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
			id,
		)
	) {
		return null;
	}

	const { data, error } = await supabase
		.from("properties")
		.select("*")
		.eq("id", id)
		.eq("user_id", userId)
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to load this property: ${error.message}`);
	}

	return data ? mapProperty(data) : null;
}

export async function createProperty(
	property: NewPropertyListing,
	userId: string,
	listingStatus: ListingStatus,
): Promise<PropertyListing> {
	const { data, error } = await supabase
		.from("properties")
		.insert({
			user_id: userId,
			...getPropertyWriteData(property),
			tag: "New listing",
			listing_status: listingStatus,
			moderation_status: "pending",
			is_verified: false,
			moderation_notes: null,
			reviewed_at: null,
			reviewed_by: null,
		})
		.select("*")
		.single();

	if (error) {
		throw new Error(`Unable to save property: ${error.message}`);
	}

	return mapProperty(data);
}

export async function updateOwnedListingStatus(
	propertyId: string,
	userId: string,
	listingStatus: ListingStatus,
): Promise<PropertyListing> {
	const { data, error } = await supabase
		.from("properties")
		.update({ listing_status: listingStatus })
		.eq("id", propertyId)
		.eq("user_id", userId)
		.select("*")
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to update listing status: ${error.message}`);
	}
	if (!data) {
		throw new Error("This property was not found under your account.");
	}

	return mapProperty(data);
}

export type PropertyModerationChanges = Partial<
	Pick<
		PropertyListing,
		| "moderationStatus"
		| "isVerified"
		| "moderationNotes"
		| "reviewedAt"
		| "reviewedBy"
		| "tag"
	>
>;

export async function updatePropertyModeration(
	propertyId: string,
	changes: PropertyModerationChanges,
): Promise<PropertyListing> {
	const updateData: Database["public"]["Tables"]["properties"]["Update"] = {};
	if (changes.moderationStatus !== undefined) {
		updateData.moderation_status = changes.moderationStatus;
	}
	if (changes.isVerified !== undefined) {
		updateData.is_verified = changes.isVerified;
	}
	if (changes.moderationNotes !== undefined) {
		updateData.moderation_notes = changes.moderationNotes;
	}
	if (changes.reviewedAt !== undefined) {
		updateData.reviewed_at = changes.reviewedAt;
	}
	if (changes.reviewedBy !== undefined) {
		updateData.reviewed_by = changes.reviewedBy;
	}
	if (changes.tag !== undefined) {
		updateData.tag = changes.tag;
	}
	if (Object.keys(updateData).length === 0) {
		throw new Error("At least one moderation change is required.");
	}

	const { data, error } = await supabase
		.from("properties")
		.update(updateData)
		.eq("id", propertyId)
		.select("*")
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to update property moderation: ${error.message}`);
	}
	if (!data) {
		throw new Error("This property was not found or cannot be moderated.");
	}

	return mapProperty(data);
}

export async function deleteModeratedProperty(
	propertyId: string,
): Promise<void> {
	const { data, error } = await supabase
		.from("properties")
		.delete()
		.eq("id", propertyId)
		.select("id")
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to delete property: ${error.message}`);
	}
	if (!data) {
		throw new Error("This property was not found or could not be deleted.");
	}
}

export async function updateProperty(
	id: string,
	userId: string,
	property: NewPropertyListing,
): Promise<PropertyListing> {
	const { data, error } = await supabase
		.from("properties")
		.update(getPropertyWriteData(property))
		.eq("id", id)
		.eq("user_id", userId)
		.select("*")
		.maybeSingle();

	if (error) {
		throw new Error(`Unable to update property: ${error.message}`);
	}

	if (!data) {
		const { data: ownedRow, error: verifyError } = await supabase
			.from("properties")
			.select("id")
			.eq("id", id)
			.eq("user_id", userId)
			.maybeSingle();

		if (verifyError) {
			throw new Error(
				`Unable to verify property ownership after the update was blocked: ${verifyError.message}`,
			);
		}

		if (ownedRow) {
			throw new Error(
				"Supabase found your property but blocked the update. Run supabase/auth-migration.sql in this project's SQL Editor to grant authenticated updates and add the owner-only UPDATE policy.",
			);
		}

		throw new Error(
			"This property was not found under your account, so it cannot be edited.",
		);
	}

	return mapProperty(data);
}

export async function deleteProperty(
	propertyId: string,
	userId: string,
): Promise<void> {
	const { data, error } = await supabase
	  .from("properties")
	  .delete()
	  .eq("id", propertyId)
	  .eq("user_id", userId)
	  .select("id");

	if (error) {
	  throw new Error(`Unable to delete property: ${error.message}`);
	}

	if (data.length === 0) {
	  throw new Error("This property was not found or is not yours to delete.");
	}
}

export async function uploadPropertyImage(
	file: File,
	userId: string,
): Promise<string> {
	if (file.size > MAX_PROPERTY_IMAGE_SIZE) {
		throw new Error("Please choose an image that is 10 MB or smaller.");
	}

	const extension = imageExtensions[file.type];
	if (!extension) {
		throw new Error(
			"Use a JPEG, PNG, WebP, GIF, or AVIF image file.",
		);
	}

	const safeName =
		file.name
			.normalize("NFKD")
			.toLowerCase()
			.replace(/[^a-z0-9._-]+/g, "-")
			.replace(/^[.-]+|[.-]+$/g, "")
			.slice(-80) || `property-image.${extension}`;
	const path = `${userId}/${Date.now()}-${safeName}`;
	const { data, error } = await supabase.storage
		.from(PROPERTY_IMAGE_BUCKET)
		.upload(path, file, {
			cacheControl: "3600",
			contentType: file.type,
			upsert: false,
		});

	if (error) {
		if (error.message.includes("row-level security policy")) {
			throw new Error(
				"Supabase Storage blocked this upload. Run supabase/storage.sql in the project configured by NEXT_PUBLIC_SUPABASE_URL and verify the bucket ID is property-images.",
			);
		}

		throw new Error(`Unable to upload property image: ${error.message}`);
	}

	const { data: publicUrlData } = supabase.storage
		.from(PROPERTY_IMAGE_BUCKET)
		.getPublicUrl(data.path);

	return publicUrlData.publicUrl;
}

export async function deletePropertyImages(
	imageUrls: string[],
	userId: string,
): Promise<void> {
	const publicPathPrefix = `/storage/v1/object/public/${PROPERTY_IMAGE_BUCKET}/`;
	const paths = imageUrls.flatMap((imageUrl) => {
		let parsedUrl: URL;
		try {
			parsedUrl = new URL(imageUrl);
		} catch {
			return [];
		}

		const pathStart = parsedUrl.pathname.indexOf(publicPathPrefix);
		if (pathStart === -1) {
			return [];
		}

		const objectPath = decodeURIComponent(
			parsedUrl.pathname.slice(pathStart + publicPathPrefix.length),
		);
		if (objectPath.split("/")[0] !== userId) {
			throw new Error(
				"Refusing to delete an image outside your Storage folder.",
			);
		}

		return [objectPath];
	});

	if (paths.length === 0) {
		return;
	}

	const { error } = await supabase.storage
		.from(PROPERTY_IMAGE_BUCKET)
		.remove(paths);

	if (error) {
		throw new Error(`Unable to remove old property images: ${error.message}`);
	}
}
