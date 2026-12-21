"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AmenitiesSelector from "@/components/amenities-selector";
import MultiImageUploader from "@/components/multi-image-uploader";
import {
	createProperty,
	DEFAULT_PROPERTY_IMAGE,
	deletePropertyImages,
	type NewPropertyListing,
	type PropertyTransaction,
} from "@/lib/properties";
import { useAuth } from "@/components/auth-provider";

function getFieldValue(formData: FormData, name: string): string {
	const value = formData.get(name);
	return typeof value === "string" ? value.trim() : "";
}

function formatPrice(price: number, transaction: PropertyTransaction): string {
	if (transaction === "Rent") {
		return `₹${price.toLocaleString("en-IN")} / mo`;
	}

	if (price >= 10000000) {
		return `₹${(price / 10000000).toFixed(2)} Cr`;
	}

	if (price >= 100000) {
		return `₹${(price / 100000).toFixed(1)} L`;
	}

	return `₹${price.toLocaleString("en-IN")}`;
}

export default function PostPropertyForm() {
	const router = useRouter();
	const { user } = useAuth();
	const [errorMessage, setErrorMessage] = useState("");
	const [gallery, setGallery] = useState<string[]>([]);
	const [amenities, setAmenities] = useState<string[]>([]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
	const [uploaderKey, setUploaderKey] = useState(0);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setErrorMessage("");
		if (!user) {
			router.replace("/login");
			return;
		}

		const form = event.currentTarget;
		const formData = new FormData(form);
		const title = getFieldValue(formData, "title");
		const city = getFieldValue(formData, "city");
		const location = getFieldValue(formData, "location");
		const transactionValue = getFieldValue(formData, "transaction");
		const bedrooms = Number(getFieldValue(formData, "bedrooms"));
		const priceValue = Number(getFieldValue(formData, "price"));
		const area = Number(getFieldValue(formData, "area"));
		const description = getFieldValue(formData, "description");

		if (
			!title ||
			!city ||
			!location ||
			(transactionValue !== "Buy" && transactionValue !== "Rent") ||
			![1, 2, 3, 4].includes(bedrooms) ||
			!Number.isSafeInteger(priceValue) ||
			priceValue <= 0 ||
			!Number.isSafeInteger(area) ||
			area <= 0 ||
			!description
		) {
			setErrorMessage(
				"Please complete all required fields with valid values.",
			);
			return;
		}

		const propertyGallery =
			gallery.length > 0 ? gallery : [DEFAULT_PROPERTY_IMAGE];
		const image = propertyGallery[0] ?? DEFAULT_PROPERTY_IMAGE;

		const transaction: PropertyTransaction = transactionValue;
		const property: NewPropertyListing = {
			title,
			city,
			location,
			transaction,
			bedrooms,
			area,
			price: formatPrice(priceValue, transaction),
			priceValue,
			priceLabel:
				transaction === "Buy"
					? `₹${Math.round(priceValue / area).toLocaleString("en-IN")} / sq.ft`
					: "Monthly rent",
			description,
			amenities,
			gallery: propertyGallery,
			tag: "New listing",
			image,
			imageAlt: `${title} property`,
		};

		setIsSubmitting(true);
		try {
			await createProperty(property, user.id);
			router.push("/");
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

	return (
		<form
			onSubmit={handleSubmit}
			onReset={() => {
				setErrorMessage("");
				if (user && gallery.length > 0) {
					void deletePropertyImages(gallery, user.id).catch(
						(error) => {
							setErrorMessage(
								error instanceof Error
									? `Form cleared, but uploaded photos could not be removed from Storage: ${error.message}`
									: "Form cleared, but uploaded photos could not be removed from Storage.",
							);
						},
					);
				}
				setGallery([]);
				setAmenities([]);
				setUploaderKey((key) => key + 1);
			}}
			className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-8"
		>
			<div className="grid gap-5 sm:grid-cols-2">
				<label className={`${labelClassName} sm:col-span-2`}>
					Property title <span className="text-[#b64a3b]">*</span>
					<input
						className={inputClassName}
						name="title"
						required
						maxLength={100}
						placeholder="e.g. Bright 3 BHK apartment with a balcony"
					/>
				</label>

				<label className={labelClassName}>
					City <span className="text-[#b64a3b]">*</span>
					<input
						className={inputClassName}
						name="city"
						required
						maxLength={60}
						placeholder="e.g. Bengaluru"
					/>
				</label>

				<label className={labelClassName}>
					Locality / location{" "}
					<span className="text-[#b64a3b]">*</span>
					<input
						className={inputClassName}
						name="location"
						required
						maxLength={100}
						placeholder="e.g. Whitefield"
					/>
				</label>

				<label className={labelClassName}>
					Listing type <span className="text-[#b64a3b]">*</span>
					<select
						className={inputClassName}
						name="transaction"
						defaultValue=""
						required
					>
						<option value="" disabled>
							Select Buy or Rent
						</option>
						<option value="Buy">Buy</option>
						<option value="Rent">Rent</option>
					</select>
				</label>

				<label className={labelClassName}>
					BHK <span className="text-[#b64a3b]">*</span>
					<select
						className={inputClassName}
						name="bedrooms"
						defaultValue=""
						required
					>
						<option value="" disabled>
							Select bedrooms
						</option>
						{[1, 2, 3, 4].map((bedrooms) => (
							<option key={bedrooms} value={bedrooms}>
								{bedrooms} BHK
							</option>
						))}
					</select>
				</label>

				<label className={labelClassName}>
					Price (₹) <span className="text-[#b64a3b]">*</span>
					<input
						className={inputClassName}
						name="price"
						type="number"
						min="1"
						max="9999999999999"
						step="1"
						required
						placeholder="e.g. 25000000"
					/>
					<span className="mt-1 block text-[11px] font-normal text-[#89938d]">
						Enter the full amount in rupees.
					</span>
				</label>

				<label className={labelClassName}>
					Area (sq.ft) <span className="text-[#b64a3b]">*</span>
					<input
						className={inputClassName}
						name="area"
						type="number"
						min="1"
						max="2147483647"
						step="1"
						required
						placeholder="e.g. 1200"
					/>
				</label>

				<MultiImageUploader
					key={uploaderKey}
					userId={user?.id ?? ""}
					onChange={setGallery}
					onUploadStateChange={setIsUploadingPhotos}
				/>

				<AmenitiesSelector
					selectedAmenities={amenities}
					onChange={setAmenities}
				/>

				<label className={`${labelClassName} sm:col-span-2`}>
					Description <span className="text-[#b64a3b]">*</span>
					<textarea
						className="mt-1.5 min-h-32 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal leading-6 text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
						name="description"
						required
						maxLength={2000}
						placeholder="Share what makes this property special."
					/>
				</label>
			</div>

			{errorMessage && (
				<p
					role="alert"
					className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
				>
					{errorMessage}
				</p>
			)}

			<div className="mt-7 flex flex-col-reverse justify-end gap-3 sm:flex-row">
				<button
					type="reset"
					disabled={isSubmitting || isUploadingPhotos}
					className="h-11 rounded-lg border border-[#dce6de] px-5 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
				>
					Clear form
				</button>
				<button
					type="submit"
					disabled={isSubmitting || isUploadingPhotos}
					className="h-11 rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214f40]"
				>
					{isSubmitting ? "Saving property..." : "Post property"}
				</button>
			</div>
		</form>
	);
}
