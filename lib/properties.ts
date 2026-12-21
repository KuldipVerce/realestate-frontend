import { supabase, type Database } from "@/lib/supabase";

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

export type NewPropertyListing = Omit<PropertyListing, "id">;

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

function mapProperty(row: PropertyRow): PropertyListing {
	const image = row.image;
	const gallery = row.gallery?.filter(Boolean) ?? [];

	return {
		id: row.id,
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
): Promise<PropertyListing> {
	const gallery =
		property.gallery.filter(Boolean).length > 0
			? property.gallery.filter(Boolean)
			: [property.image];
	const image = gallery[0] ?? property.image;
	const { data, error } = await supabase
		.from("properties")
		.insert({
			user_id: userId,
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
			tag: property.tag,
			image,
			image_alt: property.imageAlt,
		})
		.select("*")
		.single();

	if (error) {
		throw new Error(`Unable to save property: ${error.message}`);
	}

	return mapProperty(data);
}

export async function updateProperty(
	id: string,
	userId: string,
	property: NewPropertyListing,
): Promise<PropertyListing> {
	const gallery =
		property.gallery.filter(Boolean).length > 0
			? property.gallery.filter(Boolean)
			: [property.image];
	const image = gallery[0] ?? property.image;
	const { data, error } = await supabase
		.from("properties")
		.update({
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
			tag: property.tag,
			image,
			image_alt: property.imageAlt,
		})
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
