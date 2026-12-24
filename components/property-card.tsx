"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import PropertyBadges from "@/components/property-badges";
import SavePropertyButton from "@/components/save-property-button";
import {
  formatArea,
  formatPricePerSqft,
} from "@/lib/property-meta";
import type { PropertyListing } from "@/lib/properties";

type PropertyCardProps = {
  listing: PropertyListing;
  loading?: "eager" | "lazy";
};

export default function PropertyCard({
  listing,
  loading = "lazy",
}: PropertyCardProps) {
  const coverPhoto = listing.gallery[0] || listing.image;
  const priceCaption =
    listing.transaction === "Rent"
      ? "Monthly rent"
      : formatPricePerSqft(listing);

  return (
    <article className="group overflow-hidden rounded-[18px] border border-[#e9edea] bg-white shadow-[0_2px_8px_rgba(25,48,37,0.025)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_36px_rgba(25,48,37,0.1)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#e8ede8]">
        <Link
          href={`/property/${listing.id}`}
          aria-label={`View ${listing.title}`}
          className="absolute inset-0"
        >
          <Image
            src={coverPhoto}
            alt={listing.imageAlt}
            fill
            unoptimized={!coverPhoto.startsWith("https://images.unsplash.com/")}
            loading={loading}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.035]"
          />
        </Link>
        <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold text-[#315d4c] shadow-sm">
          {listing.tag}
        </span>
        <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-[#1d2925]/75 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-sm">
          For {listing.transaction}
        </span>
        <SavePropertyButton
          propertyId={listing.id}
          isPublic={
            listing.listingStatus === "active" &&
            listing.moderationStatus === "approved"
          }
          className="absolute right-4 top-4 z-10"
        />
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="tabular-nums text-[21px] font-bold tracking-[-0.7px] text-[#1d2925]">
              {listing.price}
            </p>
            {priceCaption && (
              <p className="mt-1 text-[12px] text-[#818a85]">{priceCaption}</p>
            )}
          </div>
          {listing.bedrooms > 0 && (
            <span className="rounded-lg bg-[#f1f5f1] px-2.5 py-1.5 text-[11px] font-semibold text-[#436b56]">
              {listing.bedrooms} BHK
            </span>
          )}
        </div>
        <Link
          href={`/property/${listing.id}`}
          className="mt-4 block truncate text-[14px] font-semibold text-[#2c3933] hover:text-[#315d4c]"
        >
          {listing.title}
        </Link>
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
}
