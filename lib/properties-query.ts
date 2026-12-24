import { mapProperty, type PropertyListing } from "@/lib/properties";
import { supabase } from "@/lib/supabase";
import type {
	Furnishing,
	PostedBy,
	PossessionStatus,
	PropertyCategory,
	PropertyFacing,
	PropertyType,
	PropertyTransaction,
} from "@/lib/property-types";
import {
	COMMERCIAL_PROPERTY_TYPES,
	RESIDENTIAL_PROPERTY_TYPES,
} from "@/lib/property-types";

export const PAGE_SIZE = 12;

export type PropertySort =
	| "newest"
	| "price_asc"
	| "price_desc"
	| "area_desc";

export type PublicPropertyFilters = {
	q?: string;
	transaction?: PropertyTransaction | "";
	category?: PropertyCategory | "";
	type?: PropertyType | PropertyType[] | "";
	city?: string;
	minPrice?: string;
	maxPrice?: string;
	minArea?: string;
	maxArea?: string;
	bhk?: string[];
	furnishing?: Furnishing | "";
	possession?: PossessionStatus | "";
	facing?: PropertyFacing | "";
	postedBy?: PostedBy | "";
	verified?: boolean;
	sort?: PropertySort;
	page?: number;
};

export type PropertyBrowseFilters = {
	q: string;
	transaction: PropertyTransaction | "";
	category: PropertyCategory | "";
	type: PropertyType[];
	city: string;
	minPrice: string;
	maxPrice: string;
	minArea: string;
	maxArea: string;
	bhk: string[];
	furnishing: Furnishing | "";
	possession: PossessionStatus | "";
	facing: PropertyFacing | "";
	postedBy: PostedBy | "";
	verified: boolean;
	sort: PropertySort;
	page: number;
};

const ALLOWED_PROPERTY_TYPES = new Set<PropertyType>([
	...RESIDENTIAL_PROPERTY_TYPES,
	...COMMERCIAL_PROPERTY_TYPES,
]);
const LAND_PROPERTY_TYPES = new Set<PropertyType>([
	"plot",
	"commercial_land",
]);

export function sanitizeSearchTerm(value: string): string {
	return value
		.trim()
		.slice(0, 100)
		.replace(/[,().:"\\%_*]/g, "")
		.trim();
}

export async function getPublicProperties(
	filters: PublicPropertyFilters,
): Promise<{ properties: PropertyListing[]; totalCount: number }> {
	let query = supabase
		.from("properties")
		.select("*", { count: "exact" })
		.eq("listing_status", "active")
		.eq("moderation_status", "approved");

	const searchTerm = sanitizeSearchTerm(filters.q ?? "");
	let searchConditions = "";
	if (searchTerm) {
		const pattern = `%${searchTerm}%`;
		searchConditions = [
			`title.ilike.${pattern}`,
			`city.ilike.${pattern}`,
			`location.ilike.${pattern}`,
			`society_name.ilike.${pattern}`,
			`pincode.ilike.${pattern}`,
		].join(",");
	}

	if (filters.transaction) {
		query = query.eq("transaction", filters.transaction);
	}
	if (filters.category) {
		query = query.eq("property_category", filters.category);
	}
	const requestedTypes = Array.isArray(filters.type)
		? filters.type
		: filters.type
			? [filters.type]
			: [];
	const validTypes = [...new Set(
		requestedTypes.filter((type) => ALLOWED_PROPERTY_TYPES.has(type)),
	)];
	if (validTypes.length === 1) {
		query = query.eq("property_type", validTypes[0]);
	} else if (validTypes.length > 1) {
		query = query.in("property_type", validTypes);
	}

	const city = (filters.city ?? "").trim().replace(/[*%_\\]/g, "");
	if (city) {
		query = query.ilike("city", city);
	}

	const minPrice = Number(filters.minPrice);
	if (filters.minPrice && Number.isFinite(minPrice)) {
		query = query.gte("price_value", minPrice);
	}
	const maxPrice = Number(filters.maxPrice);
	if (filters.maxPrice && Number.isFinite(maxPrice)) {
		query = query.lte("price_value", maxPrice);
	}
	const minArea = Number(filters.minArea);
	if (filters.minArea && Number.isFinite(minArea)) {
		query = query.gte("area", minArea);
	}
	const maxArea = Number(filters.maxArea);
	if (filters.maxArea && Number.isFinite(maxArea)) {
		query = query.lte("area", maxArea);
	}

	const hideBedrooms =
		filters.category === "commercial" ||
		(validTypes.length > 0 &&
			validTypes.every((type) => LAND_PROPERTY_TYPES.has(type)));
	const bhk = hideBedrooms ? [] : (filters.bhk ?? []);
	const exactBedrooms = bhk.filter((bedroom) =>
		["1", "2", "3"].includes(bedroom),
	);
	const includesFourPlus = bhk.includes("4+");
	if (exactBedrooms.length > 0 && includesFourPlus) {
		const bedroomConditions = `bedrooms.in.(${exactBedrooms.join(",")}),bedrooms.gte.4`;
		query = searchConditions
			? query.or(`and(or(${searchConditions}),or(${bedroomConditions}))`)
			: query.or(bedroomConditions);
		searchConditions = "";
	} else if (exactBedrooms.length > 0) {
		query = query.in(
			"bedrooms",
			exactBedrooms.map(Number),
		);
	} else if (includesFourPlus) {
		query = query.gte("bedrooms", 4);
	}
	if (searchConditions) {
		query = query.or(searchConditions);
	}

	if (filters.furnishing) {
		query = query.eq("furnishing", filters.furnishing);
	}
	if (filters.possession) {
		query = query.eq("possession_status", filters.possession);
	}
	if (filters.facing) {
		query = query.eq("facing", filters.facing);
	}
	if (filters.postedBy) {
		query = query.eq("posted_by", filters.postedBy);
	}
	if (filters.verified) {
		query = query.eq("is_verified", true);
	}

	const order =
		filters.sort === "price_asc"
			? { column: "price_value" as const, ascending: true }
			: filters.sort === "price_desc"
				? { column: "price_value" as const, ascending: false }
				: filters.sort === "area_desc"
					? { column: "area" as const, ascending: false }
					: { column: "created_at" as const, ascending: false };
	const requestedPage = Number(filters.page);
	const page =
		Number.isSafeInteger(requestedPage) &&
		requestedPage >= 1 &&
		requestedPage <= Math.floor(Number.MAX_SAFE_INTEGER / PAGE_SIZE)
			? requestedPage
			: 1;
	const from = (page - 1) * PAGE_SIZE;

	const { data, error, count } = await query
		.order(order.column, { ascending: order.ascending })
		.order("id", { ascending: false })
		.range(from, from + PAGE_SIZE - 1);

	if (error) {
		throw new Error(`Unable to search properties: ${error.message}`);
	}

	return {
		properties: data.map(mapProperty),
		totalCount: count ?? 0,
	};
}

export async function getPublicPropertyCities(): Promise<string[]> {
	const { data, error } = await supabase
		.from("properties")
		.select("city")
		.eq("listing_status", "active")
		.eq("moderation_status", "approved")
		.order("city");

	if (error) {
		throw new Error(`Unable to load property cities: ${error.message}`);
	}

	return [...new Set(data.map(({ city }) => city))];
}
