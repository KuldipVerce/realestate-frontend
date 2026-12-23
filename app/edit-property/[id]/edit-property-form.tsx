"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import AmenitiesSelector from "@/components/amenities-selector";
import { useAuth } from "@/components/auth-provider";
import MultiImageUploader from "@/components/multi-image-uploader";
import {
  deletePropertyImages,
  getOwnedPropertyById,
  type NewPropertyListing,
  type PropertyListing,
  type PropertyTransaction,
  updateProperty,
} from "@/lib/properties";

type EditPropertyFormProps = {
  propertyId: string;
};

function getFieldValue(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function formatPrice(
  priceValue: number,
  transaction: PropertyTransaction,
): string {
  if (transaction === "Rent") {
    return `₹${priceValue.toLocaleString("en-IN")} / mo`;
  }
  if (priceValue >= 10000000) {
    return `₹${(priceValue / 10000000).toFixed(2)} Cr`;
  }
  if (priceValue >= 100000) {
    return `₹${(priceValue / 100000).toFixed(1)} L`;
  }
  return `₹${priceValue.toLocaleString("en-IN")}`;
}

export default function EditPropertyForm({
  propertyId,
}: EditPropertyFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [property, setProperty] = useState<PropertyListing | null>(null);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [gallery, setGallery] = useState<string[]>([]);
  const [removedSavedImages, setRemovedSavedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!user) {
      return;
    }

    const userId = user.id;
    let isCurrent = true;
    async function loadProperty() {
      try {
        const ownedProperty = await getOwnedPropertyById(
          propertyId,
          userId,
        );
        if (isCurrent) {
          setProperty(ownedProperty);
          if (ownedProperty) {
            setAmenities(ownedProperty.amenities);
            setGallery(
              ownedProperty.gallery.length > 0
                ? ownedProperty.gallery
                : ownedProperty.image
                  ? [ownedProperty.image]
                  : [],
            );
          }
        }
      } catch (error) {
        if (isCurrent) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this property.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    void loadProperty();
    return () => {
      isCurrent = false;
    };
  }, [propertyId, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    if (!user || !property) {
      return;
    }

    const formData = new FormData(event.currentTarget);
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
      setErrorMessage("Please complete all required fields with valid values.");
      return;
    }

    if (gallery.length === 0) {
      setErrorMessage("Keep at least one photo for this property.");
      return;
    }

    const transaction: PropertyTransaction = transactionValue;
    const coverImage = gallery[0] ?? property.image;
    const updatedProperty: NewPropertyListing = {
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
      gallery,
      tag: property.tag,
      image: coverImage,
      imageAlt: `${title} property`,
    };

    setIsSaving(true);
    try {
      const savedProperty = await updateProperty(
        property.id,
        user.id,
        updatedProperty,
      );
      setProperty(savedProperty);
      setGallery(savedProperty.gallery);
      if (removedSavedImages.length > 0) {
        try {
          await deletePropertyImages(removedSavedImages, user.id);
        } catch (error) {
          setErrorMessage(
            `Property changes were saved, but some removed photos could not be deleted from Storage. ${
              error instanceof Error ? error.message : ""
            }`,
          );
          setIsSaving(false);
          return;
        }
      }
      router.push("/my-properties");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to update this property.",
      );
      setIsSaving(false);
    }
  }

  const inputClassName =
    "mt-1.5 h-11 w-full rounded-lg border border-[#dfe5e0] bg-white px-3 text-sm text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15";
  const labelClassName = "block text-xs font-semibold text-[#46544c]";

  if (isLoading) {
    return (
      <p className="rounded-2xl border border-[#e7ebe8] bg-white px-6 py-14 text-center text-sm text-[#78827d]">
        Loading property...
      </p>
    );
  }

  if (!property) {
    return (
      <div className="rounded-2xl border border-[#e7ebe8] bg-white p-6">
        <p className="text-sm font-semibold text-[#2c3933]">
          Property not found or you don&apos;t have permission to edit it.
        </p>
        {errorMessage && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {errorMessage}
          </p>
        )}
        <Link
          href="/my-properties"
          className="mt-4 inline-flex text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
        >
          Back to My Properties
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#e7ebe8] bg-white p-5 shadow-[0_8px_24px_rgba(25,48,37,0.04)] sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={`${labelClassName} sm:col-span-2`}>
          Property title
          <input
            className={inputClassName}
            name="title"
            defaultValue={property.title}
            required
            maxLength={100}
          />
        </label>
        <label className={labelClassName}>
          City
          <input
            className={inputClassName}
            name="city"
            defaultValue={property.city}
            required
            maxLength={60}
          />
        </label>
        <label className={labelClassName}>
          Locality / location
          <input
            className={inputClassName}
            name="location"
            defaultValue={property.location}
            required
            maxLength={100}
          />
        </label>
        <label className={labelClassName}>
          Listing type
          <select
            className={inputClassName}
            name="transaction"
            defaultValue={property.transaction}
            required
          >
            <option value="Buy">Buy</option>
            <option value="Rent">Rent</option>
          </select>
        </label>
        <label className={labelClassName}>
          BHK
          <select
            className={inputClassName}
            name="bedrooms"
            defaultValue={property.bedrooms}
            required
          >
            {[1, 2, 3, 4].map((bedrooms) => (
              <option key={bedrooms} value={bedrooms}>
                {bedrooms} BHK
              </option>
            ))}
          </select>
        </label>
        <label className={labelClassName}>
          Price (₹)
          <input
            className={inputClassName}
            name="price"
            type="number"
            defaultValue={property.priceValue}
            min="1"
            max="9999999999999"
            step="1"
            required
          />
        </label>
        <label className={labelClassName}>
          Area (sq.ft)
          <input
            className={inputClassName}
            name="area"
            type="number"
            defaultValue={property.area}
            min="1"
            max="2147483647"
            step="1"
            required
          />
        </label>
        <MultiImageUploader
          key={property.id}
          userId={user?.id ?? ""}
          initialImages={
            property.gallery.length > 0
              ? property.gallery
              : [property.image]
          }
          minImages={1}
          onChange={setGallery}
          onUploadStateChange={setIsUploadingPhotos}
          onRemovedSavedImagesChange={setRemovedSavedImages}
        />
        <AmenitiesSelector
          selectedAmenities={amenities}
          onChange={setAmenities}
        />
        <label className={`${labelClassName} sm:col-span-2`}>
          Description
          <textarea
            className="mt-1.5 min-h-32 w-full resize-y rounded-lg border border-[#dfe5e0] bg-white px-3 py-2.5 text-sm font-normal leading-6 text-[#1d2925] outline-none transition placeholder:text-[#a3aaa5] focus:border-[#668b72] focus:ring-2 focus:ring-[#668b72]/15"
            name="description"
            defaultValue={property.description}
            required
            maxLength={2000}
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
        <Link
          href="/my-properties"
          className="inline-flex h-11 items-center justify-center rounded-lg border border-[#dce6de] px-5 text-sm font-semibold text-[#315d4c] transition hover:bg-[#f4f8f5]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSaving || isUploadingPhotos}
          className="h-11 rounded-lg bg-[#214f40] px-6 text-sm font-semibold text-white transition hover:bg-[#193d32] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving changes..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}
