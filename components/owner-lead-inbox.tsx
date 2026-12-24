"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Mail, MessageCircle, Phone, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getMyProperties, type PropertyListing } from "@/lib/properties";
import { getMyPropertyLeads, type OwnerPropertyLead } from "@/lib/leads";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	LEAD_TYPE_LABELS,
	PREFERRED_VISIT_SLOT_LABELS,
} from "@/lib/property-meta";
import type { LeadType } from "@/lib/property-types";

function getWhatsAppNumber(phone: string): string {
	const digits = phone.replace(/\D/g, "");
	return digits.length === 10 ? `91${digits}` : digits;
}

function getTelephoneNumber(phone: string): string {
	return phone.replace(/[^\d+]/g, "");
}

const ALL_PROPERTIES_VALUE = "__all_properties__";

export default function OwnerLeadInbox() {
	const { user } = useAuth();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const searchString = searchParams.toString();
	const selectedProperty = searchParams.get("property") ?? "";
	const [leads, setLeads] = useState<OwnerPropertyLead[]>([]);
	const [properties, setProperties] = useState<PropertyListing[]>([]);
	const [search, setSearch] = useState("");
	const [typeFilter, setTypeFilter] = useState<"all" | LeadType>("all");
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState("");
	const [retryKey, setRetryKey] = useState(0);

	const loadInbox = useCallback(async () => {
		if (!user) return;
		setIsLoading(true);
		setErrorMessage("");
		try {
			const [loadedLeads, loadedProperties] = await Promise.all([
				getMyPropertyLeads(),
				getMyProperties(user.id),
			]);
			setLeads(loadedLeads);
			setProperties(loadedProperties);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to load your verified inquiries.",
			);
		} finally {
			setIsLoading(false);
		}
	}, [user]);

	useEffect(() => {
		void loadInbox();
	}, [loadInbox, retryKey]);

	const filteredLeads = useMemo(() => {
		const query = search.trim().toLocaleLowerCase();
		return leads.filter((lead) => {
			const matchesProperty =
				!selectedProperty || lead.property_id === selectedProperty;
			const matchesType =
				typeFilter === "all" || lead.lead_type === typeFilter;
			const matchesSearch =
				!query ||
				[
					lead.full_name,
					lead.phone,
					lead.email,
					lead.property_title,
					lead.message,
				].some((value) => value?.toLocaleLowerCase().includes(query));
			return matchesProperty && matchesType && matchesSearch;
		});
	}, [leads, search, selectedProperty, typeFilter]);

	function changeProperty(propertyId: string) {
		const params = new URLSearchParams(searchString);
		if (propertyId) {
			params.set("property", propertyId);
		} else {
			params.delete("property");
		}
		const query = params.toString();
		router.replace(query ? `${pathname}?${query}` : pathname, {
			scroll: false,
		});
	}

	function clearFilters() {
		setSearch("");
		setTypeFilter("all");
		changeProperty("");
	}

	return (
		<section className="mx-auto max-w-[1320px] px-5 pb-20 pt-9 sm:px-8 sm:pt-12">
			<div className="mb-6">
				<p className="mb-2 text-[11px] font-bold uppercase tracking-[1.5px] text-primary/75">
					Your inquiries
				</p>
				<h1 className="font-display text-3xl font-semibold tracking-[-1.2px] text-foreground sm:text-[38px]">
					My Leads
				</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					Verified buyer and tenant inquiries for your properties.
				</p>
			</div>

			<p className="mb-6 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
				Only admin-verified inquiries appear here to protect you from spam.
			</p>

			<div className="mb-6 grid gap-3 sm:grid-cols-3">
				{[
					{ label: "Verified inquiries", value: leads.length },
					{
						label: "Site visit requests",
						value: leads.filter((lead) => lead.lead_type === "site_visit").length,
					},
					{
						label: "Properties with inquiries",
						value: new Set(leads.map((lead) => lead.property_id)).size,
					},
				].map(({ label, value }) => (
					<div
						key={label}
						className="rounded-2xl border border-border/75 bg-card p-4 shadow-sm"
					>
						<p className="text-xs font-medium text-muted-foreground">{label}</p>
						<p className="mt-2 font-display text-2xl font-semibold tabular-nums text-foreground">
							{isLoading ? "—" : value}
						</p>
					</div>
				))}
			</div>

			<div className="mb-6 grid gap-3 rounded-2xl border border-border/75 bg-card p-4 shadow-sm sm:grid-cols-[1fr_220px_180px]">
				<label className="flex h-11 items-center gap-2 rounded-lg border border-input px-3 text-muted-foreground">
					<Search size={16} />
					<input
						type="search"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Search name, phone, email, property or message"
						aria-label="Search verified leads"
						className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
					/>
				</label>
				<label className="text-xs font-semibold text-[#68736d]">
					Property
					<Select
						value={selectedProperty || ALL_PROPERTIES_VALUE}
						onValueChange={(value) =>
							changeProperty(value === ALL_PROPERTIES_VALUE ? "" : value)
						}
					>
						<SelectTrigger
							aria-label="Filter leads by property"
							className="mt-1 w-full font-normal"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL_PROPERTIES_VALUE}>All properties</SelectItem>
							{properties.map((property) => (
								<SelectItem key={property.id} value={property.id}>
									{property.title}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</label>
				<label className="text-xs font-semibold text-[#68736d]">
					Lead type
					<Select
						value={typeFilter}
						onValueChange={(value) => setTypeFilter(value as "all" | LeadType)}
					>
						<SelectTrigger
							aria-label="Filter leads by type"
							className="mt-1 w-full font-normal"
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All lead types</SelectItem>
							{(["inquiry", "site_visit"] as const).map((type) => (
							<SelectItem key={type} value={type}>
								{LEAD_TYPE_LABELS[type]}
							</SelectItem>
							))}
						</SelectContent>
					</Select>
				</label>
			</div>

			{errorMessage && (
				<div
					role="alert"
					className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
				>
					<span>{errorMessage}</span>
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
				<div className="grid gap-4 lg:grid-cols-2" aria-label="Loading leads">
					{[0, 1, 2, 3].map((item) => (
						<div
							key={item}
							className="h-52 animate-pulse rounded-2xl border border-[#e7ebe8] bg-white"
						/>
					))}
				</div>
			) : errorMessage ? null : filteredLeads.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-[#d9e1db] bg-white px-6 py-14 text-center">
					<p className="text-base font-semibold text-[#2c3933]">
						{leads.length === 0
							? "No verified inquiries yet"
							: "No leads match your search"}
					</p>
					<p className="mt-2 text-sm text-[#78827d]">
						{leads.length === 0
							? "When an admin verifies an inquiry for one of your properties, it will appear here."
							: "Try a different search or clear the property filter."}
					</p>
					{(search || selectedProperty || typeFilter !== "all") && (
						<button
							type="button"
							onClick={clearFilters}
							className="mt-4 text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
						>
							Clear filters
						</button>
					)}
				</div>
			) : (
				<div className="grid gap-4 lg:grid-cols-2">
					{filteredLeads.map((lead) => {
						const verifiedDate = lead.verified_at
							? new Date(lead.verified_at).toLocaleDateString("en-IN", {
									day: "numeric",
									month: "short",
									year: "numeric",
								})
							: "Verified";
						return (
							<article
								key={lead.id}
								className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_4px_16px_rgba(25,48,37,0.035)]"
							>
								<div className="flex flex-wrap items-start justify-between gap-3">
									<div>
										<div className="flex flex-wrap items-center gap-2">
											<p className="text-[11px] font-semibold uppercase tracking-wide text-[#688573]">
												Entry #{lead.entry_no}
											</p>
											<span className="rounded-full bg-[#f1f5f1] px-2.5 py-1 text-[10px] font-semibold text-[#436b56]">
												{LEAD_TYPE_LABELS[lead.lead_type]}
											</span>
										</div>
										<h2 className="mt-1 text-lg font-semibold text-[#1d2925]">
											{lead.full_name}
										</h2>
									</div>
									<span className="rounded-full bg-[#eff8ef] px-3 py-1 text-[11px] font-semibold text-[#315d4c]">
										Verified {verifiedDate}
									</span>
								</div>

								<Link
									href={`/property/${lead.property_id}`}
									className="mt-4 block rounded-xl bg-[#f5f8f5] p-3 transition hover:bg-[#eff5f0]"
								>
									<span className="block truncate text-sm font-semibold text-[#315d4c]">
										{lead.property_title || "Property"}
									</span>
									<span className="mt-1 block truncate text-xs text-[#78827d]">
										{lead.property_location}, {lead.property_city}
									</span>
								</Link>

								{lead.lead_type === "site_visit" && (
									<p className="mt-3 rounded-lg border border-[#dce6de] bg-[#f7faf7] px-3 py-2 text-xs font-medium text-[#315d4c]">
										Visit requested:{" "}
										{lead.preferred_visit_date
											? new Date(
													`${lead.preferred_visit_date}T00:00:00`,
												).toLocaleDateString("en-IN", {
													day: "numeric",
													month: "short",
													year: "numeric",
												})
											: "Date not provided"}
										{lead.preferred_visit_slot &&
											` · ${PREFERRED_VISIT_SLOT_LABELS[lead.preferred_visit_slot]}`}
									</p>
								)}

								<p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-[#46544c]">
									{lead.message || "No message included."}
								</p>

								<div className="mt-5 flex flex-wrap gap-2 border-t border-[#edf0ed] pt-4">
									<a
										href={`tel:${getTelephoneNumber(lead.phone)}`}
										className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] hover:bg-[#f4f8f5]"
									>
										<Phone size={14} />
										Call
									</a>
									<a
										href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
										target="_blank"
										rel="noreferrer"
										className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] hover:bg-[#f4f8f5]"
									>
										<MessageCircle size={14} />
										WhatsApp
									</a>
									{lead.email && (
										<a
											href={`mailto:${lead.email}`}
											className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dce6de] px-3 text-xs font-semibold text-[#315d4c] hover:bg-[#f4f8f5]"
										>
											<Mail size={14} />
											Email
										</a>
									)}
								</div>
							</article>
						);
					})}
				</div>
			)}
		</section>
	);
}
