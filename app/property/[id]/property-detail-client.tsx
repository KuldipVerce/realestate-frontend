"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BedDouble, MapPin, Ruler } from "lucide-react";
import {
  getPropertyById,
  type PropertyListing,
} from "@/lib/properties";
import PropertyBadges from "@/components/property-badges";
import PropertyLifecycleBadges from "@/components/property-lifecycle-badges";
import SiteHeader from "@/components/site-header";
import PropertyGallery from "@/components/property-gallery";
import PropertyEngagementActions from "@/components/property-engagement-actions";
import SimilarProperties from "@/components/similar-properties";
import ContactOwnerForm from "./contact-owner-form";
import {
  FACING_LABELS,
  formatArea,
  formatPricePerSqft,
  FURNISHING_LABELS,
  OWNERSHIP_TYPE_LABELS,
  POSTED_BY_LABELS,
  POSSESSION_STATUS_LABELS,
  PROPERTY_AGE_LABELS,
  PROPERTY_CATEGORY_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/lib/property-meta";

type PropertyDetailClientProps = {
  id: string;
};

export default function PropertyDetailClient({
  id,
}: PropertyDetailClientProps) {
  const [listing, setListing] = useState<PropertyListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const specifications = listing
    ? [
        listing.propertyCategory
          ? {
              label: "Property category",
              value: PROPERTY_CATEGORY_LABELS[listing.propertyCategory],
            }
          : null,
        listing.propertyType
          ? {
              label: "Property type",
              value: PROPERTY_TYPE_LABELS[listing.propertyType],
            }
          : null,
        listing.area > 0
          ? {
              label: "Area",
              value: formatArea(listing.area, listing.areaUnit),
            }
          : null,
        listing.societyName
          ? { label: "Society / building", value: listing.societyName }
          : null,
        listing.pincode ? { label: "Pincode", value: listing.pincode } : null,
        listing.bedrooms > 0
          ? { label: "Bedrooms", value: `${listing.bedrooms} BHK` }
          : null,
        listing.bathrooms !== null
          ? {
              label:
                listing.propertyCategory === "commercial" &&
                listing.propertyType !== "commercial_land"
                  ? "Washrooms"
                  : "Bathrooms",
              value: String(listing.bathrooms),
            }
          : null,
        listing.balconies !== null
          ? { label: "Balconies", value: String(listing.balconies) }
          : null,
        listing.carpetArea !== null
          ? {
              label: "Carpet area",
              value: formatArea(listing.carpetArea, listing.areaUnit),
            }
          : null,
        listing.builtUpArea !== null
          ? {
              label: "Built-up area",
              value: formatArea(listing.builtUpArea, listing.areaUnit),
            }
          : null,
        listing.plotArea !== null
          ? {
              label: "Plot area",
              value: formatArea(listing.plotArea, listing.areaUnit),
            }
          : null,
        listing.furnishing
          ? {
              label: "Furnishing",
              value: FURNISHING_LABELS[listing.furnishing],
            }
          : null,
        listing.facing
          ? { label: "Facing", value: FACING_LABELS[listing.facing] }
          : null,
        listing.floorNumber !== null
          ? { label: "Floor number", value: String(listing.floorNumber) }
          : null,
        listing.totalFloors !== null
          ? { label: "Total floors", value: String(listing.totalFloors) }
          : null,
        listing.propertyAge
          ? {
              label: "Property age",
              value: PROPERTY_AGE_LABELS[listing.propertyAge],
            }
          : null,
        listing.possessionStatus
          ? {
              label: "Possession status",
              value: POSSESSION_STATUS_LABELS[listing.possessionStatus],
            }
          : null,
        listing.possessionDate
          ? { label: "Possession date", value: listing.possessionDate }
          : null,
        listing.availableFrom
          ? { label: "Available from", value: listing.availableFrom }
          : null,
        listing.ownershipType
          ? {
              label: "Ownership type",
              value: OWNERSHIP_TYPE_LABELS[listing.ownershipType],
            }
          : null,
        listing.coveredParking !== null
          ? {
              label: "Covered parking",
              value: String(listing.coveredParking),
            }
          : null,
        listing.openParking !== null
          ? { label: "Open parking", value: String(listing.openParking) }
          : null,
        listing.priceNegotiable !== null
          ? {
              label: "Price negotiable",
              value: listing.priceNegotiable ? "Yes" : "No",
            }
          : null,
        listing.securityDeposit !== null
          ? {
              label: "Security deposit",
              value: `₹${listing.securityDeposit.toLocaleString("en-IN")}`,
            }
          : null,
        listing.maintenanceCharges !== null
          ? {
              label: "Maintenance charges",
              value: `₹${listing.maintenanceCharges.toLocaleString("en-IN")}`,
            }
          : null,
        listing.postedBy
          ? { label: "Posted by", value: POSTED_BY_LABELS[listing.postedBy] }
          : null,
      ].filter((item): item is { label: string; value: string } => item !== null)
    : [];
  const priceCaption = listing
    ? listing.transaction === "Rent"
      ? "Monthly rent"
      : formatPricePerSqft(listing)
    : null;

  useEffect(() => {
    let isCurrent = true;

    async function loadListing() {
      try {
        const loadedListing = await getPropertyById(id);
        if (isCurrent) {
          setListing(loadedListing);
          setLoadError("");
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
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

    void loadListing();

    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (!listing) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8f6] px-5">
        <section className="max-w-md rounded-2xl border border-[#e7ebe8] bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold text-[#1d2925]">
            {isLoading ? "Loading property..." : "Property not found"}
          </h1>
          {loadError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {loadError}
            </p>
          )}
          {!isLoading && (
            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#315d4c] hover:text-[#193d32]"
            >
              <ArrowLeft size={16} />
              Back to homes
            </Link>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f6] pb-16">
      <div className="border-b border-[#e7ebe8] bg-white">
        <SiteHeader />
      </div>

      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {(listing.listingStatus !== "active" ||
          listing.moderationStatus !== "approved") && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900"
          >
            This listing is not publicly visible. Only its owner and admins can
            view it.
          </div>
        )}
        <div className="pb-6 pt-8 sm:pt-10">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#688573]">
            {listing.tag !== "Verified" && (
              <span className="rounded-full bg-[#eaf1eb] px-3 py-1.5">
                {listing.tag}
              </span>
            )}
            <span className="rounded-full bg-[#eaf1eb] px-3 py-1.5">
              For {listing.transaction}
            </span>
            <PropertyBadges property={listing} />
            <PropertyLifecycleBadges
              property={listing}
              prominentVerified
            />
            {listing.reraId && (
              <span className="rounded-full border border-[#dce8dd] bg-[#f4f8f5] px-3 py-1.5 text-xs font-semibold text-[#436b56]">
                RERA ID: {listing.reraId}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-[-1px] text-[#1d2925] sm:text-[34px]">
            {listing.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-[#78827d]">
            <MapPin size={16} className="text-[#688573]" />
            {listing.location}, {listing.city}
          </p>
          <div className="mt-4">
            <PropertyEngagementActions listing={listing} />
          </div>
        </div>

        <PropertyGallery
          images={
            listing.gallery.length > 0 ? listing.gallery : [listing.image]
          }
          imageAlt={listing.imageAlt}
          propertyTitle={listing.title}
        />

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.8fr)]">
          <div className="space-y-7">
            <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <p className="text-3xl font-bold tracking-[-1px] text-[#1d2925]">
                    {listing.price}
                  </p>
                  {priceCaption && (
                    <p className="mt-1.5 text-sm text-[#78827d]">
                      {priceCaption}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {listing.bedrooms > 0 && (
                    <span className="inline-flex items-center gap-2 rounded-xl bg-[#f1f5f1] px-3.5 py-2.5 text-sm font-semibold text-[#436b56]">
                      <BedDouble size={17} />
                      {listing.bedrooms} BHK
                    </span>
                  )}
                  <span className="inline-flex items-center gap-2 rounded-xl bg-[#f1f5f1] px-3.5 py-2.5 text-sm font-semibold text-[#436b56]">
                    <Ruler size={17} />
                    {formatArea(listing.area, listing.areaUnit)}
                  </span>
                </div>
              </div>
              <div className="my-6 border-t border-[#edf0ed]" />
              <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
                Property Specifications
              </h2>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {specifications.map(({ label, value }) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[#f7f9f7] px-4 py-3"
                  >
                    <dt className="text-[11px] font-medium text-[#78827d]">
                      {label}
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#2c3933]">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="my-6 border-t border-[#edf0ed]" />
              <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
                About this property
              </h2>
              <p className="mt-3 text-sm leading-7 text-[#68736d]">
                {listing.description}
              </p>
            </section>

            {listing.amenities.length > 0 && (
              <section className="rounded-2xl border border-[#e7ebe8] bg-white p-5 sm:p-7">
                <h2 className="text-xl font-semibold tracking-[-0.5px] text-[#1d2925]">
                  Amenities
                </h2>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {listing.amenities.map((amenity, index) => (
                    <li
                      key={`${amenity}-${index}`}
                      className="rounded-full border border-[#dce8dd] bg-[#f1f6f1] px-3.5 py-2 text-sm font-medium text-[#436b56]"
                    >
                      {amenity}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            {listing.listingStatus === "active" &&
            listing.moderationStatus === "approved" ? (
              <ContactOwnerForm
                propertyId={listing.id}
                propertyTitle={listing.title}
              />
            ) : (
              <p className="rounded-2xl border border-[#e7ebe8] bg-white p-5 text-sm leading-6 text-[#78827d]">
                Inquiries are available only for publicly listed properties.
              </p>
            )}
          </aside>
        </div>
      </div>
      <SimilarProperties listing={listing} />
    </main>
  );
}
