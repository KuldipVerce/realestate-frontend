"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
	ArrowRight,
	MapPin,
	Pause,
	Pencil,
	Play,
	ShieldCheck,
	Trash2,
} from "lucide-react";
import AuthGuard from "@/components/auth-guard";
import PropertyBadges from "@/components/property-badges";
import PropertyLifecycleBadges from "@/components/property-lifecycle-badges";
import SiteHeader from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import {
	deleteProperty,
	getMyProperties,
	type PropertyListing,
	updateOwnedListingStatus,
} from "@/lib/properties";
import {
	formatArea,
	formatPricePerSqft,
	LISTING_STATUS_LABELS,
} from "@/lib/property-meta";
import type { ListingStatus } from "@/lib/property-types";
import { getMyPropertyLeads } from "@/lib/leads";

export default function MyPropertiesPage() {
	const { user } = useAuth();
	const [properties, setProperties] = useState<PropertyListing[]>([]);
	const [verifiedLeadCounts, setVerifiedLeadCounts] = useState<
		Record<string, number>
	>({});
	const [isLoading, setIsLoading] = useState(true);
	const [loadingId, setLoadingId] = useState<string | null>(null);
	const [statusLoadingId, setStatusLoadingId] = useState<string | null>(null);
	const [errorMessage, setErrorMessage] = useState("");
	const [feedbackMessage, setFeedbackMessage] = useState("");

	const loadProperties = useCallback(async () => {
		if (!user) {
			return;
		}

		setIsLoading(true);
		setErrorMessage("");
		try {
			const loadedProperties = await getMyProperties(user.id);
			setProperties(loadedProperties);
			try {
				const verifiedLeads = await getMyPropertyLeads();
				setVerifiedLeadCounts(
					verifiedLeads.reduce<Record<string, number>>((counts, lead) => {
						counts[lead.property_id] =
							(counts[lead.property_id] ?? 0) + 1;
						return counts;
					}, {}),
				);
			} catch (error) {
				setErrorMessage(
					error instanceof Error
						? error.message
						: "Unable to load verified lead counts.",
				);
			}
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to load your properties.",
			);
		} finally {
			setIsLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadProperties();
	}, [loadProperties]);

	async function handleDelete(property: PropertyListing) {
		if (!user || !window.confirm(`Delete "${property.title}"?`)) {
			return;
		}

		setLoadingId(property.id);
		setErrorMessage("");
		setFeedbackMessage("");
		try {
			await deleteProperty(property.id, user.id);
			setProperties((current) =>
				current.filter((item) => item.id !== property.id),
			);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to delete this property.",
			);
		} finally {
			setLoadingId(null);
		}
	}

	async function updateListingStatus(
		property: PropertyListing,
		listingStatus: ListingStatus,
	) {
		if (!user || statusLoadingId) {
			return;
		}

		setStatusLoadingId(property.id);
		setErrorMessage("");
		setFeedbackMessage("");
		try {
			const updatedProperty = await updateOwnedListingStatus(
				property.id,
				user.id,
				listingStatus,
			);
			setProperties((current) =>
				current.map((item) =>
					item.id === updatedProperty.id ? updatedProperty : item,
				),
			);
			setFeedbackMessage(
				`Listing status changed to ${LISTING_STATUS_LABELS[listingStatus]}.`,
			);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to update listing status.",
			);
		} finally {
			setStatusLoadingId(null);
		}
	}

	return (
		<AuthGuard>
			<main className="min-h-screen bg-background">
				<SiteHeader />
				<section className="mx-auto max-w-[1320px] px-5 pb-20 pt-9 sm:px-8 sm:pt-12">
					<div className="mb-7 flex flex-wrap items-end justify-between gap-4">
						<div>
							<p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
								Your listings
							</p>
							<h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground sm:text-[38px]">
								My Properties
							</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Manage the properties you have posted.
							</p>
						</div>
						<Link
							href="/post-property"
							className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
						>
							Post a property
						</Link>
						<Link
							href="/my-leads"
							className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-secondary"
						>
							My Leads
						</Link>
					</div>

					<div className="mb-6 grid gap-3 sm:grid-cols-3">
						{[
							{ label: "Total listings", value: properties.length },
							{
								label: "Live listings",
								value: properties.filter(
									(property) => property.listingStatus === "active",
								).length,
							},
							{
								label: "Pending review",
								value: properties.filter(
									(property) => property.moderationStatus === "pending",
								).length,
							},
						].map((metric) => (
							<div
								key={metric.label}
								className="rounded-2xl border border-border/75 bg-card p-4 shadow-sm"
							>
								<p className="text-xs font-medium text-muted-foreground">
									{metric.label}
								</p>
								<p className="mt-2 font-display text-2xl font-semibold tabular-nums text-foreground">
									{isLoading ? "—" : metric.value}
								</p>
							</div>
						))}
					</div>

					{errorMessage && (
						<p
							role="alert"
							className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
						>
							{errorMessage}
						</p>
					)}
					{feedbackMessage && (
						<p
							role="status"
							className="mb-5 rounded-xl border border-[#d7e8dc] bg-[#f2f7f3] px-4 py-3 text-sm text-[#315d4c]"
						>
							{feedbackMessage}
						</p>
					)}

					{isLoading ? (
						<p className="rounded-2xl border border-border/75 bg-card px-6 py-14 text-center text-sm text-muted-foreground">
							Loading your properties...
						</p>
					) : properties.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
							<p className="text-base font-semibold text-foreground">
								You haven&apos;t posted any properties yet.
							</p>
							<Link
								href="/post-property"
								className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
							>
								Post your first property{" "}
								<ArrowRight size={15} />
							</Link>
						</div>
					) : (
						<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{properties.map((property) => (
								<article
									key={property.id}
									className="overflow-hidden rounded-2xl border border-border/75 bg-card shadow-sm"
								>
									<Link
										href={`/property/${property.id}`}
										className="relative block h-[225px] overflow-hidden bg-[#e8ede8]"
									>
										<Image
											src={property.gallery[0] || property.image}
											alt={property.imageAlt}
											fill
											unoptimized={
												!property.image.startsWith(
													"https://images.unsplash.com/",
												)
											}
											sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
											className="object-cover"
										/>
									</Link>
									<div className="p-5">
										<p className="text-[21px] font-bold text-[#1d2925]">
											{property.price}
										</p>
										{property.transaction === "Rent" ? (
											<p className="mt-1 text-xs text-[#818a85]">
												Monthly rent
											</p>
										) : (
											formatPricePerSqft(property) && (
												<p className="mt-1 text-xs text-[#818a85]">
													{formatPricePerSqft(property)}
												</p>
											)
										)}
										<h2 className="mt-2 truncate text-sm font-semibold text-[#2c3933]">
											{property.title}
										</h2>
										<p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#818a85]">
											<MapPin
												size={13}
												className="shrink-0 text-[#779080]"
											/>
											<span className="truncate">
												{property.location},{" "}
												{property.city}
											</span>
										</p>
										<div className="mt-3 flex flex-wrap items-center gap-1.5">
											<Link
												href={`/my-leads?property=${property.id}`}
												className="rounded-full border border-[#dce6de] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
											>
												{verifiedLeadCounts[property.id] ?? 0} verified{" "}
												{verifiedLeadCounts[property.id] === 1
													? "lead"
													: "leads"}
											</Link>
											<span className="rounded-full bg-[#eaf1eb] px-2.5 py-1 text-[10px] font-semibold text-[#436b56]">
												For {property.transaction}
											</span>
											{property.bedrooms > 0 && (
												<span className="rounded-full bg-[#f1f5f1] px-2.5 py-1 text-[10px] font-semibold text-[#436b56]">
													{property.bedrooms} BHK
												</span>
											)}
											<PropertyBadges property={property} />
										</div>
										<div className="mt-2">
											<PropertyLifecycleBadges
												property={property}
											/>
										</div>
										{property.moderationStatus ===
											"rejected" &&
											property.moderationNotes && (
												<p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-5 text-red-800">
													<span className="font-semibold">
														Admin note:{" "}
													</span>
													{property.moderationNotes}
												</p>
											)}
										<p className="mt-2 text-xs text-[#68736d]">
											{formatArea(
												property.area,
												property.areaUnit,
											)}
										</p>
										<div className="mt-4 flex items-center justify-between gap-2 border-t border-[#edf0ed] pt-4">
											<Link
												href={`/property/${property.id}`}
												className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315d4c] hover:text-[#193d32]"
											>
												View details{" "}
												<ArrowRight size={14} />
											</Link>
											<div className="flex items-center gap-2">
												<Link
													href={`/edit-property/${property.id}`}
													className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 py-2 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
												>
													<Pencil size={13} />
													Edit
												</Link>
												<button
													type="button"
													disabled={
														loadingId ===
														property.id
													}
													onClick={() =>
														void handleDelete(
															property,
														)
													}
													className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
												>
													<Trash2 size={14} />
													{loadingId === property.id
														? "Deleting..."
														: "Delete"}
												</button>
											</div>
										</div>
										<div className="mt-3 flex flex-wrap gap-2">
												{property.listingStatus ===
													"draft" && (
													<button
														type="button"
														disabled={
															statusLoadingId !==
																null ||
															loadingId ===
																property.id
														}
														onClick={() =>
															void updateListingStatus(
																property,
																"active",
															)
														}
														className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#214f40] px-3 text-xs font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60"
													>
														<ShieldCheck size={14} />
														Submit for Review
													</button>
												)}
												{property.listingStatus ===
													"active" && (
													<>
														<button
															type="button"
															disabled={
																statusLoadingId !==
																	null ||
																loadingId ===
																	property.id
															}
															onClick={() =>
																void updateListingStatus(
																	property,
																	"paused",
																)
															}
															className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-60"
														>
															<Pause size={14} />
															Pause
														</button>
														<button
															type="button"
															disabled={
																statusLoadingId !==
																	null ||
																loadingId ===
																	property.id
															}
															onClick={() =>
																void updateListingStatus(
																	property,
																	property.transaction ===
																		"Buy"
																		? "sold"
																		: "rented",
																)
															}
															className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-60"
														>
															{property.transaction ===
															"Buy"
																? "Mark as Sold"
																: "Mark as Rented"}
														</button>
													</>
												)}
												{[
													"paused",
													"sold",
													"rented",
												].includes(property.listingStatus) && (
													<button
														type="button"
														disabled={
															statusLoadingId !==
																null ||
															loadingId ===
																property.id
														}
														onClick={() =>
															void updateListingStatus(
																property,
																"active",
															)
														}
														className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#214f40] px-3 text-xs font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60"
													>
														<Play size={14} />
														Reactivate
													</button>
												)}
											</div>
									</div>
								</article>
							))}
						</div>
					)}
				</section>
			</main>
		</AuthGuard>
	);
}
