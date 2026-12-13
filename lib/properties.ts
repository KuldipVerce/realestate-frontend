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
		gallery: row.gallery,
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

export async function createProperty(
	property: NewPropertyListing,
): Promise<PropertyListing> {
	const { data, error } = await supabase
		.from("properties")
		.insert({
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
			gallery: property.gallery,
			tag: property.tag,
			image: property.image,
			image_alt: property.imageAlt,
		})
		.select("*")
		.single();

	if (error) {
		throw new Error(`Unable to save property: ${error.message}`);
	}

	return mapProperty(data);
}

export async function uploadPropertyImage(file: File): Promise<string> {
	if (file.size > MAX_PROPERTY_IMAGE_SIZE) {
		throw new Error("Please choose an image that is 10 MB or smaller.");
	}

	const extension = imageExtensions[file.type];
	if (!extension) {
		throw new Error(
			"Use a JPEG, PNG, WebP, GIF, or AVIF image file.",
		);
	}

	const path = `${crypto.randomUUID()}.${extension}`;
	const { data, error } = await supabase.storage
		.from(PROPERTY_IMAGE_BUCKET)
		.upload(path, file, {
			cacheControl: "3600",
			contentType: file.type,
			upsert: false,
		});

	if (error) {
		throw new Error(`Unable to upload property image: ${error.message}`);
	}

	const { data: publicUrlData } = supabase.storage
		.from(PROPERTY_IMAGE_BUCKET)
		.getPublicUrl(data.path);

	return publicUrlData.publicUrl;
}
