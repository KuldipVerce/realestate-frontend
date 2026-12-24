"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
	ArrowLeft,
	ArrowRight,
	Check,
} from "lucide-react";
import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type ChangeEvent,
} from "react";
import { useAuth } from "@/components/auth-provider";
import AmenitiesSelector from "@/components/amenities-selector";
import MultiImageUploader from "@/components/multi-image-uploader";
import PropertyFormFields from "@/components/property-form-fields";
import {
	createProperty,
	deletePropertyImages,
	type NewPropertyListing,
	type PropertyListing,
} from "@/lib/properties";
import {
	PROPERTY_CATEGORY_LABELS,
	PROPERTY_TYPE_LABELS,
	formatArea,
	formatPricePerSqft,
} from "@/lib/property-meta";
import { getPropertyFormDetails } from "@/lib/property-form";
import {
	AREA_UNITS,
	COMMERCIAL_PROPERTY_TYPES,
	FURNISHING_OPTIONS,
	OWNERSHIP_TYPES,
	POSTED_BY_OPTIONS,
	POSSESSION_STATUSES,
	PROPERTY_AGES,
	PROPERTY_CATEGORIES,
	PROPERTY_FACINGS,
	RESIDENTIAL_PROPERTY_TYPES,
	type AreaUnit,
	type ListingStatus,
	type PropertyCategory,
} from "@/lib/property-types";

const STEPS = [
	"Basic",
	"Location",
	"Specs",
	"Price & Terms",
	"Amenities & Photos",
	"Preview & Submit",
] as const;

type LocalDraft = {
	version: 1;
	step: number;
	fields: Record<string, string>;
	amenities: string[];
	gallery: string[];
};

function getFieldValue(formData: FormData, name: string): string {
	const value = formData.get(name);
	return typeof value === "string" ? value.trim() : "";
}

function readFormValues(form: HTMLFormElement): Record<string, string> {
	const values: Record<string, string> = {};
	for (const [name, value] of new FormData(form).entries()) {
		if (typeof value === "string") values[name] = value;
	}
	const negotiable = form.elements.namedItem("price_negotiable");
	if (negotiable instanceof HTMLInputElement) {
		values.price_negotiable = negotiable.checked ? "true" : "false";
	}
	return values;
}

function isLocalDraft(value: unknown): value is LocalDraft {
	if (!value || typeof value !== "object") return false;
	const draft = value as Partial<LocalDraft>;
	return (
		draft.version === 1 &&
		typeof draft.step === "number" &&
		Number.isInteger(draft.step) &&
		draft.step >= 1 &&
		draft.step <= STEPS.length &&
		Boolean(draft.fields) &&
		typeof draft.fields === "object" &&
		!Array.isArray(draft.fields) &&
		Array.isArray(draft.amenities) &&
		draft.amenities.every((amenity) => typeof amenity === "string") &&
		Array.isArray(draft.gallery) &&
		draft.gallery.every((url) => typeof url === "string")
	);
}

function numberOrNull(fields: Record<string, string>, name: string) {
	const value = fields[name];
	if (!value) return null;
	const number = Number(value);
	return Number.isFinite(number) ? number : null;
}

function selectValue<T extends string>(
	value: string,
	options: readonly T[],
	fallback: T,
): T {
	return options.find((option) => option === value) ?? fallback;
}

function initialValuesFromDraft(
	fields: Record<string, string>,
): Partial<PropertyListing> {
	const category = selectValue(
		fields.property_category,
		PROPERTY_CATEGORIES,
		"residential",
	);
	const typeOptions =
		category === "residential"
			? RESIDENTIAL_PROPERTY_TYPES
			: COMMERCIAL_PROPERTY_TYPES;
	const defaultType = category === "residential" ? "apartment" : "office";

	return {
		title: fields.title ?? "",
		city: fields.city ?? "",
		location: fields.location ?? "",
		transaction: selectValue(fields.transaction, ["Buy", "Rent"] as const, "Buy"),
		propertyCategory: category,
		propertyType: selectValue(fields.property_type, typeOptions, defaultType),
		societyName: fields.society_name ?? "",
		pincode: fields.pincode ?? "",
		bedrooms: numberOrNull(fields, "bedrooms") ?? 1,
		bathrooms: numberOrNull(fields, "bathrooms"),
		balconies: numberOrNull(fields, "balconies"),
		carpetArea: numberOrNull(fields, "carpet_area"),
		builtUpArea: numberOrNull(fields, "built_up_area"),
		plotArea: numberOrNull(fields, "plot_area"),
		area: numberOrNull(fields, "area") ?? undefined,
		areaUnit: selectValue(fields.area_unit, AREA_UNITS, "sqft"),
		furnishing: fields.furnishing
			? selectValue(fields.furnishing, FURNISHING_OPTIONS, "unfurnished")
			: null,
		facing: fields.facing
			? selectValue(fields.facing, PROPERTY_FACINGS, "north")
			: null,
		floorNumber: numberOrNull(fields, "floor_number"),
		totalFloors: numberOrNull(fields, "total_floors"),
		propertyAge: fields.property_age
			? selectValue(fields.property_age, PROPERTY_AGES, "0_1_years")
			: null,
		possessionStatus: fields.possession_status
			? selectValue(
					fields.possession_status,
					POSSESSION_STATUSES,
					"ready_to_move",
				)
			: null,
		possessionDate: fields.possession_date ?? "",
		availableFrom: fields.available_from ?? "",
		ownershipType: fields.ownership_type
			? selectValue(fields.ownership_type, OWNERSHIP_TYPES, "freehold")
			: null,
		coveredParking: numberOrNull(fields, "covered_parking"),
		openParking: numberOrNull(fields, "open_parking"),
		priceNegotiable:
			fields.price_negotiable === "true" ||
			fields.price_negotiable === "on",
		securityDeposit: numberOrNull(fields, "security_deposit"),
		maintenanceCharges: numberOrNull(fields, "maintenance_charges"),
		postedBy: selectValue(fields.posted_by, POSTED_BY_OPTIONS, "owner"),
		reraId: fields.rera_id ?? "",
		description: fields.description ?? "",
	};
}

function validateStep(
	step: number,
	formData: FormData,
	gallery: string[],
): string {
	const value = (name: string) => getFieldValue(formData, name);

	if (step === 1) {
		const transaction = value("transaction");
		const category = value("property_category");
		if (transaction !== "Buy" && transaction !== "Rent") {
			return "Choose Buy or Rent.";
		}
		if (!PROPERTY_CATEGORIES.includes(category as PropertyCategory)) {
			return "Choose a property category.";
		}
		const typeOptions =
			category === "residential"
				? RESIDENTIAL_PROPERTY_TYPES
				: COMMERCIAL_PROPERTY_TYPES;
		if (!typeOptions.some((type) => type === value("property_type"))) {
			return "Choose a property type for the selected category.";
		}
		if (!POSTED_BY_OPTIONS.some((postedBy) => postedBy === value("posted_by"))) {
			return "Choose who is posting this property.";
		}
	}

	if (step === 2) {
		if (!value("title") || !value("city") || !value("location")) {
			return "Enter the property title, city, and locality.";
		}
		if (value("title").length > 100 || value("city").length > 60 || value("location").length > 100) {
			return "The title, city, or locality exceeds its allowed length.";
		}
		if (
			value("pincode") &&
			!/^[1-9]\d{5}$/.test(value("pincode"))
		) {
			return "Pincode must be 6 digits and start with 1–9.";
		}
	}

	if (step === 3) {
		if (!AREA_UNITS.includes(value("area_unit") as AreaUnit)) {
			return "Choose the area unit.";
		}
		const areas = ["carpet_area", "built_up_area", "plot_area", "area"]
			.map(value)
			.filter(Boolean)
			.map(Number);
		if (
			areas.some((area) => !Number.isFinite(area) || area <= 0) ||
			areas.length === 0
		) {
			return "Enter a positive carpet, built-up, plot, or total area.";
		}
		if (areas.some((area) => area > 2147483647)) {
			return "Area must be within the supported size limit.";
		}

		for (const [name, label, max] of [
			["bathrooms", "Bathrooms / washrooms", 30],
			["balconies", "Balconies", 20],
			["covered_parking", "Covered parking", 50],
			["open_parking", "Open parking", 50],
		] as const) {
			const raw = value(name);
			if (raw && (!Number.isInteger(Number(raw)) || Number(raw) < 0 || Number(raw) > max)) {
				return `${label} must be a whole number between 0 and ${max}.`;
			}
		}

		const floor = value("floor_number");
		const totalFloors = value("total_floors");
		if (floor && (!Number.isInteger(Number(floor)) || Number(floor) < -3 || Number(floor) > 150)) {
			return "Floor number must be a whole number from -3 to 150.";
		}
		if (totalFloors && (!Number.isInteger(Number(totalFloors)) || Number(totalFloors) < 1 || Number(totalFloors) > 150)) {
			return "Total floors must be a whole number from 1 to 150.";
		}
		if (floor && (!totalFloors || Number(floor) > Number(totalFloors))) {
			return "Total floors must be at least the selected floor number.";
		}
	}

	if (step === 4) {
		const price = Number(value("price"));
		if (!Number.isSafeInteger(price) || price <= 0 || price > 9999999999999) {
			return "Enter a valid whole-number price in rupees.";
		}
		for (const [name, label] of [
			["security_deposit", "Security deposit"],
			["maintenance_charges", "Maintenance charges"],
		]) {
			const raw = value(name);
			if (raw && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) {
				return `${label} must be 0 or greater.`;
			}
		}
		if (value("rera_id").length > 100) {
			return "RERA ID must be 100 characters or fewer.";
		}
	}

	if (step === 5) {
		if (!value("description")) return "Add a property description.";
		if (value("description").length > 2000) {
			return "Description must be 2,000 characters or fewer.";
		}
		if (gallery.length === 0) {
			return "Upload at least one property photo before previewing.";
		}
		if (value("image_alt").length > 200) {
			return "Image description must be 200 characters or fewer.";
		}
	}

	return "";
}

function pricePerSqftPreview(values: Record<string, string>): string | null {
	if (values.transaction === "Rent") return null;
	const priceValue = Number(values.price);
	const areaValue =
		values.carpet_area || values.built_up_area || values.plot_area || values.area;
	const area = Number(areaValue);
	const areaUnit = AREA_UNITS.includes(values.area_unit as AreaUnit)
		? (values.area_unit as AreaUnit)
		: "sqft";
	return formatPricePerSqft({
		transaction: values.transaction === "Rent" ? "Rent" : "Buy",
		priceValue,
		area: Number.isFinite(area) ? area : 0,
		areaUnit,
		carpetArea: numberOrNull(values, "carpet_area"),
		builtUpArea: numberOrNull(values, "built_up_area"),
		plotArea: numberOrNull(values, "plot_area"),
	});
}

function buildListing(
	formData: FormData,
	amenities: string[],
	gallery: string[],
): { listing: NewPropertyListing } | { error: string } {
	const title = getFieldValue(formData, "title");
	const city = getFieldValue(formData, "city");
	const location = getFieldValue(formData, "location");
	const description = getFieldValue(formData, "description");
	if (!title || !city || !location || !description || gallery.length === 0) {
		return { error: "Complete all required steps and add at least one photo." };
	}

	const propertyDetails = getPropertyFormDetails(formData);
	if ("error" in propertyDetails) return { error: propertyDetails.error };

	const image = gallery[0];
	return {
		listing: {
			title,
			city,
			location,
			...propertyDetails.data,
			description,
			amenities,
			gallery,
			image,
			imageAlt: getFieldValue(formData, "image_alt") || `${title} property`,
		},
	};
}

export default function PostPropertyForm() {
	const router = useRouter();
	const { user } = useAuth();
	const formRef = useRef<HTMLFormElement>(null);
	const [activeStep, setActiveStep] = useState(1);
	const [completedStep, setCompletedStep] = useState(1);
	const [stepMotion, setStepMotion] = useState({ x: 0, opacity: 1 });
	const [formInstanceKey, setFormInstanceKey] = useState(0);
	const [formValues, setFormValues] = useState<Record<string, string>>({});
	const [gallery, setGallery] = useState<string[]>([]);
	const [amenities, setAmenities] = useState<string[]>([]);
	const [localDraft, setLocalDraft] = useState<LocalDraft | null>(null);
	const [hasLocalDraft, setHasLocalDraft] = useState(false);
	const [isResumed, setIsResumed] = useState(false);
	const [preview, setPreview] = useState<NewPropertyListing | null>(null);
	const [savedPropertyId, setSavedPropertyId] = useState("");
	const [errorMessage, setErrorMessage] = useState("");
	const [successMessage, setSuccessMessage] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
	const draftKey = user ? `nviraa_post_draft_${user.id}` : "";
	const restoredInitialValues = useMemo(
		() => (isResumed && localDraft ? initialValuesFromDraft(localDraft.fields) : undefined),
		[isResumed, localDraft],
	);

	useEffect(() => {
		if (!draftKey) return;
		try {
			const saved = window.localStorage.getItem(draftKey);
			if (!saved) return;
			const parsed: unknown = JSON.parse(saved);
			if (!isLocalDraft(parsed)) {
				throw new Error("The saved property draft has an unsupported format.");
			}
			setLocalDraft(parsed);
			setHasLocalDraft(true);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to read the saved property draft.",
			);
		}
	}, [draftKey]);

	function persistDraft(
		form: HTMLFormElement,
		step = activeStep,
		nextAmenities = amenities,
		nextGallery = gallery,
		values = readFormValues(form),
	) {
		if (!draftKey) return;
		try {
			window.localStorage.setItem(
				draftKey,
				JSON.stringify({
					version: 1,
					step,
					fields: values,
					amenities: nextAmenities,
					gallery: nextGallery,
				} satisfies LocalDraft),
			);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? `Unable to auto-save this draft: ${error.message}`
					: "Unable to auto-save this draft.",
			);
		}
	}

	function handleFormChange(event: ChangeEvent<HTMLFormElement>) {
		const values = readFormValues(event.currentTarget);
		setFormValues(values);
		setErrorMessage("");
		if (hasLocalDraft && !isResumed) {
			setHasLocalDraft(false);
			setLocalDraft(null);
			setIsResumed(true);
		}
		persistDraft(event.currentTarget, activeStep, amenities, gallery, values);
	}

	function resumeSavedDraft() {
		if (!localDraft) return;
		setFormValues(localDraft.fields);
		setAmenities(localDraft.amenities);
		setGallery(localDraft.gallery);
		setActiveStep(Math.min(localDraft.step, 5));
		setCompletedStep(Math.max(1, Math.min(localDraft.step - 1, 5)));
		setIsResumed(true);
		setErrorMessage("");
		setFormInstanceKey((key) => key + 1);
	}

	async function discardSavedDraft() {
		if (!user || !draftKey) return;
		setErrorMessage("");
		try {
			const storedDraft = window.localStorage.getItem(draftKey);
			let imagesToDelete = localDraft?.gallery ?? [];
			if (storedDraft) {
				const parsed: unknown = JSON.parse(storedDraft);
				if (isLocalDraft(parsed)) imagesToDelete = parsed.gallery;
			}
			if (imagesToDelete.length > 0) {
				await deletePropertyImages(imagesToDelete, user.id);
			}
			window.localStorage.removeItem(draftKey);
			setLocalDraft(null);
			setHasLocalDraft(false);
			setIsResumed(false);
			setFormValues({});
			setAmenities([]);
			setGallery([]);
			setActiveStep(1);
			setCompletedStep(1);
			setPreview(null);
			setFormInstanceKey((key) => key + 1);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? `Unable to discard the saved draft: ${error.message}`
					: "Unable to discard the saved draft.",
			);
		}
	}

	function changeAmenities(nextAmenities: string[]) {
		setAmenities(nextAmenities);
		if (formRef.current) {
			persistDraft(formRef.current, activeStep, nextAmenities, gallery);
		}
	}

	function changeGallery(nextGallery: string[]) {
		setGallery(nextGallery);
		if (formRef.current) {
			persistDraft(formRef.current, activeStep, amenities, nextGallery);
		}
	}

	function animateStep(direction: 1 | -1) {
		setStepMotion({ x: direction * 16, opacity: 0.72 });
		window.requestAnimationFrame(() => setStepMotion({ x: 0, opacity: 1 }));
	}

	function goBack() {
		if (activeStep <= 1) return;
		const previousStep = activeStep - 1;
		animateStep(-1);
		setActiveStep(previousStep);
		setPreview(null);
		if (formRef.current) {
			persistDraft(formRef.current, previousStep);
		}
		setErrorMessage("");
	}

	function goToCompletedStep(step: number) {
		if (step >= activeStep || step > completedStep) return;
		animateStep(-1);
		setActiveStep(step);
		setPreview(null);
		if (formRef.current) persistDraft(formRef.current, step);
		setErrorMessage("");
	}

	function goNext() {
		const form = formRef.current;
		if (!form) return;
		setErrorMessage("");
		const formData = new FormData(form);
		const validationError = validateStep(activeStep, formData, gallery);
		if (validationError) {
			setErrorMessage(validationError);
			return;
		}

		if (activeStep === 5) {
			const result = buildListing(formData, amenities, gallery);
			if ("error" in result) {
				setErrorMessage(result.error);
				return;
			}
			setPreview(result.listing);
			animateStep(1);
			setActiveStep(6);
			setCompletedStep(5);
			persistDraft(form, 6);
			return;
		}

		const nextStep = activeStep + 1;
		animateStep(1);
		setCompletedStep((current) => Math.max(current, activeStep));
		setActiveStep(nextStep);
		persistDraft(form, nextStep);
	}

	async function saveProperty(listingStatus: ListingStatus) {
		const form = formRef.current;
		if (!user || !form) {
			router.replace("/login");
			return;
		}
		setErrorMessage("");
		const result = buildListing(new FormData(form), amenities, gallery);
		if ("error" in result) {
			setErrorMessage(result.error);
			return;
		}

		setIsSubmitting(true);
		try {
			const saved = await createProperty(result.listing, user.id, listingStatus);
			let draftCleanupWarning = "";
			try {
				window.localStorage.removeItem(draftKey);
				setLocalDraft(null);
				setHasLocalDraft(false);
			} catch (error) {
				draftCleanupWarning =
					error instanceof Error
						? ` The property was saved, but this device could not clear its local draft: ${error.message}`
						: " The property was saved, but this device could not clear its local draft.";
			}
			setSavedPropertyId(saved.id);
			setSuccessMessage(
				(listingStatus === "draft"
					? "Your draft has been saved and is not public. You can submit it for review from My Properties."
					: saved.moderationStatus === "pending"
						? "Submitted successfully. Your listing is pending admin approval and will not be public until it is approved."
						: "Submitted successfully. Check My Properties for its current review status.") +
					draftCleanupWarning,
			);
			setIsSubmitting(false);
		} catch (error) {
			setErrorMessage(
				error instanceof Error
					? error.message
					: "Unable to save this property. Please try again.",
			);
			setIsSubmitting(false);
		}
	}

	const inputClassName =
		"mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";
	const labelClassName = "block text-xs font-semibold text-[#46544c]";
	const pricePreview = pricePerSqftPreview(formValues);

	if (successMessage) {
		return (
			<section
				role="status"
				className="rounded-2xl border border-primary/20 bg-card p-6 shadow-luxury sm:p-8"
			>
				<h2 className="text-xl font-semibold text-[#1d2925]">
					{successMessage.startsWith("Your draft")
						? "Draft saved"
						: "Property submitted"}
				</h2>
				<p className="mt-2 text-sm leading-6 text-primary">
					{successMessage}
				</p>
				<div className="mt-5 flex flex-wrap gap-3">
					<Link
						href="/my-properties"
						className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
					>
						View My Properties
					</Link>
					{savedPropertyId && (
						<Link
							href={`/property/${savedPropertyId}`}
							className="inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-semibold text-primary transition hover:bg-secondary"
						>
							View listing
						</Link>
					)}
				</div>
			</section>
		);
	}

	return (
		<>
			{hasLocalDraft && localDraft && (
				<div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/40 bg-gold-soft px-4 py-3">
					<p className="text-sm text-forest-deep">
						{isResumed
							? "Your saved property draft is restored and auto-saved on changes."
							: "A saved property draft is available on this device."}
					</p>
					<div className="flex gap-2">
						{!isResumed && (
							<button
								type="button"
								onClick={resumeSavedDraft}
								className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
							>
								Resume saved draft
							</button>
						)}
						<button
							type="button"
							onClick={() => void discardSavedDraft()}
							className="rounded-lg border border-gold/50 px-3 py-2 text-xs font-semibold text-forest-deep"
						>
							Discard draft
						</button>
					</div>
				</div>
			)}

			<div className="mb-6 overflow-x-auto rounded-2xl border border-border/75 bg-card p-4 shadow-sm sm:p-5">
				<div
					className="mb-4 h-1.5 overflow-hidden rounded-full bg-secondary"
					role="progressbar"
					aria-label="Property listing progress"
					aria-valuemin={1}
					aria-valuemax={STEPS.length}
					aria-valuenow={activeStep}
				>
					<motion.span
						className="block h-full rounded-full bg-primary"
						animate={{ width: `${(activeStep / STEPS.length) * 100}%` }}
						transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
					/>
				</div>
				<ol className="flex min-w-[720px] items-center">
					{STEPS.map((title, index) => {
						const step = index + 1;
						const completed = step < activeStep || step <= completedStep;
						const current = step === activeStep;
						return (
							<li
								key={title}
								className="flex flex-1 items-center last:flex-none"
							>
								<button
									type="button"
									onClick={() => goToCompletedStep(step)}
									disabled={!completed || current}
									aria-current={current ? "step" : undefined}
									className="flex items-center gap-2 disabled:cursor-default"
								>
									<span
										className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
											current
												? "bg-primary text-primary-foreground"
												: completed
													? "bg-primary/10 text-primary"
													: "bg-muted text-muted-foreground"
										}`}
									>
										{completed && !current ? <Check size={15} /> : step}
									</span>
									<span
										className={`whitespace-nowrap text-xs font-semibold ${
											current || completed
												? "text-primary"
												: "text-muted-foreground"
										}`}
									>
										{title}
									</span>
								</button>
								{step < STEPS.length && (
									<span className="mx-3 h-px flex-1 bg-border" />
								)}
							</li>
						);
					})}
				</ol>
			</div>

			<form
				key={formInstanceKey}
				ref={formRef}
				onChange={handleFormChange}
				className="rounded-2xl border border-border/75 bg-card p-5 shadow-luxury sm:p-8"
			>
				<div className="mb-6">
					<p className="text-[11px] font-bold uppercase tracking-[1.4px] text-primary/75">
						Step {activeStep} of {STEPS.length}
					</p>
					<AnimatePresence mode="wait" initial={false}>
						<motion.h2
							key={activeStep}
							initial={{ opacity: 0, x: 10 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -10 }}
							transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
							className="mt-1 font-display text-xl font-semibold text-foreground"
						>
							{STEPS[activeStep - 1]}
						</motion.h2>
					</AnimatePresence>
				</div>

				<fieldset
					disabled={hasLocalDraft && !isResumed}
					className="contents"
				>
				<motion.div
					animate={stepMotion}
					transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
					className="grid gap-5 sm:grid-cols-2"
				>
					<div className="contents" hidden={activeStep !== 2}>
						<label className={`${labelClassName} sm:col-span-2`}>
							Property title <span className="text-[#b64a3b">*</span>
							<input
								className={inputClassName}
								name="title"
								defaultValue={restoredInitialValues?.title ?? ""}
								required
								maxLength={100}
								placeholder="e.g. Bright 3 BHK apartment with a balcony"
							/>
						</label>
						<label className={labelClassName}>
							City <span className="text-[#b64a3b">*</span>
							<input
								className={inputClassName}
								name="city"
								defaultValue={restoredInitialValues?.city ?? ""}
								required
								maxLength={60}
								placeholder="e.g. Bengaluru"
							/>
						</label>
						<label className={labelClassName}>
							Locality / location <span className="text-[#b64a3b">*</span>
							<input
								className={inputClassName}
								name="location"
								defaultValue={restoredInitialValues?.location ?? ""}
								required
								maxLength={100}
								placeholder="e.g. Whitefield"
							/>
						</label>
					</div>

					<PropertyFormFields
						initialValues={restoredInitialValues}
						wizardStep={activeStep}
					/>

					<div className="contents" hidden={activeStep !== 4}>
						<label className={`${labelClassName} sm:col-span-2`}>
							Price (₹) <span className="text-[#b64a3b">*</span>
							<input
								className={inputClassName}
								name="price"
								type="number"
								min="1"
								max="9999999999999"
								step="1"
								defaultValue={formValues.price ?? ""}
								required
								placeholder="e.g. 25000000"
							/>
							<span className="mt-1 block text-[11px] font-normal text-[#89938d]">
								Enter the full amount in rupees.
							</span>
						</label>
						{pricePreview && (
							<p className="sm:col-span-2 rounded-lg bg-[#f4f8f5] px-3 py-2 text-sm font-semibold text-[#315d4c]">
								Estimated price: {pricePreview}
							</p>
						)}
					</div>

					<div className="contents" hidden={activeStep !== 5}>
						<AmenitiesSelector
							selectedAmenities={amenities}
							onChange={changeAmenities}
						/>
						<label className={`${labelClassName} sm:col-span-2`}>
							Description <span className="text-[#b64a3b">*</span>
							<textarea
								className="mt-1.5 min-h-32 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal leading-6 text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
								name="description"
								defaultValue={restoredInitialValues?.description ?? ""}
								required
								maxLength={2000}
								placeholder="Share what makes this property special."
							/>
						</label>
						<MultiImageUploader
							key={`${formInstanceKey}-photos`}
							userId={user?.id ?? ""}
							initialImages={gallery}
							onChange={changeGallery}
							onUploadStateChange={setIsUploadingPhotos}
						/>
						<label className={`${labelClassName} sm:col-span-2`}>
							Cover image description
							<input
								className={inputClassName}
								name="image_alt"
								defaultValue={
									formValues.image_alt ??
									(restoredInitialValues?.title
										? `${restoredInitialValues.title} property`
										: "")
								}
								maxLength={200}
								placeholder="Describe the main property photo"
							/>
						</label>
					</div>

					{activeStep === 6 && preview && (
						<div className="sm:col-span-2">
							<div className="overflow-hidden rounded-2xl border border-[#e7ebe8] bg-white">
								<div className="relative aspect-[16/8] bg-[#e8ede8]">
									<Image
										src={preview.image}
										alt={preview.imageAlt}
										fill
										unoptimized
										sizes="(max-width: 640px) 100vw, 760px"
										className="object-cover"
									/>
									<span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#315d4c] shadow-sm">
										For {preview.transaction}
									</span>
								</div>
								<div className="p-5 sm:p-6">
									<div className="flex flex-wrap items-start justify-between gap-3">
										<div>
											<p className="text-2xl font-bold text-[#1d2925]">
												{preview.price}
											</p>
											<p className="mt-1 text-xs text-[#78827d]">
												{preview.priceLabel}
											</p>
										</div>
										<span className="rounded-full bg-[#f1f5f1] px-3 py-1.5 text-xs font-semibold text-[#436b56]">
											{preview.propertyCategory
												? PROPERTY_CATEGORY_LABELS[preview.propertyCategory]
												: "Property"}{" "}
											·{" "}
											{preview.propertyType
												? PROPERTY_TYPE_LABELS[preview.propertyType]
												: "Listing"}
										</span>
									</div>
									<h3 className="mt-4 text-xl font-semibold text-[#1d2925]">
										{preview.title}
									</h3>
									<p className="mt-1 text-sm text-[#78827d]">
										{preview.location}, {preview.city}
										{preview.societyName ? ` · ${preview.societyName}` : ""}
										{preview.pincode ? ` · ${preview.pincode}` : ""}
									</p>
									<div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-[#436b56]">
										{preview.bedrooms > 0 && (
											<span className="rounded-full bg-[#f1f5f1] px-3 py-1.5">
												{preview.bedrooms} BHK
											</span>
										)}
										<span className="rounded-full bg-[#f1f5f1] px-3 py-1.5">
											{formatArea(preview.area, preview.areaUnit)}
										</span>
										{preview.bathrooms !== null && (
											<span className="rounded-full bg-[#f1f5f1] px-3 py-1.5">
												{preview.bathrooms}{" "}
												{preview.propertyCategory === "commercial"
													? "washrooms"
													: "bathrooms"}
											</span>
										)}
									</div>
									{preview.amenities.length > 0 && (
										<div className="mt-5">
											<p className="text-xs font-semibold text-[#46544c]">
												Amenities
											</p>
											<p className="mt-1 text-sm text-[#68736d]">
												{preview.amenities.join(" · ")}
											</p>
										</div>
									)}
									<div className="mt-5 border-t border-[#edf0ed] pt-4">
										<p className="whitespace-pre-wrap text-sm leading-6 text-[#46544c]">
											{preview.description}
										</p>
									</div>
									<div className="mt-5 grid gap-2 text-xs text-[#68736d] sm:grid-cols-2">
										{preview.furnishing && (
											<p>Furnishing: {preview.furnishing.replaceAll("_", " ")}</p>
										)}
										{preview.facing && (
											<p>Facing: {preview.facing.replaceAll("_", " ")}</p>
										)}
										{preview.propertyAge && (
											<p>Property age: {preview.propertyAge.replaceAll("_", " ")}</p>
										)}
										{preview.possessionStatus && (
											<p>
												Possession:{" "}
												{preview.possessionStatus.replaceAll("_", " ")}
											</p>
										)}
										{preview.possessionDate && (
											<p>Possession date: {preview.possessionDate}</p>
										)}
										{preview.floorNumber !== null && (
											<p>
												Floor: {preview.floorNumber}
												{preview.totalFloors !== null
													? ` of ${preview.totalFloors}`
													: ""}
											</p>
										)}
										{preview.balconies !== null && (
											<p>Balconies: {preview.balconies}</p>
										)}
										{preview.ownershipType && (
											<p>
												Ownership: {preview.ownershipType.replaceAll("_", " ")}
											</p>
										)}
										{preview.coveredParking !== null && (
											<p>Covered parking: {preview.coveredParking}</p>
										)}
										{preview.openParking !== null && (
											<p>Open parking: {preview.openParking}</p>
										)}
										{preview.transaction === "Rent" &&
											preview.securityDeposit !== null && (
												<p>
													Security deposit: ₹
													{preview.securityDeposit.toLocaleString("en-IN")}
												</p>
											)}
										{preview.transaction === "Rent" &&
											preview.maintenanceCharges !== null && (
												<p>
													Maintenance: ₹
													{preview.maintenanceCharges.toLocaleString("en-IN")}
												</p>
											)}
										{preview.availableFrom && (
											<p>Available from: {preview.availableFrom}</p>
										)}
										{preview.postedBy && (
											<p>Posted by: {preview.postedBy}</p>
										)}
										{preview.priceNegotiable && <p>Price is negotiable</p>}
										{preview.reraId && <p>RERA ID: {preview.reraId}</p>}
									</div>
									<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
										{preview.gallery.map((image, index) => (
											<div
												key={`${image}-${index}`}
												className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#e8ede8]"
											>
												<Image
													src={image}
													alt={`${preview.imageAlt} ${index + 1}`}
													fill
													unoptimized
													sizes="(max-width: 640px) 50vw, 250px"
													className="object-cover"
												/>
											</div>
										))}
									</div>
								</div>
							</div>
							<p className="mt-4 rounded-xl bg-[#f0f7f1] px-4 py-3 text-sm text-[#315d4c]">
								Submitting for review keeps this listing pending and private
								until an admin approves it.
							</p>
						</div>
					)}
				</motion.div>
				</fieldset>

				{errorMessage && (
					<p
						role="alert"
						className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
					>
						{errorMessage}
					</p>
				)}

				<div className="mt-7 flex flex-col-reverse justify-between gap-3 sm:flex-row">
					<button
						type="button"
						onClick={goBack}
						disabled={
							activeStep === 1 ||
							isSubmitting ||
							(hasLocalDraft && !isResumed)
						}
						className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#dce6de] px-5 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-45"
					>
						<ArrowLeft size={16} />
						Back
					</button>
					{activeStep < 6 ? (
						<button
							type="button"
							onClick={goNext}
							disabled={
								isUploadingPhotos ||
								isSubmitting ||
								(hasLocalDraft && !isResumed)
							}
							className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60"
						>
							{isUploadingPhotos ? "Uploading photos..." : activeStep === 5 ? "Preview listing" : "Next"}
							<ArrowRight size={16} />
						</button>
					) : (
						<div className="flex flex-col-reverse gap-3 sm:flex-row">
							<button
								type="button"
								onClick={() => void saveProperty("draft")}
								disabled={isSubmitting || isUploadingPhotos}
								className="h-11 rounded-lg border border-[#dce6de] px-5 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5] disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSubmitting ? "Saving..." : "Save as Draft"}
							</button>
							<button
								type="button"
								onClick={() => void saveProperty("active")}
								disabled={isSubmitting || isUploadingPhotos}
								className="h-11 rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSubmitting ? "Submitting..." : "Submit for Review"}
							</button>
						</div>
					)}
				</div>
			</form>
		</>
	);
}
