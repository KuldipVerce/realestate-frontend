"use client";

import { motion } from "motion/react";
import {
	ArrowRight,
	Check,
	ChevronDown,
	MapPin,
	Search,
	SlidersHorizontal,
	Wallet,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
	FACING_LABELS,
	FURNISHING_LABELS,
	POSTED_BY_LABELS,
	POSSESSION_STATUS_LABELS,
	PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";
import {
	COMMERCIAL_PROPERTY_TYPES,
	FURNISHING_OPTIONS,
	POSTED_BY_OPTIONS,
	POSSESSION_STATUSES,
	PROPERTY_FACINGS,
	RESIDENTIAL_PROPERTY_TYPES,
	type PropertyType,
} from "@/lib/property-types";
import type { PropertyBrowseFilters } from "@/lib/properties-query";

type Props = {
	filters: PropertyBrowseFilters;
	cities: string[];
	onUpdateUrl: (
		changes: Record<string, string | undefined>,
		resetPage?: boolean,
	) => void;
	onQueryChange: (value: string) => void;
	onSearchSubmit: () => void;
};

type BudgetScale = {
	values: number[];
	labels: string[];
};

type BudgetDraft = {
	minIndex: number;
	maxIndex: number;
	exactMin: string;
	exactMax: string;
};

type MoreFiltersDraft = {
	city: string;
	minArea: string;
	maxArea: string;
	furnishing: string;
	facing: string;
	verified: boolean;
};

const BUY_SCALE: BudgetScale = {
	values: [
		0, 1000000, 2000000, 2500000, 3500000, 5000000, 7500000, 10000000,
		15000000, 20000000, 30000000, 50000000, 75000000, 100000000,
	],
	labels: [
		"₹0",
		"₹10L",
		"₹20L",
		"₹25L",
		"₹35L",
		"₹50L",
		"₹75L",
		"₹1 Cr",
		"₹1.5 Cr",
		"₹2 Cr",
		"₹3 Cr",
		"₹5 Cr",
		"₹7.5 Cr",
		"₹10 Cr+",
	],
};

const RENT_SCALE: BudgetScale = {
	values: [
		0, 5000, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000,
		150000, 200000,
	],
	labels: [
		"₹0",
		"₹5k",
		"₹10k",
		"₹15k",
		"₹20k",
		"₹30k",
		"₹40k",
		"₹50k",
		"₹75k",
		"₹1L",
		"₹1.5L",
		"₹2L+",
	],
};

const BUY_PRESETS = [
	{ label: "₹25L", value: 2500000 },
	{ label: "₹50L", value: 5000000 },
	{ label: "₹1 Cr", value: 10000000 },
	{ label: "₹2 Cr", value: 20000000 },
	{ label: "₹5 Cr", value: 50000000 },
];

const RENT_PRESETS = [
	{ label: "₹15k", value: 15000 },
	{ label: "₹30k", value: 30000 },
	{ label: "₹50k", value: 50000 },
	{ label: "₹1L", value: 100000 },
];

const LAND_TYPES = new Set<PropertyType>(["plot", "commercial_land"]);
const COMMERCIAL_TYPE_SET = new Set<PropertyType>(COMMERCIAL_PROPERTY_TYPES);
const SEARCH_PLACEHOLDERS = [
	"Search homes, neighbourhoods, societies or pincode",
	"Try Koregaon Park, Pune",
	"Search homes in Bengaluru",
];
const PILL_CLASS =
	"inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const SELECT_ALL_CITIES = "__all_cities__";
const SELECT_ANY_FURNISHING = "__any_furnishing__";
const SELECT_ANY_FACING = "__any_facing__";

function isLandOnly(types: PropertyType[]): boolean {
	return types.length > 0 && types.every((type) => LAND_TYPES.has(type));
}

function getTypes(filters: PropertyBrowseFilters): PropertyType[] {
	return filters.type;
}

function formatShortPrice(value: number): string {
	if (value >= 10000000) {
		const crores = value / 10000000;
		return `₹${Number(crores.toFixed(1))} Cr`;
	}
	if (value >= 100000) {
		const lakhs = value / 100000;
		return `₹${Number(lakhs.toFixed(1))}L`;
	}
	if (value >= 1000) {
		return `₹${Number((value / 1000).toFixed(1))}k`;
	}
	return `₹${value.toLocaleString("en-IN")}`;
}

function nearestScaleIndex(value: number, scale: BudgetScale): number {
	let closestIndex = 0;
	let closestDifference = Number.POSITIVE_INFINITY;
	for (const [index, scaleValue] of scale.values.entries()) {
		const difference = Math.abs(scaleValue - value);
		if (difference < closestDifference) {
			closestIndex = index;
			closestDifference = difference;
		}
	}
	return closestIndex;
}

function makeBudgetDraft(
	filters: PropertyBrowseFilters,
	scale: BudgetScale,
): BudgetDraft {
	const minValue = Number(filters.minPrice);
	const maxValue = Number(filters.maxPrice);
	return {
		minIndex:
			filters.minPrice && Number.isFinite(minValue)
				? nearestScaleIndex(minValue, scale)
				: 0,
		maxIndex:
			filters.maxPrice && Number.isFinite(maxValue)
				? nearestScaleIndex(maxValue, scale)
				: scale.values.length - 1,
		exactMin: filters.minPrice,
		exactMax: filters.maxPrice,
	};
}

function selectedTab(filters: PropertyBrowseFilters) {
	if (!filters.category && isLandOnly(getTypes(filters))) return "plots";
	if (filters.category === "commercial") return "commercial";
	if (filters.transaction === "Buy") return "buy";
	if (filters.transaction === "Rent") return "rent";
	return "all";
}

function FilterOptionPopover({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: { value: string; label: string }[];
	onChange: (value: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const activeOption = options.find((option) => option.value === value);
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					className={`${PILL_CLASS} ${
						value
							? "border-primary/40 bg-primary/10 text-primary"
							: "border-border bg-card text-foreground hover:bg-secondary/60"
					}`}
				>
					{activeOption ? activeOption.label : label}
					<ChevronDown size={15} aria-hidden="true" />
				</button>
			</PopoverTrigger>
			<PopoverContent align="start" className="w-64 p-2">
				<div className="space-y-1">
					{options.map((option) => (
						<button
							key={option.value}
							type="button"
							onClick={() => {
								onChange(option.value);
								setOpen(false);
							}}
							className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-sm transition hover:bg-secondary ${
								value === option.value
									? "font-semibold text-primary"
									: "text-foreground"
							}`}
						>
							{option.label}
							{value === option.value && (
								<Check size={15} aria-hidden="true" />
							)}
						</button>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
}

function TransactionToggle({
	value,
	onChange,
}: {
	value: "" | "Buy" | "Rent";
	onChange: (value: "" | "Buy" | "Rent") => void;
}) {
	return (
		<div className="flex items-center gap-1">
			{(["", "Buy", "Rent"] as const).map((transaction) => {
				const selected = value === transaction;
				return (
					<button
						key={transaction || "all"}
						type="button"
						aria-pressed={selected}
						onClick={() => onChange(transaction)}
						className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
							selected
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-secondary hover:text-foreground"
						}`}
					>
						{transaction || "All"}
					</button>
				);
			})}
		</div>
	);
}

export default function PropertySearchControls({
	filters,
	cities,
	onUpdateUrl,
	onQueryChange,
	onSearchSubmit,
}: Props) {
	const [activePlaceholder, setActivePlaceholder] = useState(0);
	const [isSearchFocused, setIsSearchFocused] = useState(false);
	const [typePopoverOpen, setTypePopoverOpen] = useState(false);
	const [typeDraft, setTypeDraft] = useState<PropertyType[]>(filters.type);
	const [budgetOpen, setBudgetOpen] = useState(false);
	const [budgetDraft, setBudgetDraft] = useState<BudgetDraft>(() =>
		makeBudgetDraft(filters, filters.transaction === "Rent" ? RENT_SCALE : BUY_SCALE),
	);
	const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
	const [moreDraft, setMoreDraft] = useState<MoreFiltersDraft>(() => ({
		city: filters.city,
		minArea: filters.minArea,
		maxArea: filters.maxArea,
		furnishing: filters.furnishing,
		facing: filters.facing,
		verified: filters.verified,
	}));
	const tab = selectedTab(filters);
	const isPureLand = isLandOnly(getTypes(filters));
	const showBhk = filters.category !== "commercial" && !isPureLand;
	const scale = filters.transaction === "Rent" ? RENT_SCALE : BUY_SCALE;
	const pricePresets = filters.transaction === "Rent" ? RENT_PRESETS : BUY_PRESETS;
	const scopedTypeOptions =
		tab === "plots"
			? [...LAND_TYPES]
			: filters.category === "commercial"
				? COMMERCIAL_PROPERTY_TYPES
				: RESIDENTIAL_PROPERTY_TYPES;
	const chosenTypeLabel =
		tab === "plots"
			? "Plots & Land"
			: filters.type.length > 0
				? `${filters.type.length} Selected`
				: filters.category === "commercial"
					? "All Commercial"
					: "All Residential";
	const moreFilterCount = [
		Boolean(filters.city),
		Boolean(filters.minArea || filters.maxArea),
		Boolean(filters.furnishing),
		Boolean(filters.facing),
		filters.verified,
	].filter(Boolean).length;
	const activeCitySuggestions = useMemo(() => {
		const query = filters.q.trim().toLocaleLowerCase();
		const matching = query
			? cities.filter((city) => city.toLocaleLowerCase().includes(query))
			: cities;
		return matching.slice(0, 5);
	}, [cities, filters.q]);

	useEffect(() => {
		const interval = window.setInterval(() => {
			setActivePlaceholder((current) => (current + 1) % SEARCH_PLACEHOLDERS.length);
		}, 3200);
		return () => window.clearInterval(interval);
	}, []);

	function changeTransaction(transaction: "" | "Buy" | "Rent") {
		const changes: Record<string, string | undefined> = {
			transaction: transaction || undefined,
		};
			if (
				filters.transaction !== transaction &&
				(filters.minPrice || filters.maxPrice)
			) {
			changes.minPrice = undefined;
			changes.maxPrice = undefined;
		}
		onUpdateUrl(changes);
	}

	function chooseTab(nextTab: "all" | "buy" | "rent" | "commercial" | "plots") {
		if (nextTab === "all") {
			onUpdateUrl({
				transaction: undefined,
				category: undefined,
				...(isPureLand ? { type: undefined } : {}),
			});
			return;
		}
		if (nextTab === "buy" || nextTab === "rent") {
			const changes: Record<string, string | undefined> = {
				transaction: nextTab === "buy" ? "Buy" : "Rent",
			};
			if (tab === "commercial" || tab === "plots") {
				changes.category = undefined;
				changes.type = undefined;
				changes.bhk = undefined;
			}
			if (
				filters.transaction !== changes.transaction &&
				(filters.minPrice || filters.maxPrice)
			) {
				changes.minPrice = undefined;
				changes.maxPrice = undefined;
			}
			onUpdateUrl(changes);
			return;
		}
		if (nextTab === "commercial") {
			const compatibleTypes = filters.type.filter((type) =>
				COMMERCIAL_TYPE_SET.has(type),
			);
			onUpdateUrl({
				category: "commercial",
				type: compatibleTypes.length ? compatibleTypes.join(",") : undefined,
				bhk: undefined,
			});
			return;
		}
		onUpdateUrl({
			category: undefined,
			type: "plot,commercial_land",
			bhk: undefined,
			furnishing: undefined,
		});
	}

	function toggleTypeDraft(type: PropertyType) {
		setTypeDraft((current) =>
			current.includes(type)
				? current.filter((value) => value !== type)
				: [...current, type],
		);
	}

	function applyTypeDraft() {
		const orderedTypes = [
			...RESIDENTIAL_PROPERTY_TYPES,
			...COMMERCIAL_PROPERTY_TYPES,
		].filter((type) => typeDraft.includes(type));
		const changes: Record<string, string | undefined> = {
			type: orderedTypes.length ? orderedTypes.join(",") : undefined,
		};
		if (isLandOnly(orderedTypes)) changes.bhk = undefined;
		onUpdateUrl(changes);
		setTypePopoverOpen(false);
	}

	function toggleBedroom(bedroom: string) {
		const selected = filters.bhk.includes(bedroom)
			? filters.bhk.filter((value) => value !== bedroom)
			: [...filters.bhk, bedroom];
		onUpdateUrl({ bhk: selected.length ? selected.join(",") : undefined });
	}

	function openBudget(open: boolean) {
		if (open) setBudgetDraft(makeBudgetDraft(filters, scale));
		setBudgetOpen(open);
	}

	function updateBudgetSlider(values: number[]) {
		const [minIndex = 0, maxIndex = scale.values.length - 1] = values;
		setBudgetDraft({
			minIndex,
			maxIndex,
			exactMin: minIndex > 0 ? String(scale.values[minIndex]) : "",
			exactMax:
				maxIndex < scale.values.length - 1
					? String(scale.values[maxIndex])
					: "",
		});
	}

	function setBudgetInput(which: "min" | "max", value: string) {
		const index = value
			? nearestScaleIndex(Number(value), scale)
			: which === "min"
				? 0
				: scale.values.length - 1;
		setBudgetDraft((current) => ({
			...current,
			[which === "min" ? "exactMin" : "exactMax"]: value,
			[which === "min" ? "minIndex" : "maxIndex"]: index,
		}));
	}

	function applyBudget() {
		const minValue =
			budgetDraft.exactMin ||
			(budgetDraft.minIndex > 0
				? String(scale.values[budgetDraft.minIndex])
				: "");
		const maxValue =
			budgetDraft.exactMax ||
			(budgetDraft.maxIndex < scale.values.length - 1
				? String(scale.values[budgetDraft.maxIndex])
				: "");
		const numericMin = Number(minValue);
		const numericMax = Number(maxValue);
		onUpdateUrl({
			minPrice:
				minValue && Number.isFinite(numericMin) && numericMin > 0
					? String(numericMin)
					: undefined,
			maxPrice:
				maxValue && Number.isFinite(numericMax) && numericMax > 0
					? String(numericMax)
					: undefined,
		});
		setBudgetOpen(false);
	}

	function presetBudget(value: number) {
		const index = nearestScaleIndex(value, scale);
		setBudgetDraft({
			minIndex: 0,
			maxIndex: index,
			exactMin: "",
			exactMax: String(value),
		});
	}

	function openMoreFilters(open: boolean) {
		if (open) {
			setMoreDraft({
				city: filters.city,
				minArea: filters.minArea,
				maxArea: filters.maxArea,
				furnishing: filters.furnishing,
				facing: filters.facing,
				verified: filters.verified,
			});
		}
		setMoreFiltersOpen(open);
	}

	function resetMoreDraft() {
		setMoreDraft({
			city: "",
			minArea: "",
			maxArea: "",
			furnishing: "",
			facing: "",
			verified: false,
		});
	}

	function applyMoreDraft() {
		onUpdateUrl({
			city: moreDraft.city || undefined,
			minArea: moreDraft.minArea || undefined,
			maxArea: moreDraft.maxArea || undefined,
			furnishing: moreDraft.furnishing || undefined,
			facing: moreDraft.facing || undefined,
			verified: moreDraft.verified ? "true" : undefined,
		});
		setMoreFiltersOpen(false);
	}

	function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		onSearchSubmit();
		setIsSearchFocused(false);
	}

	function applyCitySuggestion(city: string) {
		onUpdateUrl({ city, q: undefined });
		setIsSearchFocused(false);
	}

	function applyLocalityCue() {
		onUpdateUrl({ city: "Pune", q: "Koregaon Park" });
		setIsSearchFocused(false);
	}

	const budgetPillLabel =
		filters.minPrice || filters.maxPrice
			? `${filters.minPrice ? formatShortPrice(Number(filters.minPrice)) : "₹0"} – ${
					filters.maxPrice
						? formatShortPrice(Number(filters.maxPrice))
						: "No max"
				}`
			: "Budget";
	const budgetReadoutMin =
		budgetDraft.exactMin && Number.isFinite(Number(budgetDraft.exactMin))
			? formatShortPrice(Number(budgetDraft.exactMin))
			: scale.labels[budgetDraft.minIndex];
	const budgetReadoutMax =
		budgetDraft.exactMax && Number.isFinite(Number(budgetDraft.exactMax))
			? formatShortPrice(Number(budgetDraft.exactMax))
			: scale.labels[budgetDraft.maxIndex];

	return (
		<motion.div
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
			className="relative z-10 -mt-14 rounded-2xl border border-border/80 bg-card p-4 shadow-luxury sm:p-6 md:-mt-16"
		>
			<div className="flex items-center justify-between gap-5 border-b border-border/70">
				<div className="-mb-px flex min-w-0 flex-1 items-stretch gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
					{(
						[
							{ id: "all", label: "All" },
							{ id: "buy", label: "Buy" },
							{ id: "rent", label: "Rent" },
							{ id: "commercial", label: "Commercial" },
							{ id: "plots", label: "Plots / Land" },
						] as const
					).map((item) => (
						<button
							key={item.id}
							type="button"
							aria-pressed={tab === item.id}
							onClick={() => chooseTab(item.id)}
							className={`relative flex min-h-12 shrink-0 items-center px-3 text-sm font-semibold transition-colors sm:px-4 ${
								tab === item.id ? "text-primary" : "text-muted-foreground hover:text-foreground"
							}`}
						>
							{item.label}
							{tab === item.id && (
								<motion.span
									layoutId="search-tab-indicator"
									className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-gold sm:inset-x-4"
									transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
								/>
							)}
						</button>
					))}
				</div>
					<div className="hidden shrink-0 items-center gap-4 lg:flex">
						{(tab === "commercial" || tab === "plots") && (
							<TransactionToggle
								value={filters.transaction}
								onChange={changeTransaction}
							/>
						)}
					</div>
			</div>

				<div className="mt-2 flex h-8 justify-end lg:hidden">
					{(tab === "commercial" || tab === "plots") && (
						<TransactionToggle
							value={filters.transaction}
							onChange={changeTransaction}
						/>
					)}
				</div>

			<form onSubmit={handleSearchSubmit} className="mt-4">
				<div className="grid gap-2 rounded-2xl border border-border bg-background p-2 md:grid-cols-[minmax(190px,0.8fr)_minmax(260px,1.8fr)_auto]">
					<Popover
						open={typePopoverOpen}
						onOpenChange={(open) => {
							if (open) setTypeDraft(filters.type);
							setTypePopoverOpen(open);
						}}
					>
						<PopoverTrigger asChild>
							<button
								type="button"
								className="flex min-h-12 items-center justify-between gap-3 rounded-xl px-3 text-left text-sm font-semibold text-foreground transition hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
							>
								<span className="min-w-0">
									<span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
										Property type
									</span>
									<span className="block truncate">{chosenTypeLabel}</span>
								</span>
								<ChevronDown size={16} className="shrink-0 text-muted-foreground" />
							</button>
						</PopoverTrigger>
						<PopoverContent
							align="start"
							className="w-[min(90vw,28rem)] p-4"
						>
							<div className="flex items-center justify-between gap-3">
								<div>
									<p className="font-display text-lg font-semibold text-foreground">
										Property type
									</p>
									<p className="mt-0.5 text-xs text-muted-foreground">
										Choose one or more property types.
									</p>
								</div>
								<button
									type="button"
									onClick={() => setTypeDraft([])}
									className="text-xs font-semibold text-primary hover:text-primary-hover"
								>
									Clear
								</button>
							</div>
							<div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
								{scopedTypeOptions.map((type) => (
									<label
										key={type}
										className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition hover:bg-secondary/50"
									>
										<Checkbox
											checked={typeDraft.includes(type)}
											onChange={() => toggleTypeDraft(type)}
										/>
										{PROPERTY_TYPE_LABELS[type]}
									</label>
								))}
							</div>
							<div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
								<button
									type="button"
									onClick={() => {
										if (filters.category === "commercial") {
											onUpdateUrl({
												category: "residential",
												type: undefined,
												bhk: undefined,
											});
										} else {
											onUpdateUrl({
												category: "commercial",
												type: undefined,
												bhk: undefined,
											});
										}
										setTypePopoverOpen(false);
									}}
									className="inline-flex max-w-[65%] items-center gap-1 text-left text-xs font-semibold text-primary hover:text-primary-hover"
								>
									{filters.category === "commercial"
										? "Back to Residential"
										: "Looking for commercial properties?"}
									<ArrowRight size={13} className="shrink-0" />
								</button>
								<button
									type="button"
									onClick={applyTypeDraft}
									className="h-9 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:bg-primary-hover"
								>
									Apply
								</button>
							</div>
						</PopoverContent>
					</Popover>

					<div className="relative flex min-w-0 items-center">
						<label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-3">
							<Search size={18} className="shrink-0 text-primary/70" />
							<input
								type="search"
								aria-label="Search properties"
								aria-expanded={isSearchFocused}
								aria-controls="property-search-suggestions"
								placeholder={SEARCH_PLACEHOLDERS[activePlaceholder]}
								value={filters.q}
								onFocus={() => setIsSearchFocused(true)}
								onBlur={() =>
									window.setTimeout(() => setIsSearchFocused(false), 120)
								}
								onChange={(event) => onQueryChange(event.target.value)}
								className="h-11 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
							/>
							{filters.q && (
								<button
									type="button"
									aria-label="Clear search"
									onClick={() => onQueryChange("")}
									className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground"
								>
									<X size={15} />
								</button>
							)}
						</label>
						{isSearchFocused && (
							<div
								id="property-search-suggestions"
								className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-40 rounded-xl border border-border bg-card p-2 shadow-luxury"
							>
								{activeCitySuggestions.length > 0 && (
									<div>
										<p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
											Active cities
										</p>
										{activeCitySuggestions.map((city) => (
											<button
												key={city}
												type="button"
												onMouseDown={(event) => event.preventDefault()}
												onClick={() => applyCitySuggestion(city)}
												className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-foreground transition hover:bg-secondary"
											>
												<MapPin size={14} className="text-primary" />
												{city}
											</button>
										))}
									</div>
								)}
								<button
									type="button"
									onMouseDown={(event) => event.preventDefault()}
									onClick={applyLocalityCue}
									className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-lg border-t border-border px-3 pt-1 text-left text-xs font-medium text-muted-foreground transition hover:text-primary"
								>
									<MapPin size={14} />
									Try locality: Koregaon Park, Pune
								</button>
							</div>
						)}
					</div>

					<button
						type="submit"
						className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						<Search size={16} />
						Search
					</button>
				</div>
			</form>

			<div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				<Popover open={budgetOpen} onOpenChange={openBudget}>
					<PopoverTrigger asChild>
						<button
							type="button"
							className={`${PILL_CLASS} ${
								filters.minPrice || filters.maxPrice
									? "border-primary/40 bg-primary/10 text-primary"
									: "border-border bg-card text-foreground hover:bg-secondary/60"
							}`}
						>
							<Wallet size={15} />
							<span>{budgetPillLabel}</span>
							<ChevronDown size={14} />
						</button>
					</PopoverTrigger>
					<PopoverContent
						align="start"
						className="w-[min(92vw,25rem)] space-y-4 p-4"
					>
						<div className="flex items-start justify-between gap-3">
							<div>
								<p className="font-display text-lg font-semibold text-foreground">
									Budget
								</p>
								<p className="mt-1 text-sm font-semibold tabular-nums text-primary">
									{budgetReadoutMin} – {budgetReadoutMax}
								</p>
							</div>
							<button
								type="button"
								onClick={() =>
									setBudgetDraft({
										minIndex: 0,
										maxIndex: scale.values.length - 1,
										exactMin: "",
										exactMax: "",
									})
								}
								className="text-xs font-semibold text-primary hover:text-primary-hover"
							>
								Clear
							</button>
						</div>
						<div className="px-2 py-2">
							<Slider
								aria-label="Budget range"
								min={0}
								max={scale.values.length - 1}
								step={1}
								value={[budgetDraft.minIndex, budgetDraft.maxIndex]}
								onValueChange={updateBudgetSlider}
							/>
							<div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
								<span>{scale.labels[0]}</span>
								<span>{scale.labels[scale.labels.length - 1]}</span>
							</div>
						</div>
						<div className="flex flex-wrap gap-2">
							{pricePresets.map((preset) => (
								<button
									key={preset.value}
									type="button"
									onClick={() => presetBudget(preset.value)}
									className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
										budgetDraft.exactMax === String(preset.value)
											? "border-primary/40 bg-primary/10 text-primary"
											: "border-border text-muted-foreground hover:bg-secondary"
									}`}
								>
									{preset.label}
								</button>
							))}
						</div>
						<div className="grid grid-cols-2 gap-3">
							<label className="text-xs font-medium text-muted-foreground">
								Minimum
								<input
									aria-label="Minimum budget"
									type="number"
									min="0"
									value={budgetDraft.exactMin}
									onChange={(event) =>
										setBudgetInput("min", event.target.value)
									}
									placeholder="₹0"
									className="mt-1.5 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
								/>
							</label>
							<label className="text-xs font-medium text-muted-foreground">
								Maximum
								<input
									aria-label="Maximum budget"
									type="number"
									min="0"
									value={budgetDraft.exactMax}
									onChange={(event) =>
										setBudgetInput("max", event.target.value)
									}
									placeholder="No max"
									className="mt-1.5 h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
								/>
							</label>
						</div>
						<button
							type="button"
							onClick={applyBudget}
							className="h-10 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
						>
							Apply budget
						</button>
					</PopoverContent>
				</Popover>

				{showBhk && (
					<Popover>
						<PopoverTrigger asChild>
							<button
								type="button"
								className={`${PILL_CLASS} ${
									filters.bhk.length
										? "border-primary/40 bg-primary/10 text-primary"
										: "border-border bg-card text-foreground hover:bg-secondary/60"
								}`}
							>
								{filters.bhk.length
									? `${filters.bhk.join(", ")} BHK`
									: "BHK"}
								<ChevronDown size={14} />
							</button>
						</PopoverTrigger>
						<PopoverContent align="start" className="w-64 p-4">
							<p className="mb-3 text-sm font-semibold text-foreground">
								Bedrooms
							</p>
							<div className="flex flex-wrap gap-2">
								{["1", "2", "3", "4+"].map((bedroom) => (
									<button
										key={bedroom}
										type="button"
										aria-pressed={filters.bhk.includes(bedroom)}
										onClick={() => toggleBedroom(bedroom)}
										className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${
											filters.bhk.includes(bedroom)
												? "border-primary/40 bg-primary/10 text-primary"
												: "border-border text-muted-foreground hover:bg-secondary"
										}`}
									>
										{bedroom} BHK
									</button>
								))}
							</div>
						</PopoverContent>
					</Popover>
				)}

				{!isPureLand && (
					<FilterOptionPopover
						label="Possession"
						value={filters.possession}
						options={POSSESSION_STATUSES.map((value) => ({
							value,
							label: POSSESSION_STATUS_LABELS[value],
						}))}
						onChange={(value) =>
							onUpdateUrl({ possession: filters.possession === value ? undefined : value })
						}
					/>
				)}

				<FilterOptionPopover
					label="Posted By"
					value={filters.postedBy}
					options={POSTED_BY_OPTIONS.map((value) => ({
						value,
						label: POSTED_BY_LABELS[value],
					}))}
					onChange={(value) =>
						onUpdateUrl({ postedBy: filters.postedBy === value ? undefined : value })
					}
				/>

				<Sheet open={moreFiltersOpen} onOpenChange={openMoreFilters}>
					<SheetTrigger asChild>
						<button
							type="button"
							className={`${PILL_CLASS} border-border bg-card text-foreground hover:bg-secondary/60`}
						>
							<SlidersHorizontal size={15} />
							More Filters
							{moreFilterCount > 0 && (
								<span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
									{moreFilterCount}
								</span>
							)}
						</button>
					</SheetTrigger>
					<SheetContent className="max-w-[520px] gap-0 border-l-border bg-card p-0">
						<div className="border-b border-border px-6 pb-5 pt-7 pr-16">
							<SheetTitle className="font-display text-2xl font-semibold text-foreground">
								More filters
							</SheetTitle>
							<SheetDescription className="mt-1 text-sm text-muted-foreground">
								Refine the location and details of your search.
							</SheetDescription>
						</div>
						<div className="flex-1 space-y-5 overflow-y-auto p-6">
							<label className="block text-sm font-semibold text-foreground">
								City
								<Select
									value={moreDraft.city || SELECT_ALL_CITIES}
									onValueChange={(value) =>
										setMoreDraft((current) => ({
											...current,
											city: value === SELECT_ALL_CITIES ? "" : value,
										}))
									}
								>
									<SelectTrigger aria-label="Filter by city" className="mt-2 w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={SELECT_ALL_CITIES}>All cities</SelectItem>
										{cities.map((city) => (
											<SelectItem key={city} value={city}>
											{city}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</label>
							<div>
								<p className="mb-2 text-sm font-semibold text-foreground">
									Area (sq.ft)
								</p>
								<div className="grid grid-cols-2 gap-3">
									<input
										aria-label="Minimum area in square feet"
										type="number"
										min="0"
										value={moreDraft.minArea}
										onChange={(event) =>
											setMoreDraft((current) => ({
												...current,
												minArea: event.target.value,
											}))
										}
										placeholder="Min area"
										className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									/>
									<input
										aria-label="Maximum area in square feet"
										type="number"
										min="0"
										value={moreDraft.maxArea}
										onChange={(event) =>
											setMoreDraft((current) => ({
												...current,
												maxArea: event.target.value,
											}))
										}
										placeholder="Max area"
										className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
									/>
								</div>
							</div>
							<label className="block text-sm font-semibold text-foreground">
								Furnishing
								<Select
									value={moreDraft.furnishing || SELECT_ANY_FURNISHING}
									onValueChange={(value) =>
										setMoreDraft((current) => ({
											...current,
											furnishing:
												value === SELECT_ANY_FURNISHING ? "" : value,
										}))
									}
								>
									<SelectTrigger
										aria-label="Filter by furnishing"
										className="mt-2 w-full"
									>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={SELECT_ANY_FURNISHING}>
											Any furnishing
										</SelectItem>
										{FURNISHING_OPTIONS.map((value) => (
											<SelectItem key={value} value={value}>
											{FURNISHING_LABELS[value]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</label>
							<label className="block text-sm font-semibold text-foreground">
								Facing
								<Select
									value={moreDraft.facing || SELECT_ANY_FACING}
									onValueChange={(value) =>
										setMoreDraft((current) => ({
											...current,
											facing: value === SELECT_ANY_FACING ? "" : value,
										}))
									}
								>
									<SelectTrigger aria-label="Filter by facing" className="mt-2 w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={SELECT_ANY_FACING}>Any facing</SelectItem>
										{PROPERTY_FACINGS.map((value) => (
											<SelectItem key={value} value={value}>
											{FACING_LABELS[value]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</label>
							<label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border px-4 text-sm font-medium text-foreground">
								<Checkbox
									checked={moreDraft.verified}
									onChange={(event) =>
										setMoreDraft((current) => ({
											...current,
											verified: event.target.checked,
										}))
									}
									className="size-4 accent-primary"
								/>
								Verified only
							</label>
						</div>
						<div className="flex items-center justify-between gap-3 border-t border-border bg-card p-4">
							<button
								type="button"
								onClick={resetMoreDraft}
								className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-muted-foreground transition hover:bg-secondary hover:text-foreground"
							>
								<X size={15} />
								Reset
							</button>
							<button
								type="button"
								onClick={applyMoreDraft}
								className="h-10 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
							>
								Apply Filters
							</button>
						</div>
					</SheetContent>
				</Sheet>
			</div>
		</motion.div>
	);
}
