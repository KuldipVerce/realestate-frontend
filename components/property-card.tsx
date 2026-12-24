"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { motion } from "motion/react";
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
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border/75 bg-card shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-gold/40 hover:shadow-luxury"
    >
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#e8ede8]">
        <Link
          href={`/property/${listing.id}`}
          aria-label={`View ${listing.title}`}
          className="absolute inset-0 block h-full"
        >
          <Image
            src={coverPhoto}
            alt={listing.imageAlt}
            fill
            unoptimized={!coverPhoto.startsWith("https://images.unsplash.com/")}
            loading={loading}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex max-w-[75%] flex-wrap gap-1.5">
          {listing.isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-forest-deep/90 px-2.5 py-1.5 text-[10px] font-bold text-ivory shadow-sm backdrop-blur-md">
              <BadgeCheck size={12} className="text-gold" />
              Verified
            </span>
          ) : listing.tag && listing.tag !== "New listing" ? (
            <span className="rounded-full border border-white/50 bg-white/85 px-2.5 py-1.5 text-[10px] font-bold text-primary shadow-sm backdrop-blur-md">
              {listing.tag}
            </span>
          ) : (
            <span className="rounded-full border border-white/45 bg-white/85 px-2.5 py-1.5 text-[10px] font-bold text-primary shadow-sm backdrop-blur-md">
              New listing
            </span>
          )}
        </div>
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/25 bg-forest-deep/80 px-2.5 py-1.5 text-[10px] font-semibold text-ivory backdrop-blur-md">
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
      <div className="flex flex-1 flex-col p-4">
        <div className="flex shrink-0 items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate whitespace-nowrap text-[21px] font-bold tracking-[-0.7px] tabular-nums text-foreground">
              {listing.price}
            </p>
            <p className="mt-1 min-h-4 truncate text-[12px] leading-4 text-muted-foreground">
              {priceCaption || "\u00a0"}
            </p>
          </div>
          {listing.bedrooms > 0 && (
            <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary">
              {listing.bedrooms} BHK
            </span>
          )}
        </div>
        <Link
          href={`/property/${listing.id}`}
          className="mt-3 block min-h-[3rem] line-clamp-2 text-[16px] font-display font-semibold leading-6 text-foreground transition-colors hover:text-primary"
        >
          {listing.title}
        </Link>
        <p className="mt-1.5 flex h-5 shrink-0 min-w-0 items-center gap-1.5 overflow-hidden text-[12px] leading-5 text-muted-foreground">
          <MapPin size={13} className="shrink-0 text-primary/65" />
          <span className="min-w-0 truncate">
            {listing.location}, {listing.city}
          </span>
        </p>
        <div className="mt-3 h-6 shrink-0 overflow-hidden">
          <PropertyBadges property={listing} />
        </div>
        <div className="mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="min-w-0 truncate whitespace-nowrap text-[12px] font-medium tabular-nums text-muted-foreground">
            {formatArea(listing.area, listing.areaUnit)}
          </span>
          <Link
            href={`/property/${listing.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-[12px] font-semibold text-primary transition hover:border-primary hover:bg-secondary/60"
          >
            View Details
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
