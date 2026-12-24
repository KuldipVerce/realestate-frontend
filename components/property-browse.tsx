"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import PropertyCard from "@/components/property-card";
import PropertySearchControls from "@/components/property-search-controls";
import { StaggerGrid, StaggerItem } from "@/components/motion/primitives";
import SiteHeader from "@/components/site-header";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	FACING_LABELS,
	FURNISHING_LABELS,
	POSTED_BY_LABELS,
	POSSESSION_STATUS_LABELS,
	PROPERTY_CATEGORY_LABELS,
	PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";
import {
	getPublicProperties,
	getPublicPropertyCities,
	PAGE_SIZE,
	sanitizeSearchTerm,
	type PropertyBrowseFilters,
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
	type PropertyType,
} from "@/lib/property-types";

const ALL_TYPES: PropertyType[] = [
	...RESIDENTIAL_PROPERTY_TYPES,
	...COMMERCIAL_PROPERTY_TYPES,
];
const ALLOWED_TYPES = new Set<PropertyType>(ALL_TYPES);
const RESIDENTIAL_TYPES = new Set<PropertyType>(RESIDENTIAL_PROPERTY_TYPES);
const COMMERCIAL_TYPES = new Set<PropertyType>(COMMERCIAL_PROPERTY_TYPES);
const LAND_TYPES = new Set<PropertyType>(["plot", "commercial_land"]);

const SORT_OPTIONS: { value: PropertySort; label: string }[] = [
	{ value: "newest", label: "Newest" },
	{ value: "price_asc", label: "Price: Low to High" },
	{ value: "price_desc", label: "Price: High to Low" },
	{ value: "area_desc", label: "Largest Area" },
];

type FilterChip = {
	key: string;
	label: string;
	value?: string;
};

function getSingleValue<T extends string>(
	value: string | null,
	values: readonly T[],
): T | "" {
	return values.find((candidate) => candidate === value) ?? "";
}

function getNumberParam(value: string | null): string {
	if (!value) return "";
	const number = Number(value);
	return Number.isFinite(number) && number >= 0 ? String(number) : "";
}

function parseFilters(params: URLSearchParams): PropertyBrowseFilters {
	const category = getSingleValue(params.get("category"), PROPERTY_CATEGORIES);
	const compatibleTypes = (category === "residential"
		? RESIDENTIAL_TYPES
		: category === "commercial"
			? COMMERCIAL_TYPES
			: ALLOWED_TYPES);
	const type = [
		...new Set(
			(params.get("type") ?? "")
				.split(",")
				.map((value) => value.trim())
				.filter(
					(value): value is PropertyType =>
						ALLOWED_TYPES.has(value as PropertyType) &&
						compatibleTypes.has(value as PropertyType),
				),
		),
	];
	const pageValue = Number(params.get("page"));
	const page =
		Number.isSafeInteger(pageValue) &&
		pageValue >= 1 &&
		pageValue <= Math.floor(Number.MAX_SAFE_INTEGER / PAGE_SIZE)
			? pageValue
			: 1;
	const rawBhk = (params.get("bhk") ?? "").split(",");
	const hiddenBhk =
		category === "commercial" ||
		(type.length > 0 && type.every((value) => LAND_TYPES.has(value)));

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
		bhk: hiddenBhk
			? []
			: ["1", "2", "3", "4+"].filter((value) => rawBhk.includes(value)),
		furnishing: getSingleValue(
			params.get("furnishing"),
			FURNISHING_OPTIONS,
		),
		possession: getSingleValue(
			params.get("possession"),
			POSSESSION_STATUSES,
		),
		facing: getSingleValue(params.get("facing"), PROPERTY_FACINGS),
		postedBy: getSingleValue(params.get("postedBy"), POSTED_BY_OPTIONS),
		verified: params.get("verified") === "true",
		sort:
			getSingleValue(params.get("sort"), [
				"newest",
				"price_asc",
				"price_desc",
				"area_desc",
			]) || "newest",
		page,
	};
}

function formatCompactPrice(value: string): string {
	const amount = Number(value);
	if (!Number.isFinite(amount)) return value;
	if (amount >= 10000000) {
		return `₹${Number((amount / 10000000).toFixed(1))} Cr`;
	}
	if (amount >= 100000) {
		return `₹${Number((amount / 100000).toFixed(1))}L`;
	}
	return `₹${amount.toLocaleString("en-IN")}`;
}

function ListingSkeletons() {
	return (
		<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{Array.from({ length: 6 }, (_, index) => (
				<div
					key={index}
					className="h-[370px] animate-pulse rounded-2xl border border-border bg-card"
				>
					<div className="h-48 rounded-t-2xl bg-secondary" />
					<div className="space-y-3 p-5">
						<div className="h-6 w-1/3 rounded bg-secondary" />
						<div className="h-4 w-3/4 rounded bg-muted" />
						<div className="h-4 w-1/2 rounded bg-muted" />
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
	const nonQuerySearchString = useMemo(() => {
		const params = new URLSearchParams(searchString);
		params.delete("q");
		return params.toString();
	}, [searchString]);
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

	const queryFilters = useMemo<PublicPropertyFilters>(
		() => ({
			...parseFilters(new URLSearchParams(nonQuerySearchString)),
			q: debouncedQuery,
		}),
		[debouncedQuery, nonQuerySearchString],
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

	const firstResult = totalCount === 0 ? 0 : (filters.page - 1) * PAGE_SIZE + 1;
	const lastResult = Math.min(filters.page * PAGE_SIZE, totalCount);
	const visiblePages = [
		...new Set(
			[
				1,
				filters.page - 2,
				filters.page - 1,
				filters.page,
				filters.page + 1,
				filters.page + 2,
				totalPages,
			].filter((page) => page >= 1 && page <= totalPages),
		),
	].sort((left, right) => left - right);

	const filterChips: FilterChip[] = [];
	if (filters.q) filterChips.push({ key: "q", label: `Search: ${filters.q}` });
	if (filters.transaction) {
		filterChips.push({
			key: "transaction",
			label: filters.transaction,
		});
	}
	if (filters.category) {
		filterChips.push({
			key: "category",
			label: PROPERTY_CATEGORY_LABELS[filters.category],
		});
	}
	if (filters.type.length > 0) {
		filterChips.push({
			key: "type",
			label: filters.type.map((type) => PROPERTY_TYPE_LABELS[type]).join(", "),
		});
	}
	if (filters.city) filterChips.push({ key: "city", label: filters.city });
	if (filters.minPrice || filters.maxPrice) {
		filterChips.push({
			key: "budget",
			label: `Budget: ${
				filters.minPrice ? formatCompactPrice(filters.minPrice) : "₹0"
			} – ${
				filters.maxPrice ? formatCompactPrice(filters.maxPrice) : "No max"
			}`,
		});
	}
	if (filters.minArea || filters.maxArea) {
		filterChips.push({
			key: "area",
			label: `Area: ${filters.minArea || "0"} – ${filters.maxArea || "Any"} sq.ft`,
		});
	}
	for (const bedroom of filters.bhk) {
		filterChips.push({
			key: "bhk",
			value: bedroom,
			label: `${bedroom} BHK`,
		});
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
		filterChips.push({
			key: "facing",
			label: FACING_LABELS[filters.facing],
		});
	}
	if (filters.postedBy) {
		filterChips.push({
			key: "postedBy",
			label: POSTED_BY_LABELS[filters.postedBy],
		});
	}
	if (filters.verified) {
		filterChips.push({ key: "verified", label: "Verified only" });
	}
	if (filters.sort !== "newest") {
		filterChips.push({
			key: "sort",
			label: `Sort: ${
				SORT_OPTIONS.find(({ value }) => value === filters.sort)?.label ??
				filters.sort
			}`,
		});
	}
	const hasActiveFilters = filterChips.length > 0;

	function removeFilter(key: string, value?: string) {
		if (key === "bhk" && value) {
			const selected = filters.bhk.filter((bedroom) => bedroom !== value);
			updateUrl({ bhk: selected.length ? selected.join(",") : undefined });
			return;
		}
		if (key === "budget") {
			updateUrl({ minPrice: undefined, maxPrice: undefined });
			return;
		}
		if (key === "area") {
			updateUrl({ minArea: undefined, maxArea: undefined });
			return;
		}
		updateUrl({
			[key]: undefined,
		});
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

	function submitSearch() {
		setDebouncedQuery(filters.q);
		document
			.getElementById("featured-properties")
			?.scrollIntoView({ behavior: "smooth", block: "start" });
	}

	return (
		<main className="min-h-screen bg-background text-foreground">
			<SiteHeader />
			<section className="relative isolate overflow-hidden bg-forest-deep text-ivory">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 opacity-30"
					style={{
						backgroundImage:
							"radial-gradient(ellipse at 68% 12%, rgb(44 110 75 / 36%), transparent 50%), linear-gradient(rgb(247 244 238 / 6%) 1px, transparent 1px), linear-gradient(90deg, rgb(247 244 238 / 6%) 1px, transparent 1px)",
						backgroundSize: "auto, 72px 72px, 72px 72px",
						maskImage:
							"linear-gradient(to bottom, black 0%, transparent 100%)",
					}}
				/>
				<div className="relative mx-auto max-w-[1240px] px-5 pb-20 pt-10 text-center md:px-8 md:pb-24 md:pt-14">
					<p className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
						<span className="h-px w-6 bg-gold/70" />
						Find your place
						<span className="h-px w-6 bg-gold/70" />
					</p>
					<h1 className="font-display text-[36px] font-medium leading-[1.08] tracking-[-0.035em] text-ivory sm:text-5xl md:text-[58px]">
						A more considered way
						<br className="hidden sm:block" /> to find home.
					</h1>
					<p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-ivory/75 sm:text-base">
						Discover thoughtfully selected homes and spaces across India.
					</p>
				</div>
			</section>

			<div className="mx-auto max-w-[1240px] px-4 sm:px-8">
				<PropertySearchControls
					filters={filters}
					cities={cities}
					onUpdateUrl={updateUrl}
					onQueryChange={(value) =>
						updateUrl({ q: sanitizeSearchTerm(value) || undefined })
					}
					onSearchSubmit={submitSearch}
				/>
			</div>

			<section
				id="featured-properties"
				className="mx-auto max-w-[1240px] scroll-mt-24 px-4 pb-20 pt-8 sm:px-8 sm:pt-10"
			>
				<div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card px-4 py-4 shadow-sm sm:px-6">
					<div>
						<p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
							Property listings
						</p>
						<p
							className="mt-1 text-sm font-medium tabular-nums text-foreground"
							aria-live="polite"
						>
							{isLoading
								? "Searching properties..."
								: totalCount === 0
									? "0 properties found"
									: `Showing ${firstResult}–${lastResult} of ${totalCount} properties`}
						</p>
					</div>
					<label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
						Sort by
						<Select
							value={filters.sort}
							onValueChange={(value) =>
								updateUrl({ sort: value as PropertySort })
							}
						>
							<SelectTrigger aria-label="Sort properties" className="min-w-40">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{SORT_OPTIONS.map((option) => (
								<SelectItem key={option.value} value={option.value}>
									{option.label}
								</SelectItem>
								))}
							</SelectContent>
						</Select>
					</label>
				</div>

				{filterChips.length > 0 && (
					<div
						className="mb-5 flex flex-wrap items-center gap-2"
						aria-label="Active filters"
					>
						{filterChips.map((chip) => (
							<button
								key={`${chip.key}-${chip.value ?? chip.label}`}
								type="button"
								onClick={() => removeFilter(chip.key, chip.value)}
								className="inline-flex min-h-8 items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 text-xs font-semibold text-primary transition hover:bg-primary/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
								aria-label={`Remove filter ${chip.label}`}
							>
								{chip.label}
								<X size={13} aria-hidden="true" />
							</button>
						))}
						<button
							type="button"
							onClick={clearAllFilters}
							className="px-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition hover:text-primary hover:underline"
						>
							Clear all
						</button>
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
					<StaggerGrid
						animateOnMount
						className="grid min-w-0 grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3"
					>
						{properties.map((listing, index) => (
							<StaggerItem key={listing.id} className="h-full min-w-0">
								<PropertyCard
									listing={listing}
									loading={index === 0 ? "eager" : "lazy"}
								/>
							</StaggerItem>
						))}
					</StaggerGrid>
				) : (
					<div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
						<p className="font-display text-lg font-semibold text-foreground">
							No properties found
						</p>
						<p className="mt-2 text-sm text-muted-foreground">
							Try changing your search or clearing filters to see available
							properties.
						</p>
						{hasActiveFilters && (
							<button
								type="button"
								onClick={clearAllFilters}
								className="mt-5 text-sm font-semibold text-primary hover:text-primary-hover"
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
							className="min-h-10 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
						>
							Previous
						</button>
						{visiblePages.map((page, index) => (
							<span key={page} className="flex items-center gap-2">
								{index > 0 && visiblePages[index - 1] < page - 1 && (
									<span className="px-1 text-sm text-muted-foreground">
										…
									</span>
								)}
								<button
									type="button"
									aria-current={filters.page === page ? "page" : undefined}
									onClick={() => goToPage(page)}
									className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold tabular-nums transition ${
										filters.page === page
											? "border-primary bg-primary text-primary-foreground"
											: "border-border bg-card text-primary hover:bg-secondary"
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
							className="min-h-10 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-primary transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
						>
							Next
						</button>
					</nav>
				)}
			</section>
		</main>
	);
}
