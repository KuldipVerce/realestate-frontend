"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
	ArrowRight,
	Home,
	MapPin,
	RotateCcw,
	Search,
	Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import PropertyBadges from "@/components/property-badges";
import SiteHeader from "@/components/site-header";
import {
	FACING_LABELS,
	FURNISHING_LABELS,
	POSTED_BY_LABELS,
	POSSESSION_STATUS_LABELS,
	PROPERTY_CATEGORY_LABELS,
	PROPERTY_TYPE_LABELS,
	formatArea,
	formatPricePerSqft,
} from "@/lib/property-meta";
import {
	getPublicProperties,
	getPublicPropertyCities,
	PAGE_SIZE,
	sanitizeSearchTerm,
	type PropertySort,
	type PublicPropertyFilters,
} from "@/lib/properties-query";
import {
	COMMERCIAL_PROPERTY_TYPES,
	FURNISHING_OPTIONS,
	POSTED_BY_OPTIONS,
	POSSESSION_STATUSES,
	PROPERTY_CATEGORIES,
	PROPERTY_FACINGS,
	RESIDENTIAL_PROPERTY_TYPES,
	type PropertyCategory,
	type PropertyType,
} from "@/lib/property-types";

type BrowseFilters = PublicPropertyFilters & {
	q: string;
	transaction: "" | "Buy" | "Rent";
	category: PropertyCategory | "";
	type: PropertyType | "";
	city: string;
	minPrice: string;
	maxPrice: string;
	minArea: string;
	maxArea: string;
	bhk: string[];
	furnishing: (typeof FURNISHING_OPTIONS)[number] | "";
	possession: (typeof POSSESSION_STATUSES)[number] | "";
	facing: (typeof PROPERTY_FACINGS)[number] | "";
	postedBy: (typeof POSTED_BY_OPTIONS)[number] | "";
	verified: boolean;
	sort: PropertySort;
	page: number;
};

const SORT_OPTIONS: { value: PropertySort; label: string }[] = [
	{ value: "newest", label: "Newest" },
	{ value: "price_asc", label: "Price: low to high" },
	{ value: "price_desc", label: "Price: high to low" },
	{ value: "area_desc", label: "Largest area" },
];

const RESIDENTIAL_TYPES = new Set<string>(RESIDENTIAL_PROPERTY_TYPES);
const COMMERCIAL_TYPES = new Set<string>(COMMERCIAL_PROPERTY_TYPES);
const ALL_TYPES = [...RESIDENTIAL_PROPERTY_TYPES, ...COMMERCIAL_PROPERTY_TYPES];

function getSingleValue<T extends string>(
	value: string | null,
	values: readonly T[],
): T | "" {
	return values.find((candidate) => candidate === value) ?? "";
}

function getNumberParam(value: string | null): string {
	if (!value) return "";
	const number = Number(value);
	return Number.isFinite(number) && number >= 0 ? value : "";
}

function parseFilters(params: URLSearchParams): BrowseFilters {
	const category = getSingleValue(params.get("category"), PROPERTY_CATEGORIES);
	const selectedType = getSingleValue(params.get("type"), ALL_TYPES);
	const type =
		(category === "residential" && !RESIDENTIAL_TYPES.has(selectedType)) ||
		(category === "commercial" && !COMMERCIAL_TYPES.has(selectedType))
			? ""
			: selectedType;
	const pageValue = Number(params.get("page"));
	const page =
		Number.isSafeInteger(pageValue) && pageValue >= 1 ? pageValue : 1;
	const rawBhk = (params.get("bhk") ?? "").split(",");
	const bhk = ["1", "2", "3", "4+"].filter((value) =>
		rawBhk.includes(value),
	);
	const hiddenBhk =
		category === "commercial" ||
		type === "plot" ||
		type === "commercial_land";

	return {
		q: sanitizeSearchTerm(params.get("q") ?? ""),
		transaction: getSingleValue(params.get("transaction"), ["Buy", "Rent"]),
		category,
		type,
		city: params.get("city")?.trim() ?? "",
		minPrice: getNumberParam(params.get("minPrice")),
		maxPrice: getNumberParam(params.get("maxPrice")),
		minArea: getNumberParam(params.get("minArea")),
		maxArea: getNumberParam(params.get("maxArea")),
		bhk: hiddenBhk ? [] : bhk,
		furnishing: getSingleValue(params.get("furnishing"), FURNISHING_OPTIONS),
		possession: getSingleValue(params.get("possession"), POSSESSION_STATUSES),
		facing: getSingleValue(params.get("facing"), PROPERTY_FACINGS),
		postedBy: getSingleValue(params.get("postedBy"), POSTED_BY_OPTIONS),
		verified: params.get("verified") === "true",
		sort: getSingleValue(params.get("sort"), [
			"newest",
			"price_asc",
			"price_desc",
			"area_desc",
		]) || "newest",
		page,
	};
}

function ListingSkeletons() {
	return (
		<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 6 }, (_, index) => (
				<div
					key={index}
					className="h-[370px] animate-pulse rounded-[18px] border border-[#e9edea] bg-white"
				>
					<div className="h-48 rounded-t-[18px] bg-[#e6ebe7]" />
					<div className="space-y-3 p-5">
						<div className="h-6 w-1/3 rounded bg-[#e6ebe7]" />
						<div className="h-4 w-3/4 rounded bg-[#edf0ed]" />
						<div className="h-4 w-1/2 rounded bg-[#edf0ed]" />
					</div>
				</div>
			))}
		</div>
	);
}

export default function PropertyBrowse() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const searchString = searchParams.toString();
	const filters = useMemo(
		() => parseFilters(new URLSearchParams(searchString)),
		[searchString],
	);
	const [debouncedQuery, setDebouncedQuery] = useState(filters.q);
	const [properties, setProperties] = useState<
		Awaited<ReturnType<typeof getPublicProperties>>["properties"]
	>([]);
	const [totalCount, setTotalCount] = useState(0);
	const [cities, setCities] = useState<string[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [cityError, setCityError] = useState("");
	const [retryKey, setRetryKey] = useState(0);

	const updateUrl = useCallback(
		(changes: Record<string, string | undefined>, resetPage = true) => {
			const params = new URLSearchParams(searchString);
			for (const [key, value] of Object.entries(changes)) {
				if (
					!value ||
					(key === "sort" && value === "newest") ||
					(key === "page" && value === "1")
				) {
					params.delete(key);
				} else {
					params.set(key, value);
				}
			}
			if (resetPage && !("page" in changes)) {
				params.delete("page");
			}
			const query = params.toString();
			router.replace(query ? `${pathname}?${query}` : pathname, {
				scroll: false,
			});
		},
		[pathname, router, searchString],
	);

	useEffect(() => {
		const timeout = window.setTimeout(
			() => setDebouncedQuery(filters.q),
			350,
		);
		return () => window.clearTimeout(timeout);
	}, [filters.q]);

	const queryFilters = useMemo(
		() => ({ ...filters, q: debouncedQuery }),
		[filters, debouncedQuery],
	);

	useEffect(() => {
		let current = true;
		setIsLoading(true);
		setLoadError("");

		void getPublicProperties(queryFilters)
			.then(({ properties: results, totalCount: count }) => {
				if (current) {
					setProperties(results);
					setTotalCount(count);
				}
			})
			.catch((error: unknown) => {
				if (current) {
					setLoadError(
						error instanceof Error
							? error.message
							: "Unable to load properties.",
					);
				}
			})
			.finally(() => {
				if (current) setIsLoading(false);
			});

		return () => {
			current = false;
		};
	}, [queryFilters, retryKey]);

	useEffect(() => {
		let current = true;
		setCityError("");
		void getPublicPropertyCities()
			.then((result) => {
				if (current) setCities(result);
			})
			.catch((error: unknown) => {
				if (current) {
					setCityError(
						error instanceof Error
							? error.message
							: "Unable to load property cities.",
					);
				}
			});
		return () => {
			current = false;
		};
	}, [retryKey]);

	const totalPages = Math.ceil(totalCount / PAGE_SIZE);
	useEffect(() => {
		if (totalPages > 0 && filters.page > totalPages) {
			updateUrl({ page: String(totalPages) }, false);
		} else if (totalPages === 0 && filters.page !== 1) {
			updateUrl({ page: "1" }, false);
		}
	}, [filters.page, totalPages, updateUrl]);

	const showBhk =
		filters.category !== "commercial" &&
		filters.type !== "plot" &&
		filters.type !== "commercial_land";
	const typeOptions =
		filters.category === "residential"
			? RESIDENTIAL_PROPERTY_TYPES
			: filters.category === "commercial"
				? COMMERCIAL_PROPERTY_TYPES
				: ALL_TYPES;
	const hasActiveFilters = Boolean(
		filters.q ||
			filters.transaction ||
			filters.category ||
			filters.type ||
			filters.city ||
			filters.minPrice ||
			filters.maxPrice ||
			filters.minArea ||
			filters.maxArea ||
			filters.bhk.length ||
			filters.furnishing ||
			filters.possession ||
			filters.facing ||
			filters.postedBy ||
				filters.verified ||
				filters.sort !== "newest",
	);

	function updateFilter(key: string, value: string | undefined) {
		const changes: Record<string, string | undefined> = { [key]: value };
		const nextCategory =
			key === "category"
				? (value as PropertyCategory | undefined) ?? ""
				: filters.category;
		const nextType =
			key === "type" ? (value as PropertyType | undefined) ?? "" : filters.type;
		if (
			key === "category" &&
			((value === "residential" && nextType && !RESIDENTIAL_TYPES.has(nextType)) ||
				(value === "commercial" && nextType && !COMMERCIAL_TYPES.has(nextType)))
		) {
			changes.type = undefined;
		}
		if (
			(key === "category" &&
				(value === "commercial" || nextType === "plot" || nextType === "commercial_land")) ||
			(key === "type" &&
				(value === "plot" || value === "commercial_land" || nextCategory === "commercial"))
		) {
			changes.bhk = undefined;
		}
		if (key === "transaction") {
			changes.minPrice = undefined;
			changes.maxPrice = undefined;
		}
		updateUrl(changes);
	}

	function toggleBhk(value: string) {
		const selected = filters.bhk.includes(value)
			? filters.bhk.filter((bedroom) => bedroom !== value)
			: [...filters.bhk, value];
		updateUrl({ bhk: selected.length ? selected.join(",") : undefined });
	}

	function removeFilter(key: string, value?: string) {
		if (key === "bhk" && value) {
			const selected = filters.bhk.filter((bedroom) => bedroom !== value);
			updateUrl({ bhk: selected.length ? selected.join(",") : undefined });
			return;
		}
		updateUrl({ [key]: undefined });
	}

	function clearAllFilters() {
		router.replace(pathname, { scroll: false });
	}

	function goToPage(page: number) {
		updateUrl({ page: String(page) }, false);
		window.requestAnimationFrame(() => {
			document
				.getElementById("featured-properties")
				?.scrollIntoView({ behavior: "smooth", block: "start" });
		});
	}

	function handleSearch(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		document
			.getElementById("featured-properties")
			?.scrollIntoView({ behavior: "smooth", block: "start" });
	}

	const firstResult = totalCount === 0 ? 0 : (filters.page - 1) * PAGE_SIZE + 1;
	const lastResult = Math.min(filters.page * PAGE_SIZE, totalCount);
	const visiblePages = [...new Set(
		[1, filters.page - 2, filters.page - 1, filters.page, filters.page + 1, filters.page + 2, totalPages]
			.filter((page) => page >= 1 && page <= totalPages),
	)].sort((left, right) => left - right);

	const filterChips: { key: string; label: string; value?: string }[] = [];
	if (filters.q) filterChips.push({ key: "q", label: `Search: ${filters.q}` });
	if (filters.transaction) {
		filterChips.push({ key: "transaction", label: filters.transaction });
	}
	if (filters.category) {
		filterChips.push({
			key: "category",
			label: PROPERTY_CATEGORY_LABELS[filters.category],
		});
	}
	if (filters.type) {
		filterChips.push({
			key: "type",
			label: PROPERTY_TYPE_LABELS[filters.type],
		});
	}
	if (filters.city) filterChips.push({ key: "city", label: filters.city });
	if (filters.minPrice) {
		filterChips.push({
			key: "minPrice",
			label: `Min ₹${Number(filters.minPrice).toLocaleString("en-IN")}`,
		});
	}
	if (filters.maxPrice) {
		filterChips.push({
			key: "maxPrice",
			label: `Max ₹${Number(filters.maxPrice).toLocaleString("en-IN")}`,
		});
	}
	if (filters.minArea) {
		filterChips.push({ key: "minArea", label: `Min ${filters.minArea} sq.ft` });
	}
	if (filters.maxArea) {
		filterChips.push({ key: "maxArea", label: `Max ${filters.maxArea} sq.ft` });
	}
	for (const bedroom of filters.bhk) {
		filterChips.push({ key: "bhk", value: bedroom, label: `${bedroom} BHK` });
	}
	if (filters.furnishing) {
		filterChips.push({
			key: "furnishing",
			label: FURNISHING_LABELS[filters.furnishing],
		});
	}
	if (filters.possession) {
		filterChips.push({
			key: "possession",
			label: POSSESSION_STATUS_LABELS[filters.possession],
		});
	}
	if (filters.facing) {
		filterChips.push({ key: "facing", label: FACING_LABELS[filters.facing] });
	}
	if (filters.postedBy) {
		filterChips.push({
			key: "postedBy",
			label: POSTED_BY_LABELS[filters.postedBy],
		});
	}
	if (filters.verified) {
		filterChips.push({ key: "verified", label: "Verified" });
	}
	if (filters.sort !== "newest") {
		filterChips.push({
			key: "sort",
			label: `Sort: ${SORT_OPTIONS.find(({ value }) => value === filters.sort)?.label ?? filters.sort}`,
		});
	}

	const pricePresets =
		filters.transaction === "Rent"
			? [
					{ label: "₹15k", value: "15000" },
					{ label: "₹30k", value: "30000" },
					{ label: "₹50k", value: "50000" },
					{ label: "₹1L", value: "100000" },
				]
			: [
					{ label: "₹25L", value: "2500000" },
					{ label: "₹50L", value: "5000000" },
					{ label: "₹1 Cr", value: "10000000" },
					{ label: "₹2 Cr", value: "20000000" },
					{ label: "₹5 Cr", value: "50000000" },
				];

	return (
		<main className="min-h-screen bg-[#f7f9f7]">
			<SiteHeader />
			<section className="bg-[#193d32] text-white">
				<div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 sm:py-16">
					<div className="max-w-[680px]">
						<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[1.4px] text-[#d3e2d5]">
							<Home size={14} />
							A better way to find home
						</div>
						<h1 className="text-[40px] font-semibold leading-tight tracking-[-2px] sm:text-[56px]">
							Find a place to call home.
						</h1>
						<p className="mt-4 max-w-[510px] text-sm leading-7 text-[#d0ddd5] sm:text-base">
							Explore thoughtfully selected homes for sale and rent
							across India.
						</p>
					</div>
					<form
						onSubmit={handleSearch}
						className="mt-8 flex max-w-[760px] flex-col gap-3 rounded-2xl bg-white p-3 text-[#1d2925] shadow-xl sm:flex-row sm:p-2"
					>
						<label className="flex min-h-12 flex-1 items-center gap-3 px-3">
							<Search size={18} className="text-[#658271]" />
							<input
								type="search"
								aria-label="Search properties"
								placeholder="Search homes, neighbourhoods, societies or pincode"
								value={filters.q}
								onChange={(event) =>
									updateFilter(
										"q",
										sanitizeSearchTerm(event.target.value) || undefined,
									)
								}
								className="w-full bg-transparent text-sm outline-none placeholder:text-[#89938d]"
							/>
						</label>
						<button
							type="submit"
							className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32]"
						>
							<Search size={16} />
							Search homes
						</button>
					</form>
				</div>
			</section>

			<section
				id="featured-properties"
				className="mx-auto max-w-[1320px] scroll-mt-6 px-5 pb-20 pt-10 sm:px-8 sm:pt-14"
			>
				<div className="mb-6 flex flex-wrap items-end justify-between gap-4">
					<div>
						<p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-[#688573]">
							Property search
						</p>
						<h2 className="text-[28px] font-semibold tracking-[-1.2px] text-[#1d2925] sm:text-[34px]">
							Find your next property
						</h2>
					</div>
					<label className="flex items-center gap-2 text-sm font-medium text-[#68736d]">
						Sort by
						<select
							aria-label="Sort properties"
							value={filters.sort}
							onChange={(event) =>
								updateFilter("sort", event.target.value)
							}
							className="rounded-lg border border-[#dce6de] bg-white px-3 py-2 text-sm text-[#25332d] outline-none focus:border-[#668b72]"
						>
							{SORT_OPTIONS.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</select>
					</label>
				</div>

				<div className="mb-6 rounded-2xl border border-[#e4eae5] bg-white p-4 shadow-sm sm:p-5">
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<label className="text-xs font-semibold text-[#68736d]">
							Transaction
							<select
								value={filters.transaction}
								onChange={(event) =>
									updateFilter("transaction", event.target.value || undefined)
								}
								className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d] outline-none"
							>
								<option value="">Buy or rent</option>
								<option value="Buy">Buy</option>
								<option value="Rent">Rent</option>
							</select>
						</label>
						<label className="text-xs font-semibold text-[#68736d]">
							Category
							<select
								value={filters.category}
								onChange={(event) =>
									updateFilter("category", event.target.value || undefined)
								}
								className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d] outline-none"
							>
								<option value="">All categories</option>
								{PROPERTY_CATEGORIES.map((category) => (
									<option key={category} value={category}>
										{PROPERTY_CATEGORY_LABELS[category]}
									</option>
								))}
							</select>
						</label>
						<label className="text-xs font-semibold text-[#68736d]">
							Property type
							<select
								value={filters.type}
								onChange={(event) =>
									updateFilter("type", event.target.value || undefined)
								}
								className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d] outline-none"
							>
								<option value="">All types</option>
								{typeOptions.map((type) => (
									<option key={type} value={type}>
										{PROPERTY_TYPE_LABELS[type]}
									</option>
								))}
							</select>
						</label>
						<label className="text-xs font-semibold text-[#68736d]">
							City
							<select
								value={filters.city}
								onChange={(event) =>
									updateFilter("city", event.target.value || undefined)
								}
								className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d] outline-none"
							>
								<option value="">All cities</option>
								{cities.map((city) => (
									<option key={city} value={city}>
										{city}
									</option>
								))}
							</select>
						</label>
					</div>

					<div className="mt-5 grid gap-5 border-t border-[#edf0ed] pt-5 lg:grid-cols-2">
						<div>
							<div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#68736d]">
								<Wallet size={14} />
								Budget (₹)
							</div>
							<div className="flex flex-wrap gap-2">
								{pricePresets.map((preset) => (
									<button
										key={preset.value}
										type="button"
										onClick={() =>
											updateUrl({ minPrice: preset.value })
										}
										className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
											filters.minPrice === preset.value
												? "border-[#315d4c] bg-[#eff5f0] text-[#315d4c]"
												: "border-[#dce6de] text-[#68736d] hover:bg-[#f4f8f5]"
										}`}
									>
										{preset.label}
									</button>
								))}
							</div>
							<div className="mt-3 grid grid-cols-2 gap-3">
								<input
									aria-label="Minimum price in rupees"
									type="number"
									min="0"
									placeholder="Min price"
									value={filters.minPrice}
									onChange={(event) =>
										updateFilter("minPrice", event.target.value || undefined)
									}
									className="rounded-lg border border-[#dce6de] px-3 py-2 text-sm outline-none"
								/>
								<input
									aria-label="Maximum price in rupees"
									type="number"
									min="0"
									placeholder="Max price"
									value={filters.maxPrice}
									onChange={(event) =>
										updateFilter("maxPrice", event.target.value || undefined)
									}
									className="rounded-lg border border-[#dce6de] px-3 py-2 text-sm outline-none"
								/>
							</div>
						</div>
						<div>
							<div className="mb-2 text-xs font-semibold text-[#68736d]">
								Area (sq.ft)
							</div>
							<div className="grid grid-cols-2 gap-3">
								<input
									aria-label="Minimum area in square feet"
									type="number"
									min="0"
									placeholder="Min area"
									value={filters.minArea}
									onChange={(event) =>
										updateFilter("minArea", event.target.value || undefined)
									}
									className="rounded-lg border border-[#dce6de] px-3 py-2 text-sm outline-none"
								/>
								<input
									aria-label="Maximum area in square feet"
									type="number"
									min="0"
									placeholder="Max area"
									value={filters.maxArea}
									onChange={(event) =>
										updateFilter("maxArea", event.target.value || undefined)
									}
									className="rounded-lg border border-[#dce6de] px-3 py-2 text-sm outline-none"
								/>
							</div>
							{showBhk && (
								<div className="mt-4">
									<p className="mb-2 text-xs font-semibold text-[#68736d]">
										Bedrooms
									</p>
									<div className="flex flex-wrap gap-2">
										{["1", "2", "3", "4+"].map((bedroom) => (
											<button
												key={bedroom}
												type="button"
												aria-pressed={filters.bhk.includes(bedroom)}
												onClick={() => toggleBhk(bedroom)}
												className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
													filters.bhk.includes(bedroom)
														? "border-[#315d4c] bg-[#eff5f0] text-[#315d4c]"
														: "border-[#dce6de] text-[#68736d] hover:bg-[#f4f8f5]"
												}`}
											>
												{bedroom} BHK
											</button>
										))}
									</div>
								</div>
							)}
						</div>
					</div>

					<details className="mt-5 border-t border-[#edf0ed] pt-4">
						<summary className="cursor-pointer text-sm font-semibold text-[#315d4c]">
							More filters
						</summary>
						<div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
							<label className="text-xs font-semibold text-[#68736d]">
								Furnishing
								<select
									value={filters.furnishing}
									onChange={(event) =>
										updateFilter("furnishing", event.target.value || undefined)
									}
									className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d]"
								>
									<option value="">Any</option>
									{FURNISHING_OPTIONS.map((option) => (
										<option key={option} value={option}>
											{FURNISHING_LABELS[option]}
										</option>
									))}
								</select>
							</label>
							<label className="text-xs font-semibold text-[#68736d]">
								Possession
								<select
									value={filters.possession}
									onChange={(event) =>
										updateFilter("possession", event.target.value || undefined)
									}
									className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d]"
								>
									<option value="">Any</option>
									{POSSESSION_STATUSES.map((option) => (
										<option key={option} value={option}>
											{POSSESSION_STATUS_LABELS[option]}
										</option>
									))}
								</select>
							</label>
							<label className="text-xs font-semibold text-[#68736d]">
								Facing
								<select
									value={filters.facing}
									onChange={(event) =>
										updateFilter("facing", event.target.value || undefined)
									}
									className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d]"
								>
									<option value="">Any</option>
									{PROPERTY_FACINGS.map((option) => (
										<option key={option} value={option}>
											{FACING_LABELS[option]}
										</option>
									))}
								</select>
							</label>
							<label className="text-xs font-semibold text-[#68736d]">
								Posted by
								<select
									value={filters.postedBy}
									onChange={(event) =>
										updateFilter("postedBy", event.target.value || undefined)
									}
									className="mt-1.5 w-full rounded-lg border border-[#dce6de] bg-white px-3 py-2.5 text-sm text-[#25332d]"
								>
									<option value="">Any</option>
									{POSTED_BY_OPTIONS.map((option) => (
										<option key={option} value={option}>
											{POSTED_BY_LABELS[option]}
										</option>
									))}
								</select>
							</label>
							<label className="flex items-center gap-2 text-sm font-medium text-[#46544c] sm:col-span-2 lg:col-span-4">
								<input
									type="checkbox"
									checked={filters.verified}
									onChange={(event) =>
										updateFilter(
											"verified",
											event.target.checked ? "true" : undefined,
										)
									}
									className="h-4 w-4 accent-[#315d4c]"
								/>
								Verified listings only
							</label>
						</div>
					</details>
				</div>

				<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
					<p className="text-sm text-[#78827d]" aria-live="polite">
						{isLoading
							? "Searching properties..."
							: totalCount === 0
								? "0 properties found"
								: `Showing ${firstResult}–${lastResult} of ${totalCount} properties`}
					</p>
					{hasActiveFilters && (
						<button
							type="button"
							onClick={clearAllFilters}
							className="inline-flex items-center gap-2 rounded-lg border border-[#dce6de] bg-white px-3 py-2 text-xs font-semibold text-[#315d4c] transition hover:border-[#315d4c] hover:bg-[#f4f8f5]"
						>
							<RotateCcw size={14} />
							Clear all filters
						</button>
					)}
				</div>

				{filterChips.length > 0 && (
					<div className="mb-5 flex flex-wrap gap-2" aria-label="Active filters">
						{filterChips.map((chip) => (
							<button
								key={`${chip.key}-${chip.value ?? chip.label}`}
								type="button"
								onClick={() => removeFilter(chip.key, chip.value)}
								className="inline-flex items-center gap-2 rounded-full border border-[#dce6de] bg-white px-3 py-1.5 text-xs font-medium text-[#315d4c] hover:bg-[#f4f8f5]"
								aria-label={`Remove filter ${chip.label}`}
							>
								{chip.label}
								<span aria-hidden="true">×</span>
							</button>
						))}
					</div>
				)}

				{(loadError || cityError) && (
					<div
						role="alert"
						className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
					>
						<span>{loadError || cityError}</span>
						<button
							type="button"
							onClick={() => setRetryKey((current) => current + 1)}
							className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold hover:bg-red-100"
						>
							Retry
						</button>
					</div>
				)}

				{isLoading ? (
					<ListingSkeletons />
				) : loadError ? null : properties.length > 0 ? (
					<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{properties.map((listing, index) => {
							const coverPhoto = listing.gallery[0] || listing.image;
							const priceCaption =
								listing.transaction === "Rent"
									? "Monthly rent"
									: formatPricePerSqft(listing);
							return (
								<article
									key={listing.id}
									className="group overflow-hidden rounded-[18px] border border-[#e9edea] bg-white shadow-[0_2px_8px_rgba(25,48,37,0.025)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_36px_rgba(25,48,37,0.1)]"
								>
									<div className="relative aspect-[16/10] overflow-hidden bg-[#e8ede8]">
										<Image
											src={coverPhoto}
											alt={listing.imageAlt}
											fill
											unoptimized={!coverPhoto.startsWith("https://images.unsplash.com/")}
											loading={index === 0 ? "eager" : "lazy"}
											sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
											className="object-cover transition duration-500 group-hover:scale-[1.035]"
										/>
										<span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#315d4c] shadow-sm">
											{listing.tag}
										</span>
										<span className="absolute right-4 top-4 rounded-full bg-[#1d2925]/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm">
											For {listing.transaction}
										</span>
									</div>
									<div className="p-5">
										<div className="flex items-start justify-between gap-3">
											<div>
												<p className="text-[21px] font-bold tracking-[-0.7px] text-[#1d2925]">
													{listing.price}
												</p>
												{priceCaption && (
													<p className="mt-1 text-[12px] text-[#818a85]">
														{priceCaption}
													</p>
												)}
											</div>
											{listing.bedrooms > 0 && (
												<span className="rounded-lg bg-[#f1f5f1] px-2.5 py-1.5 text-[11px] font-semibold text-[#436b56]">
													{listing.bedrooms} BHK
												</span>
											)}
										</div>
										<h3 className="mt-4 truncate text-[14px] font-semibold text-[#2c3933]">
											{listing.title}
										</h3>
										<p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#818a85]">
											<MapPin size={13} className="shrink-0 text-[#779080]" />
											<span className="truncate">
												{listing.location}, {listing.city}
											</span>
										</p>
										<div className="mt-3">
											<PropertyBadges property={listing} />
										</div>
										<div className="my-4 border-t border-[#edf0ed]" />
										<div className="flex items-center justify-between">
											<span className="text-[12px] font-medium text-[#68736d]">
												{formatArea(listing.area, listing.areaUnit)}
											</span>
											<Link
												href={`/property/${listing.id}`}
												className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce6de] px-3.5 py-2 text-[12px] font-semibold text-[#315d4c] transition hover:border-[#315d4c] hover:bg-[#f4f8f5]"
											>
												View Details
												<ArrowRight size={14} />
											</Link>
										</div>
									</div>
								</article>
							);
						})}
					</div>
				) : (
					<div className="rounded-2xl border border-dashed border-[#d9e1db] bg-white px-6 py-14 text-center">
						<p className="text-base font-semibold text-[#2c3933]">
							No properties found
						</p>
						<p className="mt-2 text-sm text-[#78827d]">
							Try changing your search or clearing filters to see available
							properties.
						</p>
						{hasActiveFilters && (
							<button
								type="button"
								onClick={clearAllFilters}
								className="mt-5 text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
							>
								Clear all filters
							</button>
						)}
					</div>
				)}

				{!isLoading && !loadError && totalPages > 1 && (
					<nav
						aria-label="Property results pages"
						className="mt-8 flex flex-wrap items-center justify-center gap-2"
					>
						<button
							type="button"
							disabled={filters.page <= 1}
							onClick={() => goToPage(filters.page - 1)}
							className="rounded-lg border border-[#dce6de] bg-white px-3 py-2 text-sm font-semibold text-[#315d4c] disabled:cursor-not-allowed disabled:opacity-40"
						>
							Previous
						</button>
						{visiblePages.map((page, index) => (
							<span key={page} className="flex items-center gap-2">
								{index > 0 && visiblePages[index - 1] < page - 1 && (
									<span className="px-1 text-sm text-[#78827d]">…</span>
								)}
								<button
									type="button"
									aria-current={filters.page === page ? "page" : undefined}
									onClick={() => goToPage(page)}
									className={`h-9 min-w-9 rounded-lg border px-3 text-sm font-semibold ${
										filters.page === page
											? "border-[#315d4c] bg-[#315d4c] text-white"
											: "border-[#dce6de] bg-white text-[#315d4c]"
									}`}
								>
									{page}
								</button>
							</span>
						))}
						<button
							type="button"
							disabled={filters.page >= totalPages}
							onClick={() => goToPage(filters.page + 1)}
							className="rounded-lg border border-[#dce6de] bg-white px-3 py-2 text-sm font-semibold text-[#315d4c] disabled:cursor-not-allowed disabled:opacity-40"
						>
							Next
						</button>
					</nav>
				)}
			</section>

			<footer className="border-t border-[#e8ece8] bg-white">
				<div className="mx-auto flex max-w-[1320px] flex-col gap-3 px-5 py-6 text-xs text-[#78827d] sm:flex-row sm:items-center sm:justify-between sm:px-8">
					<span className="font-semibold tracking-[-0.2px] text-[#315d4c]">
						nestory.
					</span>
					<span>Helping you find your next place to call home.</span>
					<span>© 2026 Nestory</span>
				</div>
			</footer>
		</main>
	);
}
